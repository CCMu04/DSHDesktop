/** Host contract test for dsh-desktop-context-menu. */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import http from "node:http";
import { apply } from "../plugins/dsh-desktop-context-menu/lib/index.js";

const home = mkdtempSync(join(tmpdir(), "dsh-context-menu-"));
process.env.DSH_HOME = home;
const routes = [];
const ctx = {
  effect(fn) {
    return fn();
  },
  webServer: {
    register(route) {
      routes.push(route);
      return () => routes.splice(routes.indexOf(route), 1);
    },
  },
};
apply(ctx, {});
if (routes.length !== 1)
  throw new Error(`expected one route, got ${routes.length}`);
if (routes[0].path !== "/api/desktop-context-menu/config") {
  throw new Error(`unexpected route: ${routes[0].path}`);
}

const server = http.createServer((req, res) => routes[0].handler(req, res));
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const request = async (method, body) => {
  const response = await fetch(base + "/api/desktop-context-menu/config", {
    method,
    headers:
      body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    status: response.status,
    body: method === "HEAD" ? null : await response.json(),
  };
};

let result = await request("GET");
if (result.status !== 200 || result.body.enabled !== true) {
  throw new Error(`default config wrong: ${JSON.stringify(result)}`);
}
result = await request("HEAD");
if (result.status !== 200) throw new Error(`HEAD failed: ${result.status}`);
result = await request("POST", { enabled: false });
if (result.status !== 200 || result.body.config.enabled !== false) {
  throw new Error(`POST failed: ${JSON.stringify(result)}`);
}
const saved = JSON.parse(
  readFileSync(join(home, "desktop-context-menu.json"), "utf8"),
);
if (saved.enabled !== false)
  throw new Error(`saved config wrong: ${JSON.stringify(saved)}`);
result = await request("POST", { enabled: "no" });
if (result.status !== 400)
  throw new Error(`invalid config should be 400, got ${result.status}`);
result = await request("PUT");
if (result.status !== 405)
  throw new Error(`PUT should be 405, got ${result.status}`);

server.close();
await once(server, "close");
rmSync(home, { recursive: true, force: true });
console.log("context-menu host test: all assertions passed");
