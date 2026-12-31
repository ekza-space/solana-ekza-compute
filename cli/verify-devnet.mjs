// Read-only check of the deployment and both public examples. Never opens a keypair.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { PublicKey } from "@solana/web3.js";
import { getMint } from "@solana/spl-token";
import { connect, network, program, mint, state, verifyDestinations } from "./client.mjs";
import { readReport, confirmation } from "./period.mjs";
import manifest from "../deployments/devnet.json" with { type: "json" };

assert.equal(network, "devnet", "Run npm run verify:devnet");
assert.equal(manifest.network, network);
assert.equal(program.toBase58(), manifest.program);
assert.equal(mint.toBase58(), manifest.mint);
const c = await connect("finalized");
const loader = new PublicKey("BPFLoaderUpgradeab1e11111111111111111111111");
const [programData] = PublicKey.findProgramAddressSync([program.toBuffer()], loader);
const [executable, image] = await c.getMultipleAccountsInfo([program, programData]);
// UpgradeableLoaderState::Program and ::ProgramData. Fail on any new deployment.
assert.ok(executable.owner.equals(loader) && image.owner.equals(loader));
assert.equal(executable.data.readUInt32LE(), 2);
assert.ok(executable.data.subarray(4).equals(programData.toBuffer()));
assert.equal(image.data.readUInt32LE(), 3);
assert.equal(image.data.readBigUInt64LE(4), BigInt(manifest.slot));
const binary = image.data.subarray(45);
assert.equal(binary.length, manifest.length);
assert.equal(createHash("sha256").update(binary).digest("hex"), manifest.sha256);
const token = await getMint(c, mint, "finalized");
assert.equal(token.mintAuthority, null);
assert.equal(token.freezeAuthority, null);
assert.equal(token.decimals, 6);
assert.equal(token.supply, 1_000_000_000n);

for (const run of manifest.runs) {
  const b = await state(c, new PublicKey(run.budget));
  verifyDestinations(b);
  const report = readReport(new URL("../" + run.report, import.meta.url));
  const result = confirmation(report, b);
  assert.ok(result.closed && result.returned === run.returned);
  console.log(run.report, result);
}
