// Sharding: one run's screens split across several processes or machines, and their results put back
// together. A shard is "i/n". Screen k of the run's screen list (after --only) belongs to shard
// (k mod n) + 1, so every screen is in exactly one shard and the split depends only on the list.
//
// A shard judges everything a single result decides: uncovered findings, screens that could not be
// measured, exceptions on wrong examples. Whether an exception is stale depends on every screen, so a
// shard never judges it; the merge rebuilds the report over the union of every shard's results, which is
// the report an unsharded run gives.
import { createHash } from "node:crypto";

export class ShardError extends Error {}

/** Parses "i/n" (1 <= i <= n); throws a ShardError naming the fix. */
export function parseShard(text) {
  const m = /^(\d+)\/(\d+)$/.exec(String(text ?? ""));
  const index = m ? Number(m[1]) : NaN;
  const count = m ? Number(m[2]) : NaN;
  if (!m || count < 1 || index < 1 || index > count) throw new ShardError(`quark-check refused --shard "${text}": it is not i/n with 1 <= i <= n. Fix: write e.g. --shard 2/4`);
  return { index, count };
}

/** The screens of one shard, in the run's order. */
export function shardScreens(screens, { index, count }) {
  return screens.filter((_, k) => k % count === index - 1);
}

/** A fingerprint of the config file's text, so a merge refuses shards run against another config. */
export const configDigest = (text) => createHash("sha256").update(text).digest("hex");

/**
 * Puts shard files back together. Each file is the --json output of one shard run. Refuses (ShardError,
 * naming the fault and the fix) a missing, repeated or foreign shard, a shard run on another config, and
 * any screen that is missing from every shard or measured in two. Returns the results in the order an
 * unsharded run gives them: the run's screen order, each screen's widths in its own order.
 */
export function mergeShards(files, { digest } = {}) {
  const faults = [];
  if (!files.length) throw new ShardError("quark-check refused --merge: no shard files were given. Fix: pass the --json file of every shard");
  const first = files[0].data;
  const count = first.shard?.count;
  const seen = new Map();
  for (const { path, data } of files) {
    if (data?.tool !== "quark-check" || !data.shard || !Array.isArray(data.screens) || !Array.isArray(data.results)) {
      faults.push(`${path} is not a shard report. Fix: pass the --json file of a run made with --shard`);
      continue;
    }
    if (data.shard.count !== count) faults.push(`${path} is shard ${data.shard.index}/${data.shard.count}, but ${files[0].path} is one of ${count}. Fix: merge the shards of one run`);
    if (seen.has(data.shard.index)) faults.push(`${path} and ${seen.get(data.shard.index)} are both shard ${data.shard.index}/${count}. Fix: pass each shard once`);
    seen.set(data.shard.index, path);
    if (digest && data.configDigest !== digest) faults.push(`${path} was run against another config. Fix: merge with the config the shards ran with`);
    if (JSON.stringify(data.screens) !== JSON.stringify(first.screens)) faults.push(`${path} split a different screen list from ${files[0].path} (another Storybook or --only). Fix: merge the shards of one run`);
    if ((data.only ?? null) !== (first.only ?? null)) faults.push(`${path} ran with --only ${data.only ?? "(none)"}, ${files[0].path} with ${first.only ?? "(none)"}. Fix: merge the shards of one run`);
  }
  for (let i = 1; i <= (Number.isInteger(count) ? count : 0); i++) if (!seen.has(i)) faults.push(`shard ${i}/${count} is missing. Fix: pass the --json file of every shard`);
  if (faults.length) throw new ShardError(`quark-check refused the merge (${faults.length} faults):\n${faults.map((f, i) => `  ${i + 1}. ${f}`).join("\n")}`);

  const owner = new Map();
  for (const { path, data } of files) {
    for (const name of new Set(data.results.map((r) => r.screen))) {
      if (owner.has(name)) faults.push(`screen ${name} was measured by both ${owner.get(name)} and ${path}. Fix: merge the shards of one run`);
      else owner.set(name, path);
    }
  }
  for (const name of first.screens) if (!owner.has(name)) faults.push(`screen ${name} was measured by no shard. Fix: rerun the shard that owns it`);
  for (const name of owner.keys()) if (!first.screens.includes(name)) faults.push(`screen ${name} is not in the run's screen list. Fix: merge the shards of one run`);
  if (faults.length) throw new ShardError(`quark-check refused the merge (${faults.length} faults):\n${faults.map((f, i) => `  ${i + 1}. ${f}`).join("\n")}`);

  const order = new Map(first.screens.map((name, k) => [name, k]));
  const results = files.flatMap(({ data }) => data.results.map((r, k) => ({ r, k })));
  results.sort((a, b) => order.get(a.r.screen) - order.get(b.r.screen) || a.k - b.k);
  return { results: results.map(({ r }) => r), screens: first.screens, only: first.only ?? null, count, startedAt: files.map(({ data }) => data.startedAt).sort()[0] };
}
