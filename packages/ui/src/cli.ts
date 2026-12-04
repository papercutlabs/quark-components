#!/usr/bin/env node
// quark-theme: generate a product's Ant Design theme, CSS variables and native colour
// constants from its one tokens file. `--check` fails when a generated file is stale.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generatedFiles } from "./tokens/generate.js";
import type { Tokens } from "./tokens/types.js";

const USAGE =
  "Usage: quark-theme <tokens.json> --out <directory> [--name <file prefix>] [--types-from <module>] [--android-out <directory>] [--android-file <name>.xml] [--android-prefix <prefix>] [--check]";
const VALUE_FLAGS = ["--out", "--name", "--types-from", "--android-out", "--android-file", "--android-prefix"];

function main(argv: string[]): number {
  const args = [...argv];
  const check = args.includes("--check");
  const flag = (name: string) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const source = args.find((a, i) => !a.startsWith("--") && !VALUE_FLAGS.includes(args[i - 1] ?? ""));
  const out = flag("--out");
  const name = flag("--name") ?? "theme";
  if (!source || !out) {
    console.error(`quark-theme refused: a tokens file and --out are both needed.\n${USAGE}`);
    return 2;
  }
  const tokens = JSON.parse(readFileSync(source, "utf8")) as Tokens;
  const androidOptions = { androidFile: flag("--android-file"), androidPrefix: flag("--android-prefix") };
  let files: Record<string, string>;
  try {
    files = generatedFiles(tokens, source, name, flag("--types-from"), androidOptions);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
  const androidOut = flag("--android-out") ?? out;
  const androidFile = Object.keys(files).find((f) => f.endsWith(".xml"));
  const stale: string[] = [];
  if (!check) {
    mkdirSync(out, { recursive: true });
    if (androidFile) mkdirSync(androidOut, { recursive: true });
  }
  for (const [file, body] of Object.entries(files)) {
    const path = join(file === androidFile ? androidOut : out, file);
    if (check) {
      if (!existsSync(path) || readFileSync(path, "utf8") !== body) stale.push(path);
    } else writeFileSync(path, body);
  }
  if (stale.length) {
    console.error(`quark-theme refused: generated theme files are out of date: ${stale.join(", ")}. They are generated from ${source}; run quark-theme without --check to rewrite them.`);
    return 1;
  }
  console.log(check ? `Theme files match ${source}.` : `Wrote ${Object.keys(files).map((f) => join(f === androidFile ? androidOut : out, f)).join(", ")}.`);
  return 0;
}

process.exitCode = main(process.argv.slice(2));
