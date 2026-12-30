// An angle quotation mark alone in a control with no words is a typed arrow, even beside a count; the same mark quoting words is not.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { checkConfig } from "../src/config.mjs";
import { buildReport } from "../src/report.mjs";
import { run } from "../src/run.mjs";

const page = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Angle marks</title>
<meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main>${body}</main></body></html>`;
const pages = {
  "/arrow-button": page('<button type="button" aria-label="Next">›</button>'),
  "/arrow-link": page('<a href="#p2" aria-label="Last page"><span> » </span></a>'),
  "/arrow-beside-count": page('<div role="button" tabindex="0" aria-label="Unread chats"><span>›</span><span>3</span></div>'),
  "/quoted": page("<p>The sign says « Ouvert ».</p><button type=\"button\">Search ‹Open›</button>"),
};

test("symbol-icons flags an angle mark standing alone in a control and not one that quotes words", async () => {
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
    const verdict = (screen) => buildReport(config, results).verdicts.find((v) => v.screen === screen && v.rule === "symbol-icons").verdict;
    assert.equal(verdict("arrow-button"), "fail");
    assert.equal(verdict("arrow-link"), "fail");
    assert.equal(verdict("arrow-beside-count"), "fail");
    assert.equal(verdict("quoted"), "pass");
  } finally {
    server.close();
  }
});
