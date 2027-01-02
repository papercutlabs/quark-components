"use client";

import { StyleProvider } from "@ant-design/cssinjs";
import { App, ConfigProvider, theme as antTheme, type ConfigProviderProps, type ThemeConfig } from "antd";
import { createContext, useContext, useEffect, useInsertionEffect, useMemo, useRef, type ReactNode } from "react";
import { linkButtonStyles } from "./action-link.js";
import { LanguageContext, useQuarkMessages, type QuarkLanguage } from "./language.js";
import { usePhoneWidth } from "./media.js";
import { mergeMessages, type QuarkMessagesOverride } from "./messages.js";
import { tokens as neutralTokens } from "./generated/neutral-theme.js";
import { unlayeredAntSelectors, unlayeredAntWarning } from "./layers.js";
import { BUSY_CSS, useQuarkStyle } from "./styles.js";
import { antdTheme, applyCssVars, CSS_VAR_PREFIX, layoutSizes } from "./tokens/build.js";
import type { Tokens } from "./tokens/types.js";

const TokensContext = createContext<Tokens>(neutralTokens);

/**
 * At phone width (under 600px) every field size that would be under 16px becomes 16px: Input, TextArea, Input.OTP
 * (CodeInput), Password, Search, InputNumber, DatePicker, Mentions, Select (PhoneInput's country
 * picker), Cascader and TreeSelect. Sizes already 16px or more, and every desktop size, are unchanged.
 */
export function phoneFieldTheme(config: ThemeConfig): ThemeConfig {
  const design = antTheme.getDesignToken(config);
  const at16 = (size: number) => Math.max(16, size);
  const input = { inputFontSize: at16(design.fontSize), inputFontSizeLG: at16(design.fontSizeLG), inputFontSizeSM: at16(design.fontSizeSM) };
  // A Select's height is its text's line height plus padding worked out from the base font's line height;
  // at 16px the text's own line height (fontHeight) keeps it at the control height, level with an Input.
  const select = {
    fontSize: at16(design.fontSize),
    fontSizeLG: at16(design.fontSizeLG),
    fontSizeSM: at16(design.fontSizeSM),
    fontHeight: at16(design.fontSize) * design.lineHeight,
    fontHeightLG: at16(design.fontSizeLG) * design.lineHeightLG,
  };
  const components = config.components ?? {};
  const merge = <K extends keyof NonNullable<ThemeConfig["components"]>>(key: K, extra: object) => ({ ...(components[key] as object | undefined), ...extra });
  return {
    ...config,
    components: {
      ...components,
      Input: merge("Input", input),
      InputNumber: merge("InputNumber", input),
      DatePicker: merge("DatePicker", input),
      Mentions: merge("Mentions", input),
      Select: merge("Select", select),
      Cascader: merge("Cascader", select),
      TreeSelect: merge("TreeSelect", select),
    },
  };
}

/** The Ant components a finger works: their middle and large sizes are as tall as the tap target on a phone. */
const PHONE_CONTROLS = ["Button", "Input", "InputNumber", "DatePicker", "Mentions", "Select", "Cascader", "TreeSelect", "Segmented", "Radio", "Pagination", "Dropdown", "Form"] as const;

/** A day in a calendar on a phone, in pixels: seven columns leave no room for a taller tap target's width. */
const PHONE_DAY = 44;

/**
 * At phone width (under 600px) a control's middle and large sizes are at least `height`, the tokens' tap target. A
 * taller size a product set stays, and `size="small"` stays small. It is set on each control, not as Ant's own
 * controlHeight for everything, because Ant also draws avatars, step icons, spinners and small sizes from that one.
 */
export function phoneControlTheme(config: ThemeConfig, height: number): ThemeConfig {
  const design = antTheme.getDesignToken(config);
  const heights = { controlHeight: Math.max(height, design.controlHeight), controlHeightLG: Math.max(height, design.controlHeightLG) };
  // A date panel's time columns take their width from the large height (Ant's 1.4 of it); they keep the width they had.
  // Its days and times are 44px tall: Ant puts one and a half paddingXXS above and below a day.
  const day = Math.max(PHONE_DAY - design.paddingXXS * 3, design.controlHeightSM);
  const components = { ...config.components, DatePicker: { timeColumnWidth: design.controlHeightLG * 1.4, cellHeight: day, timeCellHeight: PHONE_DAY, ...config.components?.DatePicker } };
  return { ...config, components: { ...components, ...Object.fromEntries(PHONE_CONTROLS.map((key) => [key, { ...heights, ...components[key] }])) } };
}

/**
 * The 16px field rule where phoneFieldTheme cannot reach: at phone width a button joined to a field in a
 * compound control (Space.Compact) takes the field's 16px, so the input and its attached button read as one
 * control, and the pager's "Go to" page box, which Pagination draws at its own text size, is 16px too.
 * Returns that stylesheet for the theme, or "" when everything is already 16px or more.
 */
export function phoneCompactCss(config: ThemeConfig): string {
  const design = antTheme.getDesignToken(config);
  const button = (config.components?.Button ?? {}) as { contentFontSize?: number; contentFontSizeLG?: number; contentFontSizeSM?: number };
  const middle = button.contentFontSize ?? design.fontSize;
  const large = button.contentFontSizeLG ?? design.fontSizeLG;
  const small = button.contentFontSizeSM ?? design.fontSize;
  const rules = [
    [".ant-btn.ant-btn-compact-item:not(.ant-btn-sm):not(.ant-btn-lg)", middle],
    [".ant-btn.ant-btn-sm.ant-btn-compact-item", small],
    [".ant-btn.ant-btn-lg.ant-btn-compact-item", large],
  ]
    .filter(([, size]) => Number(size) < 16)
    .map(([selector]) => `${selector} { font-size: 16px; }`);
  // The pager's "Go to" page box (simple pager and quick jumper) is a field drawn by Pagination, at its text size.
  if (design.fontSize < 16) rules.push(".ant-pagination-simple-pager input, .ant-pagination-options-quick-jumper input { font-size: 16px; }");
  return rules.length ? `@media (max-width: 599px) {\n  ${rules.join("\n  ")}\n}\n` : "";
}

/**
 * Ant's pager never wraps, and nine page buttons at the tap target's width run past a phone's edge. On a phone they
 * keep its height and share the line's width, each at least two thirds of it; what still has no room goes to a second line.
 */
const PAGER_BUTTONS = ["item", "prev", "next", "jump-prev", "jump-next"].map((part) => `.ant-pagination:not(.ant-pagination-mini):not(.ant-pagination-simple) > .ant-pagination-${part}`).join(", ");
export const PHONE_PAGER_CSS = `@media (max-width: 599px) {
  .ant-pagination:not(.ant-pagination-mini) { flex-wrap: wrap; gap: var(--q-space-2) var(--q-space-1); }
  ${PAGER_BUTTONS} { flex: 1 1 calc(var(--q-layout-tap-target) * 2 / 3); min-width: min-content; max-width: var(--q-layout-tap-target); margin-inline-end: 0; }
}\n`;

/**
 * Ant draws a range's two months, and a date's time, beside the first month, which on a phone puts the first month past
 * the screen's left edge. On a phone a range shows one month with the arrows of both, a time stands under its calendar,
 * and a calendar takes the screen's width up to seven 44px days. Ant hides the first month's forward arrows inline, so
 * showing them takes `!important`.
 */
const PANELS = ["date", "week", "month", "quarter", "year", "decade"].map((part) => `.ant-picker-dropdown .ant-picker-${part}-panel`).join(", ");
export const PHONE_PICKER_CSS = `@media (max-width: 599px) {
  ${PANELS} { width: min(${7 * PHONE_DAY + 36}px, calc(100vw - 2 * var(--q-space-4))); }
  .ant-picker-dropdown-range .ant-picker-panels > :not(:first-child) { display: none; }
  .ant-picker-dropdown-range .ant-picker-panels > :first-child :is(.ant-picker-header-next-btn, .ant-picker-header-super-next-btn) { visibility: visible !important; }
  .ant-picker-dropdown .ant-picker-header > button { min-width: ${PHONE_DAY}px; }
  .ant-picker-dropdown .ant-picker-datetime-panel { flex-direction: column; }
  .ant-picker-dropdown .ant-picker-datetime-panel .ant-picker-time-panel { width: auto; border-inline-start: 0; border-top: 1px solid var(--q-color-line); }
  .ant-picker-dropdown .ant-picker-datetime-panel .ant-picker-time-panel .ant-picker-header { display: none; }
  .ant-picker-dropdown .ant-picker-datetime-panel .ant-picker-time-panel .ant-picker-content { height: ${3.5 * PHONE_DAY}px; }
  .ant-picker-dropdown .ant-picker-datetime-panel .ant-picker-time-panel-column { flex: 1; }
  .ant-picker-dropdown .ant-picker-ok.ant-btn { min-width: ${PHONE_DAY}px; height: ${PHONE_DAY}px; margin-block: var(--q-space-1); }
}\n`;

/**
 * A Button with `loading` keeps its look at full strength (Ant draws it at 65%), so a busy primary button stays
 * primary and its words keep 4.5:1.
 */
function withBusyButton(config: ThemeConfig): ThemeConfig {
  return { ...config, components: { ...config.components, Button: { ...config.components?.Button, opacityLoading: 1 } } };
}

/**
 * Form rhythm: the space from a field's last line to the next field's label
 * is the same whether that last line is the field, its help or error line, or its extra line. Ant breaks it twice: an
 * extra line has a minimum height (controlHeightSM) taller than its words, so the next label starts lower; and a help
 * or error line is drawn into the field's bottom margin (Ant cancels the margin with a negative one,
 * .ant-form-item-margin-offset, and keeps the margin's height as the lines' minimum height, set inline, hence the
 * !important), so the next label starts higher. Here no line has a minimum height, and the field keeps its whole
 * margin after its last line, so a form grows by a line when an error appears.
 */
export const FORM_HELP_CSS = `.ant-form-item-explain, .ant-form-item-extra { min-height: 0; }\n.ant-form-item-additional { min-height: 0 !important; }\n.ant-form-item-margin-offset { display: none; }\n`;

/**
 * A sortable table header takes keyboard focus, and Ant draws no ring on it (outline: none; focused, only its text
 * turns the primary). It gets Quark's focus ring for a target inside a row or table, the clickable row's own
 * (.qr-row-link:focus-visible::after in styles.ts, .q-row-link in quark.css): 2px of the primary, drawn inside the
 * cell so the table's edge does not cut it.
 */
export const TABLE_SORTER_CSS = `.ant-table-wrapper .ant-table-thead th.ant-table-column-has-sorters:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: -2px; }\n`;

/**
 * Quark's default for ConfigProvider's renderEmpty: the plain words for an empty Select, Cascader,
 * TreeSelect or Mentions list (Ant asks for "Select" or "Cascader" for these), without Ant's "No data"
 * picture, in the language's words (messages.emptyOptions). Every other component keeps Ant's own empty
 * state (a table's or list's has its own rule).
 */
export const quarkRenderEmpty =
  (text: string): NonNullable<ConfigProviderProps["renderEmpty"]> =>
  (componentName) =>
    componentName === "Select" || componentName === "Cascader" ? text : undefined;

let warnedUnlayered = false;

/** Test only: lets the development warning fire again. */
export function resetUnlayeredWarningForTests(): void {
  warnedUnlayered = false;
}

/** True in a development build. Written as `process.env.NODE_ENV` so bundlers replace it; false without one. */
function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

/** The tokens of the nearest ThemeProvider (the neutral tokens outside one). */
export function useTokens(): Tokens {
  return useContext(TokensContext);
}

// A Button with `loading` draws Quark's ring, the same as quark.css's q-spinner.
const BUTTON_CONFIG = { styles: linkButtonStyles, loadingIcon: <span className="qr-spinner" aria-hidden="true" /> };

export type ThemeProviderProps = {
  /** The product's own tokens, in the shape of tokens/neutral.json. Omit for the neutral theme. */
  tokens?: Tokens;
  children: ReactNode;
  /** Element that receives the CSS variables. Default: the document root. */
  target?: HTMLElement | null;
  /**
 * The language of Quark's own words and of Ant's: `en` or `zh` from "@pcl/quark-ui/zh". It sets Quark's messages
 * and Ant's locale together, so one switch turns both. Default: the language of the ThemeProvider around this one
 * (its words with its overrides, and its Ant locale), or English when there is none.
 */
  language?: QuarkLanguage;
  /** Any of Quark's words to change, over the language's, such as `{ back: "Jobs" }`. A component's own prop still wins. */
  messages?: QuarkMessagesOverride;
  /** Ant Design's locale (from `antd/locale`, e.g. en_GB), passed to its ConfigProvider. Default: the language's (Ant's own en_US for English). */
  locale?: ConfigProviderProps["locale"];
  /** What an empty component shows, passed to ConfigProvider. Default: the language's "No options" for an empty Select, Cascader or TreeSelect, and Ant's own elsewhere. */
  renderEmpty?: ConfigProviderProps["renderEmpty"];
};

const alike = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const [one, other] = [Object.entries(a), b as Record<string, unknown>];
  return one.length === Object.keys(b).length && one.every(([k, v]) => k in other && alike(v, other[k]));
};

/** The object of the drawing before while it says the same, so that one written in place, `messages={{ timeZone }}`, draws nothing again. */
function useKept<T>(value: T): T {
  const kept = useRef(value);
  if (!alike(kept.current, value)) kept.current = value;
  return kept.current;
}

/**
 * One root provider: Ant Design's ConfigProvider and App, themed from the product's
 * tokens, plus the same tokens as CSS variables for anything that is not an Ant component.
 * Ant's styles are written in the cascade layer `antd`, under Quark's layer `quark` (layers.ts), so any
 * app rule outside a layer wins over both, whatever its weight or load order.
 */
export function ThemeProvider({ tokens = neutralTokens, children, target, language, messages, locale, renderEmpty }: ThemeProviderProps) {
  const outer = useContext(LanguageContext);
  const base = language ?? outer;
  const own = useKept(messages);
  const words = useMemo(() => mergeMessages(base.messages, own), [base, own]);
  const antLocale = locale ?? base.antLocale;
  const resolved = useMemo<QuarkLanguage>(() => ({ messages: words, antLocale }), [words, antLocale]);
  const empty = useMemo(() => renderEmpty ?? quarkRenderEmpty(words.emptyOptions), [renderEmpty, words.emptyOptions]);
  const phone = usePhoneWidth();
  // Always an object, at every width: ConfigProvider draws one layer more when it has a theme, so one that came and went
  // with the width would remount everything under it.
  const theme = useMemo(() => {
    const config = withBusyButton(antdTheme(tokens) as ThemeConfig);
    return phone ? phoneFieldTheme(phoneControlTheme(config, layoutSizes(tokens).tapTarget)) : config;
  }, [tokens, phone]);
  useQuarkStyle("phone-compact", useMemo(() => phoneCompactCss(theme), [theme]));
  useQuarkStyle("phone-pager", PHONE_PAGER_CSS);
  useQuarkStyle("phone-picker", PHONE_PICKER_CSS);
  useQuarkStyle("form-help", FORM_HELP_CSS);
  useQuarkStyle("table-sorter", TABLE_SORTER_CSS);
  useQuarkStyle("busy", BUSY_CSS);
  useEffect(() => {
    // Development only: an Ant ConfigProvider above ThemeProvider, or a second copy of @ant-design/cssinjs, writes
    // Ant's icon style outside the layer. Quark cannot reach either, so it names the fix (README, "Cascade layers").
    if (warnedUnlayered || typeof document === "undefined" || !isDevelopment()) return;
    const selectors = unlayeredAntSelectors(document);
    if (!selectors.length) return;
    warnedUnlayered = true;
    console.warn(unlayeredAntWarning(selectors));
  }, []);
  // Before the first picture, and before anything under this measures itself, such as a conversation that opens at a message.
  useInsertionEffect(() => {
    const root = target ?? (typeof document === "undefined" ? null : document.documentElement);
    if (!root) return;
    applyCssVars(root, tokens);
    // Quark's own chips and bars stand beside Ant's controls, so they take the same height.
    const height = (theme.components?.Button as { controlHeight?: number } | undefined)?.controlHeight;
    if (height) root.style.setProperty(`${CSS_VAR_PREFIX}-control-height`, `${height}px`);
  }, [tokens, target, theme]);
  return (
    <TokensContext.Provider value={tokens}>
      <LanguageContext.Provider value={resolved}>
        <StyleProvider layer>
          <ConfigProvider theme={theme} locale={antLocale} button={BUTTON_CONFIG} renderEmpty={empty}>
            <App>{children}</App>
          </ConfigProvider>
        </StyleProvider>
      </LanguageContext.Provider>
    </TokensContext.Provider>
  );
}

export type BrandMarkProps = {
  /** Defaults to the tokens of the nearest ThemeProvider. */
  tokens?: Tokens;
  height?: number;
};

/** The product's logo and name from its tokens. Renders nothing when the tokens name neither (the neutral theme). */
export function BrandMark({ tokens, height = 32 }: BrandMarkProps) {
  const fromProvider = useTokens();
  const words = useQuarkMessages();
  const product = (tokens ?? fromProvider).product;
  if (!product?.logo && !product?.name) return null;
  return (
    <span className="qr-brand-mark" style={{ display: "inline-flex", alignItems: "center", gap: 8, fontFamily: "var(--q-font)", fontWeight: "var(--q-weight-strong)" }}>
      {product.logo ? <img src={product.logo.src} alt={product.logo.alt ?? product.name ?? words.logo} height={height} /> : null}
      {product.name ? <span>{product.name}</span> : null}
    </span>
  );
}
