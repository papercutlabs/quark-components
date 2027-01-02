import { render, screen } from "@testing-library/react";
import { Empty, Select, theme, type ConfigProviderProps } from "antd";
import de_DE from "antd/es/locale/de_DE.js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { useLayoutEffect } from "react";
import { describe, expect, it } from "vitest";
import { tokens as neutral } from "./generated/neutral-theme.js";
import { BrandMark, quarkRenderEmpty, ThemeProvider } from "./theme-provider.js";
import { generate } from "@ant-design/colors";
import { FastColor } from "@ant-design/fast-color";
import { antdTheme, cssVars, nativeConstants, sidebarColours, withCjkFallback } from "./tokens/build.js";
import { contrastRatio, textContrastPairs } from "./tokens/contrast.js";
import { LAYER_ORDER } from "./layers.js";
import { generatedFiles } from "./tokens/generate.js";
import type { Tokens } from "./tokens/types.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readTokens = (file: string) => JSON.parse(readFileSync(join(root, "tokens", file), "utf8")) as Tokens;
const synthetic = readTokens("synthetic-example.json");
const dark = readTokens("synthetic-dark.json");
const light = readTokens("fixture-light-tint.json");
const infoDiffers = readTokens("fixture-info-differs.json");
const pcl = readTokens("pcl.json");

function PrimaryProbe() {
  const { token } = theme.useToken();
  return (
    <>
      <output aria-label="primary">{token.colorPrimary}</output>
      <output aria-label="font size">{String(token.fontSize)}</output>
    </>
  );
}

describe("ThemeProvider", () => {
  it("themes Ant components from the neutral tokens by default", () => {
    render(
      <ThemeProvider>
        <PrimaryProbe />
      </ThemeProvider>,
    );
    expect(screen.getByLabelText("primary").textContent?.toLowerCase()).toBe(neutral.brand.primary.value.toLowerCase());
    expect(screen.getByLabelText("font size")).toHaveTextContent("14");
  });

  it("accepts a product's own tokens and writes them as CSS variables", () => {
    const target = document.createElement("div");
    render(
      <ThemeProvider tokens={synthetic} target={target}>
        <PrimaryProbe />
      </ThemeProvider>,
    );
    expect(screen.getByLabelText("primary").textContent?.toLowerCase()).toBe(synthetic.brand.primary.value.toLowerCase());
    expect(target.style.getPropertyValue("--q-color-primary")).toBe(synthetic.brand.primary.value);
    expect(target.style.getPropertyValue("--q-state-open")).toBe(synthetic.states!.open!.band);
  });
});

describe("ThemeProvider cascade layers ", () => {
  it("writes Ant's styles in @layer antd and Quark's in @layer quark, after the order antd, quark", () => {
    render(
      <ThemeProvider>
        <Empty />
      </ThemeProvider>,
    );
    const ant = [...document.head.querySelectorAll("style[data-css-hash]")].map((s) => s.textContent ?? "").filter(Boolean);
    expect(ant.length).toBeGreaterThan(0);
    // @ant-design/cssinjs writes two kinds of block outside the layer: Ant's CSS variable blocks
    // (.css-var-<hash> { --ant-...: ... }) and its @keyframes. Neither sets a property on an element that
    // an app rule could lose to.
    const varsOnly = (css: string) =>
      css.trimStart().startsWith("@keyframes") || [...css.matchAll(/\{([^{}]*)\}/g)].every((m) => m[1]!.split(";").filter(Boolean).every((d) => d.trim().startsWith("--ant-")));
    const layered = ant.filter((css) => css.trimStart().startsWith("@layer antd"));
    expect(layered.length).toBeGreaterThan(0);
    for (const css of ant.filter((c) => !layered.includes(c))) expect(varsOnly(css), css.slice(0, 120)).toBe(true);
    const quark = [...document.head.querySelectorAll("style[data-quark]")].map((s) => s.textContent ?? "").filter(Boolean);
    expect(quark.length).toBeGreaterThan(0);
    for (const css of quark) expect(css.startsWith(`${LAYER_ORDER}\n@layer quark {`)).toBe(true);
  });

  it("writes each generated theme CSS file in @layer quark, after the order", () => {
    const css = generatedFiles(neutral, "tokens/neutral.json", "neutral")["neutral.css"]!;
    expect(css).toContain(`${LAYER_ORDER}\n@layer quark {\n:root {`);
  });
});

describe("ThemeProvider locale", () => {
  it("passes an Ant locale to Ant's components, so a product needs no second provider", () => {
    const { unmount } = render(
      <ThemeProvider locale={de_DE as unknown as ConfigProviderProps["locale"]}>
        <Empty />
      </ThemeProvider>,
    );
    expect(screen.getAllByText("Keine Daten").length).toBeGreaterThan(0);
    unmount();
    render(
      <ThemeProvider>
        <Empty />
      </ThemeProvider>,
    );
    expect(screen.getAllByText("No data").length).toBeGreaterThan(0);
    expect(screen.queryAllByText("Keine Daten")).toHaveLength(0);
  });
});

describe("BrandMark", () => {
  it("shows the product's logo and name from its tokens", () => {
    const product: Tokens = { ...synthetic, product: { name: "Desk", logo: { src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", alt: "Desk mark" } } };
    render(
      <ThemeProvider tokens={product}>
        <BrandMark />
      </ThemeProvider>,
    );
    expect(screen.getByRole("img", { name: "Desk mark" })).toBeInTheDocument();
    expect(screen.getByText("Desk")).toBeInTheDocument();
  });

  it("renders nothing for the neutral theme, which has no brand", () => {
    const { container } = render(
      <ThemeProvider>
        <BrandMark />
      </ThemeProvider>,
    );
    expect(container.textContent).toBe("");
  });
});

describe("the token contract", () => {
  it("keeps the generated neutral files in step with tokens/neutral.json", () => {
    const files = generatedFiles(readTokens("neutral.json"), "tokens/neutral.json", "neutral", "../tokens/types.js");
    for (const [file, body] of Object.entries(files)) {
      expect(readFileSync(join(root, "src", "generated", file), "utf8"), file).toBe(body);
    }
  });

  it("gives the neutral theme a 14px base, weights 400 and 600, and one primary colour", () => {
    const token = antdTheme(neutral).token;
    expect(token.fontSize).toBe(14);
    expect(neutral.base.type.weight).toEqual({ regular: 400, strong: 600 });
    expect(token.fontWeightStrong).toBe(600);
    expect(Object.keys(neutral.brand)).toEqual(["primary"]);
    expect(neutral.product).toBeUndefined();
  });

  it.each([
    ["neutral", neutral],
    ["PcL house", pcl],
    ["synthetic example", synthetic],
    ["synthetic dark", dark],
    ["light fixture", light],
    ["info-differs fixture", infoDiffers],
  ])("meets WCAG AA (4.5:1) for every text colour in the %s tokens", (_name, tokens) => {
    const failing = textContrastPairs(tokens).filter((pair) => pair.ratio < 4.5);
    expect(failing).toEqual([]);
  });

  it("lets a product's explicit Ant values win over the derived ones, and keeps muted text readable", () => {
    const product: Tokens = { ...synthetic, targets: { antd: { colorInfo: synthetic.base.neutral.muted, controlHeight: 36 } } };
    const token = antdTheme(product).token;
    expect(token.colorInfo).toBe(synthetic.base.neutral.muted);
    expect(token.controlHeight).toBe(36);
    expect(token.colorPrimary).toBe(synthetic.brand.primary.value);
    expect(token.colorTextPlaceholder).toBe(synthetic.base.neutral.muted);
  });

  it("puts a self-hosted font variable in front of the family", () => {
    const product: Tokens = { ...synthetic, base: { ...synthetic.base, type: { ...synthetic.base.type, family: { ...synthetic.base.type.family, bodyVariable: "--font-body" } } } };
    expect(antdTheme(product).token.fontFamily).toBe(`var(--font-body), ${withCjkFallback(synthetic.base.type.family.body)}`);
    expect(cssVars(product)["--q-font"]).toBe(`var(--font-body), ${withCjkFallback(synthetic.base.type.family.body)}`);
  });

  it("adds the Chinese faces a font list lacks, before its generic family", () => {
    expect(withCjkFallback("Inter, Arial, sans-serif")).toBe("Inter, Arial, 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif");
    expect(withCjkFallback("Inter")).toBe("Inter, 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei'");
    expect(withCjkFallback("Inter, \"Noto Sans SC\", sans-serif")).toBe("Inter, \"Noto Sans SC\", 'PingFang SC', 'Microsoft YaHei', sans-serif");
    const all = "Inter, 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif";
    expect(withCjkFallback(all)).toBe(all);
    for (const set of [neutral]) expect(cssVars(set)["--q-font"]).toContain("'PingFang SC'");
  });
});

describe("statusTone", () => {
  it("gives the token colour for each status tone, and a product state colour when the tokens define it", async () => {
    const { statusTone } = await import("./tokens/status.js");
    expect(statusTone(neutral, "neutral")).toBe(neutral.base.neutral.muted);
    expect(statusTone(neutral, "progress")).toBe(neutral.brand.primary.value);
    expect(statusTone(neutral, "warning")).toBe(neutral.base.status.warning.fg);
    expect(statusTone(neutral, "danger")).toBe(neutral.base.status.danger.fill);
    expect(statusTone(neutral, "success")).toBe(neutral.base.status.success!.fg);
    expect(statusTone(synthetic, "state:open")).toBe(synthetic.states!.open!.band);
    expect(statusTone(neutral, "state:open")).toBe(neutral.base.neutral.muted);
    const noSuccess: Tokens = { ...neutral, base: { ...neutral.base, status: { warning: neutral.base.status.warning, danger: neutral.base.status.danger } } };
    expect(statusTone(noSuccess, "success")).toBe(neutral.brand.primary.value);
  });
});

describe("the generated Ant theme on a dark token set", () => {
  it("puts popups, containers and the page on the token surfaces, not Ant's white default", () => {
    const token = antdTheme(dark).token;
    expect(token.colorBgElevated).toBe(dark.base.neutral.surface);
    expect(token.colorBgContainer).toBe(dark.base.neutral.surface);
    expect(token.colorBgBase).toBe(dark.base.neutral.surface);
    expect(token.colorBgLayout).toBe(dark.base.neutral.ground);
  });

  it.each([
    ["synthetic dark", dark],
    ["neutral", neutral],
    ["synthetic", synthetic],
    ["light fixture (fails a fixed 14% tint)", light],
  ])("keeps selected dropdown text (ink) and selected menu text (primary) at 4.5:1 or better on the selected tints, on the %s set", (_name, set) => {
    const token = antdTheme(set).token;
    for (const key of ["controlItemBgActive", "controlItemBgActiveHover"]) {
      for (const text of [set.base.neutral.ink, set.brand.primary.value]) {
        expect(contrastRatio(text, String(token[key])), `${text} on ${key} ${token[key]}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("gives primary and danger buttons the text colour the tokens pair with their fills, without touching colorTextLightSolid", () => {
    const theme = antdTheme(dark);
    expect(theme.components?.Button).toMatchObject({ primaryColor: dark.brand.primary.on, dangerColor: dark.base.status.danger.onFill });
    expect(theme.token.colorTextLightSolid).toBeUndefined();
  });
});

describe("links", () => {
  function LinkProbe() {
    const { token } = theme.useToken();
    return (
      <>
        <output aria-label="link">{token.colorLink}</output>
        <output aria-label="link hover">{token.colorLinkHover}</output>
        <output aria-label="link active">{token.colorLinkActive}</output>
        <output aria-label="primary hover">{token.colorPrimaryHover}</output>
        <output aria-label="primary active">{token.colorPrimaryActive}</output>
      </>
    );
  }

  const FIVE = [
    ["neutral", neutral],
    ["PcL house", pcl],
    ["synthetic", synthetic],
    ["dark", dark],
    ["light", light],
    ["info differs from primary", infoDiffers],
  ] as const;

  it.each(FIVE)("are the link colour (the primary unless the tokens give one) at rest, and keep 4.5:1 on the surface and page ground when hovered or active, under the %s set", (_name, set) => {
    const { unmount } = render(
      <ThemeProvider tokens={set}>
        <LinkProbe />
      </ThemeProvider>,
    );
    const read = (label: string) => screen.getByLabelText(label).textContent!.toUpperCase();
    expect(read("link")).toBe((set.brand.link ?? set.brand.primary).value.toUpperCase());
    const n = set.base.neutral;
    for (const state of ["link hover", "link active"]) {
      const colour = read(state);
      expect(Math.min(contrastRatio(colour, n.surface), contrastRatio(colour, n.ground)), `${state} ${colour}`).toBeGreaterThanOrEqual(4.5);
    }
    // Where the primary's own hover shade already passes, the link hover is that shade (for a set without its own link colour).
    const own = read("primary hover");
    if (!set.brand.link && Math.min(contrastRatio(own, n.surface), contrastRatio(own, n.ground)) >= 4.5) expect(read("link hover")).toBe(own);
    unmount();
  });

  it.each(FIVE)("keeps the primary button's text at 4.5:1 on its hover and active backgrounds, changing only shades that fail, under the %s set", (_name, set) => {
    const button = antdTheme(set).components!.Button as Record<string, string>;
    const shades = generate(set.brand.primary.value);
    const hover = button.colorPrimaryHover ?? shades[4]!;
    const active = button.colorPrimaryActive ?? shades[6]!;
    expect(contrastRatio(set.brand.primary.on, hover), `hover ${hover}`).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(set.brand.primary.on, active), `active ${active}`).toBeGreaterThanOrEqual(4.5);
    if (contrastRatio(set.brand.primary.on, shades[4]!) >= 4.5) expect(button.colorPrimaryHover).toBeUndefined();
    if (contrastRatio(set.brand.primary.on, shades[6]!) >= 4.5) expect(button.colorPrimaryActive).toBeUndefined();
  });

  it("can still be given their own colour through targets.antd", () => {
    const own: Tokens = { ...infoDiffers, targets: { antd: { ...infoDiffers.targets!.antd, colorLink: "#0B5CAD" } } };
    expect(antdTheme(own).token.colorLink).toBe("#0B5CAD");
  });
});

describe("destructive actions (danger buttons, menu and dropdown items)", () => {
  const SETS = [
    ["neutral", neutral],
    ["synthetic", synthetic],
    ["dark", dark],
    ["light", light],
    ["info differs from primary", infoDiffers],
  ] as const;

  it.each(SETS)("keep every danger text at 4.5:1 at rest, hovered and pressed, under the %s set", (_name, set) => {
    const theme = antdTheme(set);
    const button = theme.components!.Button as Record<string, string>;
    const menu = (theme.components!.Menu ?? {}) as Record<string, string>;
    const dropdown = (theme.components!.Dropdown ?? {}) as Record<string, string>;
    const n = set.base.neutral;
    const { fill, onFill } = set.base.status.danger;
    const shades = generate(fill);
    const hover = button.colorErrorHover ?? shades[4]!;
    const active = button.colorErrorActive ?? shades[6]!;
    // The text button's hover wash is Ant's colorErrorBg: the tokens' danger.bg when given, else Ant's palette step 1.
    const bgHover = button.colorErrorBg ?? set.base.status.danger.bg ?? shades[0]!;
    const bgActive = button.colorErrorBgActive ?? shades[2]!;
    const pairs: [string, string, string][] = [
      ["primary danger button hovered", onFill, hover],
      ["primary danger button pressed", onFill, active],
      ["default danger button hovered", hover, n.surface],
      ["default danger button pressed", active, n.surface],
      ["link danger button hovered", hover, n.ground],
      ["link danger button pressed", active, n.ground],
      ["text danger button at rest, on its hover wash", fill, bgHover],
      ["text danger button hovered", hover, bgHover],
      ["text danger button pressed", active, bgActive],
    ];
    const menuText = menu.dangerItemColor ?? fill;
    for (const bg of [n.surface, String(theme.token.controlItemBgActive)]) pairs.push([`danger menu item on ${bg}`, menuText, bg]);
    pairs.push(["danger dropdown item hovered", dropdown.colorTextLightSolid ?? "#FFFFFF", fill]);
    for (const [what, text, bg] of pairs) expect(contrastRatio(text, bg), `${what}: ${text} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });

  it.each(SETS)("change only the danger shades that fail, under the %s set", (_name, set) => {
    const button = antdTheme(set).components!.Button as Record<string, string>;
    const n = set.base.neutral;
    const { fill, onFill } = set.base.status.danger;
    const shades = generate(fill);
    const passes = (c: string, bg: string) => Math.min(contrastRatio(onFill, c), contrastRatio(c, n.surface), contrastRatio(c, n.ground), contrastRatio(c, bg)) >= 4.5;
    const washBase = set.base.status.danger.bg ?? shades[0]!;
    if (passes(shades[4]!, button.colorErrorBg ?? washBase)) expect(button.colorErrorHover).toBeUndefined();
    if (passes(shades[6]!, button.colorErrorBgActive ?? shades[2]!)) expect(button.colorErrorActive).toBeUndefined();
    if (contrastRatio(fill, washBase) >= 4.5) expect(button.colorErrorBg).toBeUndefined();
  });
});

describe("system tokens: danger tint, raised shadow, tap target and column width", () => {
  const SETS = [
    ["neutral", neutral],
    ["synthetic", synthetic],
    ["dark", dark],
    ["light", light],
    ["info differs from primary", infoDiffers],
  ] as const;

  it("gives the neutral theme the four tokens as CSS variables, and the Ant equivalents", () => {
    const vars = cssVars(neutral);
    expect(vars["--q-danger-fg"]).toBe(neutral.base.status.danger.fg);
    expect(vars["--q-danger-bg"]).toBe(neutral.base.status.danger.bg);
    expect(vars["--q-shadow-raised"]).toBe(neutral.base.shadow!.raised);
    expect(vars["--q-layout-tap-target"]).toBe("48px");
    expect(vars["--q-layout-column-width"]).toBe("480px");
    const token = antdTheme(neutral).token;
    expect(token.colorErrorBg).toBe(neutral.base.status.danger.bg);
    expect(token.boxShadowTertiary).toBe(neutral.base.shadow!.raised);
    expect(nativeConstants(neutral).color.dangerFg).toBe(neutral.base.status.danger.fg);
    expect(textContrastPairs(neutral).find((p) => p.role === "danger text on danger background")).toMatchObject({ text: neutral.base.status.danger.fill, background: neutral.base.status.danger.bg });
  });

  it.each(SETS)("keeps danger tint text at 4.5:1 on the danger background and on the surface, under the %s set", (_name, set) => {
    const pairs = textContrastPairs(set).filter((p) => p.role.startsWith("danger tint text"));
    expect(pairs.map((p) => p.role)).toEqual(["danger tint text on danger background", "danger tint text on surface"]);
    for (const pair of pairs) expect(pair.ratio, pair.role).toBeGreaterThanOrEqual(4.5);
    expect(pairs[0]!.text).toBe(cssVars(set)["--q-danger-fg"]);
    expect(pairs[0]!.background).toBe(cssVars(set)["--q-danger-bg"]);
  });

  it("fills in defaults for a token file written for 0.1.12, and themes Ant exactly as before", () => {
    const old: Tokens = JSON.parse(JSON.stringify(synthetic));
    expect(old.base.status.danger.fg).toBeUndefined();
    expect(old.base.shadow).toBeUndefined();
    expect(old.base.layout).toBeUndefined();
    const vars = cssVars(old);
    expect(vars["--q-danger-fg"]).toBe(old.base.status.danger.fill);
    expect(contrastRatio(vars["--q-danger-fg"]!, vars["--q-danger-bg"]!)).toBeGreaterThanOrEqual(4.5);
    expect(vars["--q-danger-bg"]).not.toBe(old.base.neutral.surface.toUpperCase());
    expect(vars["--q-shadow-raised"]).toMatch(/^0 1px 2px #[0-9A-F]{8}, 0 2px 8px #[0-9A-F]{8}$/);
    expect(vars["--q-layout-tap-target"]).toBe("48px");
    expect(vars["--q-layout-column-width"]).toBe("480px");
    const token = antdTheme(old).token;
    expect(token.colorErrorBg).toBeUndefined();
    expect(token.boxShadowTertiary).toBeUndefined();
    expect(nativeConstants(old).color.dangerFg).toBe(old.base.status.danger.fill);
    expect(textContrastPairs(old).some((p) => p.role === "danger text on danger background")).toBe(false);
    expect(nativeConstants(old)).toEqual(nativeConstants({ ...old, base: { ...old.base, shadow: { raised: "none" }, layout: { tapTarget: 44, columnWidth: 600 } } }));
  });

  it("casts the default raised shadow in the darkest neutral, so a dark set gets no light glow", () => {
    expect(cssVars(dark)["--q-shadow-raised"]).toContain(dark.base.neutral.ground.toUpperCase());
    expect(cssVars(synthetic)["--q-shadow-raised"]).toContain(synthetic.base.neutral.ink.toUpperCase());
  });

  it("takes a product's own values", () => {
    const own: Tokens = { ...synthetic, base: { ...synthetic.base, shadow: { raised: "none" }, layout: { tapTarget: 44, columnWidth: 560 } } };
    const vars = cssVars(own);
    expect(vars["--q-shadow-raised"]).toBe("none");
    expect(vars["--q-layout-tap-target"]).toBe("44px");
    expect(vars["--q-layout-column-width"]).toBe("560px");
  });
});

describe("theme defects found by the gallery and the checker ", () => {
  const SETS = [
    ["neutral", neutral],
    ["PcL house", pcl],
    ["synthetic", synthetic],
    ["dark", dark],
    ["light", light],
    ["info differs from primary", infoDiffers],
  ] as const;
  const design = (set: Tokens) => theme.getDesignToken(antdTheme(set) as Parameters<typeof theme.getDesignToken>[0]);
  /** A colour with alpha (Ant's rgba text) laid over a background, as six-digit hex. */
  const over = (colour: string, bg: string) => {
    const m = colour.match(/rgba?\(([^)]+)\)/);
    if (!m) return colour.toUpperCase();
    const [r, g, b, a = 1] = m[1]!.split(",").map(Number) as [number, number, number, number?];
    const under = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
    return `#${[r, g, b].map((v, i) => Math.round(v * a + under[i]! * (1 - a)).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
  };

  it.each(SETS)("rings a focused field in its own colour, 3:1 or more against the page, under the %s set", (_name, set) => {
    const token = design(set);
    const n = set.base.neutral;
    expect(token.controlOutline.toUpperCase()).toBe(set.brand.primary.value.toUpperCase());
    expect(token.colorErrorOutline.toUpperCase()).toBe(set.base.status.danger.fill.toUpperCase());
    expect(token.colorWarningOutline.toUpperCase()).toBe(set.base.status.warning.fg.toUpperCase());
    for (const ring of [token.controlOutline, token.colorErrorOutline, token.colorWarningOutline])
      for (const page of [n.surface, n.ground]) expect(contrastRatio(ring.toUpperCase(), page), `${ring} on ${page}`).toBeGreaterThanOrEqual(3);
  });

  it.each(SETS)("keeps Alert text and status Tag text at 4.5:1 on their backgrounds under the %s set", (_name, set) => {
    const token = design(set);
    for (const role of ["Info", "Success", "Warning", "Error"] as const) {
      const bg = String(token[`color${role}Bg`]).toUpperCase();
      const tagText = String(token[`color${role}`]).toUpperCase();
      expect(contrastRatio(over(token.colorText, bg), bg), `Alert ${role} text on ${bg}`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(tagText, bg), `Tag ${role} ${tagText} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    // A finished step's check icon: the primary on colorPrimaryBg.
    expect(contrastRatio(token.colorPrimary.toUpperCase(), token.colorPrimaryBg.toUpperCase())).toBeGreaterThanOrEqual(4.5);
  });

  it.each(SETS)("keeps the Badge count, Avatar initials, Tooltip and current step number at 4.5:1 under the %s set", (_name, set) => {
    const config = antdTheme(set);
    const token = design(set);
    const n = set.base.neutral;
    const light = (component: string) => new FastColor(String((config.components?.[component] as Record<string, string> | undefined)?.colorTextLightSolid ?? token.colorTextLightSolid)).toHexString().toUpperCase();
    expect(contrastRatio(light("Badge"), token.colorError.toUpperCase()), "Badge").toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(light("Avatar"), n.muted), "Avatar").toBeGreaterThanOrEqual(4.5);
    const spotlight = over(token.colorBgSpotlight, n.surface);
    expect(contrastRatio(light("Tooltip"), spotlight), `Tooltip on ${spotlight}`).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(light("Steps"), token.colorPrimary.toUpperCase()), "Steps").toBeGreaterThanOrEqual(4.5);
    // Where the theme changes them: an error step's number on the danger fill, a Badge.Ribbon on the primary.
    if (config.components?.Steps) expect(contrastRatio(light("Steps"), token.colorError.toUpperCase()), "Steps error").toBeGreaterThanOrEqual(4.5);
    if (config.components?.Badge) expect(contrastRatio(light("Badge"), token.colorPrimary.toUpperCase()), "Badge ribbon").toBeGreaterThanOrEqual(4.5);
  });

  it.each(SETS)("keeps the outlined button's text at 4.5:1 on the surface when hovered and pressed under the %s set", (_name, set) => {
    const token = design(set);
    const button = antdTheme(set).components!.Button as Record<string, string>;
    const hover = button.defaultHoverColor ?? button.colorPrimaryHover ?? token.colorPrimaryHover;
    const active = button.defaultActiveColor ?? button.colorPrimaryActive ?? token.colorPrimaryActive;
    for (const colour of [hover, active]) expect(contrastRatio(colour.toUpperCase(), set.base.neutral.surface), colour).toBeGreaterThanOrEqual(4.5);
  });

  it("changes nothing on the neutral set but the focus ring and the button shadows it would otherwise move", () => {
    const config = antdTheme(neutral);
    expect(Object.keys(config.components ?? {}).sort()).toEqual(["Button", "Layout"]);
    for (const key of ["colorInfoBg", "colorPrimaryBg", "colorInfoBorder"]) expect(config.token[key]).toBeUndefined();
  });

  it("shows plain short words in an empty Select, Cascader or TreeSelect, Ant's own elsewhere, and takes an app's own", () => {
    expect(quarkRenderEmpty("No options")("Select")).toBe("No options");
    expect(quarkRenderEmpty("No options")("Cascader")).toBe("No options");
    expect(quarkRenderEmpty("No options")("Table")).toBeUndefined();
    const { container, unmount } = render(
      <ThemeProvider>
        <Select open options={[]} getPopupContainer={(node) => node.parentElement ?? document.body} />
      </ThemeProvider>,
    );
    expect(container.querySelector(".ant-select-item-empty")?.textContent).toBe("No options");
    expect(container.querySelector(".ant-empty-image")).toBeNull();
    unmount();
    const own = render(
      <ThemeProvider renderEmpty={() => "Nobody to choose yet"}>
        <Select open options={[]} getPopupContainer={(node) => node.parentElement ?? document.body} />
      </ThemeProvider>,
    );
    expect(own.container.querySelector(".ant-select-item-empty")?.textContent).toBe("Nobody to choose yet");
  });

  it("has the variables on the page before anything under it measures itself", () => {
    const target = document.createElement("div");
    let seen = "";
    function Measures() {
      useLayoutEffect(() => void (seen = target.style.getPropertyValue("--q-space-4")), []);
      return null;
    }
    render(
      <ThemeProvider tokens={pcl} target={target}>
        <Measures />
      </ThemeProvider>,
    );
    expect(seen).toBe(`${pcl.base.space["4"]}px`);
  });

  it("leaves no variable of the previous set behind when the token set switches", () => {
    const target = document.createElement("div");
    const { rerender } = render(
      <ThemeProvider tokens={pcl} target={target}>
        <span />
      </ThemeProvider>,
    );
    expect(target.style.getPropertyValue("--q-sidebar-bg")).toBe(pcl.base.sidebar!.bg);
    expect(target.style.getPropertyValue("--q-color-link")).toBe(pcl.brand.link!.value);
    target.style.setProperty("--app-own", "kept");
    rerender(
      <ThemeProvider tokens={neutral} target={target}>
        <span />
      </ThemeProvider>,
    );
    expect(target.style.getPropertyValue("--q-sidebar-bg")).toBe(sidebarColours(neutral).bg);
    expect(target.style.getPropertyValue("--q-color-link")).toBe("");
    expect(target.style.getPropertyValue("--q-color-primary")).toBe(neutral.brand.primary.value);
    expect(target.style.getPropertyValue("--app-own")).toBe("kept");
  });

  it("writes the sidebar's colours for every set: the tokens' own where given, the rest derived ", () => {
    const vars = cssVars(pcl);
    const sidebar = sidebarColours(pcl);
    expect(vars["--q-sidebar-bg"]).toBe(pcl.base.sidebar!.bg);
    expect(vars["--q-sidebar-ink"]).toBe(pcl.base.sidebar!.ink);
    // PcL gives a flat background: no gradient, and the edge is the background.
    expect(vars["--q-sidebar-bg-end"]).toBe(pcl.base.sidebar!.bg);
    expect(vars["--q-sidebar-line"]).toBe(pcl.base.sidebar!.bg);
    expect(sidebar.activeBg).toBe(pcl.base.sidebar!.activeBg);
    expect(sidebar.activeInk).toBe(pcl.base.sidebar!.activeInk);
    expect(sidebar.brandInk).toBe("#FFFFFF");
    // A set without base.sidebar gets a deep frame in its primary's hue, with a gradient.
    const derived = sidebarColours(neutral);
    expect(Object.keys(cssVars(neutral)).filter((k) => k.startsWith("--q-sidebar")).sort()).toEqual(
      ["active-bg", "active-ink", "bg", "bg-end", "brand-ink", "divider", "heading", "hover-bg", "ink", "line", "muted"].map((k) => `--q-sidebar-${k}`),
    );
    expect(contrastRatio(derived.bg, "#000000")).toBeLessThan(2);
    expect(derived.bgEnd).not.toBe(derived.bg);
    expect(derived.activeBg).toBe(neutral.brand.primary.value);
  });

  it("keeps every sidebar text at 4.5:1 on both ends of its background, for every set ", () => {
    for (const tokens of [neutral, pcl, synthetic, dark, light, infoDiffers]) {
      const s = sidebarColours(tokens);
      for (const text of [s.brandInk, s.ink, s.muted, s.heading]) for (const bg of [s.bg, s.bgEnd]) expect(contrastRatio(text, bg)).toBeGreaterThanOrEqual(4.5);
      for (const text of [s.ink, s.muted]) expect(contrastRatio(text, s.hoverBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(s.activeInk, s.activeBg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("derives what a set leaves out of base.sidebar and keeps what it gives", () => {
    const own: Tokens = { ...neutral, base: { ...neutral.base, sidebar: { bg: "#0B2B26", activeBg: "#00594F" } } };
    const s = sidebarColours(own);
    expect(s.bg).toBe("#0B2B26");
    expect(s.bgEnd).toBe("#0B2B26");
    expect(s.activeBg).toBe("#00594F");
    expect(contrastRatio(s.heading, s.bg)).toBeGreaterThanOrEqual(4.5);
    // A light background the tokens give: the name falls back from white to the item text.
    const pale = sidebarColours({ ...neutral, base: { ...neutral.base, sidebar: { bg: "#F2F4F7", ink: "#1C2024" } } });
    expect(pale.brandInk).toBe("#1C2024");
  });
});
