// Reads and checks quark.check.json. Every key at every level is on an allow-list; one run reports
// every fault it finds, each naming the key, why it was refused, and the fix.
//
// The config sets how to reach and walk the app. It cannot weaken a rule: a rule's level lives only in
// Quark's rule table (rules.mjs), and the only way past a finding is a written exception naming the
// screen, the rule, the reason and who approved it.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { RULE_IDS, resolveLevels } from "./rules.mjs";

export class ConfigError extends Error {
  constructor(faults) {
    super(faults.length === 1 ? faults[0] : `quark-check refused the config (${faults.length} faults):\n${faults.map((f, i) => `  ${i + 1}. ${f}`).join("\n")}`);
    this.faults = faults;
  }
}

const fault = (what, why, fix) => `quark-check refused ${what}: ${why}. Fix: ${fix}`;

const KEYS = {
  top: ["$comment", "app", "widths", "touchWidths", "phoneBelow", "height", "logins", "screens", "exceptions", "helperSelectors", "spacingScale", "linkColor", "readyTimeoutMs", "domQuietMs", "networkQuietMs", "builderWords", "fontFamilies"],
  app: ["baseUrl", "start", "storybook"],
  start: ["command", "url", "readyPath", "cwd", "env", "timeoutMs"],
  storybook: ["dir", "url"],
  height: ["phone", "desktop"],
  login: ["steps"],
  screen: ["name", "path", "login", "actions", "widths"],
  exception: ["screen", "rule", "reason", "approvedBy", "width", "match"],
  step: ["optional", "timeoutMs", "value", "option", "state", "on", "as", "differentFrom", "retryMs"],
  request: ["method", "path", "json", "headers"],
  target: ["role", "name", "label", "text", "placeholder", "testId", "css", "exact", "nth"],
};
const STEP_KINDS = ["goto", "fill", "click", "type", "press", "check", "select", "waitFor", "request", "exec"];
const TARGET_STEPS = ["fill", "click", "check", "select", "waitFor"];
const EXCEPTION_FIELDS = ["screen", "rule", "reason", "approvedBy"];

const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const isWidths = (v) => Array.isArray(v) && v.length > 0 && v.every((w) => Number.isInteger(w) && w > 0);
const isPath = (v) => typeof v === "string" && v.startsWith("/");

export const globMatch = (pattern, value) => new RegExp(`^${pattern.split("*").map((p) => p.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`).test(value);

/** Loads a config file; relative paths in it resolve from the file's own directory. */
export function loadConfig(path) {
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch (e) {
    throw new ConfigError([fault(`the config ${path}`, `it cannot be read (${e.code ?? e.message})`, "pass --config with the path of the app's quark.check.json")]);
  }
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    throw new ConfigError([fault(`the config ${path}`, `it is not JSON (${e.message})`, "correct the JSON")]);
  }
  return checkConfig(raw, dirname(resolve(path)));
}

/** Checks a parsed config and fills its defaults; throws one ConfigError listing every fault. */
export function checkConfig(raw, baseDir = process.cwd()) {
  const faults = [];
  const refuse = (what, why, fix) => faults.push(fault(what, why, fix));
  const keys = (obj, allowed, where) => {
    for (const k of Object.keys(obj)) if (!allowed.includes(k)) refuse(`${where}.${k}`, "it is not a key quark-check reads", `remove it; ${where} takes ${allowed.filter((a) => a !== "$comment").join(", ")}`);
  };
  if (!isObject(raw)) throw new ConfigError([fault("the config", "it is not a JSON object", "start from the example in the quark-check README")]);
  keys(raw, KEYS.top, "config");

  const app = isObject(raw.app) ? raw.app : {};
  if (raw.app !== undefined && !isObject(raw.app)) refuse("app", "it is not an object", 'write "app": { "baseUrl": "http://127.0.0.1:4500" }');
  keys(app, KEYS.app, "app");
  const sources = KEYS.app.filter((k) => app[k] !== undefined);
  if (sources.length !== 1) refuse("app", `it names ${sources.length ? sources.join(" and ") : "no way to reach the app"}`, "give exactly one of app.baseUrl, app.start (with command and url) or app.storybook (with dir or url)");
  if (app.baseUrl !== undefined && !/^https?:\/\//.test(app.baseUrl)) refuse("app.baseUrl", "it is not an http(s) address", 'write e.g. "http://127.0.0.1:4500"');
  if (app.start !== undefined) {
    if (!isObject(app.start)) refuse("app.start", "it is not an object", 'write { "command": "pnpm start", "url": "http://127.0.0.1:4500" }');
    else {
      keys(app.start, KEYS.start, "app.start");
      if (typeof app.start.command !== "string" || !app.start.command) refuse("app.start.command", "it is missing or not a string", "give the shell command that starts the app");
      if (typeof app.start.url !== "string" || !/^https?:\/\//.test(app.start.url)) refuse("app.start.url", "it is missing or not an http(s) address", "give the address the app answers on");
      if (app.start.readyPath !== undefined && !isPath(app.start.readyPath)) refuse("app.start.readyPath", 'it does not start with "/"', 'write a path such as "/login"');
      if (app.start.env !== undefined && !(isObject(app.start.env) && Object.values(app.start.env).every((v) => typeof v === "string"))) refuse("app.start.env", "it is not an object of strings", 'write { "PORT": "4500" }');
      if (app.start.timeoutMs !== undefined && !(Number.isInteger(app.start.timeoutMs) && app.start.timeoutMs > 0)) refuse("app.start.timeoutMs", "it is not a whole number of milliseconds", "write e.g. 120000");
      app.start.cwd = resolve(baseDir, typeof app.start.cwd === "string" ? app.start.cwd : ".");
    }
  }
  if (app.storybook !== undefined) {
    if (!isObject(app.storybook)) refuse("app.storybook", "it is not an object", 'write { "dir": "storybook-static" }');
    else {
      keys(app.storybook, KEYS.storybook, "app.storybook");
      if ((app.storybook.dir === undefined) === (app.storybook.url === undefined)) refuse("app.storybook", "it needs exactly one of dir or url", 'give "dir" (the built storybook-static) or "url"');
      if (typeof app.storybook.dir === "string") app.storybook.dir = resolve(baseDir, app.storybook.dir);
    }
  }

  const widths = raw.widths ?? [320, 390, 1440];
  if (!isWidths(widths)) refuse("widths", "it is not a list of whole pixel widths", "write e.g. [320, 390, 1440]");
  // touchWidths: widths at or above phoneBelow opened as a touch screen (a tablet, an opened folding phone), so a
  // (pointer: coarse) or (hover: none) rule applies there. Widths below phoneBelow are touch screens already.
  const touchWidths = raw.touchWidths ?? [];
  if (!(Array.isArray(touchWidths) && touchWidths.every((w) => Number.isInteger(w) && w > 0))) refuse("touchWidths", "it is not a list of whole pixel widths", "write e.g. [900], or leave it out when no wide screen is a touch screen");
  if (raw.phoneBelow !== undefined && !(Number.isInteger(raw.phoneBelow) && raw.phoneBelow > 0)) refuse("phoneBelow", "it is not a whole number of pixels", "write e.g. 600");
  if (raw.height !== undefined) {
    if (!isObject(raw.height)) refuse("height", "it is not an object", 'write { "phone": 844, "desktop": 900 }');
    else {
      keys(raw.height, KEYS.height, "height");
      for (const k of KEYS.height) if (raw.height[k] !== undefined && !(Number.isInteger(raw.height[k]) && raw.height[k] > 0)) refuse(`height.${k}`, "it is not a whole number of pixels", "write e.g. 844");
    }
  }
  if (raw.readyTimeoutMs !== undefined && !(Number.isInteger(raw.readyTimeoutMs) && raw.readyTimeoutMs > 0)) refuse("readyTimeoutMs", "it is not a whole number of milliseconds", "write e.g. 15000");
  if (raw.domQuietMs !== undefined && !(Number.isInteger(raw.domQuietMs) && raw.domQuietMs > 0)) refuse("domQuietMs", "it is not a whole number of milliseconds", "write e.g. 300, the default: how long the page's DOM must stay unchanged");
  if (raw.networkQuietMs !== undefined && !(Number.isInteger(raw.networkQuietMs) && raw.networkQuietMs > 0)) refuse("networkQuietMs", "it is not a whole number of milliseconds", "write e.g. 500, the default: how long no request may be in flight");
  if (raw.spacingScale !== undefined && !(Array.isArray(raw.spacingScale) && raw.spacingScale.length > 0 && raw.spacingScale.every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0) && raw.spacingScale.every((n, i, a) => i === 0 || n > a[i - 1]))) refuse("spacingScale", "it is not a rising list of pixel steps of 0 or more", "write e.g. [0, 4, 8, 12, 16, 24, 32], or leave it out to use the theme's --q-space-* steps");
  if (raw.linkColor !== undefined && (typeof raw.linkColor !== "string" || !raw.linkColor.trim())) refuse("linkColor", "it is not a CSS colour string", 'write e.g. "#1F5FC7" or "var(--q-color-primary)", or leave it out to use the theme');
  const words = (v) => Array.isArray(v) && v.every((w) => typeof w === "string" && w.trim());
  if (raw.builderWords !== undefined && !words(raw.builderWords)) refuse("builderWords", "it is not a list of words", 'write e.g. ["payload", "entity"]: the words this app\'s builders use that its users do not');
  if (raw.fontFamilies !== undefined && !words(raw.fontFamilies)) refuse("fontFamilies", "it is not a list of font family names", 'write e.g. ["Inter"], or leave it out to use the theme\'s --q-font and --ant-font-family');
  if (raw.helperSelectors !== undefined && !(Array.isArray(raw.helperSelectors) && raw.helperSelectors.every((s) => typeof s === "string" && s.trim()))) refuse("helperSelectors", "it is not a list of CSS selectors", 'write e.g. [".app-help"]');

  const logins = isObject(raw.logins) ? raw.logins : {};
  if (raw.logins !== undefined && !isObject(raw.logins)) refuse("logins", "it is not an object", 'write { "office": { "steps": [ ... ] } }');
  for (const [name, login] of Object.entries(logins)) {
    if (!isObject(login)) { refuse(`logins.${name}`, "it is not an object", 'write { "steps": [ ... ] }'); continue; }
    keys(login, KEYS.login, `logins.${name}`);
    if (!Array.isArray(login.steps) || !login.steps.length) refuse(`logins.${name}.steps`, "it is missing or empty", "give the login a non-empty steps list");
    else login.steps.forEach((s, i) => checkStep(s, `logins.${name}.steps[${i}]`, refuse, keys));
  }

  const screens = Array.isArray(raw.screens) ? raw.screens : [];
  if (raw.screens !== undefined && !Array.isArray(raw.screens)) refuse("screens", "it is not a list", 'write screens as a list of { "name", "path" }');
  if (!screens.length && app.storybook === undefined) refuse("screens", "the config lists no screens", "add at least one screen, or use app.storybook");
  const names = new Set();
  screens.forEach((s, i) => {
    const where = `screens[${i}]${s?.name ? ` ("${s.name}")` : ""}`;
    if (!isObject(s)) return refuse(where, "it is not an object", 'write { "name": "jobs", "path": "/jobs" }');
    keys(s, KEYS.screen, where);
    if (typeof s.name !== "string" || !s.name) refuse(`${where}.name`, "it is missing", "give the screen a name; exceptions refer to it");
    else if (names.has(s.name)) refuse(`${where}.name`, "the name is used twice", "give each screen its own name");
    else names.add(s.name);
    if (!isPath(s.path)) refuse(`${where}.path`, 'it is missing or does not start with "/"', 'write the path from the app\'s root, e.g. "/jobs"');
    if (s.login !== undefined && !Object.hasOwn(logins, s.login)) refuse(`${where}.login`, `"${s.login}" is not in logins`, `add logins.${s.login} or correct the name`);
    if (s.widths !== undefined && !isWidths(s.widths)) refuse(`${where}.widths`, "it is not a list of whole pixel widths", "write e.g. [390]");
    if (s.actions !== undefined && !Array.isArray(s.actions)) refuse(`${where}.actions`, "it is not a list", "write a list of steps");
    else (s.actions ?? []).forEach((a, j) => checkStep(a, `${where}.actions[${j}]`, refuse, keys));
  });

  // A touch width is a width some screen is opened at; touchWidths does not add widths.
  if (Array.isArray(touchWidths) && isWidths(widths)) {
    const opened = new Set([...widths, ...screens.flatMap((s) => (isObject(s) && isWidths(s.widths) ? s.widths : []))]);
    for (const w of touchWidths) if (Number.isInteger(w) && w > 0 && !opened.has(w)) refuse(`touchWidths (${w})`, `${w} is not in widths or in any screen's widths, so no screen is opened at it`, `add ${w} to widths, or remove it from touchWidths`);
  }

  const exceptions = Array.isArray(raw.exceptions) ? raw.exceptions : [];
  if (raw.exceptions !== undefined && !Array.isArray(raw.exceptions)) refuse("exceptions", "it is not a list", "write exceptions as a list of { screen, rule, reason, approvedBy }");
  exceptions.forEach((x, i) => {
    const where = `exceptions[${i}]${x?.screen ? ` (${x.screen}, ${x.rule ?? "no rule"})` : ""}`;
    if (!isObject(x)) return refuse(where, "it is not an object", "write { screen, rule, reason, approvedBy }");
    keys(x, KEYS.exception, where);
    const missing = EXCEPTION_FIELDS.filter((f) => typeof x[f] !== "string" || !x[f].trim());
    if (missing.length) refuse(where, `it has no ${missing.join(", ")}; every exception names the screen, the rule, the reason and who approved it`, `add ${missing.map((f) => `"${f}"`).join(", ")}, or remove the exception and fix the screen`);
    if (typeof x.rule === "string" && !RULE_IDS.includes(x.rule)) refuse(`${where}.rule`, `"${x.rule}" is not a rule id`, `use one of ${RULE_IDS.join(", ")}`);
    if (x.width !== undefined && !Number.isInteger(x.width)) refuse(`${where}.width`, "it is not a whole number", "give one width in pixels, or leave width out to cover every width");
    if (x.match !== undefined && (typeof x.match !== "string" || !x.match.trim())) refuse(`${where}.match`, "it is not a non-empty string", "give text the finding contains");
    if (typeof x.screen === "string" && x.screen.includes("*") && x.match === undefined) refuse(where, "a screen pattern with * covers findings nobody has seen yet unless it names the finding", 'add "match" with text from the finding it covers');
  });
  // Without a Storybook every screen is known now; with one, run() checks after reading its index.
  if (app.storybook === undefined) faults.push(...unknownScreenFaults(exceptions, [...names]));

  if (faults.length) throw new ConfigError(faults);
  return {
    app,
    widths,
    touchWidths,
    phoneBelow: raw.phoneBelow ?? 600,
    height: { phone: 844, desktop: 900, ...(isObject(raw.height) ? raw.height : {}) },
    logins,
    screens,
    levels: resolveLevels(),
    exceptions,
    helperSelectors: raw.helperSelectors ?? [],
    spacingScale: raw.spacingScale ?? null,
    linkColor: raw.linkColor ?? null,
    readyTimeoutMs: raw.readyTimeoutMs ?? 15000,
    domQuietMs: raw.domQuietMs ?? 300,
    networkQuietMs: raw.networkQuietMs ?? 500,
    builderWords: raw.builderWords ?? [],
    fontFamilies: raw.fontFamilies ?? [],
  };
}

/** Faults for exceptions whose screen names no screen of the run. */
export function unknownScreenFaults(exceptions, screenNames) {
  return exceptions
    .map((x, i) => ({ x, i }))
    .filter(({ x }) => typeof x?.screen === "string" && !screenNames.some((n) => globMatch(x.screen, n)))
    .map(({ x, i }) => fault(`exceptions[${i}] (${x.screen}, ${x.rule})`, `its screen "${x.screen}" is not a screen of this config`, "correct the screen name, or remove the exception"));
}

function checkTarget(t, where, refuse, keys) {
  const list = Array.isArray(t) ? t : [t];
  if (!list.length) return refuse(where, "it is an empty list of targets", "give at least one target");
  list.forEach((one, i) => {
    const w = Array.isArray(t) ? `${where}[${i}]` : where;
    if (!isObject(one)) return refuse(w, "a target is not an object", 'write e.g. { "role": "button", "name": "Save" }');
    keys(one, KEYS.target, w);
    const kinds = ["role", "label", "text", "placeholder", "testId", "css"].filter((k) => one[k] !== undefined);
    if (kinds.length !== 1) refuse(w, `a target names exactly one of role, label, text, placeholder, testId or css; this one names ${kinds.join(" and ") || "none"}`, "keep one");
  });
}

function checkStep(step, where, refuse, keys) {
  if (!isObject(step)) return refuse(where, "a step is not an object", 'write e.g. { "goto": "/jobs" }');
  const kinds = Object.keys(step).filter((k) => STEP_KINDS.includes(k));
  if (kinds.length !== 1) return refuse(where, `a step names exactly one of ${STEP_KINDS.join(", ")}; this one names ${kinds.length ? kinds.join(" and ") : "none"}`, "split it into one step per action");
  const kind = kinds[0];
  keys(step, [kind, ...KEYS.step], where);
  if (kind === "goto" && !isPath(step.goto)) refuse(`${where}.goto`, 'it does not start with "/"', 'write the path from the app\'s root, e.g. "/login"');
  if (TARGET_STEPS.includes(kind)) checkTarget(step[kind], `${where}.${kind}`, refuse, keys);
  if (kind === "press" && step.on !== undefined) checkTarget(step.on, `${where}.on`, refuse, keys);
  if (kind === "request") {
    if (!isObject(step.request)) refuse(`${where}.request`, "it is not an object", 'write { "method": "POST", "path": "/api/x", "json": {} }');
    else {
      keys(step.request, KEYS.request, `${where}.request`);
      if (!isPath(step.request.path)) refuse(`${where}.request.path`, 'it is missing or does not start with "/"', 'write the path from the app\'s root, e.g. "/api/login"');
    }
  }
  if (kind === "exec" && (typeof step.exec !== "string" || !step.exec)) refuse(`${where}.exec`, "it is not a command string", "give the shell command to run");
}
