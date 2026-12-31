# Ekza Compute v0.1.0 · protocol notes

[Start here](start.md) · [Инструкция](start.ru.md) · [Participation notice](participation.md)

The [Space pilot](https://github.com/ekza-space/space/blob/3ae5161e56c800b3569ff5d3eb6b97fd205c6567/docs/compute/kitten-billing.md) and [Compute scheduler](https://github.com/ekza-space/ekza-rust-server/blob/007662682766d02cff8f2d0ad6ddc0d2e53a26b6/docs/compute-pilot.md) run locally. Devnet stores the public results of two settlement examples and an independent two-round reward test.

```mermaid
flowchart TD
  V[Scripted guest] --> R[Room]
  R --> G[Guide and Kepos]
  G --> C[Compute scheduler]
  C --> W[Local model or test worker]
  W --> C
  C --> G
  G --> R
  R --> A[Delivery receipt]
  A --> P[(Temporary PostgreSQL)]
  P -->|Published winner| S[Commercial report]
  P -->|Acknowledged winner| D[Donation report]
  S -->|Reviewed replay| K[Trusted crank]
  K --> B[Devnet budget program]
  D -->|Two reviewed examples| M[Closed Token-2022 mint]
  B --> X[Read-only verification]
  M --> X
```

## Boundaries

| Actor | Evidence | Limitation |
| --- | --- | --- |
| Guide and Room | Reply ID, authorized receipt and publication | A published message need not be useful |
| Compute | Winning attempt, operator reference, timings and retries | The chain cannot attest model execution or hardware |
| Guest | An acknowledgment from the originating test client | Acknowledgment alone does not establish independent demand |
| Sponsor and crank | Joint budget opening and one delegate for settlement | A dishonest delegate can misallocate a funded allowance up to its limit |
| Local pairing | Fresh Hub identity and wallet control at signing time | Does not authorize a payout, change the Hub profile or enroll a GPU |
| Verifier | Program bytes, mint settings, counters and finalized balances | Cannot establish the authenticity of off-chain activity |

## Commercial path

Only one accounting policy is installed per disposable pool. The [commercial schema](https://github.com/ekza-space/space/blob/3ae5161e56c800b3569ff5d3eb6b97fd205c6567/scripts/characters/billing/kitten.sql) reserves 1,000 payment base units per eligible job. Reassignment keeps the reservation. Commit records the winner, publication captures once, cancellation or expiry releases the reservation. Insufficient funds mark a simulated job unfunded. A real paid service would need to gate admission before running inference.

A closed [report](../examples/kitten.json) has format `ekza.kitten.shadow/v1`. Its UUID identifies a period. Each operator has a count and a net amount. The exported fee plus net amounts plus remaining units must equal the funded amount. The six-decimal payment mint and the two operator routes are fixtures. The [parser](../cli/period.mjs) validates the arithmetic and rejects unknown operators.

The [program](../src/lib.rs) uses an allowance derived from the sponsor and period. The sponsor and crank open a budget with two recipient accounts, a treasury, a time limit and an amount ceiling. The delegate submits two cumulative counters. Replaying a counter does not pay twice. A lower counter or different account is rejected. At expiry settlement stops, and the sponsor can return the unused balance. The record remains to prevent reopening. The program is upgradeable. Check the [deployment manifest](../deployments/devnet.json) against the chain before any test.

A report is an input to a trusted reviewer. A report alone never signs a transaction. The [crank](../cli/crank.mjs) defaults to a dry run. The [reconciler](../cli/reconcile.mjs) uses finalized commitment and compares the original allowance, period, routes and cumulative results. The examples replay already closed periods. No live job is debited.

## Donation path

The [donation schema](https://github.com/ekza-space/space/blob/3ae5161e56c800b3569ff5d3eb6b97fd205c6567/scripts/characters/billing/donation.sql) has no payment ledger. It records only the winning publication acknowledged before sealing. A guest receives no reward. After sealing, an extra acknowledgment cannot reopen the report. The format is `ekza.kitten.donation/v1`. [Two approved reports](../examples/donation.json) are pinned by digest in the [demo issuer](../cli/rewards.mjs).

Each response in this example split 100 base units equally between the operator and creator. This mint uses two decimals. The first transaction created the deterministic mint and issued one token. The second issued one more and revoked mint authority. The trusted issuer controlled the supply between transactions. The [reward receipts](../deployments/donation.json) document a closed experiment. There is no exchange rate, new issuance endpoint or conversion to the payment asset.

## Optional identity path

The [loopback app](../cli/connect.mjs) requests an Ekza Space device grant after explicit consent, obtains the identity through the Registry and requests revocation. A fresh message includes the local origin, account reference, wallet, notice version, nonce and expiry. It is consumed once and verified locally with Ed25519. The local profile is user-editable and is never accepted as a credential. A shared identity service would need backend verification, durable nonce consumption, rotation, revocation and an explicit destination authorization.

## Community work

Useful next changes include public conformance fixtures, an alternative read-only verifier, bounded storage per agent, retry tests under concurrent workers and recovery after missing periods. External work routing, continuous rewards and personal balances are outside this release.
