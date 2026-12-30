#!/usr/bin/env node
// quark-check --config quark.check.json [--json out.json] [--screenshots dir] [--only regex] [--shard i/n]
// quark-check --config quark.check.json --merge [--json out.json] shard.json ...
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { ConfigError, loadConfig } from "../src/config.mjs";
import { buildReport, summarise } from "../src/report.mjs";
import { run } from "../src/run.mjs";
import { RULES } from "../src/rules.mjs";
import { configDigest, mergeShards, parseShard, ShardError } from "../src/shard.mjs";

const HELP = `quark-check: checks an app's rendered screens against the accepted Quark rules.

Usage: quark-check --config quark.check.json [--json out.json] [--screenshots dir] [--only regex] [--shard i/n] [--app-url URL] [--quiet]
       quark-check --config quark.check.json --merge [--json out.json] shard-1.json shard-2.json ...

  --config       the app's config: how to reach the app, logins, screens, widths, rule levels, exceptions
  --json         write every verdict (one per rule per screen per width) to this file
  --screenshots  save each screen at each width, offending elements outlined, into this directory
  --only         check only the screens whose name matches this regular expression
  --quiet        print only the summary, not each screen as it is measured
  --app-url      with app.start: reach the app at this URL instead of app.start.url, and start it with QUARK_CHECK_URL set
                 to it, so several runs can each start their own copy of the app on their own port from one config file.
                 The config's digest is still computed over the file, so shards of such runs merge as before
  --shard        check only shard i of n: screen k of the run's list (after --only) is in shard (k mod n) + 1.
                 Write each shard's --json; a shard does not judge stale exceptions
  --merge        put the --json files of every shard of one run back together and judge them as one
                 unsharded run: the same verdicts, stale exceptions and exit code. It refuses a missing or
                 repeated shard, a shard run on another config, and a screen measured twice or never

Exit: 0 when every finding is covered by an exception; 1 when any finding is not, a screen cannot be
measured, an exception is stale, or an exception names a wrong example story; 2 when the config is
refused (every fault is listed). A merge also exits 1 when it refuses the shard files.
Chrome: the installed Google Chrome, or CHROME=<path>.

Rules:
${RULES.map((r) => `  ${r.id.padEnd(19)} ${r.title}${r.phoneOnly ? " (phones)" : ""}`).join("\n")}
`;

let args;
try {
  args = parseArgs({ options: { config: { type: "string" }, json: { type: "string" }, screenshots: { type: "string" }, only: { type: "string" }, quiet: { type: "boolean" }, shard: { type: "string" }, "app-url": { type: "string" }, merge: { type: "boolean" }, help: { type: "boolean", short: "h" } }, allowPositionals: true });
  if (!args.values.merge && args.positionals.length) throw new Error(`unexpected argument "${args.positionals[0]}"; only --merge takes files`);
  if (args.values.merge && (args.values.shard || args.values.only || args.values.screenshots)) throw new Error("--merge takes no --shard, --only or --screenshots; it judges the shards' own results");
  if (args.values["app-url"] !== undefined) {
    if (args.values.merge) throw new Error("--merge takes no --app-url; it starts no app");
    try { if (!/^https?:$/.test(new URL(args.values["app-url"]).protocol)) throw 0; } catch { throw new Error(`--app-url "${args.values["app-url"]}" is not an http or https URL`); }
  }
  if (args.values.merge && !args.positionals.length) throw new Error("--merge was given no shard files");
} catch (e) {
  console.error(`quark-check refused the arguments: ${e.message}. Fix: see quark-check --help`);
  process.exit(2);
}
const files = args.positionals;
args = args.values;
let shard = null;
try {
  if (args.shard !== undefined) shard = parseShard(args.shard);
} catch (e) {
  console.error(e.message);
  process.exit(2);
}
if (args.help) { process.stdout.write(HELP); process.exit(0); }
if (!args.config) { console.error("quark-check refused to run: no --config was given. Fix: pass --config with the path of the app's quark.check.json"); process.exit(2); }
let config;
try {
  config = loadConfig(args.config);
} catch (e) {
  if (e instanceof ConfigError) { console.error(e.message); process.exit(2); }
  throw e;
}
const digest = configDigest(readFileSync(args.config, "utf8"));
if (args.merge) {
  let merged;
  try {
    const shardFiles = files.map((path) => ({ path, data: JSON.parse(readFileSync(path, "utf8")) }));
    merged = mergeShards(shardFiles, { digest });
    // The shards ran side by side or one after another: their wall times added up are the merged run's machine time.
    merged.wallMs = shardFiles.every((f) => typeof f.data.wallMs === "number") ? shardFiles.reduce((sum, f) => sum + f.data.wallMs, 0) : undefined;
  } catch (e) {
    console.error(e instanceof ShardError ? e.message : `quark-check could not read the shard files: ${e.message}`);
    process.exit(1);
  }
  const { results, startedAt, only, count, wallMs } = merged;
  const report = buildReport(config, results, { partial: !!only });
  if (args.json) writeFileSync(args.json, JSON.stringify({ tool: "quark-check", startedAt, config: args.config, widths: config.widths, levels: config.levels, mergedShards: count, wallMs, results, ...report }, null, 1));
  console.log(`quark-check: merged ${count} shards.\n${summarise(config, results, report, { wallMs, shards: count })}`);
  process.exit(report.exitCode);
}
const startedAt = new Date().toISOString();
let results, screens, wallMs;
try {
  ({ results, screens, wallMs } = await run(config, { only: args.only ? new RegExp(args.only) : null, shard, appUrl: args["app-url"], screenshots: args.screenshots, log: args.quiet ? () => {} : (m) => console.error(m) }));
} catch (e) {
  if (e instanceof ConfigError) { console.error(e.message); process.exit(2); }
  console.error(`quark-check could not run: ${e.message}`);
  process.exit(1);
}
const report = buildReport(config, results, { partial: !!args.only, shard });
const shardFields = shard ? { shard, configDigest: digest, only: args.only ?? null, screens } : {};
if (args.json) writeFileSync(args.json, JSON.stringify({ tool: "quark-check", startedAt, config: args.config, widths: config.widths, levels: config.levels, ...shardFields, wallMs, results, ...report }, null, 1));
console.log(summarise(config, results, report, { wallMs }));
process.exit(report.exitCode);
