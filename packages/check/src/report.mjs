// Turns raw results into verdicts: one per rule per screen per width. Applies the written exceptions,
// lists the ones that no longer match anything as stale, and decides the exit code.
import { globMatch as glob } from "./config.mjs";
import { acrossFindings } from "./across.mjs";
import { RULES } from "./rules.mjs";

/**
 * Verdicts: "pass"; "fail" (a blocking finding no exception covers); "warn" (a finding on a warn-only
 * rule); "excepted" (every finding covered by an exception); "expected" (a story tagged as a wrong
 * example, meant to fail); "not-applicable" (a phone-only rule at a wider width, or a rule judged over the whole run, in a shard); "error" (the screen
 * could not be measured).
 */
export function buildReport(config, results, { partial = false, shard = null } = {}) {
  const used = new Set();
  const misplaced = new Set();
  const verdicts = [];
  // Rules judged over every screen of the run (acrossRun): a shard sees only its own screens, so it leaves them to the merge.
  const across = shard ? new Map() : acrossFindings(results);
  for (const r of results) {
    for (const rule of RULES) {
      const level = config.levels[rule.id];
      const v = { screen: r.screen, width: r.width, rule: rule.id, level };
      verdicts.push(v);
      if (r.error) { v.verdict = "error"; v.error = r.error; continue; }
      if ((rule.phoneOnly && !r.phone) || (rule.acrossRun && shard)) { v.verdict = "not-applicable"; continue; }
      const findings = [...(r.found?.[rule.id] ?? []), ...(across.get(r)?.[rule.id] ?? [])];
      if (!findings.length) { v.verdict = "pass"; continue; }
      v.findings = findings;
      const matching = config.exceptions
        .map((x, i) => ({ x, i }))
        .filter(({ x }) => x.rule === rule.id && glob(x.screen, r.screen) && (x.width === undefined || x.width === r.width));
      if (r.expectFail) {
        v.verdict = "expected";
        matching.forEach(({ i }) => misplaced.add(i));
        continue;
      }
      // Every exception that matches a finding counts as used, not only the first one checked.
      const covers = (x, f) => x.match === undefined || f.includes(x.match);
      for (const { x, i } of matching) if (findings.some((f) => covers(x, f))) used.add(i);
      const uncovered = findings.filter((f) => !matching.some(({ x }) => covers(x, f)));
      if (!uncovered.length) {
        v.verdict = "excepted";
        v.exceptions = matching.filter(({ x }) => findings.some((f) => covers(x, f))).map(({ i }) => i);
      } else {
        v.verdict = level === "warn" && !(rule.blockMatch && uncovered.some((f) => f.includes(rule.blockMatch))) ? "warn" : "fail";
        if (uncovered.length < findings.length) v.uncovered = uncovered;
      }
    }
  }
  // On a partial run (--only), an exception for a screen that was not measured is not stale.
  const measured = (x) => !partial || results.some((r) => glob(x.screen, r.screen));
  // A shard run (--shard) never judges staleness: an exception may be used by a screen in another shard.
  // The merge judges it over every shard's results.
  const stale = shard ? [] : config.exceptions.map((x, i) => ({ ...x, index: i })).filter((x) => !used.has(x.index) && !misplaced.has(x.index) && measured(x));
  const onWrong = [...misplaced].map((i) => ({ ...config.exceptions[i], index: i }));
  const failed = verdicts.filter((v) => v.verdict === "fail");
  const errors = results.filter((r) => r.error);
  const exitCode = failed.length || errors.length || onWrong.length || stale.length ? 1 : 0;
  const hasFinding = (r) => Object.values(r.found ?? {}).some((f) => f.length);
  const wrongWithoutFinding = [...new Set(results.filter((r) => r.expectFail).map((r) => r.screen))].filter((name) => !results.some((r) => r.screen === name && (r.error || hasFinding(r))));
  return { verdicts, stale, exceptionsOnWrongStories: onWrong, wrongStoriesWithoutFinding: wrongWithoutFinding, exitCode, ...(shard ? { shard } : {}) };
}

/**
 * A render's phases, each once (no phase holds another): navigating, the four readiness waits summed over every wait,
 * the declared steps without their waits, measuring (all rules) and the screenshot, and the time of a readiness read or a
 * phase that failed (readFailed, failed). Missing phases are 0.
 */
export function phasesOf(t = {}) {
  const steps = (t.steps ?? []).reduce((sum, s) => sum + Math.max(0, s.ms - (s.wait ?? 0)), 0);
  return { navigate: t.navigate ?? 0, network: t.ready?.network ?? 0, fontsImages: t.ready?.fontsImages ?? 0, busy: t.ready?.busy ?? 0, pageQuiet: t.ready?.pageQuiet ?? 0, readFailed: t.ready?.readFailed ?? 0, steps, measure: t.measure ?? 0, screenshot: t.screenshot ?? 0, failed: t.failed?.ms ?? 0 };
}

const ms = (n) => (n >= 10000 ? `${Math.round(n / 1000)}s` : n >= 1000 ? `${(n / 1000).toFixed(1)}s` : `${Math.round(n)}ms`);

/**
 * The timing lines: the run's wall time beside the sum of its phases, each phase's total, the slowest rules, then the five
 * slowest renders with their largest phase. wallMs is the run's own time (on a merge, the shards' times added up).
 */
export function timingLines(results, wallMs, shards) {
  const timed = results.filter((r) => r.timings);
  if (!timed.length) return [];
  const totals = {};
  const rules = {};
  for (const r of timed) {
    for (const [k, v] of Object.entries(phasesOf(r.timings))) totals[k] = (totals[k] ?? 0) + v;
    for (const [k, v] of Object.entries(r.timings.rules ?? {})) rules[k] = (rules[k] ?? 0) + v;
  }
  const all = timed.reduce((sum, r) => sum + (r.timings.total ?? 0), 0);
  const phased = Object.values(totals).reduce((a, b) => a + b, 0);
  const lines = [`Time: ${wallMs !== undefined ? (shards ? `${ms(wallMs)} wall time, the ${shards} shards' added up; ` : `${ms(wallMs)} wall time; `) : ""}${ms(all)} in ${timed.length} renders, ${ms(phased)} of it in the phases below. By phase: ${Object.entries(totals).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${ms(v)}`).join(", ")}.`];
  const slowRules = Object.entries(rules).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (slowRules.length) lines.push(`  Slowest rules over the run: ${slowRules.map(([k, v]) => `${k} ${ms(v)}`).join(", ")}.`);
  lines.push("  Slowest renders:");
  for (const r of [...timed].sort((a, b) => b.timings.total - a.timings.total).slice(0, 5)) {
    const [phase, v] = Object.entries(phasesOf(r.timings)).sort((a, b) => b[1] - a[1])[0];
    const rule = phase === "measure" ? Object.entries(r.timings.rules ?? {}).sort((a, b) => b[1] - a[1])[0] : null;
    lines.push(`    ${r.screen} @ ${r.width}: ${ms(r.timings.total)}, most of it ${phase} ${ms(v)}${rule ? ` (${rule[0]} ${ms(rule[1])})` : ""}`);
  }
  return lines;
}

/** A short summary for a person. */
export function summarise(config, results, report, { wallMs, shards } = {}) {
  const lines = [];
  const screens = new Set(results.map((r) => r.screen)).size;
  const count = (rule, verdict) => report.verdicts.filter((v) => v.rule === rule && v.verdict === verdict).length;
  lines.push(`quark-check${report.shard ? ` shard ${report.shard.index}/${report.shard.count}` : ""}: ${screens} screens, ${results.length} renders, ${RULES.length} rules.`);
  for (const rule of RULES) {
    const fail = count(rule.id, "fail") + count(rule.id, "warn");
    const tag = count(rule.id, "fail") ? "FAIL" : fail ? "WARN" : "pass";
    const extra = [count(rule.id, "excepted") && `${count(rule.id, "excepted")} excepted`, count(rule.id, "expected") && `${count(rule.id, "expected")} on wrong examples`].filter(Boolean).join(", ");
    lines.push(`  ${tag.padEnd(8)} ${rule.id}${fail ? ` (${fail} screen-widths)` : ""}${extra ? `; ${extra}` : ""}`);
  }
  const failed = report.verdicts.filter((v) => v.verdict === "fail");
  if (failed.length) {
    lines.push("Findings no exception covers:");
    for (const v of failed.slice(0, 40)) lines.push(`  ${v.screen} @ ${v.width}  ${v.rule}: ${(v.uncovered ?? v.findings).slice(0, 2).join(" | ")}${(v.uncovered ?? v.findings).length > 2 ? ` (+${(v.uncovered ?? v.findings).length - 2})` : ""}`);
    if (failed.length > 40) lines.push(`  … and ${failed.length - 40} more in the JSON report`);
  }
  for (const r of results.filter((r) => r.error)) lines.push(`ERROR ${r.screen} @ ${r.width}: ${r.error}`);
  for (const x of report.stale) lines.push(`STALE exceptions[${x.index}] (${x.screen}, ${x.rule}${x.width ? ` @ ${x.width}` : ""}${x.match ? `, match "${x.match}"` : ""}): it matched no finding in this run, so what it excused is gone. Delete this entry from the config`);
  for (const x of report.exceptionsOnWrongStories) lines.push(`REFUSED exceptions[${x.index}] (${x.screen}, ${x.rule}): it names a story tagged as a wrong example, which is meant to fail; remove it`);
  for (const s of report.wrongStoriesWithoutFinding) lines.push(`note: wrong example ${s} has no finding on any rule (its fault is one the checker does not measure)`);
  const quiet = (n) => n.startsWith("the page kept changing") || n.startsWith("fewer than 300ms were left");
  for (const r of results.filter((r) => r.notes?.some(quiet))) lines.push(`note: ${r.screen} @ ${r.width}: ${r.notes.find(quiet)}`);
  lines.push(...timingLines(results, wallMs, shards));
  if (report.shard) lines.push(`Stale exceptions, and the rules judged over the whole run (${RULES.filter((r) => r.acrossRun).map((r) => r.id).join(", ")}), are judged when the shards are merged (quark-check --merge).`);
  lines.push(report.exitCode ? "quark-check: FAILED" : "quark-check: passed");
  return lines.join("\n");
}
