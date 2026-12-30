// Ant's tab takes the press on the box around its words, so its size is that box's, also where the bar's "more" button
// stands over the end of the last tab. The same words in a box no taller than they are are still too small there, and
// so is a small close button in a tab.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { checkConfig } from "../src/config.mjs";
import { run } from "../src/run.mjs";

const page = (padding, close = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Tabs</title>
<meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main>
<div role="tablist" style="position:relative;display:inline-flex;gap:32px;font:14px/22px sans-serif">
${["Open", "Archived"].map((name) => `<div class="ant-tabs-tab" style="display:flex;padding:${padding}"><div role="tab" tabindex="0" class="ant-tabs-tab-btn">${name}</div>${close}</div>`).join("")}
${close ? "" : '<button type="button" aria-label="More" style="position:absolute;top:0;bottom:0;right:-24px;width:44px;border:0"></button>'}
</div></main></body></html>`;
const pages = {
  "/tall": page("12px 0"),
  "/short": page("0"),
  "/close": page("12px 0", '<button type="button" aria-label="Close" style="width:12px;height:12px;padding:0;border:0;margin-left:4px"></button>'),
};

test("target-size reads an Ant tab by the box that takes the press", async () => {
  const server = createServer((req, res) => res.writeHead(200, { "content-type": "text/html" }).end(pages[req.url]));
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  try {
    const config = checkConfig({
      app: { baseUrl: `http://127.0.0.1:${server.address().port}` },
      widths: [390], domQuietMs: 20, networkQuietMs: 20,
      screens: Object.keys(pages).map((path) => ({ name: path.slice(1), path })),
    });
    const { results } = await run(config);
    assert.deepEqual(results.filter((r) => r.error), []);
    const found = (screen) => results.find((r) => r.screen === screen).found["target-size"] ?? [];
    assert.deepEqual(found("tall"), []);
    assert.match(found("short").join("\n"), /"Archived" is [\d.]+x22/);
    assert.equal(found("close").length, 2, found("close").join("\n"));
    for (const line of found("close")) assert.match(line, /12x12/);
  } finally {
    server.close();
  }
});
