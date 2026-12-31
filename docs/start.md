# Join the Devnet experiment

[Русский](start.ru.md) · [Participation notice](participation.md) · [Protocol](protocol.md) · [Release](https://github.com/ekza-space/solana-ekza-compute/releases/tag/v0.1.0)

**Choose one path.** Verification is read-only. Linking is optional. GPU tests are local and do not enroll your machine in a public pool. There are no earnings or future token claims. Use only a separate test environment.

Read the [dependency advisory](../SECURITY.md) before installing. The npm commands use JavaScript only. The bigint fallback warning is expected.

## Verify the existing runs

In an empty directory with Git, Node.js 24 and npm, run the following. These commands do not use your Solana CLI wallet.

```sh
git clone --branch v0.1.0 --depth 1 https://github.com/ekza-space/solana-ekza-compute.git
cd solana-ekza-compute
npm ci --ignore-scripts
npm test
npm run check:devnet
```

| Check | Expected result |
| --- | --- |
| One local model response | 900 operator units, 100 treasury, 4,999,000 returned |
| Two simulated operators, three responses | 1,800 and 900 operator units, 300 treasury, 4,997,000 returned |
| Donation test, two responses | 200 base units at two decimals, 1.00 token per role, issuance closed |

A slow RPC or HTTP 429 can require a later retry. A program hash, mint, balance or authority mismatch is a failed check. Stop and report it. Do not top up anything. Offline, `npm test` runs after installation. The [payment](../deployments/devnet.json) and [reward](../deployments/donation.json) receipts can be inspected without signing in.

## Link a wallet

This creates one **local association** on your computer. The hosted Hub profile, eligibility for work and payment recipients stay unchanged. There is no fee or required balance. Use a separate test wallet and a desktop browser with the Phantom extension.

1. In the protocol checkout run `npm run connect`. Keep the terminal open. Paste its private loopback URL into a browser on the same computer. Do not share that URL.
2. Read the notice and select **Connect Ekza Hub**. Follow the Hub link. Verify the short code matches before approving the Ekza Space device request. Sign in only on the official Ekza page.
3. Return to the local tab. Check your username and the shortened account reference. Select **Sign message in Phantom**. Check the local origin, reference, wallet address and Devnet label. Reject any transaction, token approval, recovery phrase request or unfamiliar message.
4. **Linked locally** shows the stored address. The proof expires in at most two minutes and is single-use. The temporary grant is revoked after identifying the account. View data details in the [notice](participation.md).
5. To forget the association, reopen `npm run connect` on this computer, choose **Remove local link** and confirm. To change wallets remove the old link first. Stop the service with Ctrl+C. It stops automatically after 15 minutes.

If the extension is missing or locked, open it in your browser and retry. A denied or expired code requires a fresh pairing. Check Hub connections if you interrupted sign-in. Never paste credentials into an issue.

## Run a GPU pilot

The commands below use the separate Space repository on macOS or Linux. Use a new directory, Git and Node 24. Space also needs access to its public Git dependencies. If Git prompts for an SSH key, use your normal authenticated setup or configure Git to read public GitHub repositories over HTTPS.

### Personal

```sh
git clone https://github.com/ekza-space/space.git
git -C space checkout --detach 3ae5161e56c800b3569ff5d3eb6b97fd205c6567
cd space
npm ci
npm run gpu:pilot -- personal
```

Leave this terminal open. In a second terminal in `space`, run `node scripts/gpu/manager.mjs status`. Expect only `owner` in the enabled list. A compatible owner client must use `EKZA_GPU_SHARED=1`. The manager reserves a slot for cooperating clients and cannot control unrelated GPU software. Stop it with Ctrl+C before changing modes.

### Donation and commercial trials

Start in the directory **containing** the Space checkout with Rust 1.89 or compatible, Make, Docker and enough disk for two Rust builds. These one-shot tests launch an isolated room and PostgreSQL instance and use scripted guests. The default workers are simulated. No wallet or Devnet submission is involved.

```sh
git clone https://github.com/ekza-space/ekza-rust-server.git
git -C ekza-rust-server checkout --detach 007662682766d02cff8f2d0ad6ddc0d2e53a26b6
git clone https://github.com/wotori/Kepos.git
git -C Kepos checkout --detach 920b261929dfa2fafe91410b801bc2621e1b5af8
make -C Kepos kepos-npc
(
  cd ekza-rust-server &&
  cargo build --locked --features compute --bin compute &&
  cargo build --locked --bin server
)
docker pull postgres:17-alpine
cd space
export EKZA_NPC_BINARY="$(cd ../Kepos && pwd)/tools/kepos-core/target/release/kepos-npc"
npm run gpu:pilot -- donation
npm run gpu:pilot -- commercial
```

Donation counts confirmed replies without a sponsor debit. Commercial simulates a 90/10 split on publication. Expect each test to pass, report three eligible replies and exit. A mode is fixed for the entire pool per run. See the [Space integration guide](https://github.com/ekza-space/space/blob/3ae5161e56c800b3569ff5d3eb6b97fd205c6567/docs/compute/kitten-billing.md).

### Test one local model

With Ollama on `127.0.0.1:11434` and an already installed `gemma3:4b`, in the same `space` terminal run the following. Use `ollama list` to check availability first. Monitor resource use.

```sh
reports=$(mktemp -d)
EKZA_KITTEN_LOCAL_MODEL=gemma3:4b EKZA_KITTEN_REPORT="$reports/kitten.json" \
  npm run gpu:pilot -- donation
cat "$reports/kitten.json"
```

Expect one credited result and no double credit for repeated acknowledgments. The exported JSON is a local test report. It cannot authorize issuance. For a commercial run, replace `donation` with `commercial` and choose a new output file. A startup 503 can indicate that the local database clock and host disagree. Check Docker and clock synchronization before rerunning. Stop on repeated failures and [share a redacted report](../CONTRIBUTING.md).
