import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
} from "@solana/spl-token";
import { delta } from "./period.mjs";

export const program = new PublicKey("2WS5iR7FLBkU2Z1qJeCP561tijdhbeTYGtwtrLyN4Jjv");
export const mint = new PublicKey("mRpoNWtV6w3Wpp6v6SLH4SvWuwsHeW9nsZ2D6NPZ1Vf");
export const network = process.argv.includes("--devnet") ? "devnet" : "local";
const devnetGenesis = "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";
export const key = (name) =>
  Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(readFileSync(join(process.env.KITTEN_TEST_KEYS, name + ".json"), "utf8")))
  );
export const ata = (owner) => getAssociatedTokenAddressSync(mint, owner, true);
const treasury = new PublicKey("4K9BRBb96bVdWDYSYaADcg88sbc63ejZRf9qjg7FE3uT");
export const recipients = [
  new PublicKey("4sTQKVgprQi7hc3UVmx6Fvh7CqtTpzX9Dw7iVMNxfGXu"),
  new PublicKey("6FMXzPXfA6ApEMoiCPdqSpAWY4GrTgBgbG1H1VgsiBpv"),
  treasury,
];
export const destinations = recipients.map(ata);

export function verifyDestinations(b) {
  assert.ok(
    b &&
      b.destinations.length === destinations.length &&
      b.destinations.every((v, i) => v.equals(destinations[i])),
    "Unknown payout routes"
  );
  if (network === "devnet") {
    assert.equal(b.owner.toBase58(), "8u6J7PnXwED351VzwWqcmuvhCP5iLhXibj2s5sgerNEy");
    assert.equal(b.crank.toBase58(), "8NzHVoQg957VbZvT8CjQTsTfWS8AtghstyQVjVnjZNpM");
  }
}

export const createAta = (payer, owner) =>
  createAssociatedTokenAccountIdempotentInstruction(payer, ata(owner), owner, mint);

export async function connect(commitment = "confirmed") {
  const url = network === "devnet" ? "https://api.devnet.solana.com" : "http://127.0.0.1:18899";
  const c = new Connection(url, { commitment, disableRetryOnRateLimit: false });
  const genesis = await c.getGenesisHash();
  if (network === "devnet") assert.equal(genesis, devnetGenesis);
  else assert.ok(genesis !== devnetGenesis && !genesis.startsWith("5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp"));
  assert.ok((await c.getAccountInfo(program))?.executable, "Program not deployed");
  return c;
}

const tag = (name) => createHash("sha256").update(name).digest().subarray(0, 8);
const read = (pubkey) => ({ pubkey, isWritable: false, isSigner: false });
const write = (pubkey) => ({ pubkey, isWritable: true, isSigner: false });
const signed = (pubkey, isWritable = false) => ({ pubkey, isWritable, isSigner: true });
const ix = (name, keys, args = Buffer.alloc(0)) =>
  new TransactionInstruction({
    keys,
    programId: program,
    data: Buffer.concat([tag("global:" + name), args]),
  });

export function address(owner, period) {
  return PublicKey.findProgramAddressSync([Buffer.from("kitten-v1"), owner.toBuffer(), period], program)[0];
}

export async function state(c, budget) {
  const info = await c.getAccountInfo(budget);
  if (!info) return null;
  const { data } = info;
  assert.ok(
    info.owner.equals(program) && data.length === 242 && data.subarray(0, 8).equals(tag("account:Budget"))
  );
  const pub = (i) => new PublicKey(data.subarray(i, i + 32));
  const owner = pub(8),
    period = data.subarray(72, 88);
  assert.ok(address(owner, period).equals(budget) && ata(budget).equals(pub(88)));
  return {
    budget,
    owner,
    crank: pub(40),
    period,
    vault: pub(88),
    destinations: [pub(120), pub(152), pub(184)],
    funded: Number(data.readBigUInt64LE(216)),
    paid: [data.readUInt32LE(224), data.readUInt32LE(228)],
    expires: Number(data.readBigInt64LE(232)),
    closed: data[241] === 1,
  };
}

export function open(owner, crank, destinations, report, seconds) {
  const { period, funded } = report;
  const budget = address(owner, period);
  const args = Buffer.alloc(28);
  period.copy(args);
  args.writeBigUInt64LE(BigInt(funded), 16);
  args.writeUInt32LE(seconds, 24);
  return [
    createAta(owner, budget),
    ix(
      "open",
      [
        signed(owner, true),
        signed(crank),
        write(budget),
        read(mint),
        write(ata(owner)),
        write(ata(budget)),
        ...destinations.map(read),
        read(TOKEN_PROGRAM_ID),
        read(SystemProgram.programId),
      ],
      args
    ),
  ];
}

export function settle(b, counts) {
  const args = Buffer.alloc(8);
  counts.forEach((value, i) => args.writeUInt32LE(value, 4 * i));
  return ix(
    "settle",
    [
      signed(b.crank),
      write(b.budget),
      read(mint),
      write(b.vault),
      ...b.destinations.map(write),
      read(TOKEN_PROGRAM_ID),
    ],
    args
  );
}
export const refund = (b) =>
  ix("refund", [
    signed(b.owner, true),
    write(b.budget),
    read(mint),
    write(b.vault),
    write(ata(b.owner)),
    read(TOKEN_PROGRAM_ID),
  ]);

export async function send(c, signers, instructions) {
  const lifetime = await c.getLatestBlockhash();
  const tx = new Transaction({ ...lifetime, feePayer: signers[0].publicKey }).add(...instructions);
  tx.sign(...signers);
  const signature = await c.sendRawTransaction(tx.serialize(), {
    preflightCommitment: "confirmed",
    maxRetries: 4,
  });
  console.log("Submitted", signature);
  const result = await c.confirmTransaction({ ...lifetime, signature }, "confirmed");
  assert.equal(result.value.err, null);
  return signature;
}

export async function crank(c, delegate, b, report, apply) {
  assert.ok(b && b.crank.equals(delegate.publicKey), "Unrecognized delegation");
  verifyDestinations(b);
  const next = delta(report, b);
  if (!next.gross || !apply) return { ...next, submitted: false };
  const signature = await send(c, [delegate], [settle(b, report.counts)]);
  const fresh = await state(c, b.budget);
  assert.deepEqual(fresh.paid, report.counts);
  return { ...next, submitted: true, signature };
}
