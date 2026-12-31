import assert from "node:assert/strict";
import { PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  MINT_SIZE,
  AuthorityType,
  createInitializeMint2Instruction,
  createMintToCheckedInstruction,
  createSetAuthorityInstruction,
  getMint,
  unpackAccount,
} from "@solana/spl-token";
import { readReport, delta } from "./period.mjs";
import {
  mint,
  network,
  key,
  connect,
  ata,
  createAta,
  address,
  open,
  state,
  send,
  settle,
  refund,
  crank,
} from "./client.mjs";

const [mode, file] = process.argv.slice(2);
const c = await connect();
const owner = key("payer");
const payer = owner.publicKey;
if (network === "devnet")
  assert.equal(
    payer.toBase58(),
    "8u6J7PnXwED351VzwWqcmuvhCP5iLhXibj2s5sgerNEy",
    "Use only the dedicated demo payer"
  );
const treasury = new PublicKey("4K9BRBb96bVdWDYSYaADcg88sbc63ejZRf9qjg7FE3uT");
const recipients = [
  new PublicKey("4sTQKVgprQi7hc3UVmx6Fvh7CqtTpzX9Dw7iVMNxfGXu"),
  new PublicKey("6FMXzPXfA6ApEMoiCPdqSpAWY4GrTgBgbG1H1VgsiBpv"),
  treasury,
];
const destinations = recipients.map(ata);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function bootstrap(delegate) {
  if (!(await c.getAccountInfo(mint))) {
    const issuer = key("mint");
    assert.ok(issuer.publicKey.equals(mint));
    await send(
      c,
      [owner, issuer],
      [
        SystemProgram.createAccount({
          fromPubkey: payer,
          newAccountPubkey: mint,
          space: MINT_SIZE,
          lamports: await c.getMinimumBalanceForRentExemption(MINT_SIZE),
          programId: TOKEN_PROGRAM_ID,
        }),
        createInitializeMint2Instruction(mint, 6, payer, null),
        createAta(payer, payer),
        createMintToCheckedInstruction(mint, ata(payer), payer, 1000000000n, 6),
        createSetAuthorityInstruction(mint, payer, AuthorityType.MintTokens, null),
      ]
    );
  }
  const testMint = await getMint(c, mint);
  assert.equal(testMint.mintAuthority, null);
  assert.equal(testMint.freezeAuthority, null);
  assert.equal(testMint.decimals, 6);
  assert.equal(testMint.supply, 1000000000n);
  const transfers = [];
  const balance = await c.getBalance(delegate.publicKey);
  if (balance < 1000000)
    transfers.push(
      SystemProgram.transfer({ fromPubkey: payer, toPubkey: delegate.publicKey, lamports: 2000000 })
    );
  const accts = await c.getMultipleAccountsInfo(destinations);
  for (const [i, info] of accts.entries()) if (!info) transfers.push(createAta(payer, recipients[i]));
  if (transfers.length) await send(c, [owner], transfers);
}

async function balances(b) {
  const addresses = [ata(payer), b.vault, ...destinations];
  return (await c.getMultipleAccountsInfo(addresses)).map((info, i) =>
    info ? Number(unpackAccount(addresses[i], info).amount) : 0
  );
}

async function rejected(label, ix, signer, code) {
  const { value } = await c.simulateTransaction(new Transaction().add(ix), [signer]);
  assert.equal(
    value.err?.InstructionError?.[1]?.Custom,
    code,
    JSON.stringify({ error: value.err, logs: value.logs?.slice(-4) })
  );
  console.log("Rejected", label, code);
}

async function run() {
  if (mode === "bootstrap") return bootstrap(key("crank"));
  const report = readReport(file);
  const budget = address(payer, report.period);
  let b = await state(c, budget);
  console.log(network, "budget", budget.toBase58());
  if (mode === "refund") {
    assert.ok(b);
    if (b.closed) return console.log("Already closed");
    const before = await balances(b);
    await send(c, [owner], [refund(b)]);
    const after = await balances(b);
    assert.equal(after[0] - before[0], before[1]);
    assert.ok((await state(c, budget)).closed);
    return console.log("Returned", before[1]);
  }
  assert.ok(["open", "roundtrip"].includes(mode));
  const delegate = key("crank");
  assert.ok(!b, "Existing budget. Resume with crank or refund.");
  const ttl = Number(process.env.KITTEN_TEST_TTL ?? 90);
  assert.ok(Number.isInteger(ttl) && ttl >= 30 && ttl <= 3600);
  const deposit = await send(
    c,
    [owner, delegate],
    open(payer, delegate.publicKey, destinations, report, ttl)
  );
  b = await state(c, budget);
  assert.deepEqual(b.paid, [0, 0]);
  assert.ok(b.destinations.every((v, i) => v.equals(destinations[i])));
  const before = await balances(b);
  assert.equal(before[1], report.funded);
  console.log("Expires", new Date(b.expires * 1000).toISOString());
  if (mode === "open") return;
  const planned = delta(report, b);
  assert.ok(planned.gross > 0);
  await rejected("unauthorized delegate", settle({ ...b, crank: payer }, report.counts), owner, 2001);
  await rejected(
    "wrong recipient",
    settle({ ...b, destinations: [destinations[1], destinations[0], destinations[2]] }, report.counts),
    delegate,
    6002
  );
  await rejected("above cap", settle(b, [5001, 0]), delegate, 6000);
  await rejected("early refund", refund(b), owner, 6007);
  const batch = await crank(c, delegate, b, report, true);
  b = await state(c, budget);
  assert.equal((await crank(c, delegate, b, report, true)).submitted, false);
  // A second transaction with a distinct message proves the on-chain guard too.
  const replay = await send(c, [delegate], [settle(b, report.counts), settle(b, report.counts)]);
  await rejected("older counters", settle(b, [0, 0]), delegate, 6005);
  const after = await balances(b);
  assert.deepEqual(
    after.map((v, i) => v - before[i]),
    [0, -planned.gross, planned.first, planned.second, planned.treasury]
  );
  console.log("Checked transfers after replay", planned);
  for (let n = 0; ; n++) {
    const block = await c.getBlockTime(await c.getSlot());
    if (block && block >= b.expires + 1) break;
    assert.ok(n < ttl / 2 + 40, "Retry refund after cutoff");
    await sleep(Math.min(10000, Math.max(2000, (b.expires - (block || b.expires)) * 1000)));
  }
  await rejected("late settlement", settle(b, report.counts), delegate, 6006);
  const returned = await send(c, [owner], [refund(b)]);
  const final = await balances(b);
  assert.equal(final[0] - before[0], report.funded - planned.gross);
  assert.equal(final[1], 0);
  assert.deepEqual(final.slice(2), after.slice(2));
  assert.ok((await state(c, budget)).closed);
  console.log(
    "Verified",
    JSON.stringify({
      period: report.period.toString("hex"),
      budget: budget.toBase58(),
      deposit,
      settlement: batch.signature,
      replay,
      returned,
      ...planned,
      refund: after[1],
    })
  );
}

await run();
