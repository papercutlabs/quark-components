import { inQuarkLayer } from "../layers.js";
import { buildTheme, cssText } from "./build.js";
import type { Tokens } from "./types.js";

export type AndroidOptions = {
  /** The Android resource file name. Default: `<name>_colors.xml`, with hyphens in the name made underscores. */
  androidFile?: string;
  /** The prefix of every Android colour name. Default `q_`. Lower-case letters, digits and underscores. */
  androidPrefix?: string;
};

const ANDROID_NAME = /^[a-z][a-z0-9_]*$/;

/** The Android colour resource file name for a theme name: Android resource names allow no hyphen. */
export function androidFileName(name: string, options: AndroidOptions = {}): string {
  const file = options.androidFile ?? `${name.replace(/-/g, "_").toLowerCase()}_colors.xml`;
  if (!ANDROID_NAME.test(file.replace(/\.xml$/, "")) || !file.endsWith(".xml"))
    throw new Error(`quark-theme refused: "${file}" is not a usable Android resource file name. Use lower-case letters, digits and underscores, ending .xml.`);
  return file;
}

/** The generated files for one tokens file, keyed by file name. Pure: the CLI writes them. */
export function generatedFiles(tokens: Tokens, source: string, name: string, typesFrom = "@pcl/quark-ui/tokens", options: AndroidOptions = {}): Record<string, string> {
  const header = `Generated from ${source} by quark-theme (@pcl/quark-ui). Do not edit; change the tokens and run quark-theme again.`;
  const built = buildTheme(tokens);
  const json = (value: unknown) => JSON.stringify(value, null, 2);
  const files: Record<string, string> = {
    [`${name}-theme.ts`]:
      `// ${header}\n` +
      `import type { ThemeConfig } from "antd";\n` +
      `import type { Tokens } from "${typesFrom}";\n\n` +
      `/** The tokens this file was generated from. Pass them to ThemeProvider. */\n` +
      `export const tokens: Tokens = ${json(tokens)};\n\n` +
      `/** Ant Design 6 theme. */\n` +
      `export const antdTheme: ThemeConfig = ${json(built.antd)};\n\n` +
      `/** CSS variables, the same values as ${name}.css. */\n` +
      `export const cssVars: Record<string, string> = ${json(built.cssVars)};\n\n` +
      `/** For code that cannot read CSS variables (map lines, the browser theme colour, the web manifest, a native shell). */\n` +
      `export const native = ${json(built.native)} as const;\n`,
    [`${name}.css`]: `/* ${header} */\n${inQuarkLayer(cssText(built.cssVars))}`,
  };
  const android = Object.entries(built.native.android);
  if (android.length) {
    const prefix = options.androidPrefix ?? "q_";
    if (prefix !== "" && !/^[a-z][a-z0-9_]*$/.test(prefix))
      throw new Error(`quark-theme refused: the Android prefix "${prefix}" is not usable in a resource name. Use lower-case letters, digits and underscores, starting with a letter.`);
    files[androidFileName(name, options)] =
      `<?xml version="1.0" encoding="utf-8"?>\n<!-- ${header} -->\n<resources>\n` +
      android.map(([k, v]) => `    <color name="${prefix}${k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase())}">${v}</color>`).join("\n") +
      `\n</resources>\n`;
  }
  return files;
}
