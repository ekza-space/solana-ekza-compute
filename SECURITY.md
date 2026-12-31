# Security and release limits

This is an experimental Devnet client. Use a disposable profile, separate test wallet and reviewed local inputs. Do not expose the pairing URL, CLI or RPC client as a network service. No independent audit is claimed.

## Dependency status at v0.1.0

A clean installation on 31 December 2026 reported six npm audit findings including transitive paths (three high, three moderate). A compatible automatic lockfile update did not resolve them.

- [bigint-buffer](https://github.com/advisories/GHSA-3gc7-fjrx-p6mg) is pulled in by the SPL client. This project disables installation scripts and starts its npm commands with Node's native addons disabled. Expect the library's pure JavaScript fallback warning. Do not rebuild its native binding.
- The Solana client also pulls in [uuid](https://github.com/advisories/GHSA-w5hq-g745-h8pq) and stream-json through jayson. See [parser](https://github.com/advisories/GHSA-hqr4-qq8f-hg3x), [filter](https://github.com/advisories/GHSA-528h-pc64-c93x) and [assembler](https://github.com/advisories/GHSA-mjw6-4jj6-33hc) advisories. The pilot has no user-selectable RPC service or public JSON-RPC server. The dependencies remain flagged.

These precautions do not remove the advisories. Do not use the release with real balances, unattended public workers or production credentials. Review upstream fixes, run the regression suite and recheck receipts before a production evaluation.

For ordinary issues use [the issue tracker](https://github.com/ekza-space/solana-ekza-compute/issues). To report a sensitive problem, request private contact with a maintainer. Keep technical details, credentials, wallet material and account identifiers out of public reports.
