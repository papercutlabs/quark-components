// One run: reach the app, log in, visit every screen at every width, measure, and return raw results.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";
import { ConfigError, unknownScreenFaults } from "./config.mjs";
import { measure } from "./measure.mjs";
import { trackNetwork, waitReady } from "./ready.mjs";
import { shardScreens } from "./shard.mjs";
import { runStep } from "./steps.mjs";

const AXE_SOURCE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
// A story is a component on its own, not a page, so axe's page-level rules (landmarks, a level-one heading) do not apply to it.
const STORY_OFF = ["region", "landmark-one-main", "page-has-heading-one", "bypass"];

/** axe's violations on the open page, one finding each: "id (impact): what it checks, N elements, such as selector". */
async function axeFindings(page, story) {
  await page.evaluate(AXE_SOURCE);
  const violations = await page.evaluate(
    async (off) => (await window.axe.run(document, { rules: Object.fromEntries(off.map((id) => [id, { enabled: false }])) })).violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, sample: v.nodes[0].target.join(" ").slice(0, 80) })),
    story ? STORY_OFF : [],
  );
  return violations.map((v) => `${v.id} (${v.impact}): ${v.help}; ${v.n} element${v.n === 1 ? "" : "s"}, such as ${v.sample}`);
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".woff": "font/woff" };

function serveDir(root) {
  const server = createServer((req, res) => {
    const rel = decodeURIComponent((req.url ?? "/").split("?")[0]);
    let path = join(root, rel);
    if (existsSync(path) && statSync(path).isDirectory()) path = join(path, "index.html");
    if (!path.startsWith(root) || !existsSync(path)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ base: `http://127.0.0.1:${server.address().port}`, stop: async () => server.close() })));
}

async function startCommand(start, log, appUrl) {
  const url0 = appUrl ?? start.url;
  const child = spawn(start.command, { cwd: start.cwd, env: { ...process.env, ...(start.env ?? {}), ...(appUrl ? { QUARK_CHECK_URL: appUrl } : {}) }, shell: true, detached: true, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  child.stdout.on("data", (d) => (output = (output + d).slice(-4000)));
  child.stderr.on("data", (d) => (output = (output + d).slice(-4000)));
  const stop = async () => {
    if (child.exitCode !== null) return;
    try { process.kill(-child.pid, "SIGTERM"); } catch {}
    await new Promise((r) => { child.once("exit", r); setTimeout(r, 5000); });
    try { process.kill(-child.pid, "SIGKILL"); } catch {}
  };
  const url = new URL(start.readyPath ?? "/", url0).href;
  const deadline = Date.now() + (start.timeoutMs ?? 120000);
  for (;;) {
    if (child.exitCode !== null) throw new Error(`the app's start command exited (${child.exitCode}) before ${url} answered. Its last output:\n${output}`);
    const ok = await fetch(url).then((r) => r.status < 500, () => false);
    if (ok) break;
    if (Date.now() > deadline) { await stop(); throw new Error(`${url} did not answer within ${start.timeoutMs ?? 120000} ms of starting the app. Its last output:\n${output}`); }
    await new Promise((r) => setTimeout(r, 250)); // polling a condition, not a fixed wait
  }
  log(`started the app: ${start.command}`);
  return { base: url0, stop };
}

/** The app's base URL and a stop function. */
async function reachApp(app, log, appUrl) {
  if (appUrl && !app.start) throw new ConfigError([`quark-check refused --app-url: the config has no app.start, and --app-url replaces the URL of the server app.start starts (app.baseUrl is not replaced). Fix: drop --app-url to use app.baseUrl, or replace app.baseUrl with app.start`]);
  if (app.baseUrl) return { base: app.baseUrl, stop: async () => {} };
  if (app.start) return startCommand(app.start, log, appUrl);
  if (app.storybook.url) return { base: app.storybook.url, stop: async () => {} };
  if (!existsSync(join(app.storybook.dir, "index.json"))) throw new Error(`${app.storybook.dir} has no index.json; build Storybook first`);
  return serveDir(app.storybook.dir);
}

/**
 * Screens from a built Storybook's index: every story. A story tagged "wrong" is one of Quark's wrong
 * examples, meant to fail; that tag is Quark's own convention, not a setting.
 */
async function storyScreens(base) {
  const index = await fetch(new URL("index.json", base)).then((r) => r.json());
  return Object.values(index.entries)
    .filter((e) => e.type === "story")
    .map((e) => ({
      name: e.id,
      path: `/iframe.html?id=${e.id}&viewMode=story`,
      title: `${e.title} / ${e.name}`,
      expectFail: (e.tags ?? []).includes("wrong"),
      story: true,
      actions: [{ waitFor: { css: "#storybook-root > *" }, state: "attached" }],
    }));
}

/** A declared step's short name for the timings: its kind and target, such as "click: Save". */
function stepName(step) {
  const kind = ["goto", "fill", "click", "type", "press", "check", "select", "waitFor", "request", "exec"].find((k) => step[k] !== undefined) ?? "step";
  const target = step[kind];
  // A target's name, text or label says which control it is ("click: Save"); else its first word-valued key.
  const text = typeof target === "string" ? target : target && typeof target === "object" ? (["name", "text", "label"].map((k) => target[k]).find((v) => typeof v === "string") ?? Object.values(target).find((v) => typeof v === "string") ?? "") : "";
  return `${kind}${text ? `: ${String(text).slice(0, 40)}` : ""}`;
}

/** Milliseconds to one decimal, at every depth. */
function roundTimings(v) {
  if (typeof v === "number") return Math.round(v * 10) / 10;
  if (Array.isArray(v)) return v.map(roundTimings);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, roundTimings(x)]));
  return v;
}

/**
 * dead-click: starts watching the page before a scripted click; the returned function, called after the click and its
 * readiness wait, gives a finding when the click changed nothing. A change is any change to the DOM (a new overlay
 * included), a new address or document, a request, focus moving (other than to what was clicked), the selection
 * changing, a download or a copy to the clipboard. A click on a control already selected, checked, pressed, current or active is not judged: clicking it
 * again rightly does nothing.
 */
async function watchClick(page, net, step) {
  const sent = net.sent();
  const url = page.url();
  let download = false;
  const onDownload = () => (download = true);
  page.on("download", onDownload);
  await page.evaluate(() => {
    const w = (window.__quarkClick = { changed: false, copied: false, target: null, focus: document.activeElement, sel: String(getSelection() ?? "") });
    w.obs = new MutationObserver(() => (w.changed = true));
    w.obs.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
    document.addEventListener("copy", () => (w.copied = true), { once: true, capture: true });
    document.addEventListener("pointerdown", (e) => (w.target = e.target), { once: true, capture: true });
    const cb = navigator.clipboard;
    if (cb?.writeText) { const write = cb.writeText.bind(cb); cb.writeText = (t) => ((w.copied = true), write(t)); }
  });
  return async () => {
    page.off("download", onDownload);
    if (download || page.url() !== url || net.sent() > sent) return null;
    const seen = await page.evaluate(() => {
      const w = window.__quarkClick;
      if (!w) return { changed: true }; // a new document
      w.obs.disconnect();
      delete window.__quarkClick;
      const t = w.target;
      const on = !!t?.closest?.("[aria-selected=true], [aria-checked=true], [aria-pressed=true], [aria-current]:not([aria-current=false]), [class*=-selected], [class*=-checked], [class*=-active]");
      const name = t ? `${t.tagName.toLowerCase()}${(t.getAttribute("aria-label") || t.textContent || "").trim() ? ` "${(t.getAttribute("aria-label") || t.textContent).trim().replace(/\s+/g, " ").slice(0, 40)}"` : ""}` : "";
      // Focus moving to what was clicked is the click itself, not its effect.
      const f = document.activeElement;
      const moved = f !== w.focus && !(t && f && f !== document.body && (f.contains(t) || t.contains(f)));
      return { changed: w.changed || w.copied || moved || String(getSelection() ?? "") !== w.sel || on, name };
    }).catch(() => ({ changed: true }));
    if (seen.changed) return null;
    return `the click on ${seen.name || stepName(step)} (${stepName(step)}) changed nothing: no page change, no request, no new address, no focus or selection. Fix: make it open what it stands for, or remove the control`;
  };
}

const OUTLINE = "[data-quark-check] { outline: 3px solid #d0021b !important; outline-offset: 1px !important; }";

/**
 * With shard ({ index, count }), only that shard's screens are visited; screens is still the whole list
 * the shards split, so a merge can prove every screen was measured once.
 * An optional caller-owned browser shares startup only; each render still gets its own isolated context.
 * A caller with an explicit readiness contract can supply readiness(page, network, timeoutMs, timing, config).
 * The caller closes that browser. Without it, run launches and closes its own browser as before.
 * @returns {Promise<{ results: Array<{ screen, title, width, phone, expectFail, found?, error?, notes, shot?, timings }>, screens: string[] }>}
 */
export async function run(config, { only, shard, appUrl, screenshots, log = () => {}, browser: suppliedBrowser, readiness = waitReady } = {}) {
  const runStart = performance.now();
  const app = await reachApp(config.app, log, appUrl);
  const browser = suppliedBrowser ?? await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, headless: true } : { channel: "chrome", headless: true });
  const results = [];
  let names = [];
  try {
    const base = app.base.endsWith("/") ? app.base : app.base + "/";
    let screens = config.app.storybook ? (await storyScreens(base)).concat(config.screens) : config.screens;
    if (config.app.storybook) {
      const faults = unknownScreenFaults(config.exceptions, screens.map((s) => s.name));
      if (faults.length) throw new ConfigError(faults);
    }
    if (only) screens = screens.filter((s) => only.test(s.name));
    names = screens.map((s) => s.name);
    if (shard) screens = shardScreens(screens, shard);
    const vars = {};
    const states = {};
    const contextFor = (width, extra = {}) => {
      const phone = width < config.phoneBelow;
      // A phone width is a touch phone; a width listed in touchWidths is a wide touch screen. In Chrome, hasTouch alone
      // makes (pointer: coarse) and (hover: none) match, so no media feature is emulated separately.
      const touch = phone || config.touchWidths.includes(width);
      return browser.newContext({ viewport: { width, height: phone ? config.height.phone : config.height.desktop }, ...(phone ? { isMobile: true } : {}), ...(touch ? { hasTouch: true } : {}), ...extra });
    };
    for (const [name, login] of Object.entries(config.logins)) {
      if (!screens.some((s) => s.login === name)) continue;
      const ctx = await contextFor(Math.max(...config.widths));
      const page = await ctx.newPage();
      const net = trackNetwork(page);
      try {
        for (const step of login.steps) await runStep(page, base, step, vars, () => readiness(page, net, config.readyTimeoutMs, undefined, config));
        states[name] = await ctx.storageState();
        log(`logged in: ${name}`);
      } catch (e) {
        states[name] = { error: `login "${name}" failed: ${e.message.split("\n")[0]}` };
      }
      await ctx.close();
    }
    if (screenshots) mkdirSync(screenshots, { recursive: true });
    for (const s of screens) {
      for (const width of s.widths ?? config.widths) {
        const phone = width < config.phoneBelow;
        const r = { screen: s.name, ...(s.title ? { title: s.title } : {}), width, phone, expectFail: !!s.expectFail, notes: [] };
        results.push(r);
        const state = s.login ? states[s.login] : undefined;
        if (state?.error) { r.error = state.error; continue; }
        const ctx = await contextFor(width, state ? { storageState: state } : {});
        const page = await ctx.newPage();
        const net = trackNetwork(page);
        const pageErrors = [];
        page.on("pageerror", (e) => pageErrors.push(e.message.split("\n")[0]));
        // The render's phase times (ms), taken around the calls it makes anyway: timing adds no wait. ready holds the
        // readiness phases summed over every wait (after navigating and after each step); a step's time (ms) includes its
        // own wait (wait).
        const started = performance.now();
        const timings = { ready: {}, steps: [] };
        let waited = 0;
        const ready = async () => {
          const t = performance.now();
          r.notes.push(...(await readiness(page, net, config.readyTimeoutMs, timings.ready, config)));
          waited += performance.now() - t;
        };
        // A phase that throws keeps its time, under failed, so no time goes uncounted.
        const phase = async (name, fn) => {
          const t = performance.now();
          const waitedBefore = waited;
          try {
            await fn();
          } catch (e) {
            // Without the readiness waits inside it, which ready already holds.
            timings.failed = { phase: name, ms: performance.now() - t - (waited - waitedBefore) };
            throw e;
          }
          return performance.now() - t;
        };
        // A story's one step waits for Storybook to draw it. Four of Quark's CI runs, from 17 Nov to 4 Dec 2026, failed on a
        // story that never drew in 15 s, a different story each time, that drew at its other width: the page loaded, no
        // request was pending, no script error was raised and the page never changed. Such a story is loaded once more, and
        // the note says so and names any request that failed, the likeliest cause, so the next one is on record .
        const drawStory = async (a) => {
          try {
            await runStep(page, base, a, vars, ready);
          } catch (e) {
            if (await page.locator(".sb-show-errordisplay").count()) throw e;
            const failed = net.failed();
            r.notes.push(`the story did not draw within 15 s and was loaded once more; ${failed.length ? `failed requests: ${failed.slice(0, 3).join(", ")}` : "no request failed"}`);
            await page.reload({ waitUntil: "domcontentloaded", timeout: 60000 });
            await ready();
            await page.evaluate(() => { window.__quarkCheckDoc = true; });
            await runStep(page, base, a, vars, ready);
          }
        };
        // focus-kept judges a screen whose last key press is not followed by a mouse step.
        const lastPress = (s.actions ?? []).map((a) => a.press !== undefined).lastIndexOf(true);
        const focusPressed = lastPress >= 0 && !(s.actions ?? []).slice(lastPress + 1).some((a) => a.click !== undefined || a.check !== undefined || a.select !== undefined);
        try {
          const navigate = await phase("navigate", () => runStep(page, base, { goto: s.path }, vars, ready));
          timings.navigate = navigate - waited;
          // A new document does not have this, which is how focus-kept tells a page load from a screen change.
          await page.evaluate(() => { window.__quarkCheckDoc = true; });
          // dead-click's time is its two reads around each click, not the click.
          const deadClicks = [];
          let deadMs = 0;
          for (const a of s.actions ?? []) {
            const before = waited;
            let t = performance.now();
            const watch = a.click !== undefined && !a.optional && config.levels["dead-click"] ? await watchClick(page, net, a) : null;
            deadMs += performance.now() - t;
            const ms = await phase(stepName(a), () => (s.story ? drawStory(a) : runStep(page, base, a, vars, ready)));
            timings.steps.push({ step: stepName(a), ms, wait: waited - before });
            t = performance.now();
            const dead = watch && (await watch());
            deadMs += performance.now() - t;
            if (dead) deadClicks.push(dead);
          }
          if (config.app.storybook && (await page.locator(".sb-show-errordisplay").count())) throw new Error("Storybook shows an error for this story");
          // axe reads the page as it is drawn, so it runs before measure: focus-ring focuses every control, and Ant
          // opens a tooltip on a sort header that axe would then report as content outside a landmark.
          let axeFound = [];
          let axeMs;
          if (config.levels.axe) {
            axeMs = await phase("axe", async () => {
              try { axeFound = await axeFindings(page, s.story); } catch (e) { r.notes.push(`axe could not run: ${e.message.split("\n")[0]}`); }
            });
          }
          let measured;
          timings.measure = await phase("measure", async () => {
            // After a click Chrome draws no keyboard ring on what a script focuses, until a key is pressed.
            if (config.levels["focus-ring"]) await page.keyboard.press("Shift");
            measured = await page.evaluate(measure, {
              rules: Object.keys(config.levels),
              phone,
              scale: config.spacingScale,
              linkColor: config.linkColor,
              helperSelectors: config.helperSelectors,
              focusPressed,
              builderWords: config.builderWords ?? [],
              story: !!s.story,
              fontFamilies: config.fontFamilies ?? [],
            });
          });
          r.found = measured.found;
          r.facts = measured.facts;
          if (deadClicks.length) r.found["dead-click"] = deadClicks;
          timings.rules = measured.ruleMs;
          if (config.levels["dead-click"]) timings.rules["dead-click"] = deadMs;
          if (axeMs !== undefined) timings.rules.axe = axeMs;
          if (axeFound.length) r.found.axe = axeFound;
          if (screenshots) {
            timings.screenshot = await phase("screenshot", async () => {
              await page.addStyleTag({ content: OUTLINE });
              r.shot = join(screenshots, `${s.name.replace(/[^\w.-]+/g, "_")}@${width}.png`);
              await page.screenshot({ path: r.shot, fullPage: true });
            });
          }
        } catch (e) {
          r.error = e.message.split("\n")[0];
        }
        timings.total = performance.now() - started;
        r.timings = roundTimings(timings);
        r.notes = [...new Set(r.notes)];
        if (pageErrors.length) r.notes.push(...pageErrors.map((m) => `page error: ${m}`));
        await ctx.close();
        log(`${r.error ? "error" : "measured"} ${s.name} @ ${width}${r.error ? `: ${r.error}` : ""}`);
      }
    }
  } finally {
    if (!suppliedBrowser) await browser.close();
    await app.stop();
  }
  return { results, screens: names, wallMs: Math.round(performance.now() - runStart) };
}
