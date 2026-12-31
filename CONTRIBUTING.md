# Contributing to Ekza Compute

Welcome to the Devnet experiment. You can contribute without an account, wallet, private key or GPU. Read the [protocol notes](docs/protocol.md) and [participation notice](docs/participation.md).

- Reproduce a [public receipt](deployments/devnet.json) with another client. Compare counters, token precision, recipient roles and refunds.
- Run a [local GPU pilot](docs/start.md#run-a-gpu-pilot). Report the OS, model, time to first reply, attempts and acknowledged replies. Share aggregate observations only.
- Improve either language guide or add a deterministic regression test.

## Submit a change

Fork this repository, create a branch from `main`, and keep each change focused. Use Node 24, run `npm ci --ignore-scripts` and `npm test`. For read-only network checks run `npm run check:devnet`. For program changes run `cargo fmt --check` and follow the local validator instructions in the [README](README.md). Never expect a reviewer to share a key. Include observed results, limitations and any compatibility impact. Explain changes to formats, roles or assumptions in the protocol notes.

[Open an issue](https://github.com/ekza-space/solana-ekza-compute/issues/new) for ordinary bugs or proposals. Include the release, sanitized steps, expected behavior and actual result. Remove prompts, credentials, approvals, personal data and local paths. For sensitive issues request a private contact with a maintainer without disclosing details publicly.

Original contributions are accepted under the [Apache License 2.0](LICENSE). Keep required notices, note modifications and only submit material you have the right to contribute. Participation creates no entitlement to compensation or tokens.
