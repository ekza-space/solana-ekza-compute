import { createServer } from "node:http";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { randomBytes } from "node:crypto";
import { hub } from "./hub.mjs";
import { pairing, localProfile } from "./link.mjs";

export async function serve({
  registry = hub(),
  directory = join(homedir(), ".ekza", "compute-devnet"),
} = {}) {
  const token = randomBytes(32).toString("base64url");
  const files = new Map([
    ["/", ["index.html", "text/html"]],
    ["/style.css", ["style.css", "text/css"]],
    ["/app.js", ["app.js", "text/javascript"]],
  ]);
  let origin, handle;
  const server = createServer({ requestTimeout: 10000, headersTimeout: 8000 }, async (req, res) => {
    const finish = (status, value, type = "application/json") => {
      res.writeHead(status, {
        "content-type": type + "; charset=utf-8",
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
        "x-content-type-options": "nosniff",
        "x-frame-options": "DENY",
        "content-security-policy":
          "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'",
      });
      res.end(value);
    };
    try {
      if (!handle || "http://" + req.headers.host !== origin) return finish(403, "{}");
      const file = files.get(req.url);
      if (req.method === "GET" && file)
        return finish(200, readFileSync(new URL("../ui/" + file[0], import.meta.url)), file[1]);
      if (
        req.method !== "POST" ||
        req.headers.origin !== origin ||
        req.headers["x-ekza-local"] !== token ||
        req.headers["content-type"] !== "application/json" ||
        !/^\/(status|unlink|start|poll|challenge|finish)$/.test(req.url)
      )
        return finish(403, "{}");
      let text = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        text += chunk;
        if (text.length > 2048) return finish(413, "{}");
      }
      finish(200, JSON.stringify(await handle(req.url.slice(1), JSON.parse(text))));
    } catch {
      finish(400, "{}");
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  origin = "http://127.0.0.1:" + server.address().port;
  handle = pairing({ profile: localProfile(directory), registry, origin });
  return {
    url: origin + "/#" + token,
    close: () => {
      server.close();
      server.closeAllConnections();
    },
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const app = await serve();
  console.log("Open this private URL in a desktop browser on this computer. Do not share it.\n" + app.url);
  console.log("Ctrl+C stops the local service. It stops automatically in 15 minutes.");
  setTimeout(app.close, 900000).unref();
}
