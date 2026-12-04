// Login steps and screen actions. Each step names one kind:
// { "goto": "/path" }
// { "fill": <target>, "value": "text" }
// { "click": <target> }
// { "type": "XE 2103" } (typed into the focused element)
// { "press": "Enter", "on": <target> } (no "on": the focused element)
// { "check": <target> }
// { "select": <target>, "option": "label" }
// { "waitFor": <target>, "state": "visible" } (or "hidden", "attached", "detached")
// { "request": { "method": "POST", "path": "/api/x", "json": { } } } (shares the page's cookies)
// { "exec": "shell command", "as": "name", "differentFrom": "${name}", "retryMs": 10000 }
// A target is { "role": "button", "name": "Send code" }, { "label": "Mobile number" }, { "text": "Saved" },
// { "placeholder": "Search" }, { "testId": "x" }, { "css": ".x" }, optionally with "exact": true and
// "nth": 0; a name or text written "/like this/i" is a regular expression. A list of targets means the
// first one present. Any step may say "optional": true, so its failure is not the screen's.
// "${name}" in any string is a value an exec step saved; "${env.NAME}" is an environment variable.
import { execSync } from "node:child_process";

// Paths start with "/" and are read from the app's base address, which may itself have a path.

const toPattern = (v) => {
  const m = typeof v === "string" && /^\/(.*)\/([a-z]*)$/s.exec(v);
  return m ? new RegExp(m[1], m[2]) : v;
};

export function substitute(value, vars) {
  if (typeof value === "string") return value.replace(/\$\{(env\.)?([A-Za-z0-9_]+)\}/g, (all, env, name) => (env ? process.env[name] ?? "" : vars[name] ?? all));
  if (Array.isArray(value)) return value.map((v) => substitute(v, vars));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, substitute(v, vars)]));
  return value;
}

function locate(page, target) {
  const opt = target.exact ? { exact: true } : {};
  let l;
  if (target.role) l = page.getByRole(target.role, { ...(target.name !== undefined ? { name: toPattern(target.name) } : {}), ...opt });
  else if (target.label) l = page.getByLabel(toPattern(target.label), opt);
  else if (target.text) l = page.getByText(toPattern(target.text), opt);
  else if (target.placeholder) l = page.getByPlaceholder(toPattern(target.placeholder), opt);
  else if (target.testId) l = page.getByTestId(target.testId);
  else if (target.css) l = page.locator(target.css);
  else throw new Error(`a target needs role, label, text, placeholder, testId or css: ${JSON.stringify(target)}`);
  return target.nth !== undefined ? l.nth(target.nth) : l.first();
}

async function resolveTarget(page, target) {
  const list = Array.isArray(target) ? target : [target];
  for (const t of list) {
    const l = locate(page, t);
    if (list.length === 1 || (await l.count())) return l;
  }
  throw new Error(`none of the targets is on the page: ${JSON.stringify(target)}`);
}

/** Runs one step. `ready` is awaited after any step that changes the page. */
export async function runStep(page, base, raw, vars, ready) {
  const step = substitute(raw, vars);
  const timeout = step.timeoutMs ?? 15000;
  try {
    if (step.goto !== undefined) {
      await page.goto(new URL(step.goto.replace(/^\//, ""), base).href, { waitUntil: "domcontentloaded", timeout: 60000 });
      await ready();
    } else if (step.fill !== undefined) {
      await (await resolveTarget(page, step.fill)).fill(String(step.value ?? ""), { timeout });
    } else if (step.click !== undefined) {
      await (await resolveTarget(page, step.click)).click({ timeout });
      await ready();
    } else if (step.type !== undefined) {
      await page.keyboard.type(String(step.type));
      await ready();
    } else if (step.press !== undefined) {
      if (step.on) await (await resolveTarget(page, step.on)).press(step.press, { timeout });
      else await page.keyboard.press(step.press);
      await ready();
    } else if (step.check !== undefined) {
      await (await resolveTarget(page, step.check)).check({ timeout });
      await ready();
    } else if (step.select !== undefined) {
      await (await resolveTarget(page, step.select)).selectOption({ label: step.option }, { timeout });
      await ready();
    } else if (step.waitFor !== undefined) {
      await (await resolveTarget(page, step.waitFor)).waitFor({ state: step.state ?? "visible", timeout });
      await ready();
    } else if (step.request !== undefined) {
      const r = step.request;
      const res = await page.context().request.fetch(new URL(r.path.replace(/^\//, ""), base).href, { method: r.method ?? "GET", ...(r.json !== undefined ? { data: r.json } : {}), headers: r.headers });
      if (!res.ok()) throw new Error(`${r.method ?? "GET"} ${r.path} answered ${res.status()}`);
    } else if (step.exec !== undefined) {
      const until = Date.now() + (step.retryMs ?? 0);
      for (;;) {
        const out = execSync(step.exec, { encoding: "utf8", shell: "/bin/sh", stdio: ["ignore", "pipe", "pipe"] }).trim();
        if (out && (step.differentFrom === undefined || out !== step.differentFrom)) {
          if (step.as) vars[step.as] = out;
          break;
        }
        if (Date.now() >= until) {
          throw new Error(`exec gave ${out ? "the same output as before" : "no output"}: ${step.exec}`);
        }
        await new Promise((r) => setTimeout(r, 100)); // polling a condition, not a fixed wait
      }
    }
  } catch (e) {
    if (step.optional) return;
    throw e;
  }
}
