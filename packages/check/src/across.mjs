// The rules judged over every screen of a run (rules.mjs, acrossRun): one-period and known-controls. measure.mjs records
// what each render shows (a result's facts); these findings come from comparing renders. A shard sees only its own
// screens, so buildReport calls this on an unsharded run and on a merge, never on a shard.

/** Findings per result: Map(result -> { rule: [finding] }). */
export function acrossFindings(results) {
  const out = new Map();
  const add = (r, rule, text) => {
    const f = out.get(r) ?? out.set(r, {}).get(r);
    (f[rule] ??= []).push(text);
  };
  const measured = results.filter((r) => r.facts && !r.error);
  const screens = [...new Set(measured.map((r) => r.screen))];
  if (screens.length < 2) return out;
  const first = (pick) => {
    const m = new Map();
    for (const r of measured) for (const v of pick(r)) if (!m.has(r.screen)) m.set(r.screen, v);
    return m;
  };

  // one-period: a date range drawn in a screen's content on two or more screens, or the frame's period differing.
  const own = first((r) => r.facts.periods?.content ?? []);
  if (own.size >= 2) {
    for (const r of measured) {
      if (!own.has(r.screen) || !(r.facts.periods?.content ?? []).length) continue;
      const other = [...own.keys()].find((s) => s !== r.screen);
      add(r, "one-period", `screens ${r.screen} and ${other} each set their own period (${own.get(r.screen) || "empty"}; ${own.get(other) || "empty"}). Fix: put one period control in the app frame, shared by every page, and remove the per-page pickers`);
    }
  }
  const frame = first((r) => r.facts.periods?.frame ?? []);
  const values = [...new Set(frame.values())];
  if (values.length >= 2) {
    const tally = (v) => [...frame.values()].filter((x) => x === v).length;
    const usual = values.sort((a, b) => tally(b) - tally(a))[0];
    const usualOn = [...frame].find(([, v]) => v === usual)[0];
    for (const r of measured) {
      const v = frame.get(r.screen);
      if (v !== undefined && v !== usual && (r.facts.periods?.frame ?? []).length) add(r, "one-period", `the app frame's period is ${v || "empty"} on ${r.screen} and ${usual || "empty"} on ${usualOn}. Fix: keep one period in the frame across every screen`);
    }
  }

  // known-controls: a control kind that is neither an Ant nor a Quark component and appears on one screen only.
  const on = new Map();
  for (const r of measured) for (const k of r.facts.controls ?? []) (on.get(k) ?? on.set(k, new Set()).get(k)).add(r.screen);
  for (const r of measured) {
    for (const k of new Set(r.facts.controls ?? [])) {
      if (on.get(k).size === 1) add(r, "known-controls", `${k} appears only on ${r.screen} and is not a Quark or Ant component. Fix: use the control the product uses for this elsewhere, or raise the new control as its own decision before building it`);
    }
  }
  return out;
}
