import { createPublicKey, randomBytes, verify } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, lstatSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { PublicKey } from "@solana/web3.js";

export const consent = "compute-devnet-1";
const identity = (wallet) => {
  if (typeof wallet !== "string" || wallet.length > 44) throw Error("Invalid address");
  const key = new PublicKey(wallet);
  if (!PublicKey.isOnCurve(key.toBytes()) || key.toBase58() !== wallet) throw Error("Invalid address");
  return key;
};

export function localProfile(directory) {
  const file = join(directory, "wallet.json");
  function check() {
    const st = lstatSync(directory, { throwIfNoEntry: false });
    if (st && (!st.isDirectory() || (process.getuid && (st.uid !== process.getuid() || st.mode & 0o077))))
      throw Error("Use a private profile directory");
  }
  return {
    read() {
      check();
      const f = lstatSync(file, { throwIfNoEntry: false });
      if (!f) return null;
      if (!f.isFile() || f.size > 2048) throw Error("Invalid profile");
      const { accountRef, wallet, linkedAt, notice } = JSON.parse(readFileSync(file, "utf8"));
      if (!/^[a-f0-9]{64}$/.test(accountRef) || !Number.isFinite(Date.parse(linkedAt)) || notice !== consent)
        throw Error("Invalid profile");
      identity(wallet);
      return { accountRef, wallet, linkedAt, notice };
    },
    save(record) {
      mkdirSync(directory, { recursive: true, mode: 0o700 });
      check();
      writeFileSync(file, JSON.stringify(record) + "\n", { flag: "wx", mode: 0o600 });
    },
    clear() {
      check();
      unlinkSync(file);
    },
  };
}

// A local preference only. No account from a file, caller or browser is trusted
// to authenticate a Hub user or authorize access to work or payments.
export function pairing({ profile, registry, origin, now = Date.now }) {
  let flow,
    user,
    challenge,
    busy = false;
  const clear = () => {
    flow = user = challenge = undefined;
  };
  return async (op, body = {}) => {
    if (busy) throw Error("Request in progress");
    busy = true;
    try {
      const current = profile.read();
      if (op === "status") return { profile: current };
      if (op === "unlink" && current && body.wallet === current.wallet && body.confirm === true) {
        clear();
        profile.clear();
        return { profile: null };
      }
      if (current) throw Error("Unlink first");
      if (op === "start" && body.accept === consent) {
        clear();
        flow = await registry.begin();
        const { code, url, interval, deadline } = flow;
        return { code, url, interval, deadline };
      }
      if (op === "poll" && flow) {
        const account = await flow.poll();
        if (!account) return { pending: true };
        flow = undefined;
        user = { ...account, until: now() + 300000 };
        return { name: user.name, ref: user.ref.slice(0, 12) };
      }
      if (!user || user.until <= now()) {
        clear();
        throw Error("Sign in again");
      }
      if (op === "challenge") {
        challenge = undefined;
        const wallet = identity(body.wallet).toBase58();
        const expires = Math.min(user.until, now() + 120000);
        const text = [
          "Ekza Compute | Devnet | Link a test wallet on this computer",
          "Origin: " + origin,
          "Hub account reference: " + user.ref.slice(0, 12),
          "Wallet: " + wallet,
          "Notice: " + consent,
          "No transaction, payment, token approval, payout or GPU access.",
          "Nonce: " + randomBytes(24).toString("hex"),
          "Expires: " + new Date(expires).toISOString(),
        ].join("\n");
        challenge = { text, wallet, expires };
        return { text };
      }
      if (op === "finish" && challenge) {
        const { wallet, text, expires } = challenge;
        challenge = undefined; // consume before parsing, including failed attempts
        if (
          now() >= expires ||
          wallet !== body.wallet ||
          typeof body.signature !== "string" ||
          !/^[A-Za-z0-9+/]{86}==$/.test(body.signature)
        )
          throw Error("Invalid proof");
        const key = createPublicKey({
          format: "der",
          type: "spki",
          key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), identity(wallet).toBuffer()]),
        });
        if (!verify(null, Buffer.from(text), key, Buffer.from(body.signature, "base64")))
          throw Error("Signature rejected");
        const record = {
          accountRef: user.ref,
          wallet,
          linkedAt: new Date(now()).toISOString(),
          notice: consent,
        };
        clear();
        profile.save(record);
        return { profile: record };
      }
      throw Error("Unexpected request");
    } finally {
      busy = false;
    }
  };
}
