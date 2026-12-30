// domQuietMs and networkQuietMs: a config that sets both makes readiness use them. The page changes once,
// 150 ms after it loads: with the default 300 ms of quiet, readiness waits past that change; with 20 ms it is ready
// before the change, and the network wait ends after 20 ms of quiet instead of 500.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";
import { checkConfig } from "../src/config.mjs";
import { trackNetwork, waitReady } from "../src/ready.mjs";

let browser;
before(async () => {
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, headless: true } : { channel: "chrome", headless: true });
});
after(() => browser?.close());

test("a config that sets domQuietMs and networkQuietMs makes readiness use them", async () => {
  const config = checkConfig({ app: { baseUrl: "http://127.0.0.1:1" }, widths: [390], domQuietMs: 20, networkQuietMs: 20, screens: [{ name: "a", path: "/" }] });
  assert.equal(config.domQuietMs, 20);
  assert.equal(config.networkQuietMs, 20);
  {
    const page = await browser.newPage();
    const net = trackNetwork(page);
    await page.setContent('<main id="m">x</main><script>setTimeout(() => (m.textContent = "y"), 150)</script>');
    const timing = {};
    const started = performance.now();
    const notes = await waitReady(page, net, 5000, timing, config);
    assert.deepEqual(notes, []);
    assert.ok(timing.pageQuiet < 150, `the DOM wait took ${timing.pageQuiet} ms, so it did not use domQuietMs: 20`);
    assert.ok(timing.network < 300, `the network wait took ${timing.network} ms, so it did not use networkQuietMs: 20`);
    assert.ok(performance.now() - started < 500);
  }
});
