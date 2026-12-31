# Ekza Compute · Solana Devnet

**v0.1.0 · Experimental · [Apache 2.0](LICENSE)** &nbsp; [Quickstart](docs/start.md) · [Инструкция на русском](docs/start.ru.md) · [Risks & privacy](docs/participation.md) · [Contribute](CONTRIBUTING.md)

Ekza Compute explores how community GPUs could serve characters in [Ekza Space](https://github.com/ekza-space/space). Start with Orbit Kitten. Follow an answer from a GPU to a chat message, see which operator gets credit, and check the totals on Solana.

> **Devnet only. Participate at your own risk.** Test assets have no cash value. No deposits of real funds, guaranteed rewards, future token claims or public paid GPU pool. The reward trial is closed. Review the [participation notice](docs/participation.md) before connecting.

**Dependency notice.** Review [known npm findings and safeguards](SECURITY.md). The CLI runs with native addons disabled. A pure JavaScript fallback warning is expected.

### Verify in a terminal

Use Git and Node.js 24. No account, wallet, GPU, Docker, tokens or local validator required.

```sh
git clone --branch v0.1.0 --depth 1 https://github.com/ekza-space/solana-ekza-compute.git
cd solana-ekza-compute
npm ci --ignore-scripts
npm run check:devnet
```

Look for two closed budgets with zero reserved, then `issuanceClosed: true` in the reward result. Verification reads the [public deployment](https://explorer.solana.com/address/2WS5iR7FLBkU2Z1qJeCP561tijdhbeTYGtwtrLyN4Jjv?cluster=devnet). [Download release evidence](https://github.com/ekza-space/solana-ekza-compute/releases/tag/v0.1.0) if RPC is unavailable.

| I want to… | Start here |
| --- | --- |
| Connect a Hub account to a test wallet | [Optional local pairing](docs/start.md#link-a-wallet) with `npm run connect`. One message signature. No transaction. |
| Try a GPU mode | [Run the Space pilot](docs/start.md#run-a-gpu-pilot) with simulated workers or local Ollama. |
| Build an integration | [Protocol and trust boundaries](docs/protocol.md) · [Economy plan in Russian](docs/economy.md) |
| Help improve the protocol | [Reproduce a result or propose a change](CONTRIBUTING.md) |

## From a message to a receipt

1. **Space** receives a question. Guide handles common directions locally and uses Kepos for conversation.
2. **Compute** assigns the work. The isolated PostgreSQL journal records retries and the winning reply. A local pilot exports an aggregate with no chat text.
3. **The crank** compares reviewed totals with the budget and submits only the outstanding difference. This release replays sealed examples. It has no connection to live chat billing.
4. **Solana** records payments in a six-decimal demo asset. An independent Token-2022 experiment recorded two non-transferable donation rewards. The [public verifier](cli/verify-devnet.mjs) needs no signer.

## GPU modes and test rewards

| Mode | Work | Sponsor | Operator and creator |
| --- | --- | --- | --- |
| Personal | Local owner only | No deposit | No commission or rewards |
| Commercial | Published Kitten replies | 1,000 payment base units per reply | 900 to the operator, 100 to Ekza. No reward mint in this trial |
| Donation | Published Kitten replies acknowledged by the originating guest | Free | 0.50 test tokens each per accepted contribution, no payment or commission |

The Space pilot chooses one mode for the entire pool before any jobs start. It uses a temporary database. The donation SQL has no balances or payment accounts. The public crank accepts only its original commercial format. The [reward command](cli/rewards.mjs) pins the two [reviewed donation reports](examples/donation.json) by digest. Node registration, elapsed time, private use and repeated acknowledgments do not earn rewards.

### Two finalized reward batches

[Devnet reward mint](https://explorer.solana.com/address/4bpzHSeknvJ5bTtyyWavLJp6rVifpVqhvNbcCrCQhRBJ?cluster=devnet) · [Receipts and fees](deployments/donation.json) · [First mint](https://explorer.solana.com/tx/4cV7Ta6wxBLQNDBqTH8EYRLJuULKhmmCvhJ1M5F9Bf28FLvBZMxYcbSBni8VkTgNPzxZSexRmdxDhHMAxZcGs2Wo?cluster=devnet) · [Second mint and authority revocation](https://explorer.solana.com/tx/3hhoJt3L8ErvchjhRYA5G9p73Qsmk9X3gdDNxhbADZj1PxqxwsMbch87uxKjRCumeh4qZY2VdGuunDfyFF15JeBc?cluster=devnet)

Two local Gemma 3 4B runs on the same GPU each produced one acknowledged response with a scripted guest. The first transaction created a [Token-2022 non-transferable mint](https://solana.com/docs/tokens/extensions/non-transferrable-tokens) at a deterministic address and issued the first pair of rewards. The second issued the last pair and [revoked mint authority](https://solana.com/docs/tokens/basics/set-authority). The balances in the manifest use two decimals. Operator A received 100 base units, operator B received zero, and the test account representing studio-1 received 100. Total supply reached 2.00 demo tokens. The transactions cost 10,000 lamports in fees and retained 2,322,650 lamports in accounts. The payment program and its mint were unchanged.

After `npm ci --ignore-scripts`, run `npm run rewards -- --devnet --verify` to read finalized balances, non-transferability and authority status without a signer. The command stops on any discrepancy, including a burn. It never makes up a shortfall. No exchange, cash value or entitlement to another token is implied.

This is a closed demonstration. The issuer controlled the test mint between transactions. The two-token cap was enforced by the trusted client during that interval. The chain enforces the final revocation. A repeated first transaction cannot recreate the mint, and a repeated second transaction lacks authority. Replaying the completed command submits nothing. A continuing program would need an independent mint authority controlled by a program, a bounded issuance schedule, durable period counters, review of demand and abuse controls. The local reports alone cannot prove independent demand.

## Verified Devnet runs · 31 December 2026

[Program](https://explorer.solana.com/address/2WS5iR7FLBkU2Z1qJeCP561tijdhbeTYGtwtrLyN4Jjv?cluster=devnet) · [Manifest and transactions](deployments/devnet.json) · [Demo mint](https://explorer.solana.com/address/mRpoNWtV6w3Wpp6v6SLH4SvWuwsHeW9nsZ2D6NPZ1Vf?cluster=devnet)

The local Room, Kepos and Compute test exported two sealed reports. Each was replayed against a new deposit of 5,000,000 demo base units. Both periods closed and reconciled at finalized commitment. A separate replay transaction repeated the settlement twice in each period with no additional transfer.

| Report | Published | Operator A | Operator B | Ekza | Returned |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Local Gemma 3 4B](examples/kitten-local.json) | 1 | 900 | 0 | 100 | 4,999,000 |
| [Two simulated workers](examples/kitten.json) | 3 | 1,800 | 900 | 300 | 4,997,000 |

To verify without a wallet, use Node 24 and run the following in a fresh checkout.

```sh
npm ci --ignore-scripts
npm test
npm run verify:devnet
npm run rewards -- --devnet --verify
```

The check compares the finalized program bytes, deployment slot, mint settings, recipient accounts, published counts and returned allowance to the fixtures. It requires the public Devnet RPC and the original deployment. The transaction signatures in the manifest allow independent inspection of transfers. The tests do not attest the origin of work or demonstrate market demand.

### Measured cost

The 147,664-byte build retained 0.381102575 test SOL across the executable and its program data account. Opening, settling and refunding each period cost 10,000 + 5,000 + 5,000 lamports in transaction fees. The deliberate extra replay cost another 5,000. Settlement used 13,075 compute units for one active recipient plus the treasury and 15,770 for two plus the treasury. These are measurements from two Devnet runs.

Each closed budget also retains 952,750 lamports to guard against replay. This dominates the fees for short periods. Before increasing traffic, benchmark one reusable account per sponsor and agent with a strictly increasing period number, preserved replay protection, archival receipts and recovery after missed settlements. Keep per-message detail off-chain.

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
