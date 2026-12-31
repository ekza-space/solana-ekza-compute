// Two authorized test reports, one Token-2022 mint, no permanent mint key.
// Never load a signer for planning or public verification.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import {
  TOKEN_2022_PROGRAM_ID as token,
  ExtensionType,
  AuthorityType,
  getMintLen,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
  createInitializeNonTransferableMintInstruction,
  createInitializeMint2Instruction,
  createMintToCheckedInstruction,
  createSetAuthorityInstruction,
  createTransferCheckedInstruction,
  getNonTransferable,
  getNonTransferableAccount,
  unpackAccount,
  unpackMint,
} from "@solana/spl-token";
import { network, key, connect, send, recipients, mint as payments } from "./client.mjs";
import { allocation, decimals, limit } from "./contribution.mjs";

const flags = process.argv.slice(2);
const action = flags.filter((k) => k !== "--devnet");
assert.ok(
  action.length <= 1 && (!action.length || ["--apply", "--verify", "--test-guards"].includes(action[0]))
);
const file = readFileSync(new URL("../examples/donation.json", import.meta.url), "utf8").replaceAll(
  "\r\n",
  "\n"
);
const digest = createHash("sha256").update(file).digest("hex");
assert.equal(
  digest,
  "d8b593a4637a8bac23112a46d70847217440547b0537ca45a299a8afef5bd365",
  "Unreviewed donation reports"
);
const rounds = allocation(JSON.parse(file));
const payer = new PublicKey("8u6J7PnXwED351VzwWqcmuvhCP5iLhXibj2s5sgerNEy");
const owners = [recipients[0], recipients[1], payer]; // payer stands in for studio-1 in this test
const seed = "kitten1-" + digest.slice(0, 24);
const mint = await PublicKey.createWithSeed(payer, seed, token);
assert.ok(!mint.equals(payments));
const accounts = owners.map((o) => getAssociatedTokenAddressSync(mint, o, false, token));
const context = { network, mint: mint.toBase58(), decimals, cap: limit, reports: digest };
const c = await connect(action[0] === "--verify" ? "finalized" : "confirmed");
const size = getMintLen([ExtensionType.NonTransferable]);

async function instructions(i) {
  const ix = [];
  if (i === 0) {
    const rent = await c.getMinimumBalanceForRentExemption(size);
    ix.push(
      SystemProgram.createAccountWithSeed({
        fromPubkey: payer,
        newAccountPubkey: mint,
        basePubkey: payer,
        seed,
        lamports: rent,
        space: size,
        programId: token,
      }),
      createInitializeNonTransferableMintInstruction(mint, token),
      createInitializeMint2Instruction(mint, decimals, payer, null, token)
    );
  }
  for (const [j, n] of rounds[i].amounts.entries())
    if (n) {
      ix.push(
        createAssociatedTokenAccountIdempotentInstruction(payer, accounts[j], owners[j], mint, token),
        createMintToCheckedInstruction(mint, accounts[j], payer, n, decimals, [], token)
      );
    }
  if (i === 1) ix.push(createSetAuthorityInstruction(mint, payer, AuthorityType.MintTokens, null, [], token));
  return ix;
}

async function snapshot() {
  const [data, ...atas] = await c.getMultipleAccountsInfo([mint, ...accounts]);
  if (!data) {
    assert.ok(atas.every((v) => !v));
    return { step: 0, supply: 0, balances: [0, 0, 0] };
  }
  const m = unpackMint(mint, data, token);
  assert.ok(m.isInitialized && getNonTransferable(m) != null);
  assert.equal(m.freezeAuthority, null);
  assert.equal(m.decimals, decimals);
  const step = m.mintAuthority ? 1 : 2;
  if (step === 1) assert.ok(m.mintAuthority.equals(payer));
  const balances = atas.map((info, i) => {
    if (!info) return 0;
    const a = unpackAccount(accounts[i], info, token);
    assert.ok(a.owner.equals(owners[i]) && a.mint.equals(mint) && getNonTransferableAccount(a) != null);
    return Number(a.amount);
  });
  const expected = owners.map((_, j) => rounds.slice(0, step).reduce((sum, r) => sum + r.amounts[j], 0));
  assert.deepEqual(balances, expected, "Unexpected rewards, do not compensate or retry");
  assert.equal(m.supply, BigInt(expected.reduce((a, b) => a + b)));
  return { step, supply: Number(m.supply), balances, nonTransferable: true, issuanceClosed: step === 2 };
}

let state = await snapshot();
const signatures = [];
if (action[0] === "--apply" && state.step < 2) {
  const signer = key("payer");
  assert.ok(signer.publicKey.equals(payer));
  // The first transaction must create the mint. The second must revoke minting.
  // Both state transitions fail atomically if submitted twice or concurrently.
  while (state.step < 2) {
    const before = state.step;
    const tx = await instructions(before);
    const simulation = await c.simulateTransaction(new Transaction().add(...tx), [signer]);
    assert.equal(simulation.value.err, null, simulation.value.logs?.slice(-5).join("\n"));
    signatures.push(await send(c, [signer], tx));
    state = await snapshot();
    assert.equal(state.step, before + 1);
  }
}
if (action[0]) assert.equal(state.step, 2, "Wait for both transactions to finalize");
if (action[0] === "--test-guards") {
  assert.equal(network, "local", "Use the local validator for failure simulations");
  const signer = key("payer");
  assert.ok(signer.publicKey.equals(payer));
  const fail = async (ix, match) => {
    const { value } = await c.simulateTransaction(new Transaction().add(...ix), [signer]);
    assert.ok(value.err);
    assert.match(value.logs.join("\n"), match);
  };
  await fail(await instructions(0), /already in use/i);
  await fail(await instructions(1), /fixed supply|supply is fixed|cannot mint|custom program error: 0x5\b/i);
  await fail(
    [createTransferCheckedInstruction(accounts[2], mint, accounts[0], payer, 1, decimals, [], token)],
    /Transfer is disabled for this mint/i
  );
  assert.deepEqual(await snapshot(), state);
}
console.log(JSON.stringify({ ...context, ...state, signatures }, null, 2));
