import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PublicKey } from "@solana/web3.js";
import { localProfile, pairing, consent } from "../cli/link.mjs";
import { hub } from "../cli/hub.mjs";
import { serve } from "../cli/connect.mjs";

const origin = "http://127.0.0.1:4123";
const account = { id: "33333333-3333-4333-8333-000000000001", username: "Example" };
const date = () => new Date(Date.now() + 600000).toISOString();
function fixture(t, overrides = {}) {
  const directory = mkdtempSync(join(tmpdir(), "ekza-link-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  let time = Date.now(),
    revoked = 0;
  const token = "test-grant-".repeat(4);
  const registry = hub(
    async (path, options) => {
      const endpoint = new URL(path);
      assert.equal(endpoint.origin, "https://registry.ekza.io");
      assert.equal(options.redirect, "error");
      const result = (data) => Response.json(data);
      switch (endpoint.pathname) {
        case "/v1/account/device":
          assert.deepEqual(JSON.parse(options.body), { projectId: "ekza-space", scope: "space-session" });
          return result({
            userCode: "EKZATEST",
            deviceCode: "local-approval-".repeat(4),
            verificationUrl: "https://hub.ekza.io/account?view=connect&code=EKZATEST",
            expiresAt: date(),
            interval: 3,
            ...overrides.start,
          });
        case "/v1/account/device/poll":
          return result({
            account: { username: account.username },
            status: "approved",
            projectId: "ekza-space",
            scope: "space-session",
            expiresAt: date(),
            accessToken: token,
            ...overrides.grant,
          });
        case "/v1/account/session":
          assert.equal(options.headers.authorization, "Bearer " + token);
          if (options.method === "DELETE") {
            revoked++;
            return new Response(null, { status: 204 });
          }
          return result({ account, projectId: "ekza-space", expiresAt: date(), ...overrides.session });
        default:
          assert.fail();
      }
    },
    () => time
  );
  const profile = localProfile(directory);
  return {
    directory,
    profile,
    registry,
    op: pairing({ profile, origin, registry, now: () => time }),
    advance: (ms) => (time += ms),
    revoked: () => revoked,
  };
}
function signer() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const wallet = new PublicKey(publicKey.export({ format: "der", type: "spki" }).subarray(-32)).toBase58();
  return {
    wallet,
    proof: (text) => ({ wallet, signature: sign(null, Buffer.from(text), privateKey).toString("base64") }),
  };
}
async function approved(t) {
  const ex = fixture(t);
  await assert.rejects(ex.op("start", {}));
  const pending = await ex.op("start", { accept: consent });
  assert.equal(pending.code, "EKZATEST");
  assert.doesNotMatch(JSON.stringify(pending), /local-approval|deviceCode/);
  assert.deepEqual(await ex.op("poll"), { pending: true });
  ex.advance(3001);
  assert.equal((await ex.op("poll")).name, account.username);
  assert.equal(ex.revoked(), 1);
  return ex;
}
test("a one-time wallet proof creates a local profile, with explicit removal", async (t) => {
  const { op, directory, profile } = await approved(t);
  const { wallet, proof } = signer();
  const { text } = await op("challenge", { wallet });
  assert.ok(text.includes(origin) && text.includes(wallet) && text.includes("Devnet"));
  const body = proof(text);
  const result = await op("finish", body);
  assert.equal(result.profile.wallet, wallet);
  assert.deepEqual(profile.read(), result.profile);
  const file = join(directory, "wallet.json");
  const raw = readFileSync(file, "utf8");
  for (const secret of ["test-grant", account.username, account.id, body.signature])
    assert.ok(!raw.includes(secret));
  if (process.getuid) assert.equal(statSync(file).mode & 0o777, 0o600);
  await assert.rejects(op("start", { accept: consent }));
  await assert.rejects(op("unlink", { wallet }));
  await op("unlink", { wallet, confirm: true });
  assert.equal(profile.read(), null);
  await assert.rejects(op("finish", body));
});
test("rejects stale, tampered, wrong-key and replayed proofs", async (t) => {
  const { op, advance, profile } = await approved(t);
  const { wallet, proof } = signer();
  await assert.rejects(op("challenge", { wallet: "invalid" }));
  for (const reason of ["domain", "wrong-key", "expired"]) {
    const { text } = await op("challenge", { wallet });
    if (reason === "expired") advance(121000);
    const bad =
      reason === "wrong-key"
        ? { ...signer().proof(text), wallet }
        : proof(reason === "domain" ? text.replace(origin, "other") : text);
    await assert.rejects(op("finish", bad));
    await assert.rejects(op("finish", proof(text)));
    assert.equal(profile.read(), null);
  }
  advance(300000);
  await assert.rejects(op("challenge", { wallet }));
});
test("checks Hub URL, scope, subject and expiry and terminates the specific grant", async (t) => {
  const invalid = fixture(t, { start: { verificationUrl: "https://example.com/" } });
  await assert.rejects(invalid.op("start", { accept: consent }));
  for (const change of [
    { grant: { scope: "library" } },
    { session: { projectId: "other" } },
    { grant: { account: { id: "other" } } },
    { session: { expiresAt: "2001-01-01" } },
  ]) {
    const f = fixture(t, change);
    await f.op("start", { accept: consent });
    f.advance(4000);
    await assert.rejects(f.op("poll"));
    assert.equal(f.revoked(), 1);
    assert.equal(f.profile.read(), null);
  }
});
test("HTTP controls require the correct loopback origin and per-run capability", async (t) => {
  const f = fixture(t);
  const app = await serve(f);
  t.after(app.close);
  const url = new URL(app.url);
  const headers = {
    "x-ekza-local": url.hash.slice(1),
    "content-type": "application/json",
    origin: url.origin,
  };
  const get = (patch = {}) =>
    fetch(url.origin + "/status", { method: "POST", headers: { ...headers, ...patch }, body: "{}" });
  assert.equal((await get()).status, 200);
  assert.equal((await get({ origin: "https://example.com" })).status, 403);
  assert.equal((await get({ "x-ekza-local": "wrong" })).status, 403);
  assert.equal((await fetch(url.origin + "/status")).status, 403);
});
