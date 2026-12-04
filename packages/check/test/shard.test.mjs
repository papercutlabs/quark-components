// Sharding, without a browser: the split puts every screen in exactly one shard, and merging the shards'
// results gives the report an unsharded run gives, stale exceptions included.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkConfig } from "../src/config.mjs";
import { buildReport } from "../src/report.mjs";
import { configDigest, mergeShards, parseShard, ShardError, shardScreens } from "../src/shard.mjs";

test("--shard takes i/n with 1 <= i <= n and refuses anything else, naming the fix", () => {
  assert.deepEqual(parseShard("1/1"), { index: 1, count: 1 });
  assert.deepEqual(parseShard("3/4"), { index: 3, count: 4 });
  for (const bad of ["0/4", "5/4", "1/0", "2", "a/b", "1/2/3", "", undefined, " 1/2", "-1/2"]) {
    assert.throws(() => parseShard(bad), (e) => e instanceof ShardError && /Fix: write e.g. --shard 2\/4/.test(e.message), String(bad));
  }
});

test("every screen is in exactly one shard, the split depends only on the list, and each shard keeps the run's order", () => {
  for (let size = 0; size <= 23; size++) {
    const screens = Array.from({ length: size }, (_, k) => ({ name: `s${k}` }));
    for (let count = 1; count <= 8; count++) {
      const shards = Array.from({ length: count }, (_, i) => shardScreens(screens, { index: i + 1, count }));
      const all = shards.flat().map((s) => s.name);
      assert.equal(all.length, size, `size ${size}, ${count} shards: a screen is missing or repeated`);
      assert.deepEqual([...all].sort(), screens.map((s) => s.name).sort());
      for (const shard of shards) assert.deepEqual(shard, screens.filter((s) => shard.includes(s)), "order kept");
      assert.deepEqual(shards, Array.from({ length: count }, (_, i) => shardScreens(screens, { index: i + 1, count })), "deterministic");
      assert.ok(Math.max(...shards.map((s) => s.length)) - Math.min(...shards.map((s) => s.length)) <= 1, "balanced");
    }
  }
});

// Ten screens at two widths; exceptions that are used on one screen, used across several shards by a
// pattern, stale, stale only at one width, and on a wrong example.
const names = Array.from({ length: 10 }, (_, k) => `story-${k}`);
const raw = {
  app: { baseUrl: "http://127.0.0.1:1" },
  widths: [390, 1440],
  screens: names.map((name) => ({ name, path: `/${name}` })),
  exceptions: [
    { screen: "story-1", rule: "numbers-right", reason: "r", approvedBy: "a" },
    { screen: "story-*", rule: "symbol-icons", match: "✓", reason: "used on story-2, story-5 and story-7, in different shards", approvedBy: "a" },
    { screen: "story-4", rule: "page-width", reason: "stale: story-4 has no page-width finding", approvedBy: "a" },
    { screen: "story-1", rule: "numbers-right", width: 390, match: "never", reason: "stale: matches nothing", approvedBy: "a" },
    { screen: "story-9", rule: "target-size", reason: "names a wrong example", approvedBy: "a" },
  ],
};
const config = checkConfig(structuredClone(raw));
const found = {
  "story-1": { "numbers-right": ['"48213" is aligned left'] },
  "story-2": { "symbol-icons": ['"✓" in "✓ Done"'] },
  "story-3": { "numbers-right": ["\"7\" is aligned left"] },
  "story-5": { "symbol-icons": ['"✓" in "✓ Paid"'] },
  "story-7": { "symbol-icons": ['"✓" alone'] },
  "story-9": { "target-size": ["a 12px button"] },
};
const results = names.flatMap((screen) =>
  [390, 1440].map((width) => ({
    screen,
    width,
    phone: width < 600,
    expectFail: screen === "story-9",
    notes: [],
    ...(screen === "story-6" && width === 1440 ? { error: "Storybook shows an error for this story" } : { found: found[screen] ?? {} }),
  })),
);
const digest = configDigest(JSON.stringify(raw));
const shardFiles = (count) =>
  Array.from({ length: count }, (_, i) => {
    const shard = { index: i + 1, count };
    const mine = new Set(shardScreens(names.map((name) => ({ name })), shard).map((s) => s.name));
    const own = results.filter((r) => mine.has(r.screen));
    return { path: `shard-${i + 1}.json`, data: { tool: "quark-check", startedAt: `2026-10-11T00:0${i}:00Z`, shard, configDigest: digest, only: null, screens: names, results: own, ...buildReport(config, own, { shard }) } };
  });

test("the merged shards give exactly the unsharded report, for any number of shards", () => {
  const whole = buildReport(config, results);
  assert.equal(whole.exitCode, 1);
  assert.deepEqual(whole.stale.map((x) => x.index), [2, 3], "the fixture has two stale exceptions");
  assert.equal(whole.exceptionsOnWrongStories.length, 1);
  assert.ok(whole.verdicts.some((v) => v.screen === "story-3" && v.verdict === "fail"));
  for (let count = 1; count <= 10; count++) {
    const merged = mergeShards(shardFiles(count).reverse(), { digest });
    assert.deepEqual(merged.results, results, `${count} shards: results in the unsharded order`);
    assert.deepEqual(buildReport(config, merged.results, { partial: !!merged.only }), whole, `${count} shards`);
    assert.equal(merged.startedAt, "2026-10-11T00:00:00Z");
  }
});

test("a shard fails on its own findings and errors, and leaves stale exceptions to the merge", () => {
  const files = shardFiles(5);
  const owner = (screen) => files.find((f) => f.data.screens.length && f.data.results.some((r) => r.screen === screen));
  assert.equal(owner("story-3").data.exitCode, 1, "an uncovered finding fails its shard");
  assert.equal(owner("story-6").data.exitCode, 1, "an unmeasured screen fails its shard");
  assert.equal(owner("story-9").data.exitCode, 1, "an exception on a wrong example fails its shard");
  for (const f of files) assert.deepEqual(f.data.stale, [], "no shard judges staleness");
  // story-0 and story-5 are shard 1 of 5: one finding, covered by the pattern exception, so it passes even
  // though the pattern exception's other uses are in other shards.
  assert.equal(files[0].data.exitCode, 0);
  // A shard whose screens all pass, with stale exceptions in the config, passes; the merge fails on them.
  const clean = names.filter((n) => !["story-3", "story-6", "story-9"].includes(n));
  const passing = results.filter((r) => clean.includes(r.screen));
  assert.equal(buildReport(config, passing, { shard: { index: 1, count: 1 } }).exitCode, 0);
  assert.equal(buildReport(config, passing).exitCode, 1);
});

test("the merge refuses a missing, repeated or foreign shard and a screen measured twice or never", () => {
  const refused = (files, pattern) => assert.throws(() => mergeShards(files, { digest }), (e) => e instanceof ShardError && pattern.test(e.message), String(pattern));
  const files = shardFiles(3);
  refused(files.slice(0, 2), /shard 3\/3 is missing/);
  refused([...files, files[1]], /are both shard 2\/3/);
  refused([files[0], files[1], shardFiles(4)[2]], /one of 3/);
  refused(files.map((f, i) => (i === 1 ? { ...f, data: { ...f.data, configDigest: "other" } } : f)), /run against another config/);
  refused(files.map((f, i) => (i === 2 ? { ...f, data: { ...f.data, only: "story-1" } } : f)), /ran with --only/);
  refused(files.map((f, i) => (i === 2 ? { ...f, data: { ...f.data, screens: names.slice(1) } } : f)), /different screen list/);
  refused(files.map((f, i) => (i === 0 ? { ...f, data: { ...f.data, results: [...f.data.results, results.find((r) => r.screen === "story-1")] } } : f)), /story-1 was measured by both/);
  refused(files.map((f, i) => (i === 0 ? { ...f, data: { ...f.data, results: f.data.results.filter((r) => r.screen !== "story-0") } } : f)), /story-0 was measured by no shard/);
  refused([{ path: "x.json", data: { tool: "quark-check", results: [] } }], /not a shard report/);
  assert.throws(() => mergeShards([], { digest }), /no shard files/);
});
