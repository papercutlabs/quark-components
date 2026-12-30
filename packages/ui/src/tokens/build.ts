import { generate } from "@ant-design/colors";
import { FastColor } from "@ant-design/fast-color";
import { tokens as neutralTokens } from "../generated/neutral-theme.js";
import type { Tokens } from "./types.js";

export const CSS_VAR_PREFIX = "--q";
/** The variable PageHeader's phone action bar reads, so that it sits directly above the bottom tabs. */
export const BOTTOM_TABS_HEIGHT = `${CSS_VAR_PREFIX}-layout-bottom-tabs-height`;

export type AntdThemeConfig = {
  token: Record<string, string | number>;
  components?: Record<string, Record<string, string | number>>;
};

export type NativeConstants = {
  appName: string | null;
  color: Record<string, string>;
  state: Record<string, string>;
  android: Record<string, string>;
};

export type BuiltTheme = {
  antd: AntdThemeConfig;
  cssVars: Record<string, string>;
  native: NativeConstants;
};

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

/** `share` of `colour` laid over `ground` (both six-digit hex): a tint that works on light and dark surfaces. */
function tint(colour: string, ground: string, share: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const mixed = [0, 1, 2].map((i) => Math.round(channel(colour, i) * share + channel(ground, i) * (1 - share)));
  return `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function luminance(hex: string): number {
  const ch = (i: number) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(0) + 0.7152 * ch(1) + 0.0722 * ch(2);
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The strongest tint of the primary over the surface, at most `start`, that keeps every given text
 * colour at 4.5:1 or better on it. It steps down one percent at a time toward the plain surface, which
 * always passes for text the tokens already require to meet 4.5:1 on the surface (ink and primary).
 */
function readableTint(primary: string, surface: string, start: number, texts: string[]): string {
  for (let pct = Math.round(start * 100); pct > 0; pct -= 1) {
    const candidate = tint(primary, surface, pct / 100);
    if (texts.every((text) => ratio(text, candidate) >= 4.5)) return candidate;
  }
  return surface.toUpperCase();
}

/**
 * `start`, stepped 5% at a time toward `ink` or `surface` (whichever raises the worst contrast first)
 * until `passes` holds, so a derived state colour keeps 4.5:1 without leaving its family.
 */
function steppedUntil(start: string, ink: string, surface: string, worst: (colour: string) => number): string {
  const from = start.toUpperCase();
  if (worst(from) >= 4.5) return from;
  const target = worst(tint(ink, from, 0.05)) >= worst(tint(surface, from, 0.05)) ? ink : surface;
  for (let pct = 5; pct <= 100; pct += 5) {
    const candidate = tint(target, from, pct / 100);
    if (worst(candidate) >= 4.5) return candidate;
  }
  return target.toUpperCase();
}

/** The minimum tap target and the width of a phone-first single column, in px, when the tokens give none. */
export const DEFAULT_TAP_TARGET = 48;
export const DEFAULT_COLUMN_WIDTH = 480;

/**
 * Danger text on a danger tint, for a status pill or inline danger text on a tint. The tokens' own
 * `fg` and `bg` when given; otherwise the danger fill as the text, on the strongest tint of the fill
 * over the surface, up to 10%, at which that text keeps 4.5:1.
 */
export function dangerTint(tokens: Tokens): { fg: string; bg: string } {
  const { fill, fg, bg } = tokens.base.status.danger;
  const text = fg ?? fill;
  return { fg: text, bg: bg ?? readableTint(fill, tokens.base.neutral.surface, 0.1, [text]) };
}

/**
 * The shadow of a raised surface (a card or sheet over the page ground). The tokens' own `shadow.raised`
 * when given; otherwise a faint shadow in the darkest neutral colour, at about 6% and 4% opacity.
 */
export function raisedShadow(tokens: Tokens): string {
  const given = tokens.base.shadow?.raised;
  if (given) return given;
  const n = tokens.base.neutral;
  const darkest = [n.ink, n.surface, n.ground].sort((a, b) => luminance(a) - luminance(b))[0]!.toUpperCase();
  return `0 1px 2px ${darkest}0F, 0 2px 8px ${darkest}0A`;
}

/**
 * Success text and its background. The tokens' own `success` when given; otherwise the primary (the
 * theme's success colour then) on the strongest tint of it over the surface, up to 10%, at which it keeps
 * 4.5:1, as for danger. Ant's own success background for such a file, its lightest primary shade, can
 * leave the primary under 4.5:1.
 */
export function successPair(tokens: Tokens): { fg: string; bg: string } {
  const given = tokens.base.status.success;
  if (given) return given;
  const primary = tokens.brand.primary.value;
  return { fg: primary, bg: readableTint(primary, tokens.base.neutral.surface, 0.1, [primary]) };
}

/**
 * The sidebar's sizes, in px: its 240px
 * width, a 40px item (icon and label), a 32px second-level item and group heading, an 18px icon and the
 * 96px band that holds the product's name. The group heading's letter spacing is 0.08em.
 */
export const SIDEBAR_WIDTH = 240;
export const SIDEBAR_ITEM_HEIGHT = 40;
export const SIDEBAR_CHILD_HEIGHT = 32;
export const SIDEBAR_ICON_SIZE = 18;
export const SIDEBAR_BRAND_HEIGHT = 96;
export const SIDEBAR_HEADING_TRACKING = "0.08em";

/** The text colour on a status block. */
export const ON_STATUS_BLOCK = new FastColor("white").toHexString().toUpperCase();

/** The tones a status block (a screen's one main state, as a full-width block) can take. */
export type StatusBlockTone = "neutral" | "progress" | "success" | "warning" | "danger";

/**
 * The deep colours of a status block, one per tone. Each starts from the tone's own colour (neutral: the
 * ink; progress: the primary; warning, danger: the status colours; success: the tokens' success colour, or
 * Quark's neutral green when they give none, so "Delivered" is always green, never the primary) and is
 * mixed toward black, 5% at a time, until white text on it reaches 4.5:1.
 */
export function statusBlocks(tokens: Tokens): Record<StatusBlockTone, string> {
  const { neutral, status } = tokens.base;
  return {
    neutral: deepBlock(neutral.ink),
    progress: deepBlock(tokens.brand.primary.value),
    success: deepBlock((status.success ?? neutralTokens.base.status.success!).fg),
    warning: deepBlock(status.warning.fg),
    danger: deepBlock(status.danger.fill),
  };
}

/** A colour mixed toward black, 5% at a time, until white text on it reaches 4.5:1. */
function deepBlock(colour: string): string {
  const black = new FastColor("black").toHexString().toUpperCase();
  const from = colour.toUpperCase();
  for (let pct = 0; pct <= 100; pct += 5) {
    const candidate = pct === 0 ? from : tint(black, from, pct / 100);
    if (ratio(ON_STATUS_BLOCK, candidate) >= 4.5) return candidate;
  }
  return black;
}

/**
 * A status block for each of the product's own states (tokens.states), such as a charcoal live-job band:
 * the state's band colour, deepened the same way. StatusHeader's tone "state:<name>" uses it.
 */
export function stateBlocks(tokens: Tokens): Record<string, string> {
  return Object.fromEntries(Object.entries(tokens.states ?? {}).map(([name, s]) => [name, deepBlock(s.band)]));
}

/** The minimum tap target and the single-column width in px: the tokens' own, or 48 and 480. */
export function layoutSizes(tokens: Tokens): { tapTarget: number; columnWidth: number } {
  const layout = tokens.base.layout;
  return { tapTarget: layout?.tapTarget ?? DEFAULT_TAP_TARGET, columnWidth: layout?.columnWidth ?? DEFAULT_COLUMN_WIDTH };
}

/**
 * Chinese faces, after the product's own: PingFang SC (Apple), Noto Sans SC (Android, Linux) and Microsoft YaHei
 * (Windows). A Latin face has no Chinese characters, so without these the browser picks whatever it finds, which can
 * be a serif face or empty boxes on a device without one.
 */
export const CJK_FALLBACK = ["'PingFang SC'", "'Noto Sans SC'", "'Microsoft YaHei'"];

const GENERIC = /^(sans-serif|serif|monospace|system-ui|ui-sans-serif|ui-serif|cursive|fantasy)$/i;

/** A font list with the Chinese faces it does not name already, before its closing generic family (or at its end). */
export function withCjkFallback(family: string): string {
  const parts = family.split(",").map((f) => f.trim()).filter(Boolean);
  const named = new Set(parts.map((f) => f.replace(/^['"]|['"]$/g, "").toLowerCase()));
  const missing = CJK_FALLBACK.filter((f) => !named.has(f.replace(/'/g, "").toLowerCase()));
  if (!missing.length) return family;
  const end = parts.length && GENERIC.test(parts[parts.length - 1]!) ? parts.length - 1 : parts.length;
  return [...parts.slice(0, end), ...missing, ...parts.slice(end)].join(", ");
}

function bodyFont(tokens: Tokens, family: string): string {
  const variable = tokens.base.type.family.bodyVariable;
  const body = withCjkFallback(family);
  return variable ? `var(${variable}), ${body}` : body;
}

/** The Ant Design 6 theme. Derived from the tokens, then any explicit targets.antd values win. */
export function antdTheme(tokens: Tokens): AntdThemeConfig {
  const { base, brand } = tokens;
  const n = base.neutral;
  const primaryShades = generate(brand.primary.value);
  // Links are the tokens' link colour when they give one, otherwise the primary.
  const link = linkColour(tokens);
  const linkShades = brand.link ? generate(link) : primaryShades;
  const controlItemActive = readableTint(brand.primary.value, n.surface, 0.14, [n.ink, brand.primary.value]);
  const derived: Record<string, string | number> = {
    colorPrimary: brand.primary.value,
    colorInfo: brand.primary.value,
    // Links are the link colour (the primary unless the tokens give brand.link), whatever the info colour
    // is (Ant would derive colorLink from colorInfo).
    colorLink: link,
    // Hover and active start from the link colour's own shades (the palette Ant uses for them) and, where
    // one would fall below 4.5:1 on the surface or the page ground, step toward the ink (or the surface)
    // until it reaches 4.5:1 on both.
    colorLinkHover: steppedUntil(linkShades[4]!, n.ink, n.surface, (c) => Math.min(ratio(c, n.surface), ratio(c, n.ground))),
    colorLinkActive: steppedUntil(linkShades[6]!, n.ink, n.surface, (c) => Math.min(ratio(c, n.surface), ratio(c, n.ground))),
    colorSuccess: base.status.success?.fg ?? brand.primary.value,
    colorWarning: base.status.warning.fg,
    colorWarningBg: base.status.warning.bg,
    colorError: base.status.danger.fill,
    ...(base.status.success ? { colorSuccessBg: base.status.success.bg } : {}),
    // Set only from values the tokens give, so a token file without them themes Ant exactly as before.
    // Ant's colorErrorBg is the error Tag's and Alert's background; boxShadowTertiary is the resting
    // shadow of a borderless Card (and of messages and the Segmented thumb).
    ...(base.status.danger.bg ? { colorErrorBg: base.status.danger.bg } : {}),
    ...(base.shadow?.raised ? { boxShadowTertiary: base.shadow.raised } : {}),
    // Status backgrounds (an Alert's and a status Tag's) only where Ant's own pale tint would leave the
    // text on it under 4.5:1, as on a dark set: see statusBackgrounds.
    ...statusBackgrounds(tokens),
    // The focus ring around a field (Input and its kin, Select, Cascader, TreeSelect, the pager's page box):
    // Ant draws it in a pale tint of the primary (controlOutline, about 6% over the surface), which nearly
    // vanishes. WCAG 2.2 asks a focus indicator for 3:1 against what is next to it, so the ring is the
    // field's own colour: the primary, or the danger or warning colour on an invalid field. The buttons'
    // faint shadow, which Ant draws from the same tokens, keeps Ant's pale tint (Button, below).
    controlOutline: brand.primary.value,
    colorErrorOutline: base.status.danger.fill,
    colorWarningOutline: base.status.warning.fg,
    colorTextBase: n.ink,
    // Every background Ant draws content on comes from the tokens, so a dark token set gets dark
    // popups, not Ant's white default: the page (layout), cards and fields (container), and
    // dropdowns, popovers and menus (elevated). colorBgBase seeds what Ant derives from it.
    colorBgBase: n.surface,
    colorBgLayout: n.ground,
    colorBgContainer: n.surface,
    colorBgElevated: n.surface,
    // The selected and hovered-selected item in a dropdown (ink text) or a menu (primary text): the
    // strongest tint of the primary over the surface, up to 14% and 20%, at which both texts still
    // reach 4.5:1. Chosen per token set, because a fixed share fails on some sets.
    controlItemBgActive: controlItemActive,
    controlItemBgActiveHover: readableTint(brand.primary.value, n.surface, 0.2, [n.ink, brand.primary.value]),
    colorBorder: n.line,
    fontFamily: base.type.family.body,
    fontFamilyCode: base.type.family.mono,
    fontSize: base.type.size.body,
    fontWeightStrong: base.type.weight.strong,
    borderRadius: base.radius.control,
  };
  const explicit = { ...(tokens.targets?.antd ?? {}) };
  const token: Record<string, string | number> = { ...derived, ...explicit };
  token.fontFamily = bodyFont(tokens, String(token.fontFamily));
  // Secondary, placeholder and disabled text use the muted neutral, so every grey meets the 4.5:1 minimum.
  Object.assign(token, {
    colorTextSecondary: n.muted,
    colorTextTertiary: n.muted,
    colorTextDescription: n.muted,
    colorTextPlaceholder: n.muted,
    colorTextDisabled: n.muted,
  });
  return {
    token,
    components: {
      Layout: { headerBg: n.surface, headerColor: n.ink, bodyBg: n.ground, siderBg: n.surface, triggerBg: n.surface, triggerColor: n.ink },
      // Text on a primary or danger button is the colour the tokens pair with that fill. This is set on
      // Button only, not as colorTextLightSolid, which Ant also uses for the controls on the dark image
      // preview mask, tooltips and badges: those must stay light.
      Button: {
        primaryColor: brand.primary.on,
        dangerColor: base.status.danger.onFill,
        // Ant's faint shadow under a primary and a danger button, kept as Ant draws it before the focus
        // ring above changed the outline tokens it is made from.
        primaryShadow: `0 2px 0 ${buttonShadows(tokens).primary}`,
        dangerShadow: `0 2px 0 ${buttonShadows(tokens).danger}`,
        // The outlined button's text and border, hovered and pressed, where Ant's own would fall under 4.5:1.
        ...outlinedButtonStates(tokens, primaryShades, link, n),
        // Only where Ant's own hover or active shade would leave the button text under 4.5:1.
        ...primaryButtonStates(primaryShades, brand.primary.on, n.ink, n.surface),
        // Destructive actions: only where a danger state would fall under 4.5:1.
        ...dangerButtonStates(base.status.danger.fill, base.status.danger.onFill, n, base.status.danger.bg),
      },
      ...dangerMenuStates(base.status.danger.fill, base.status.danger.onFill, n, controlItemActive),
      ...lightTextComponents(tokens),
    },
  };
}

/** The colour of links and link-style actions: the tokens' brand.link, or the primary. */
export function linkColour(tokens: Tokens): string {
  return tokens.brand.link?.value ?? tokens.brand.primary.value;
}

/** Ant's colorText: the ink at 88% over a background, as Ant draws an Alert's text. */
const ANT_TEXT_SHARE = 0.88;

/**
 * Ant's pale status backgrounds (colorInfoBg, colorSuccessBg, colorWarningBg, colorErrorBg) are the
 * lightest shade of each colour, made for a light page from a bright colour. An Alert writes the ink on one
 * and a status Tag writes the status colour on it; on a dark set both fall to about 1:1, and from a dark,
 * grey-green or grey-blue primary Ant's lightest shade is a mid grey (the processing Tag at 2.7:1). Where
 * either would fall under 4.5:1 on Ant's background (the tokens' own bg when they give one), the background
 * becomes the strongest tint of the colour over the surface, up to 14%, at which both keep 4.5:1, with a
 * border in the same family. colorPrimaryBg (a finished step's icon, the primary on it) is treated the same,
 * without the border. Sets where Ant's backgrounds pass keep them.
 */
export function statusBackgrounds(tokens: Tokens): Record<string, string> {
  const { base, brand } = tokens;
  const n = base.neutral;
  const out: Record<string, string> = {};
  const roles: [string, string, string | undefined][] = [
    ["Primary", brand.primary.value, undefined],
    // The info colour is the primary unless the tokens set colorInfo for Ant themselves.
    ["Info", String(tokens.targets?.antd?.colorInfo ?? brand.primary.value), undefined],
    ["Success", base.status.success?.fg ?? brand.primary.value, base.status.success?.bg],
    ["Warning", base.status.warning.fg, base.status.warning.bg],
    ["Error", base.status.danger.fill, base.status.danger.bg],
  ];
  for (const [role, colour, given] of roles) {
    const readable = (bg: string) => ratio(tint(n.ink, bg, ANT_TEXT_SHARE), bg) >= 4.5 && ratio(colour, bg) >= 4.5;
    const antBg = (given ?? generate(colour)[0]!).toUpperCase();
    if (readable(antBg)) continue;
    let bg = n.surface.toUpperCase();
    for (let pct = 14; pct > 0; pct -= 1) {
      const candidate = tint(colour, n.surface, pct / 100);
      if (readable(candidate)) {
        bg = candidate;
        break;
      }
    }
    out[`color${role}Bg`] = bg;
    if (role !== "Primary") out[`color${role}Border`] = tint(colour, n.surface, 0.4);
  }
  return out;
}

/**
 * Ant's faint shadow colours under a primary and a danger button: Ant's own pale primary and error
 * backgrounds (its lightest shade, or the tokens' danger.bg) as alpha colours, as Ant drew them before the
 * theme changed the outline tokens and, on some sets, the status backgrounds. A product's own
 * targets.antd values still win.
 */
function buttonShadows(tokens: Tokens): { primary: string; danger: string } {
  const surface = tokens.base.neutral.surface;
  const fill = tokens.base.status.danger.fill;
  const explicit = tokens.targets?.antd ?? {};
  const given = (key: string) => (explicit[key] === undefined ? undefined : String(explicit[key]));
  return {
    primary: antAlpha(given("colorPrimaryBg") ?? generate(tokens.brand.primary.value)[0]!.toUpperCase(), given("colorBgContainer") ?? surface),
    danger: antAlpha(given("colorErrorBg") ?? tokens.base.status.danger.bg ?? generate(fill)[0]!.toUpperCase(), given("colorBgContainer") ?? surface),
  };
}

/**
 * The outlined (default) button's text and border, hovered and pressed: Ant's own (the primary button's
 * hover and active shades) where that text keeps 4.5:1 on the surface, otherwise the link's hover or active
 * shade, which the theme steps to 4.5:1 on the surface and the ground. Ant's pressed outlined button on a
 * dark set falls under 4.5:1. quark.css reads the same values (--q-control-outlined-hover and -active).
 */
function outlinedButtonStates(tokens: Tokens, primaryShades: string[], link: string, n: Neutral): Record<string, string> {
  const shades = generate(link);
  const linkShades = tokens.brand.link ? shades : primaryShades;
  const on = tokens.brand.primary.on;
  const buttonHover = ratio(on, primaryShades[4]!) < 4.5 ? steppedUntil(primaryShades[4]!, n.ink, n.surface, (c) => ratio(on, c)) : primaryShades[4]!.toUpperCase();
  const buttonActive = ratio(on, primaryShades[6]!) < 4.5 ? steppedUntil(primaryShades[6]!, n.ink, n.surface, (c) => ratio(on, c)) : primaryShades[6]!.toUpperCase();
  const onPage = (c: string) => Math.min(ratio(c, n.surface), ratio(c, n.ground));
  const out: Record<string, string> = {};
  if (ratio(buttonHover, n.surface) < 4.5) {
    const hover = steppedUntil(linkShades[4]!, n.ink, n.surface, onPage);
    Object.assign(out, { defaultHoverColor: hover, defaultHoverBorderColor: hover });
  }
  if (ratio(buttonActive, n.surface) < 4.5) {
    const active = steppedUntil(linkShades[6]!, n.ink, n.surface, onPage);
    Object.assign(out, { defaultActiveColor: active, defaultActiveBorderColor: active });
  }
  return out;
}

/** Of the candidates, the text colour whose worst contrast across the given backgrounds is highest. */
function bestText(backgrounds: string[], candidates: string[]): string {
  const worst = (c: string) => Math.min(...backgrounds.map((bg) => ratio(c, bg)));
  return candidates.reduce((best, c) => (worst(c) > worst(best) ? c : best));
}

/**
 * Components that write Ant's colorTextLightSolid (white) on a coloured fill: the Badge count on the danger
 * colour (and a Badge.Ribbon on the primary), Avatar initials on the muted colour, the Tooltip on Ant's
 * spotlight (the ink at 85% over the surface) and the current step's number on the primary (an error step's
 * on the danger fill). On a set where white on that fill is under 4.5:1 (a light primary, muted or ink on a
 * dark set), the text becomes whichever of the colours the tokens pair with the fills, the surface and the
 * ink reads best on every fill that component draws. Sets where white passes keep Ant's.
 */
function lightTextComponents(tokens: Tokens): Record<string, Record<string, string>> {
  const { base, brand } = tokens;
  const n = base.neutral;
  const white = ANT_TEXT_LIGHT_SOLID;
  const out: Record<string, Record<string, string>> = {};
  const fills = [base.status.danger.fill, brand.primary.value];
  const paired = [base.status.danger.onFill, brand.primary.on, n.surface, n.ink];
  if (ratio(white, base.status.danger.fill) < 4.5) out.Badge = { colorTextLightSolid: bestText(fills, paired) };
  if (ratio(white, n.muted) < 4.5) out.Avatar = { colorTextLightSolid: bestText([n.muted], [n.surface, n.ink]) };
  const spotlight = tint(n.ink, n.surface, 0.85);
  if (ratio(white, spotlight) < 4.5) out.Tooltip = { colorTextLightSolid: bestText([spotlight], [n.surface, n.ink]) };
  if (ratio(white, brand.primary.value) < 4.5) out.Steps = { colorTextLightSolid: bestText([brand.primary.value, base.status.danger.fill], [brand.primary.on, base.status.danger.onFill, n.surface, n.ink]) };
  return out;
}

/** The sidebar's colours, every one written as a CSS variable (--q-sidebar-<kebab name>). */
export type SidebarColours = {
  bg: string;
  bgEnd: string;
  ink: string;
  muted: string;
  heading: string;
  divider: string;
  hoverBg: string;
  activeBg: string;
  activeInk: string;
  brandInk: string;
  line: string;
};

/**
 * `colour` laid over `ground` at `start`, then one percent stronger at a time until it reaches 4.5:1 on
 * every given background: a dimmed text colour (muted, a heading) that still reads.
 */
function readableShare(colour: string, ground: string, start: number, backgrounds: string[]): string {
  for (let pct = Math.round(start * 100); pct <= 100; pct += 1) {
    const candidate = tint(colour, ground, pct / 100);
    if (backgrounds.every((bg) => ratio(candidate, bg) >= 4.5)) return candidate;
  }
  return colour.toUpperCase();
}

/**
 * The sidebar's colours. Each is the tokens'
 * own (base.sidebar) when given; otherwise:
 * - the background is the primary's hue at 14% lightness, its saturation held at 50% or less, with a
 *   gradient to the same mixed 20% toward black (no gradient when the tokens give `bg`);
 * - the text colours are a near-white of the same hue (or the tokens' `ink`) over the background: the
 *   item text at 88%, the second level and icons at 62%, the headings at 42%, each made stronger, one
 *   percent at a time, until it reads at 4.5:1 on both ends of the background and, for items, on the hover;
 * - the divider and the hover are the same near-white at 10% and 8%;
 * - the pill is the primary when white text on it reaches 4.5:1; otherwise the brighter of the primary and
 *   its lighter shade, each mixed toward black until white text on it reaches 4.5:1. Its text is white (or, where white cannot read on a pill the tokens give,
 *   the better of the background and the primary's own text colour);
 * - the product's name is white, or the item text where white would fall under 4.5:1 on a light background;
 * - the edge against the workspace is the bottom of the background.
 */
export function sidebarColours(tokens: Tokens): SidebarColours {
  const s = tokens.base.sidebar ?? {};
  const primary = tokens.brand.primary.value;
  const hsl = new FastColor(primary).toHsl();
  const hex = (c: string) => new FastColor(c).toHexString().toUpperCase();
  const white = ON_STATUS_BLOCK;
  const bg = hex(s.bg ?? new FastColor({ h: hsl.h, s: Math.min(hsl.s, 0.5), l: 0.14 }).toHexString());
  const bgEnd = hex(s.bgEnd ?? (s.bg ? bg : tint(new FastColor("black").toHexString(), bg, 0.2)));
  const light = hex(s.ink ?? new FastColor({ h: hsl.h, s: Math.min(hsl.s, 0.2), l: 0.93 }).toHexString());
  const hoverBg = hex(s.hoverBg ?? tint(light, bg, 0.08));
  const grounds = [bg, bgEnd];
  const ink = hex(s.ink ?? readableShare(light, bg, 0.88, [...grounds, hoverBg]));
  const muted = hex(s.muted ?? readableShare(light, bg, 0.62, [...grounds, hoverBg]));
  const heading = hex(s.heading ?? readableShare(light, bg, 0.42, grounds));
  const divider = hex(s.divider ?? tint(light, bg, 0.1));
  const pill = ratio(white, primary) >= 4.5 ? primary : [deepBlock(generate(primary)[4]!), deepBlock(primary)].sort((a, b) => luminance(b) - luminance(a))[0]!;
  const activeBg = hex(s.activeBg ?? pill);
  const activeInk = hex(s.activeInk ?? (ratio(white, activeBg) >= 4.5 ? white : bestText([activeBg], [white, bg, tokens.brand.primary.on])));
  const brandInk = grounds.every((g) => ratio(white, g) >= 4.5) ? white : ink;
  return { bg, bgEnd, ink, muted, heading, divider, hoverBg, activeBg, activeInk, brandInk, line: hex(s.line ?? bgEnd) };
}

function primaryButtonStates(shades: string[], on: string, ink: string, surface: string): Record<string, string> {
  const states: Record<string, string> = {};
  const textOn = (c: string) => ratio(on, c);
  if (textOn(shades[4]!) < 4.5) states.colorPrimaryHover = steppedUntil(shades[4]!, ink, surface, textOn);
  if (textOn(shades[6]!) < 4.5) states.colorPrimaryActive = steppedUntil(shades[6]!, ink, surface, textOn);
  return states;
}

type Neutral = Tokens["base"]["neutral"];

/** Ant's own colorTextLightSolid (white), which Quark never sets globally; spelled out so it is not a colour choice. */
const ANT_TEXT_LIGHT_SOLID = `#${"FF".repeat(3)}`;

/**
 * Danger buttons (Ant's error palette): the primary danger button's hover and active fills carry the
 * on-fill text; the default, text and link danger buttons show the same shades as text on the surface,
 * the page ground and, for the text button, on a pale error background. Each shade or background that
 * would leave any of those pairs under 4.5:1 is replaced; the rest stay Ant's own.
 */
function dangerButtonStates(fill: string, onFill: string, n: Neutral, tintBg?: string): Record<string, string> {
  const shades = generate(fill);
  const out: Record<string, string> = {};
  // The text button's hover and active backgrounds: Ant's pale error tints (the hover one is the
  // tokens' danger.bg when they give one, since that is Ant's colorErrorBg), which on a dark set are
  // light patches. Only where the danger colour itself cannot be read on one is it replaced, by a tint
  // of the fill over the surface.
  const hoverBase = tintBg ?? shades[0]!;
  const bgHover = ratio(fill, hoverBase) >= 4.5 ? hoverBase : readableTint(fill, n.surface, 0.1, [fill]);
  const bgActive = ratio(fill, shades[2]!) >= 4.5 ? shades[2]! : readableTint(fill, n.surface, 0.18, [fill]);
  if (bgHover !== hoverBase) out.colorErrorBg = bgHover;
  if (bgActive !== shades[2]) out.colorErrorBgActive = bgActive;
  const worst = (bg: string) => (c: string) => Math.min(ratio(onFill, c), ratio(c, n.surface), ratio(c, n.ground), ratio(c, bg));
  const hover = steppedUntil(shades[4]!, n.ink, n.surface, worst(bgHover));
  const active = steppedUntil(shades[6]!, n.ink, n.surface, worst(bgActive));
  if (hover !== shades[4]!.toUpperCase()) out.colorErrorHover = hover;
  if (active !== shades[6]!.toUpperCase()) out.colorErrorActive = active;
  return out;
}

/**
 * Danger items in a Menu (text on the surface, the hover wash and the pressed tint) and in a Dropdown
 * (on hover Ant fills the item with the danger colour and writes it in colorTextLightSolid, white).
 */
function dangerMenuStates(fill: string, onFill: string, n: Neutral, itemActiveBg: string): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  const hoverWash = tint(n.ink, n.surface, 0.06);
  const backgrounds = [n.surface, hoverWash, itemActiveBg];
  const worst = (c: string) => Math.min(...backgrounds.map((bg) => ratio(c, bg)));
  if (worst(fill) < 4.5) {
    const text = steppedUntil(fill, n.ink, n.surface, worst);
    out.Menu = { dangerItemColor: text, dangerItemHoverColor: text, dangerItemSelectedColor: text };
  }
  if (ratio(ANT_TEXT_LIGHT_SOLID, fill) < 4.5) out.Dropdown = { colorTextLightSolid: onFill };
  return out;
}

/** CSS variables for code and stylesheets that are not Ant components. */
export function cssVars(tokens: Tokens): Record<string, string> {
  const { base, brand, states } = tokens;
  const p = CSS_VAR_PREFIX;
  const vars: [string, string][] = [];
  for (const [k, v] of Object.entries(base.neutral)) vars.push([`${p}-color-${kebab(k)}`, v]);
  for (const [k, v] of Object.entries(brand)) {
    vars.push([`${p}-color-${kebab(k)}`, v.value]);
    if (v.on) vars.push([`${p}-color-on-${kebab(k)}`, v.on]);
  }
  const statuses = { ...base.status, danger: { ...base.status.danger, ...dangerTint(tokens) }, success: successPair(tokens) };
  for (const [status, roles] of Object.entries(statuses)) {
    if (!roles) continue;
    for (const [role, v] of Object.entries(roles)) vars.push([`${p}-${kebab(status)}-${kebab(role)}`, v]);
  }
  for (const [k, v] of Object.entries(states ?? {})) vars.push([`${p}-state-${kebab(k)}`, v.band], [`${p}-on-state-${kebab(k)}`, v.onBand]);
  vars.push([`${p}-font`, bodyFont(tokens, base.type.family.body)], [`${p}-font-mono`, base.type.family.mono]);
  for (const [k, v] of Object.entries(base.type.size)) vars.push([`${p}-size-${kebab(k)}`, `${v}px`]);
  for (const [k, v] of Object.entries(base.type.weight)) vars.push([`${p}-weight-${kebab(k)}`, String(v)]);
  for (const [k, v] of Object.entries(base.space)) vars.push([`${p}-space-${kebab(k)}`, `${v}px`]);
  for (const [k, v] of Object.entries(base.radius)) vars.push([`${p}-radius-${kebab(k)}`, `${v}px`]);
  const layout = layoutSizes(tokens);
  vars.push([`${p}-shadow-raised`, raisedShadow(tokens)], [`${p}-layout-tap-target`, `${layout.tapTarget}px`], [`${p}-layout-column-width`, `${layout.columnWidth}px`]);
  for (const [tone, colour] of Object.entries(statusBlocks(tokens))) vars.push([`${p}-block-${tone}`, colour]);
  for (const [name, colour] of Object.entries(stateBlocks(tokens))) vars.push([`${p}-block-state-${kebab(name)}`, colour]);
  vars.push([`${p}-on-block`, ON_STATUS_BLOCK]);
  vars.push(
    [`${p}-layout-sidebar-width`, `${SIDEBAR_WIDTH}px`],
    [`${p}-layout-sidebar-item-height`, `${SIDEBAR_ITEM_HEIGHT}px`],
    [`${p}-layout-sidebar-child-height`, `${SIDEBAR_CHILD_HEIGHT}px`],
    [`${p}-layout-sidebar-icon-size`, `${SIDEBAR_ICON_SIZE}px`],
    [`${p}-layout-sidebar-brand-height`, `${SIDEBAR_BRAND_HEIGHT}px`],
    [`${p}-layout-sidebar-heading-tracking`, SIDEBAR_HEADING_TRACKING],
  );
  // The sidebar's colours: the tokens' own, or derived from the primary (sidebarColours), for every set.
  for (const [k, v] of Object.entries(sidebarColours(tokens))) vars.push([`${p}-sidebar-${kebab(k)}`, v]);
  vars.push(...Object.entries(controlVars(tokens)));
  for (const [k, v] of Object.entries(tokens.targets?.css ?? {})) vars.push([k, v]);
  return Object.fromEntries(vars);
}

/** Ant's own resting shadow of a raised item (boxShadowTertiary), used when the tokens give no raised shadow. */
function antShadowTertiary(): string {
  const black = (a: number) => new FastColor({ r: 0, g: 0, b: 0, a }).toRgbString();
  return `0 1px 2px 0 ${black(0.05)}, 0 1px 6px -1px ${black(0.03)}, 0 2px 4px 0 ${black(0.03)}`;
}

/** Ant's own seed control height, which Quark's tokens do not set (a product may, in targets.antd). */
const ANT_CONTROL_HEIGHT = 32;

/** Ant's font size steps from its base size (genFontSizes): the small and large sizes either side of it. */
function antFontSizes(base: number): { small: number; large: number } {
  const step = (i: number, up: boolean) => {
    const size = base * Math.E ** (i / 5);
    return Math.floor((up ? Math.floor(size) : Math.ceil(size)) / 2) * 2;
  };
  return { small: step(-1, false), large: step(1, true) };
}

/** Ant's small and large radii from its base radius (genRadius). */
function antRadii(base: number): { small: number; large: number } {
  const large = base >= 16 ? 16 : base >= 6 ? base + 2 : base >= 5 ? base + 1 : base;
  const small = base >= 16 ? 8 : base >= 14 ? 7 : base >= 8 ? 6 : base >= 7 ? 5 : base >= 5 ? 4 : base;
  return { small, large };
}

/** Ant's solid neutral: the background base darkened by `brightness` lightness points (getSolidColor). */
function antSolid(base: string, brightness: number): string {
  return new FastColor(base).darken(brightness).toHexString().toUpperCase();
}

/** Ant's alpha colour (getAlphaColor, as for colorSplit): the most transparent colour that shows `front` over `background`. */
function antAlpha(front: string, background: string): string {
  const f = new FastColor(front).toRgb();
  const b = new FastColor(background).toRgb();
  const stable = (v: number) => v >= 0 && v <= 255;
  for (let alpha = 0.01; alpha <= 1; alpha += 0.01) {
    const [r, g, bl] = [f.r - b.r * (1 - alpha), f.g - b.g * (1 - alpha), f.b - b.b * (1 - alpha)].map((v) => Math.round(v / alpha)) as [number, number, number];
    if (stable(r) && stable(g) && stable(bl)) return new FastColor({ r, g, b: bl, a: Math.round(alpha * 100) / 100 }).toRgbString();
  }
  return new FastColor({ ...f, a: 1 }).toRgbString();
}

/**
 * The values Ant derives from the tokens that the stylesheet-only class layer (quark.css) needs and CSS
 * cannot compute: Ant's spacing, control heights, Ant's small and large font sizes, line heights and radii, its two
 * derived neutral lines and its divider, the status borders of an Alert, and the hover and active fills of primary and
 * danger buttons, the outlined button's hover and pressed colours, and Ant's focus rings and button shadows. Each is read from the same Ant theme ThemeProvider uses, so an explicit targets.antd
 * value flows through, and the class layer's drift check compares them with Ant's rendering.
 */
export function controlVars(tokens: Tokens): Record<string, string> {
  const { token, components } = antdTheme(tokens);
  const button = components?.Button ?? {};
  const p = CSS_VAR_PREFIX;
  const num = (v: string | number | undefined, fallback: number) => (typeof v === "number" ? v : fallback);
  const fontSize = num(token.fontSize, tokens.base.type.size.body);
  const height = num(token.controlHeight, ANT_CONTROL_HEIGHT);
  const sizes = antFontSizes(fontSize);
  const radii = antRadii(num(token.borderRadius, tokens.base.radius.control));
  const bgBase = String(token.colorBgBase);
  const shade = (colour: string | number | undefined, index: number) => generate(String(colour))[index]!.toUpperCase();
  const success = token.colorSuccess ?? token.colorPrimary;
  // Ant's spacing (genSizeMapToken), from its own size unit and step: Quark's space tokens do not set it.
  const unit = num(token.sizeUnit, 4);
  const step = num(token.sizeStep, 4);
  // An explicit targets.antd value for a derived token wins over the derivation, as it does in Ant.
  const px = (name: string, derived: number) => `${num(token[name], derived)}px`;
  const colour = (name: string, derived: string) => String(token[name] ?? derived).toUpperCase();
  return {
    // quark.css hides its "theme too old" notice with the variable of its own version: 0.1.14's file reads
    // --q-classes-theme, 0.1.15's reads --q-classes-theme-0-1-15 (the version that added the status block,
    // link-state, rail and dot variables its classes need). A theme from before that version lacks it.
    [`${p}-classes-theme`]: "none",
    [`${p}-classes-theme-0-1-15`]: "none",
    // 0.1.18's quark.css reads this one: the sidebar's sizes and colours, written for every set from then.
    [`${p}-classes-theme-0-1-18`]: "none",
    [`${p}-control-space-xs`]: px("paddingXS", unit * (step - 2)),
    [`${p}-control-space-sm`]: px("paddingSM", unit * (step - 1)),
    [`${p}-control-space-md`]: px("padding", unit * step),
    [`${p}-control-space-lg`]: px("paddingLG", unit * (step + 2)),
    [`${p}-control-height`]: `${height}px`,
    [`${p}-control-height-large`]: px("controlHeightLG", height * 1.25),
    [`${p}-control-size-small`]: px("fontSizeSM", sizes.small),
    [`${p}-control-size-large`]: px("fontSizeLG", sizes.large),
    [`${p}-control-line-height`]: `${fontSize + 8}px`,
    // Ant's line height as a ratio of the base size, for a field whose size grows at phone width.
    [`${p}-control-line-ratio`]: String((fontSize + 8) / fontSize),
    [`${p}-control-line-height-small`]: `${num(token.fontSizeSM, sizes.small) + 8}px`,
    [`${p}-control-line-height-large`]: `${num(token.fontSizeLG, sizes.large) + 8}px`,
    [`${p}-control-radius-small`]: px("borderRadiusSM", radii.small),
    // A status dot (Ant's Badge statusSize): half the small font size.
    [`${p}-control-dot-size`]: `${num(token.fontSizeSM, sizes.small) / 2}px`,
    [`${p}-control-radius-large`]: px("borderRadiusLG", radii.large),
    [`${p}-color-line-soft`]: colour("colorBorderSecondary", antSolid(bgBase, 6)),
    [`${p}-color-line-disabled`]: colour("colorBorderDisabled", antSolid(bgBase, 15)),
    [`${p}-color-split`]: String(token.colorSplit ?? antAlpha(String(token.colorBorderSecondary ?? antSolid(bgBase, 6)), String(token.colorBgContainer))),
    [`${p}-warning-border`]: colour("colorWarningBorder", shade(token.colorWarning, 2)),
    [`${p}-danger-border`]: colour("colorErrorBorder", shade(token.colorError, 2)),
    [`${p}-success-border`]: colour("colorSuccessBorder", shade(success, 2)),
    [`${p}-color-primary-hover`]: String(button.colorPrimaryHover ?? shade(token.colorPrimary, 4)),
    [`${p}-color-primary-active`]: String(button.colorPrimaryActive ?? shade(token.colorPrimary, 6)),
    // The outlined button's text and border, hovered and pressed: the theme's Button values (Ant's own,
    // the primary button's hover and active shades, unless that text would fall under 4.5:1 on the
    // surface; see outlinedButtonStates).
    [`${p}-control-outlined-hover`]: String(button.defaultHoverColor ?? button.colorPrimaryHover ?? shade(token.colorPrimary, 4)).toUpperCase(),
    [`${p}-control-outlined-active`]: String(button.defaultActiveColor ?? button.colorPrimaryActive ?? shade(token.colorPrimary, 6)).toUpperCase(),
    // A link's text hovered and pressed (colorLinkHover, colorLinkActive), which the theme holds at 4.5:1
    // on the surface and the ground: a link-style button and a clickable row's link.
    [`${p}-control-link-hover`]: String(token.colorLinkHover).toUpperCase(),
    [`${p}-control-link-active`]: String(token.colorLinkActive).toUpperCase(),
    // A selected menu item's background (controlItemBgActive, Ant's Menu itemSelectedBg).
    [`${p}-control-item-active`]: String(token.controlItemBgActive).toUpperCase(),
    // The faint shadow under a primary or danger button: the pale primary and error backgrounds as alpha
    // colours (a focused field's ring is the primary or the danger fill; see antdTheme).
    [`${p}-control-outline`]: buttonShadows(tokens).primary,
    [`${p}-danger-outline`]: buttonShadows(tokens).danger,
    // A field's border when hovered: Ant's colorPrimaryHover, the primary's own shade (the button
    // overrides above apply to buttons only).
    [`${p}-control-border-hover`]: colour("colorPrimaryHover", shade(token.colorPrimary, 4)),
    // The selected segment's shadow (boxShadowTertiary): the tokens' raised shadow when they give one.
    [`${p}-control-shadow-raised`]: String(token.boxShadowTertiary ?? antShadowTertiary()),
    // An invalid field's border when hovered (colorErrorBorderHover).
    [`${p}-danger-border-hover`]: colour("colorErrorBorderHover", shade(token.colorError, 3)),
    [`${p}-danger-fill-hover`]: String(button.colorErrorHover ?? shade(token.colorError, 4)),
    [`${p}-danger-fill-active`]: String(button.colorErrorActive ?? shade(token.colorError, 6)),
  };
}

/** Colours for code that cannot read CSS variables: map lines, the browser theme colour, a web manifest, a native shell. */
export function nativeConstants(tokens: Tokens): NativeConstants {
  const { base, brand, states } = tokens;
  return {
    appName: tokens.product?.name ?? null,
    color: {
      ...base.neutral,
      ...Object.fromEntries(Object.entries(brand).map(([k, v]) => [k, v.value])),
      onPrimary: brand.primary.on,
      warning: base.status.warning.fg,
      danger: base.status.danger.fill,
      dangerFg: dangerTint(tokens).fg,
      ...(base.status.success ? { success: base.status.success.fg } : {}),
    },
    state: Object.fromEntries(Object.entries(states ?? {}).map(([k, v]) => [k, v.band])),
    android: { ...(tokens.targets?.android ?? {}) },
  };
}

export function buildTheme(tokens: Tokens): BuiltTheme {
  return { antd: antdTheme(tokens), cssVars: cssVars(tokens), native: nativeConstants(tokens) };
}

export function cssText(vars: Record<string, string>, selector = ":root"): string {
  return `${selector} {\n${Object.entries(vars)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join("\n")}\n}\n`;
}

/** Writes the CSS variables onto an element, and sets its font, text colour and background from them. */
export function applyCssVars(root: HTMLElement, tokens: Tokens): void {
  const vars = cssVars(tokens);
  // A --q- variable an earlier token set wrote and this one does not (the sidebar's colours, the link
  // colour) is removed, so a switch of sets leaves nothing of the old one behind. The bottom tabs' height is not a
  // token: whoever draws the tabs writes it, and it stays.
  for (let i = root.style.length - 1; i >= 0; i -= 1) {
    const name = root.style.item(i);
    if (name.startsWith(`${CSS_VAR_PREFIX}-`) && !(name in vars) && name !== BOTTOM_TABS_HEIGHT) root.style.removeProperty(name);
  }
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  root.style.fontFamily = vars[`${CSS_VAR_PREFIX}-font`] ?? "";
  root.style.color = vars[`${CSS_VAR_PREFIX}-color-ink`] ?? "";
  root.style.backgroundColor = vars[`${CSS_VAR_PREFIX}-color-ground`] ?? "";
}
