# Participation notice · Devnet v0.1.0

**Experimental software. Use at your own risk. No real funds.** Notice version `compute-devnet-1` · 31 December 2026 · [Русский](#условия-участия)

Ekza Compute is an open community experiment. You may inspect the code, verify past test runs, contribute a fix or run an isolated trial. Joining is voluntary. Anyone can inspect the published examples without connecting a wallet or providing computing power.

## What you agree to try

- This release uses [Solana Devnet](https://solana.com/docs/references/clusters). Test assets have no cash value here. Devnet can reset. Data, programs, credits and addresses may disappear or change. No redemption, conversion, listing, airdrop, future token allocation, income, employment or reimbursement is offered or guaranteed.
- The examples illustrate software behavior. They are not an offer to sell an asset, a solicitation to invest, financial advice or a promise to pay for work. Commercial mode simulates accounting. The donation mint is closed. No task queue pays volunteers in this release.
- Only use a computer and GPU you are authorized to operate. You bear your own costs, including power, network, hardware wear and service fees. Stop if your device overheats, becomes unstable or starts unexpected work. Keep thermal and power safeguards enabled.
- Bugs, malicious inputs, service failures, configuration mistakes and outages can cause downtime or data loss. No independent audit is claimed. Use a disposable environment. Keep real funds, production keys and confidential prompts out of this pilot. Never share a seed phrase, private key, device approval code or terminal link.
- The software is provided as is, without warranties, under [Apache 2.0, sections 7–9](../LICENSE). To the extent applicable law permits, the authors, contributors and maintainers disclaim liability for loss or damage arising from use of the experiment, including financial loss, lost data, interruption and equipment costs. Mandatory rights and liabilities that cannot lawfully be excluded remain in effect. These participation notes do not change the open-source license.

## What leaves your device

| Action | Data and control |
| --- | --- |
| Verify Devnet | Public RPC sees your network request, including your IP and public test addresses. No wallet, Hub account or transaction is needed. |
| Approve Hub | The CLI requests an Ekza Space device grant from the Registry. Hub handles sign-in. The local process uses the grant to resolve the account and requests revocation immediately. It never writes the grant to disk. If interrupted, review active connections in Hub. |
| Sign a message | Your wallet sees the local origin, a shortened account reference, public address, notice version, one-time nonce and expiry. The signature is checked locally. No signed message is broadcast or sent to Hub. Wallet providers may process information under their own policies. |
| Save the link | A pseudonymous account reference derived from the account ID, public address, time and notice version are saved in `~/.ekza/compute-devnet/wallet.json` until removed. The reference can be correlated if the account ID is known. The local file grants no rights or payout access. |
| Run a local GPU trial | The local worker can read the sample prompt. The example uses scripted guests, a temporary database and local model or simulated workers. An optional exported report stays at the path you choose. Never publish personal data. |
| Inspect the chain | Existing test addresses, amounts, times and transaction signatures are public. Removing a local link cannot erase public records. |

Use **Remove local link** in the local page, then close the tab and stop the process with Ctrl+C. Disconnect the site in your wallet if desired. Delete exported reports and backups you control separately. No Hub profile is changed by local removal.

## Условия участия

**Это эксперимент. Вы участвуете добровольно, на свой риск и за свой счёт. Реальные средства не нужны.**

- В [Solana Devnet](https://solana.com/docs/references/clusters) используются тестовые активы без денежной стоимости. Сеть может обнулиться. Программа, сведения и балансы могут исчезнуть. Обмен, выкуп, листинг, будущие токены, доход, трудоустройство и компенсация расходов не обещаны.
- Это технический эксперимент сообщества. Предложения инвестировать, финансовой рекомендации и обязательства оплатить работу нет. Коммерческий режим имитирует расчёты. Выпуск наград завершён. Открытой очереди оплачиваемых заданий нет.
- Используйте только оборудование, на работу с которым у вас есть разрешение. Электричество, интернет, износ и сборы оплачиваете вы. Не отключайте защиту от перегрева. Остановите процесс при перегреве, сбоях или неожиданных заданиях.
- Возможны ошибки, вредоносные данные, перерывы в работе и потеря информации. Независимый аудит не заявлен. Не используйте основной кошелёк, приватные данные и рабочие ключи. Никому не передавайте seed-фразу, ключ, код входа и приватную ссылку из терминала.
- По [разделам 7–9 Apache 2.0](../LICENSE) программа предоставляется как есть, без гарантий. В пределах, допускаемых применимым правом, авторы, участники и сопровождающие проекта исключают ответственность за ущерб от эксперимента, в том числе за финансовые потери, простой, потерю данных и расходы на оборудование. Сохраняются права и ответственность, которые по закону исключить нельзя. Эти пояснения не меняют лицензию кода.

### Данные и отключение

Проверка Devnet обращается к публичному RPC, которому видны IP и тестовые адреса. Для неё не нужны авторизация и кошелёк. Записи в публичной сети могут остаться доступны и после удаления локальных данных.

При подключении Hub выдаёт временно используемый доступ Space. Программа проверяет аккаунт, запрашивает отзыв доступа и не сохраняет токен сессии на диске. При прерывании проверьте список подключений Hub. Кошелёк видит подписываемое сообщение с адресом страницы, сокращённым кодом аккаунта, адресом кошелька, версией условий, одноразовым значением и сроком. Подпись проверяется локально. Она не попадает в сеть или Hub. У провайдера кошелька могут быть собственные правила обработки данных.

В `~/.ekza/compute-devnet/wallet.json` остаются хеш идентификатора аккаунта, публичный адрес, дата и версия условий. По известному ID можно установить связь. Файл не даёт прав на начисления. Для удаления нажмите **Удалить локальную связь**, закройте вкладку и нажмите Ctrl+C в терминале. При необходимости отключите страницу в кошельке. Это не удаляет аккаунт Hub. Удалите свои копии и выгруженные отчёты отдельно. Локальный исполнитель видит тестовый запрос. Не отправляйте ему личные сведения.
