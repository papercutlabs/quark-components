// builder-words, title-size, focus-ring and link-style: for each, a small page the rule must flag and one it must not.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { checkConfig } from "../src/config.mjs";
import { buildReport } from "../src/report.mjs";
import { run } from "../src/run.mjs";

const page = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Team</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body { font-size: 14px } .value, input { font-size: 16px } button { outline: none }
.ringed { outline: 2px solid #1f5fc7 }</style></head><body><main>
<p>Everyone in the team, listed by the day they joined, with the person each one reports to.</p>${body}</main></body></html>`;

// A select as Ant draws it: the chosen value is a text of its own beside the input.
const select = `<div class="ant-select"><div class="value">Alpha</div><input aria-label="Team" role="combobox"></div>`;
// A ring drawn by a class that is added after the focus event, as a UI framework does.
const lateClass = (name) => `<button>Open</button><script>{const b = document.querySelector("button");
b.addEventListener("focus", () => queueMicrotask(() => b.classList.add("${name}")));
b.addEventListener("blur", () => queueMicrotask(() => b.classList.remove("${name}")));}</script>`;

const pages = {
  "/placeholder": page(`<h2>foo</h2>`),
  "/surname": page(`<h2>Foo Mei Ling</h2>`),
  "/large-text": page(`<div class="value">Alpha</div>`),
  "/field-value": page(select),
  "/no-ring": page(lateClass("plain")),
  "/late-ring": page(lateClass("ringed")),
  "/bare-link": page(`<p>Reports to <a href="#lead" style="text-decoration: none">Alpha</a></p>`),
  "/drawn-link": page(`<svg width="200" height="60" role="img" aria-label="Who reports to whom"><a href="#lead"><text x="10" y="30">Alpha</text></a></svg>`),
};

const cases = [
  ["builder-words", "placeholder", "surname", "warn"],
  ["title-size", "large-text", "field-value", "warn"],
  ["focus-ring", "no-ring", "late-ring", "warn"],
  ["link-style", "bare-link", "drawn-link", "fail"],
];

test("builder-words, title-size, focus-ring and link-style flag the fault and not its look-alike", async () => {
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
    const report = buildReport(config, results);
    const verdict = (screen, rule) => report.verdicts.find((v) => v.screen === screen && v.rule === rule).verdict;
    for (const [rule, flagged, passed, found] of cases) {
      assert.equal(verdict(flagged, rule), found, `${rule} on ${flagged}`);
      assert.equal(verdict(passed, rule), "pass", `${rule} on ${passed}`);
    }
  } finally {
    server.close();
  }
});
