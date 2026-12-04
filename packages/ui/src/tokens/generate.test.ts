import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { tokens as neutral } from "../generated/neutral-theme.js";
import { androidFileName, generatedFiles } from "./generate.js";
import type { Tokens } from "./types.js";

const withAndroid: Tokens = { ...neutral, targets: { android: { statusBar: "#123456", navigationBar: "#FFFFFF" } } };
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

describe("Android colour output", () => {
  it("names the file without a hyphen and prefixes colours q_ by default", () => {
    const files = generatedFiles(withAndroid, "tokens.json", "field-app");
    expect(Object.keys(files)).toContain("field_app_colors.xml");
    expect(Object.keys(files).some((f) => f.includes("-") && f.endsWith(".xml"))).toBe(false);
    expect(files["field_app_colors.xml"]).toContain('<color name="q_status_bar">#123456</color>');
  });

  it("takes a file name and a resource prefix, and refuses ones Android cannot use", () => {
    const files = generatedFiles(withAndroid, "tokens.json", "theme", undefined, { androidFile: "brand_colors.xml", androidPrefix: "app_" });
    expect(files["brand_colors.xml"]).toContain('<color name="app_navigation_bar">#FFFFFF</color>');
    expect(generatedFiles(withAndroid, "t.json", "theme", undefined, { androidPrefix: "" })["theme_colors.xml"]).toContain('<color name="status_bar">');
    expect(() => androidFileName("theme", { androidFile: "brand-colors.xml" })).toThrow(/not a usable Android resource file name/);
    expect(() => generatedFiles(withAndroid, "t.json", "theme", undefined, { androidPrefix: "Q-" })).toThrow(/not usable in a resource name/);
  });

  it("writes the Android file into its own directory from the command line", () => {
    const dir = mkdtempSync(join(tmpdir(), "quark-theme-cli-"));
    writeFileSync(join(dir, "tokens.json"), JSON.stringify(withAndroid));
    const args = ["tsx", join(root, "src", "cli.ts"), join(dir, "tokens.json"), "--out", join(dir, "theme"), "--name", "brand", "--android-out", join(dir, "res", "values"), "--android-prefix", "brand_"];
    execFileSync("pnpm", ["exec", ...args], { cwd: root });
    expect(existsSync(join(dir, "theme", "brand-theme.ts"))).toBe(true);
    expect(readFileSync(join(dir, "res", "values", "brand_colors.xml"), "utf8")).toContain('<color name="brand_status_bar">#123456</color>');
    expect(existsSync(join(dir, "theme", "brand_colors.xml"))).toBe(false);
    execFileSync("pnpm", ["exec", ...args, "--check"], { cwd: root });
  });
});
