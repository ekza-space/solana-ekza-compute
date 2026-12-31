// The long-lived account grant is never forwarded to the browser or written to disk.
import { createHash } from "node:crypto";

const project = "ekza-space";
const scope = "space-session";
const api = "https://registry.ekza.io/v1/account";
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function hub(request = fetch, now = Date.now) {
  async function call(path, body, token, method = "POST") {
    const res = await request(api + path, {
      method,
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: { "content-type": "application/json", ...(token && { authorization: "Bearer " + token }) },
      body: body && JSON.stringify(body),
    });
    if (!res.ok) throw Error("Hub unavailable");
    return method === "DELETE" ? null : res.json();
  }
  return {
    async begin() {
      const flow = await call("/device", { projectId: project, scope });
      const expected = new URL("https://hub.ekza.io/account");
      expected.search = new URLSearchParams({ view: "connect", code: flow.userCode });
      const deadline = Math.min(now() + 600000, Date.parse(flow.expiresAt));
      if (
        !/^[A-HJ-NP-Z2-9]{8}$/.test(flow.userCode) ||
        flow.verificationUrl !== expected.href ||
        !/^[a-zA-Z0-9_-]{32,128}$/.test(flow.deviceCode) ||
        !(deadline > now())
      )
        throw Error("Invalid Hub device");
      const interval = Math.max(3000, (Number.isSafeInteger(flow.interval) ? flow.interval : 3) * 1000);
      if (interval > 60000) throw Error("Invalid polling interval");
      let next = now() + interval;
      let used = false;
      return {
        code: flow.userCode,
        url: expected.href,
        interval,
        deadline,
        async poll() {
          if (used || now() >= deadline) throw Error("Expired device");
          if (now() < next) return null;
          next = now() + interval;
          const grant = await call("/device/poll", { deviceCode: flow.deviceCode });
          if (grant.status === "pending") return null;
          used = true;
          if (!/^[a-zA-Z0-9_-]{32,256}$/.test(grant.accessToken)) throw Error("Bad grant");
          try {
            if (
              grant.status !== "approved" ||
              grant.scope !== scope ||
              grant.projectId !== project ||
              !(Date.parse(grant.expiresAt) > now())
            )
              throw Error("Not approved");
            const state = await call("/session", {}, grant.accessToken);
            const user = state.account;
            if (
              state.projectId !== project ||
              !(Date.parse(state.expiresAt) > now()) ||
              !uuid.test(user?.id) ||
              (grant.account?.id != null && grant.account.id !== user.id) ||
              typeof user.username !== "string" ||
              !user.username ||
              /[\p{C}\p{Zl}\p{Zp}]/u.test(user.username) ||
              user.username.length > 128 ||
              now() >= deadline
            )
              throw Error("Unexpected identity");
            const ref = createHash("sha256")
              .update("ekza-compute/devnet/v1/" + user.id.toLowerCase())
              .digest("hex");
            return { ref, name: user.username };
          } finally {
            // Revoke only the grant created for this invocation.
            await call("/session", undefined, grant.accessToken, "DELETE");
          }
        },
      };
    },
  };
}
