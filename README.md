# Ekza Compute · Orbit Kitten on Solana

Devnet experiment for settling metered [Ekza Space](https://github.com/ekza-space/space) replies. The program accepts a single six-decimal demo mint with no mint or freeze authority. The asset has no cash value. No mainnet support, rewards or automatic payments.

## What the program enforces

- `open(period, units, lifetime)` requires the sponsor and the delegated crank. The sponsor locks at most 5,000,000 base units for 30–3,600 seconds. The PDA uses the sponsor and a unique 16-byte period. Two operator token accounts and one treasury token account are fixed for the period.
- `settle([count_a, count_b])` takes cumulative published reply counts. Each additional reply pays 900 base units to the corresponding operator and 100 to the treasury. All transfers and state updates are atomic. Equal counters do nothing, regressing counters fail. The signer cannot raise the ceiling or substitute recipients.
- `refund()` becomes available to the sponsor at the cutoff. The crank loses settlement authority at exactly that time. The owner recovers the unused tokens and vault rent without the crank. The 242-byte program account stays as a replay guard.

The delegate is trusted to report valid work within the limit. The chain cannot see model execution or verify the off-chain receipt. A compromised delegate can misattribute or exhaust this test allowance. The upgrade authority is separate from the crank. Do not attach real funds.

## Build

Use the Solana SBF tools (tested with Agave 4.0.0, platform-tools v1.53) and Rust 1.89. Run `cargo build-sbf -- --locked` from the repository root. The program uses Anchor 0.32.1 with embedded IDL instructions disabled. No RPC, keys or host validator are needed to compile. Use the same binary on a local validator with `--bpf-program 2WS5iR7FLBkU2Z1qJeCP561tijdhbeTYGtwtrLyN4Jjv target/deploy/ekza_compute.so`.
