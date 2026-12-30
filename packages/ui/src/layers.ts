// Cascade layers . Ant Design's CSS-in-JS styles go in the layer `antd` (ThemeProvider's
// StyleProvider) and every stylesheet Quark writes goes in the layer `quark`, in this order, so Quark sits
// over Ant and any app rule outside a layer beats both, whatever its weight or when it loads.
//
// The order is this one statement. Every stylesheet Quark writes starts with it (quark.css, each generated
// theme CSS file and the rules ThemeProvider and the components inject), because any of them may be the
// first to reach the page: a browser fixes layer order where a layer is first named, and the same
// statement met again changes nothing. Ant's own styles only ever name `antd`.

/** The layer order, declared at the top of every stylesheet Quark writes. */
export const LAYER_ORDER = "@layer antd, quark;";

/** The name of Quark's layer. */
export const QUARK_LAYER = "quark";

/** A stylesheet put in Quark's layer, preceded by the layer order. */
export function inQuarkLayer(css: string): string {
  return `${LAYER_ORDER}\n@layer ${QUARK_LAYER} {\n${css}}\n`;
}

/**
 * The selectors of Ant Design rules written outside `@layer antd`: style elements from Ant's style engine
 * (`data-css-hash`) that are not a layer block, keeping only rules that set a real property. Ant's CSS
 * variable blocks (`--ant-*` only) and its `@keyframes` are left out, since an app rule never loses to them.
 */
export function unlayeredAntSelectors(doc: Document): string[] {
  const found: string[] = [];
  for (const el of doc.querySelectorAll("style[data-css-hash]")) {
    const css = (el.textContent ?? "").trimStart();
    if (!css || css.startsWith("@layer") || css.startsWith("@keyframes")) continue;
    for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (body!.split(";").some((d) => d.trim() && !d.trim().startsWith("--"))) found.push(selector!.trim());
    }
  }
  return found;
}

/**
 * The development warning for styles outside the layer. Only Ant's icon base style (`.anticon`) is the known
 * case with known fixes: a second copy of @ant-design/cssinjs, or an Ant ConfigProvider above ThemeProvider. Any other unlayered selector from the
 * style engine gets a neutral message, since its cause (another library, or a StyleProvider without `layer`)
 * is not Quark's to name.
 */
export function unlayeredAntWarning(selectors: string[]): string {
  const icons = selectors.filter((s) => s.includes(".anticon"));
  if (icons.length)
    return (
      `@pcl/quark-ui ThemeProvider: Ant Design wrote its icon style outside @layer antd (${icons.length} selector(s): ${icons.slice(0, 3).join(", ")}). ` +
      "It beats Ant's own layered rules, so icons in selects, buttons and menus shift by 1 to 2px. " +
      "There are two causes. First, two copies of @ant-design/cssinjs: Ant's icon style comes from a copy that ThemeProvider's StyleProvider does not reach. " +
      "`npm ls @ant-design/cssinjs` then shows two versions. Fix: run `npm uninstall @ant-design/cssinjs && npm dedupe`, so that only antd says which version is installed. " +
      "Second, an Ant ConfigProvider above ThemeProvider: it sits outside ThemeProvider's StyleProvider layer, so Ant writes its icon style for it unlayered. " +
      "Fix: pass the locale (and renderEmpty) through ThemeProvider and remove the outer ConfigProvider, or move that ConfigProvider inside ThemeProvider; " +
      "if it must stay above, wrap the app root in <StyleProvider layer> from @ant-design/cssinjs."
    );
  return (
    `@pcl/quark-ui ThemeProvider: the CSS-in-JS style engine wrote ${selectors.length} selector(s) outside any cascade layer (${selectors.slice(0, 3).join(", ")}). ` +
    "Unlayered, they beat every Ant and Quark rule they match. They come from code that registers styles outside ThemeProvider's StyleProvider layer; " +
    "if that code is yours, render it inside ThemeProvider."
  );
}
