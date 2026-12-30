// A neutral left separator, such as PickOrAdd's line-coloured rule beside its fields, is not a stripe; the same box
// with a coloured left border is. A spinner's ring has a coloured border on every side of a circle, and is not one.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { checkConfig } from "../src/config.mjs";
import { buildReport } from "../src/report.mjs";
import { run } from "../src/run.mjs";

const page = (style) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Left border</title>
<meta name="viewport" content="width=device-width, initial-scale=1"></head><body>
<main><div style="${style}">Fields under their chooser</div></main></body></html>`;
const pages = {
  "/neutral": page("border-left:2px solid #d6dee6;padding:16px"),
  "/coloured": page("border-left:2px solid #1f5fc7;padding:16px"),
  "/ring": page("box-sizing:border-box;width:24px;height:24px;border:2px solid #c7d7f1;border-top-color:#1f5fc7;border-radius:50%;overflow:hidden;font-size:0"),
};

test("left-stripe flags a coloured left border, and neither a neutral one nor a spinner's ring", async () => {
  const server = createServer((req, res) => res.writeHead(200, { "content-type": "text/html" }).end(pages[req.url]));
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  try {
    const config = checkConfig({
      app: { baseUrl: `http://127.0.0.1:${server.address().port}` },
      widths: [390], domQuietMs: 20, networkQuietMs: 20,
      screens: [{ name: "neutral", path: "/neutral" }, { name: "coloured", path: "/coloured" }, { name: "ring", path: "/ring" }],
    });
    const { results } = await run(config);
    assert.deepEqual(results.filter((r) => r.error), []);
    const verdict = (screen) => buildReport(config, results).verdicts.find((v) => v.screen === screen && v.rule === "left-stripe").verdict;
    assert.equal(verdict("neutral"), "pass");
    assert.equal(verdict("coloured"), "warn");
    assert.equal(verdict("ring"), "pass");
  } finally {
    server.close();
  }
});
