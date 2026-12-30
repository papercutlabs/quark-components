import { theme } from "antd";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { tokens as neutral } from "./generated/neutral-theme.js";
import { LAYER_ORDER } from "./layers.js";
import { antdTheme, controlVars, cssVars, statusBackgrounds } from "./tokens/build.js";
import { contrastRatio } from "./tokens/contrast.js";
import type { Tokens } from "./tokens/types.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(root, "src", "quark.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const readTokens = (file: string) => JSON.parse(readFileSync(join(root, "tokens", file), "utf8")) as Tokens;
const SETS: Record<string, Tokens> = {
  neutral,
  pcl: readTokens("pcl.json"),
  synthetic: readTokens("synthetic-example.json"),
  dark: readTokens("synthetic-dark.json"),
  light: readTokens("fixture-light-tint.json"),
  info: readTokens("fixture-info-differs.json"),
};

describe("quark.css", () => {
  it("writes no colour: every colour is a --q- variable, transparent, the text's own colour (currentColor, q-spinner's ring), or a mix of them", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i);
    expect(css).not.toMatch(/:\s*(white|black|red|green|blue|grey|gray)\b/i);
    // currentColor only where the ring takes the words' colour; anywhere else a bare currentColor is a mistake.
    expect([...css.matchAll(/:\s*currentcolor\b/gi)].length).toBe(1);
  });

  it("writes no size a theme sets: the only lengths are line widths (1px, 2px), the 16px field floor, the two phone breakpoints, a field's own 1em and a code block's 20lh", () => {
    const lengths = new Set(css.match(/\b\d+(\.\d+)?(px|rem|em|lh|vh|vw|pt|ch)\b/g) ?? []);
    for (const length of lengths) expect(["0px", "1px", "2px", "16px", "575px", "599px", "1em", "20lh"], length).toContain(length);
  });

  it("puts the full-width colon after a q-kv key in Chinese, and lets the page set its own", () => {
    expect(css).toMatch(/\.q-kv > dt::after \{[^}]*content: var\(--q-kv-colon, ":"\)/);
    expect(css).toMatch(/\.q-kv:lang\(zh\) > dt::after \{[^}]*content: var\(--q-kv-colon, "："\)/);
  });

  it("references only q- classes and --q- variables that every generated theme defines, or that it reads with a fallback", () => {
    const code = css.replace(/"[^"]*"/g, '""');
    for (const selector of code.match(/\.[a-z][\w-]*/gi) ?? []) if (!/^\.\d/.test(selector)) expect(selector).toMatch(/^\.q-/);
    const used = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]!));
    expect([...used].every((name) => name.startsWith("--q-"))).toBe(true);
    // A variable only some themes write (the link colour) is read with a fallback every time.
    const required = new Set([...css.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]!));
    for (const [name, tokens] of Object.entries(SETS)) {
      const defined = cssVars(tokens);
      expect([...required].filter((v) => !(v in defined) && !v.startsWith("--q-lightbox-natural-")), name).toEqual([]);
    }
    // The bottom tabs' height is the app's, not the theme's: unset, it is 0 . The key colon is the page's
    // own when it sets one; unset, it is the language's (":" or "："). A record's depth is its row's own; unset, it is 0.
    expect([...used].filter((v) => !required.has(v) && !Object.values(SETS).every((t) => v in cssVars(t))).sort()).toEqual(
      ["--q-color-link", "--q-depth", "--q-kv-colon", "--q-layout-bottom-tabs-height"],
    );
    // The picture's own pixel size is quark-image.js's, set on the shown picture for q-lightbox--fill; until it is
    // set, the fill rule drops and the picture keeps its own size.
    expect([...required].filter((v) => v.startsWith("--q-lightbox-")).sort()).toEqual(["--q-lightbox-natural-height", "--q-lightbox-natural-width"]);
  });

  it("shows a notice when the theme is too old, hidden by a variable every current theme writes", () => {
    expect(css).toMatch(/html::before \{[^}]*display: var\(--q-classes-theme-0-1-18, block\)/);
    for (const tokens of Object.values(SETS)) {
      expect(cssVars(tokens)["--q-classes-theme-0-1-18"]).toBe("none");
      // Still written, so a 0.1.14 or 0.1.15 quark.css under a newer theme keeps its notice hidden.
      expect(cssVars(tokens)["--q-classes-theme"]).toBe("none");
      expect(cssVars(tokens)["--q-classes-theme-0-1-15"]).toBe("none");
    }
  });

  it("is all in @layer quark, after the layer order antd, quark, and holds no !important ", () => {
    const code = css.trim();
    expect(code.startsWith(`${LAYER_ORDER}\n@layer quark {`)).toBe(true);
    // The layer's block is the whole file: its brace closes last.
    const body = code.slice(`${LAYER_ORDER}\n@layer quark {`.length);
    let depth = 1;
    for (const [i, ch] of [...body].entries()) {
      if (ch === "{") depth += 1;
      if (ch === "}") depth -= 1;
      if (depth === 0) expect(i, "the layer closes before the end of the file").toBe(body.length - 1);
    }
    expect(depth).toBe(0);
    // Inside a layer an !important rule reverses priority: it would beat an app's own !important.
    expect(css).not.toMatch(/!\s*important/i);
  });

  it("puts the phone action bar directly above the app's bottom tabs, and leaves the safe area to them ", () => {
    const phone = css.slice(css.indexOf("@media (max-width: 599px) {\n  .q-page-header__actions {"));
    const rule = phone.slice(0, phone.indexOf("}"));
    expect(rule).toContain("position: fixed;");
    expect(rule).toContain("bottom: var(--q-layout-bottom-tabs-height, 0px);");
    expect(rule).toContain(
      "padding: var(--q-space-3) var(--q-space-4) calc(var(--q-space-3) + max(0px, env(safe-area-inset-bottom) - var(--q-layout-bottom-tabs-height, 0px)));",
    );
    // No outer margin: the bar is placed by its offset, never pushed by a margin.
    expect(rule).not.toMatch(/margin/);
  });

  it("draws the page header's trail in the link colour with a muted separator, and on a phone only its last step, with the chevron, on one line", () => {
    const rule = (selector: string, from = css) => {
      const at = from.indexOf(`${selector} {`);
      expect(at, selector).toBeGreaterThanOrEqual(0);
      return from.slice(at, from.indexOf("}", at));
    };
    expect(rule(".q-page-header__trail-link")).toContain("color: var(--q-color-link, var(--q-color-primary));");
    expect(rule(".q-page-header__trail-separator")).toContain("color: var(--q-color-muted);");
    // The chevron is for the phone alone.
    expect(rule(".q-page-header__trail-chevron")).toContain("display: none;");
    const phone = css.slice(css.indexOf("@media (max-width: 599px) {\n  .q-page-header__trail"));
    expect(phone.length).toBeLessThan(css.length);
    const block = phone.slice(0, phone.indexOf("\n}\n"));
    expect(rule(".q-page-header__trail-step:not(:last-child)", block)).toContain("display: none;");
    expect(rule(".q-page-header__trail-separator", block)).toContain("display: none;");
    expect(rule(".q-page-header__trail-chevron", block)).toContain("display: inline-flex;");
    expect(rule(".q-page-header__trail-list", block)).toContain("flex-wrap: nowrap;");
    const label = rule(".q-page-header__trail-label", block);
    for (const d of ["overflow: hidden;", "text-overflow: ellipsis;", "white-space: nowrap;"]) expect(label).toContain(d);
  });

  it("is a package export, copied into dist by the build", () => {
    const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { exports: Record<string, string>; scripts: Record<string, string> };
    expect(manifest.exports["./quark.css"]).toBe("./dist/quark.css");
    expect(manifest.scripts.build).toContain("cp src/quark.css dist/quark.css");
  });
});

describe("the derived control variables", () => {
  // Ant's own design tokens for the same theme: the generator's mirror of Ant's derivations must agree.
  for (const [name, tokens] of Object.entries(SETS)) {
    it(`equal Ant's own derived tokens for the ${name} set`, () => {
      const ant = theme.getDesignToken(antdTheme(tokens) as Parameters<typeof theme.getDesignToken>[0]);
      const vars = controlVars(tokens);
      const hex = (c: string) => c.toUpperCase();
      expect(vars["--q-control-height"]).toBe(`${ant.controlHeight}px`);
      expect(vars["--q-control-space-xs"]).toBe(`${ant.paddingXS}px`);
      expect(vars["--q-control-space-sm"]).toBe(`${ant.paddingSM}px`);
      expect(vars["--q-control-space-md"]).toBe(`${ant.padding}px`);
      expect(vars["--q-control-space-lg"]).toBe(`${ant.paddingLG}px`);
      expect(vars["--q-control-height-large"]).toBe(`${ant.controlHeightLG}px`);
      expect(vars["--q-control-size-small"]).toBe(`${ant.fontSizeSM}px`);
      expect(vars["--q-control-size-large"]).toBe(`${ant.fontSizeLG}px`);
      expect(parseFloat(vars["--q-control-line-height"]!)).toBeCloseTo(ant.lineHeight * ant.fontSize, 6);
      expect(parseFloat(vars["--q-control-line-height-small"]!)).toBeCloseTo(ant.lineHeightSM * ant.fontSizeSM, 6);
      expect(parseFloat(vars["--q-control-line-height-large"]!)).toBeCloseTo(ant.lineHeightLG * ant.fontSizeLG, 6);
      expect(Number(vars["--q-control-line-ratio"])).toBeCloseTo(ant.lineHeight, 9);
      expect(vars["--q-control-radius-small"]).toBe(`${ant.borderRadiusSM}px`);
      expect(vars["--q-control-radius-large"]).toBe(`${ant.borderRadiusLG}px`);
      expect(vars["--q-control-dot-size"]).toBe(`${ant.fontSizeSM / 2}px`);
      expect(vars["--q-color-line-soft"]).toBe(hex(ant.colorBorderSecondary));
      expect(vars["--q-color-line-disabled"]).toBe(hex(ant.colorBorderDisabled));
      expect(vars["--q-color-split"]!.replace(/\s/g, "")).toBe(ant.colorSplit.replace(/\s/g, ""));
      expect(vars["--q-warning-border"]).toBe(hex(ant.colorWarningBorder));
      expect(vars["--q-danger-border"]).toBe(hex(ant.colorErrorBorder));
      expect(vars["--q-success-border"]).toBe(hex(ant.colorSuccessBorder));
      expect(vars["--q-control-border-hover"]).toBe(hex(ant.colorPrimaryHover));
      // The buttons' faint shadow: Ant's own pale outline colours, derived as Ant does when the theme leaves
      // the outline tokens (set for the field focus ring) and the replaced status backgrounds alone.
      const config = antdTheme(tokens);
      const { controlOutline: _ring, colorErrorOutline: _errorRing, colorWarningOutline: _warningRing, ...withoutRings } = config.token;
      for (const key of Object.keys(statusBackgrounds(tokens))) delete withoutRings[key];
      if (tokens.base.status.danger.bg) withoutRings.colorErrorBg = tokens.base.status.danger.bg;
      const antPale = theme.getDesignToken({ ...config, token: withoutRings } as Parameters<typeof theme.getDesignToken>[0]);
      expect(vars["--q-control-outline"]!.replace(/\s/g, "")).toBe(antPale.controlOutline.replace(/\s/g, ""));
      expect(vars["--q-danger-outline"]!.replace(/\s/g, "")).toBe(antPale.colorErrorOutline.replace(/\s/g, ""));
      expect(config.components?.Button?.primaryShadow).toBe(`0 2px 0 ${vars["--q-control-outline"]}`);
      expect(config.components?.Button?.dangerShadow).toBe(`0 2px 0 ${vars["--q-danger-outline"]}`);
      expect(vars["--q-danger-border-hover"]).toBe(hex(ant.colorErrorBorderHover));
      expect(vars["--q-control-shadow-raised"]!.replace(/\s+/g, " ").trim()).toBe(ant.boxShadowTertiary.replace(/\s+/g, " ").trim());
      // The outlined button's hover and pressed text: Ant's own where it keeps 4.5:1 on the surface.
      const { components } = antdTheme(tokens);
      for (const [state, antShade, link] of [["hover", components?.Button?.colorPrimaryHover ?? ant.colorPrimaryHover, ant.colorLinkHover], ["active", components?.Button?.colorPrimaryActive ?? ant.colorPrimaryActive, ant.colorLinkActive]] as const) {
        const own = hex(String(antShade));
        const expected = contrastRatio(own, hex(ant.colorBgContainer)) >= 4.5 ? own : hex(link);
        expect(vars[`--q-control-outlined-${state}`]).toBe(expected);
        expect(contrastRatio(vars[`--q-control-outlined-${state}`]!, hex(ant.colorBgContainer))).toBeGreaterThanOrEqual(4.5);
      }
      // The success and warning pairs the pill and banner use are Ant's own when the tokens give them.
      const all = cssVars(tokens);
      expect(hex(all["--q-success-fg"]!)).toBe(hex(ant.colorSuccess));
      if (tokens.base.status.success) expect(hex(all["--q-success-bg"]!)).toBe(hex(ant.colorSuccessBg));
      else expect(contrastRatio(all["--q-success-fg"]!, all["--q-success-bg"]!)).toBeGreaterThanOrEqual(4.5);
      expect(hex(all["--q-warning-fg"]!)).toBe(hex(ant.colorWarning));
      expect(hex(all["--q-warning-bg"]!)).toBe(hex(ant.colorWarningBg));
    });
  }

  it("follows an explicit targets.antd value for a derived token, and not Quark's space tokens", () => {
    const own: Tokens = {
      ...neutral,
      base: { ...neutral.base, space: { "1": 5, "2": 10, "3": 15, "4": 20, "5": 30, "6": 40 } },
      targets: { antd: { controlHeight: 36, fontSizeSM: 13, borderRadiusLG: 12, colorBorderSecondary: "#E0E0E0", colorErrorBorder: "#FF0000", paddingSM: 14 } },
    };
    const ant = theme.getDesignToken(antdTheme(own) as Parameters<typeof theme.getDesignToken>[0]);
    const vars = controlVars(own);
    expect(vars["--q-control-height"]).toBe(`${ant.controlHeight}px`);
    expect(vars["--q-control-size-small"]).toBe(`${ant.fontSizeSM}px`);
    expect(vars["--q-control-radius-large"]).toBe(`${ant.borderRadiusLG}px`);
    expect(vars["--q-color-line-soft"]).toBe(ant.colorBorderSecondary.toUpperCase());
    expect(vars["--q-danger-border"]).toBe(ant.colorErrorBorder.toUpperCase());
    expect(vars["--q-control-space-sm"]).toBe(`${ant.paddingSM}px`);
    expect(vars["--q-control-space-lg"]).toBe(`${ant.paddingLG}px`);
  });

  it("takes the button's hover and active fills from the theme's Button overrides, or Ant's shades", () => {
    for (const tokens of Object.values(SETS)) {
      const { token, components } = antdTheme(tokens);
      const ant = theme.getDesignToken({ token } as Parameters<typeof theme.getDesignToken>[0]);
      const vars = controlVars(tokens);
      expect(vars["--q-color-primary-hover"]!.toUpperCase()).toBe(String(components?.Button?.colorPrimaryHover ?? ant.colorPrimaryHover).toUpperCase());
      expect(vars["--q-color-primary-active"]!.toUpperCase()).toBe(String(components?.Button?.colorPrimaryActive ?? ant.colorPrimaryActive).toUpperCase());
      expect(vars["--q-danger-fill-hover"]!.toUpperCase()).toBe(String(components?.Button?.colorErrorHover ?? ant.colorErrorHover).toUpperCase());
      expect(vars["--q-danger-fill-active"]!.toUpperCase()).toBe(String(components?.Button?.colorErrorActive ?? ant.colorErrorActive).toUpperCase());
    }
  });
});
