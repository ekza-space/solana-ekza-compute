# Ekza Compute · Orbit Kitten on Solana

Devnet experiment for settling metered [Ekza Space](https://github.com/ekza-space/space) replies. The program accepts a single six-decimal demo mint with no mint or freeze authority. The asset has no cash value. No mainnet support, rewards or automatic payments.

[Economy and rollout plan (RU)](docs/economy.md)

## What the program enforces

- `open(period, units, lifetime)` requires the sponsor and the delegated crank. The sponsor locks at most 5,000,000 base units for 30–3,600 seconds. The PDA uses the sponsor and a unique 16-byte period. Two operator token accounts and one treasury token account are fixed for the period.
- `settle([count_a, count_b])` takes cumulative published reply counts. Each additional reply pays 900 base units to the corresponding operator and 100 to the treasury. All transfers and state updates are atomic. Equal counters do nothing, regressing counters fail. The signer cannot raise the ceiling or substitute recipients.
- `refund()` becomes available to the sponsor at the cutoff. The crank loses settlement authority at exactly that time. The owner recovers the unused tokens and vault rent without the crank. The 242-byte program account stays as a replay guard.

The delegate is trusted to report valid work within the limit. The chain cannot see model execution or verify the off-chain receipt. A compromised delegate can misattribute or exhaust this test allowance. The upgrade authority is separate from the crank. Do not attach real funds.

## Build

Use the Solana SBF tools (tested with Agave 4.0.0, platform-tools v1.53) and Rust 1.89. Run `cargo build-sbf --arch v3 -- --locked` from the repository root. The program uses Anchor 0.32.1 with embedded IDL instructions disabled. No RPC, keys or host validator are needed to compile. Use the same binary on a local validator with `--bpf-program 2WS5iR7FLBkU2Z1qJeCP561tijdhbeTYGtwtrLyN4Jjv target/deploy/ekza_compute.so`.

## Reproduce the pilot

Install Node 24, then run `npm ci --ignore-scripts` and `npm test`. The example under `examples/kitten.json` comes from a temporary two-worker test. It contains no prompts, wallet secrets or guest identifiers. Its counters are test results, not a payment authorization.

The command line tools use localhost port 18899 by default. Only an explicit `--devnet` selects the public Solana Devnet. They do not inherit the CLI wallet or network. Never use a mainnet key. A live program, activated test mint, sponsor and delegation are required for writes.

- For an independent local run, generate a fresh mint keypair outside the checkout, replace the mint public key in `src/lib.rs` and `cli/client.mjs`, then build. Put `mint.json`, `payer.json` and `crank.json` in a private directory selected by `KITTEN_TEST_KEYS`. Fund the test payer on the local validator. Choose new demo recipient public keys in `cli/client.mjs` if desired.
- Preload the program on that validator using the `--bpf-program` argument above with `--rpc-port 18899`. Run `npm run demo -- bootstrap` once. The test mint gets 1,000 whole units. The same transaction removes the mint authority. There is no freeze authority.
- Run `npm run demo -- roundtrip examples/kitten.json` to test the deposit, rejected operations, payment, repeated settlement, expiry and refund. Use a fresh report period per run. Set `KITTEN_TEST_TTL` in seconds if needed. Read the console for transaction signatures and the budget address.
- To test the processes separately, use `npm run demo -- open examples/kitten.json`, then `npm run crank -- examples/kitten.json BUDGET_ADDRESS`. The crank is a one-shot, dry-run process. Add `--apply` to submit the outstanding difference. It only needs the crank key and enough test SOL for fees. Run `npm run demo -- refund examples/kitten.json` after expiry with the payer key alone.

- Run `npm run --silent reconcile -- examples/kitten.json BUDGET_ADDRESS` to compare the report to finalized state without keys. A mismatch fails. While the budget remains open, the remaining allowance is reported as reserved. After closure it is reported as returned. This verifies accounting against the original deposit, excluding any unsolicited transfers.

The sponsor and delegate must agree on the period before live traffic. These tools currently replay a sealed aggregate against a new test deposit. No listener funds an agent, authorizes a remote operator or watches the production chat. Inspect confirmed state before retrying an ambiguous transaction and wait for finalization before considering a payout final. Accounting for rent, disputes, concurrent sponsors and custody requires separate work.
