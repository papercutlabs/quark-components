// An ellipsis marks a cut only where a letter shows with it. A fixed table layout gives the column with no width
// what the others leave, which can be nothing; a column that is only cut still shows its first letters.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { checkConfig } from "../src/config.mjs";
import { run } from "../src/run.mjs";

const cell = "overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:left";
const page = (table, others, padding) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Columns</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>table{table-layout:fixed;border-collapse:collapse;width:${table}px}th,td{${cell};padding:${padding}}</style></head><body><main>
<table><colgroup><col><col style="width:${others}px"></colgroup>
<thead><tr><th>Person</th><th>Team</th></tr></thead>
<tbody><tr><td>Alexandra Example</td><td>North</td></tr><tr><td>Benjamin Sample</td><td>South</td></tr></tbody></table>
</main></body></html>`;
const pages = {
  "/padded": page(232, 200, "8px 16px"),
  "/nothing": page(200, 200, "0"),
  "/cut": page(280, 200, "0"),
};

test("text-fit flags an ellipsis column squeezed shut, once, and not one that still shows letters", async () => {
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
    const found = (screen) => results.find((r) => r.screen === screen).found["text-fit"] ?? [];
    for (const screen of ["padded", "nothing"]) {
      assert.equal(found(screen).length, 1, found(screen).join("\n"));
      assert.match(found(screen)[0], /in the Person column is hidden: its box has 0px of room/);
    }
    assert.deepEqual(found("cut"), []);
  } finally {
    server.close();
  }
});
