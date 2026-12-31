// The hot process only reads its own test signer. Never load the sponsor key here.
import { PublicKey } from "@solana/web3.js";
import { readReport } from "./period.mjs";
import { key, connect, network, state, crank } from "./client.mjs";

const [file, address] = process.argv.slice(2);
const report = readReport(file);
const budget = new PublicKey(address);
const c = await connect();
const current = await state(c, budget);
const result = await crank(c, key("crank"), current, report, process.argv.includes("--apply"));
console.log({ network, budget: address, ...result });
