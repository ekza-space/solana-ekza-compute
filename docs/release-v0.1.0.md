## Ekza Compute · first public Devnet preview

Can a community GPU help a character answer a visitor, leave a verifiable record and avoid double payment? Follow Orbit Kitten through two settlements and a closed reward experiment.

**[Start here](https://github.com/ekza-space/solana-ekza-compute/blob/v0.1.0/docs/start.md) · [Инструкция на русском](https://github.com/ekza-space/solana-ekza-compute/blob/v0.1.0/docs/start.ru.md) · [Risks and privacy / Условия](https://github.com/ekza-space/solana-ekza-compute/blob/v0.1.0/docs/participation.md)**

### Try it without a wallet

Install Git and Node 24, then run the following in a terminal.

```sh
git clone --branch v0.1.0 --depth 1 https://github.com/ekza-space/solana-ekza-compute.git
cd solana-ekza-compute
npm ci --ignore-scripts
npm test
npm run check:devnet
```

- **Inspect** the [Devnet program](https://explorer.solana.com/address/2WS5iR7FLBkU2Z1qJeCP561tijdhbeTYGtwtrLyN4Jjv?cluster=devnet), two closed budgets and the [closed test mint](https://explorer.solana.com/address/4bpzHSeknvJ5bTtyyWavLJp6rVifpVqhvNbcCrCQhRBJ?cluster=devnet).
- **Connect optionally** with `npm run connect`. Link your Hub identity to a test wallet on your own computer using a single message signature. No transaction or payment is required.
- **Test a GPU** in the [Space companion pilot](https://github.com/ekza-space/space/blob/3ae5161e56c800b3569ff5d3eb6b97fd205c6567/docs/compute/kitten-billing.md). Personal mode is owner-only. Donation and commercial trials run locally.
- **Contribute** a verifier, a test or a [redacted report](https://github.com/ekza-space/solana-ekza-compute/blob/v0.1.0/CONTRIBUTING.md). The protocol code and docs are available under Apache 2.0.

**Known limits.** The npm dependency tree has three high and three moderate audit findings. The npm scripts disable native addons. See the [security notes](https://github.com/ekza-space/solana-ekza-compute/blob/v0.1.0/SECURITY.md) before installation.

The evidence bundle contains public receipts, example inputs, licenses, guides and checksums. The program and test runs are the same ones described in the deployment manifests. No new mint or program upgrade is required for this release.

**Experimental, use at your own risk.** Devnet assets have no cash value. No public paid pool, ongoing issuance, promised payout or future token allocation. Never provide a seed phrase or real funds. The test issuer and crank were trusted. No independent audit is claimed.

**Это эксперимент сообщества.** Участие добровольное, на свой риск и за свой счёт. Доступна проверка без кошелька. Привязка адреса локальная, тестовые активы не имеют денежной стоимости, выпуск завершён. Доход и будущие токены не обещаны.
