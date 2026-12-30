// A neutral left separator, such as PickOrAdd's line-coloured rule beside its fields, is not a stripe; the same box
// with a coloured left border is.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { checkConfig } from "../src/config.mjs";
import { buildReport } from "../src/report.mjs";
import { run } from "../src/run.mjs";

const page = (colour) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Left border</title>
<meta name="viewport" content="width=device-width, initial-scale=1"></head><body>
<main><div style="border-left:2px solid ${colour};padding:16px">Fields under their chooser</div></main></body></html>`;
const pages = { "/neutral": page("#d6dee6"), "/coloured": page("#1f5fc7") };

test("left-stripe flags a coloured left border and not a neutral one", async () => {
  const server = createServer((req, res) => res.writeHead(200, { "content-type": "text/html" }).end(pages[req.url]));
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  try {
    const config = checkConfig({
      app: { baseUrl: `http://127.0.0.1:${server.address().port}` },
      widths: [390], domQuietMs: 20, networkQuietMs: 20,
      screens: [{ name: "neutral", path: "/neutral" }, { name: "coloured", path: "/coloured" }],
    });
    const { results } = await run(config);
    assert.deepEqual(results.filter((r) => r.error), []);
    const verdict = (screen) => buildReport(config, results).verdicts.find((v) => v.screen === screen && v.rule === "left-stripe").verdict;
    assert.equal(verdict("neutral"), "pass");
    assert.equal(verdict("coloured"), "warn");
  } finally {
    server.close();
  }
});
