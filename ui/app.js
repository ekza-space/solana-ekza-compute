const $ = (id) => document.getElementById(id);
let ru = navigator.language.startsWith("ru");
const t = (en, local) => (ru ? local : en);
const token = location.hash.slice(1) || sessionStorage.getItem("launch");
if (token) sessionStorage.setItem("launch", token);
history.replaceState(null, "", "/");
let step = "initial",
  profile,
  timer;
function show(next) {
  step = next;
  document.documentElement.lang = ru ? "ru" : "en";
  for (const el of document.querySelectorAll("[data-en]")) el.textContent = t(el.dataset.en, el.dataset.ru);
  $("lang").textContent = ru ? "EN" : "RU";
  for (const el of document.querySelectorAll("section")) el.hidden = el.id !== step;
  const [title, lead] = {
    initial: [
      t("Link a test wallet", "Привязать тестовый кошелёк"),
      t(
        "Connect your Ekza account, then sign a message in Phantom. Only this computer will remember the link.",
        "Подтвердите аккаунт Ekza и подпишите сообщение в Phantom. Связь сохранится только на этом компьютере."
      ),
    ],
    pending: [
      t("Check the code", "Сверьте код"),
      t(
        "Approve only if Hub shows this code. Return here after signing in. The temporary Space session will be revoked.",
        "Подтверждайте вход только при совпадении кода в Hub. Затем вернитесь сюда. Временная сессия Space будет отозвана."
      ),
    ],
    wallet: [
      t("Confirm your address", "Подтвердите адрес"),
      t(
        "Check the account reference and the local origin in the message. Signing gives no access to tokens or your GPU.",
        "Сверьте код аккаунта и адрес локальной страницы в сообщении. Подпись не даёт доступа к токенам или видеокарте."
      ),
    ],
    linked: [
      t("Linked locally", "Связь сохранена"),
      t(
        "This address is saved on this computer only. Linking does not enroll your GPU or change any payout destination.",
        "Адрес сохранён только на этом компьютере. Привязка не включает видеокарту в пул и не меняет адрес для начислений."
      ),
    ],
  }[step];
  $("title").textContent = title;
  $("lead").textContent = lead;
}
async function call(op, body = {}) {
  const res = await fetch("/" + op, {
    method: "POST",
    headers: { "content-type": "application/json", "x-ekza-local": token },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw Error();
  return res.json();
}
function reset() {
  clearTimeout(timer);
  $("consent").checked = false;
  $("start").disabled = true;
  $("person").textContent = $("code").textContent = $("address").textContent = "";
  $("approve").removeAttribute("href");
  show("initial");
}
const fail = () => {
  reset();
  $("feedback").textContent = t(
    "Could not complete the request. Reopen the private terminal link. Check Hub connections if you already approved.",
    "Не удалось завершить запрос. Откройте ссылку из терминала заново. Если уже подтвердили вход, проверьте подключения в Hub."
  );
};
function display(result) {
  profile = result.profile;
  $("feedback").textContent = "";
  if (!profile) return reset();
  $("address").textContent = profile.accountRef.slice(0, 12) + " → " + profile.wallet;
  show("linked");
}
$("lang").onclick = () => {
  ru = !ru;
  show(step);
};
$("consent").onchange = () => {
  $("start").disabled = !$("consent").checked;
};
$("start").onclick = async () => {
  if (!$("consent").checked) return;
  $("feedback").textContent = "";
  $("start").disabled = $("consent").disabled = true;
  try {
    const grant = await call("start", { accept: "compute-devnet-1" });
    $("code").textContent = grant.code;
    $("approve").href = grant.url;
    show("pending");
    async function poll() {
      try {
        const who = await call("poll");
        if (who.pending) {
          timer = setTimeout(poll, grant.interval);
          return;
        }
        $("person").textContent = who.name + " · " + who.ref;
        show("wallet");
      } catch {
        fail();
      }
    }
    timer = setTimeout(poll, grant.interval);
  } catch {
    fail();
  } finally {
    $("consent").disabled = false;
  }
};
$("sign").onclick = async () => {
  const provider = window.phantom?.solana;
  if (!provider?.isPhantom) {
    $("feedback").textContent = t(
      "Open the terminal link in a browser with the Phantom extension.",
      "Откройте ссылку из терминала в браузере с расширением Phantom."
    );
    return;
  }
  $("sign").disabled = true;
  $("feedback").textContent = "";
  let stage = "wallet";
  try {
    const wallet = (await provider.connect()).publicKey.toString();
    stage = "request";
    const { text } = await call("challenge", { wallet });
    stage = "wallet";
    const proof = await provider.signMessage(new TextEncoder().encode(text), "utf8");
    if (
      wallet !== provider.publicKey?.toString() ||
      (proof.publicKey && wallet !== proof.publicKey.toString())
    )
      throw Error();
    stage = "request";
    display(await call("finish", { wallet, signature: btoa(String.fromCharCode(...proof.signature)) }));
  } catch {
    if (stage === "wallet")
      $("feedback").textContent = t(
        "Wallet cancelled or changed. Try again when ready.",
        "Запрос отменён или кошелёк изменился. Можно повторить."
      );
    else fail();
  } finally {
    $("sign").disabled = false;
  }
};
$("unlink").onclick = async () => {
  if (!confirm(t("Remove this computer’s saved link?", "Удалить связь с этого компьютера?"))) return;
  try {
    display(await call("unlink", { wallet: profile.wallet, confirm: true }));
  } catch {
    fail();
  }
};
call("status").then(display).catch(fail);
