// The config's refusals and the exception bookkeeping, without a browser.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkConfig, ConfigError } from "../src/config.mjs";
import { buildReport } from "../src/report.mjs";

const base = { app: { baseUrl: "http://127.0.0.1:1" }, screens: [{ name: "jobs", path: "/jobs" }, { name: "job-detail", path: "/jobs/1" }] };
const exception = { screen: "jobs", rule: "numbers-right", reason: "Ticket numbers are identifiers", approvedBy: "Example reviewer" };
const faults = (raw) => {
  try {
    checkConfig(raw);
  } catch (e) {
    assert.ok(e instanceof ConfigError, e.message);
    return e.faults;
  }
  return [];
};

test("an exception without approvedBy is refused, naming the field and the fix", () => {
  const { approvedBy, ...missing } = exception;
  const f = faults({ ...base, exceptions: [missing] });
  assert.equal(f.length, 1);
  assert.match(f[0], /no approvedBy/);
  assert.match(f[0], /Fix: add "approvedBy"/);
});

test("an exception missing any of screen, rule, reason or approvedBy is refused", () => {
  for (const field of ["screen", "rule", "reason", "approvedBy"]) assert.ok(faults({ ...base, exceptions: [{ ...exception, [field]: " " }] }).some((f) => f.includes(field)), field);
});

test("there is no opt-out in the config: rules, ignore and the old storybook settings are unknown keys", () => {
  const f = faults({ ...base, rules: { "spacing-scale": "warn" }, ignore: [".map"] });
  assert.ok(f.some((x) => /config\.rules: it is not a key/.test(x)));
  assert.ok(f.some((x) => /config\.ignore: it is not a key/.test(x)));
  const sb = faults({ app: { storybook: { dir: "x", include: ["a"], exclude: ["b"], wrongTag: "w" } } });
  for (const k of ["include", "exclude", "wrongTag"]) assert.ok(sb.some((x) => x.includes(`app.storybook.${k}`)), k);
});

test("unknown keys are refused at every level, and one run reports every fault", () => {
  const f = faults({
    ...base,
    colour: "red",
    screens: [{ name: "jobs", path: "jobs", extra: 1, actions: [{ click: { role: "button", nam: "Save" } }, { goto: "jobs" }] }],
    exceptions: [{ ...exception, match: 3, note: "x" }],
    spacingScale: [8, 4],
  });
  for (const want of ["config.colour", "path", "extra", "nam", "goto", "match", "note", "spacingScale"]) assert.ok(f.some((x) => x.includes(want)), `${want} in ${f.join("\n")}`);
  assert.ok(f.length >= 8);
});

test("an exception naming a screen that does not exist is refused", () => {
  assert.ok(faults({ ...base, exceptions: [{ ...exception, screen: "jbos" }] }).some((f) => /"jbos" is not a screen/.test(f)));
});

test("a wildcard screen needs match", () => {
  assert.ok(faults({ ...base, exceptions: [{ ...exception, screen: "job*" }] }).some((f) => /add "match"/.test(f)));
  assert.deepEqual(faults({ ...base, exceptions: [{ ...exception, screen: "job*", match: "48213" }] }), []);
});

const result = (found, extra = {}) => ({ screen: "jobs", width: 390, phone: true, expectFail: false, found, notes: [], ...extra });

test("a finding an exception covers is excepted; one it does not fails the run", () => {
  const config = checkConfig({ ...base, exceptions: [exception] });
  const covered = buildReport(config, [result({ "numbers-right": ['"48213" is aligned left'] })]);
  assert.equal(covered.verdicts.find((v) => v.rule === "numbers-right").verdict, "excepted");
  assert.equal(covered.exitCode, 0);
  const failing = buildReport(config, [result({ "numbers-right": ["x"], "symbol-icons": ['"✓" in "✓ Done"'] })]);
  assert.equal(failing.verdicts.find((v) => v.rule === "symbol-icons").verdict, "fail");
  assert.equal(failing.exitCode, 1);
});

test("a stale exception fails the run", () => {
  const config = checkConfig({ ...base, exceptions: [exception] });
  const report = buildReport(config, [result({})]);
  assert.deepEqual(report.stale.map((x) => x.rule), ["numbers-right"]);
  assert.equal(report.exitCode, 1);
});

test("every exception that matches a finding is used, not only the first", () => {
  const config = checkConfig({ ...base, exceptions: [{ ...exception, match: "48213" }, { ...exception, match: "aligned" }] });
  const report = buildReport(config, [result({ "numbers-right": ['"48213" is aligned left'] })]);
  assert.deepEqual(report.stale, []);
  assert.equal(report.exitCode, 0);
});

test("a warn-level rule in Quark's table is reported and does not fail the run", () => {
  const config = checkConfig(base);
  config.levels["symbol-icons"] = "warn"; // as if Quark's rule table shipped it warn-only
  const report = buildReport(config, [result({ "symbol-icons": ['"✓"'] })]);
  assert.equal(report.verdicts.find((v) => v.rule === "symbol-icons").verdict, "warn");
  assert.equal(report.exitCode, 0);
});

test("a wrong example's findings are expected; an exception naming it is refused", () => {
  const config = checkConfig({ ...base, exceptions: [exception] });
  const report = buildReport(config, [result({ "numbers-right": ["x"] }, { expectFail: true })]);
  assert.equal(report.verdicts.find((v) => v.rule === "numbers-right").verdict, "expected");
  assert.equal(report.exceptionsOnWrongStories.length, 1);
  assert.equal(report.exitCode, 1);
});

test("a phone-only rule is not applicable at a desktop width", () => {
  const report = buildReport(checkConfig(base), [result({}, { width: 1440, phone: false })]);
  assert.equal(report.verdicts.find((v) => v.rule === "field-16px").verdict, "not-applicable");
});

test("touchWidths defaults to none, and takes a list of whole pixel widths", () => {
  assert.deepEqual(checkConfig(base).touchWidths, []);
  assert.deepEqual(checkConfig({ ...base, widths: [390, 900, 1024], touchWidths: [900, 1024] }).touchWidths, [900, 1024]);
});

test("an invalid touchWidths is refused, naming the key, why and the fix", () => {
  for (const bad of [900, [900.5], ["900"], [0], [-1], {}]) {
    const f = faults({ ...base, touchWidths: bad });
    assert.equal(f.length, 1, JSON.stringify(bad));
    assert.match(f[0], /^quark-check refused touchWidths: it is not a list of whole pixel widths\. Fix: write e\.g\. \[900\]/);
  }
});

// Review of PR #54, finding 3: touchWidths adds no width, so an entry no screen is opened at would do nothing.
test("a touchWidths entry in no widths list is refused; one in a screen's own widths is taken", () => {
  const f = faults({ ...base, widths: [390, 1440], touchWidths: [900] });
  assert.equal(f.length, 1);
  assert.equal(f[0], "quark-check refused touchWidths (900): 900 is not in widths or in any screen's widths, so no screen is opened at it. Fix: add 900 to widths, or remove it from touchWidths");
  const screens = [{ name: "jobs", path: "/jobs", widths: [900] }, { name: "job-detail", path: "/jobs/1" }];
  assert.deepEqual(checkConfig({ ...base, screens, touchWidths: [900] }).touchWidths, [900]);
});
