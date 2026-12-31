// Read-only export, suitable for the accounting worker. No signing material.
import { PublicKey } from "@solana/web3.js";
import { connect, network, program, mint, state, verifyDestinations } from "./client.mjs";
import { readReport, confirmation } from "./period.mjs";

const [file, address] = process.argv.slice(2);
const report = readReport(file);
const c = await connect("finalized");
const b = await state(c, new PublicKey(address));
verifyDestinations(b);
const receipt = confirmation(report, b);
console.log(
  JSON.stringify(
    {
      format: "ekza.kitten.confirmation/v1",
      network,
      program: program.toBase58(),
      mint: mint.toBase58(),
      budget: address,
      commitment: "finalized",
      ...receipt,
    },
    null,
    2
  )
);
