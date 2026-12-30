// --app-url is refused when the config has app.baseUrl and no app.start, and no endpoint is reached.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { ConfigError } from "../src/config.mjs";
import { run } from "../src/run.mjs";

test("--app-url with app.baseUrl and no app.start is refused and reaches no endpoint", async () => {
  let hits = 0;
  const count = (_req, res) => { hits++; res.end("x"); };
  const [a, b] = [createServer(count), createServer(count)];
  await Promise.all([a, b].map((s) => new Promise((r) => s.listen(0, "127.0.0.1", r))));
  const url = (s) => `http://127.0.0.1:${s.address().port}`;
  const config = { app: { baseUrl: url(a) }, screens: [{ name: "home", path: "/" }] };
  const refusal = await run(config, { appUrl: url(b) }).then(() => null, (e) => e);
  await Promise.all([a, b].map((s) => new Promise((x) => s.close(x))));
  assert.ok(refusal instanceof ConfigError, String(refusal));
  assert.match(refusal.faults.join("\n"), /refused --app-url: the config has no app\.start.*Fix:/);
  assert.equal(hits, 0);
});
