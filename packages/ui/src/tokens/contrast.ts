import { dangerTint, ON_STATUS_BLOCK, sidebarColours, stateBlocks, statusBlocks, successPair } from "./build.js";
import type { Tokens } from "./types.js";

function channel(hex: string, i: number): number {
  const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Contrast needs a six-digit hex colour, got ${hex}.`);
  return 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
}

/** WCAG 2 contrast ratio between two six-digit hex colours. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export type ContrastPair = { role: string; text: string; background: string; ratio: number };

/** Every text-on-background pair the tokens promise, with its WCAG ratio. Text roles need 4.5:1 (AA). */
export function textContrastPairs(tokens: Tokens): ContrastPair[] {
  const { neutral: n, status } = tokens.base;
  const danger = dangerTint(tokens);
  const pairs: [string, string, string][] = [
    ["ink on surface", n.ink, n.surface],
    ["ink on ground", n.ink, n.ground],
    ["muted on surface", n.muted, n.surface],
    ["muted on ground", n.muted, n.ground],
    ["on-primary on primary", tokens.brand.primary.on, tokens.brand.primary.value],
    ["primary on surface", tokens.brand.primary.value, n.surface],
    ["warning text on warning background", status.warning.fg, status.warning.bg],
    ["warning text on surface", status.warning.fg, n.surface],
    ["danger text on surface", status.danger.fill, n.surface],
    ["on-danger on danger", status.danger.onFill, status.danger.fill],
    ["danger tint text on danger background", danger.fg, danger.bg],
    ["danger tint text on surface", danger.fg, n.surface],
  ];
  // Ant's error Tag writes the danger fill on colorErrorBg, which is the tokens' danger.bg when they give one.
  if (status.danger.bg) pairs.push(["danger text on danger background", status.danger.fill, status.danger.bg]);
  // The success pair is always written as CSS variables (the primary on a tint of it when the tokens give none).
  const success = successPair(tokens);
  pairs.push(["success text on success background", success.fg, success.bg], ["success text on surface", success.fg, n.surface]);
  // A status block (the screen's one main state) is white text on a deep colour.
  for (const [tone, block] of Object.entries(statusBlocks(tokens))) pairs.push([`white on ${tone} status block`, ON_STATUS_BLOCK, block]);
  for (const [name, block] of Object.entries(stateBlocks(tokens))) pairs.push([`white on state ${name} status block`, ON_STATUS_BLOCK, block]);
  for (const [k, v] of Object.entries(tokens.states ?? {})) pairs.push([`on-state ${k} on state ${k}`, v.onBand, v.band]);
  // The sidebar: every text on both ends of its background, an item's text and icons on the hover
// too, and the selected pill's text on the pill.
  const sb = sidebarColours(tokens);
  for (const [end, ground] of [["sidebar", sb.bg], ["sidebar bottom", sb.bgEnd]] as const) {
    pairs.push([`product name on ${end}`, sb.brandInk, ground], [`item text on ${end}`, sb.ink, ground], [`muted text on ${end}`, sb.muted, ground], [`heading on ${end}`, sb.heading, ground]);
  }
  pairs.push(["item text on sidebar hover", sb.ink, sb.hoverBg], ["muted text on sidebar hover", sb.muted, sb.hoverBg], ["selected item text on its pill", sb.activeInk, sb.activeBg]);
  return pairs.map(([role, text, background]) => ({ role, text, background, ratio: Math.round(contrastRatio(text, background) * 100) / 100 }));
}
