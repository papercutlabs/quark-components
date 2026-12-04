// Browser-and-server-safe entrypoint: the token contract and the theme builder. No React, no Ant runtime.
export type { ColourRole, Tokens } from "./tokens/types.js";
export {
  antdTheme,
  applyCssVars,
  buildTheme,
  CSS_VAR_PREFIX,
  cssText,
  cssVars,
  linkColour,
  nativeConstants,
  sidebarColours,
  type SidebarColours,
  stateBlocks,
  statusBlocks,
  type StatusBlockTone,
  type AntdThemeConfig,
  type BuiltTheme,
  type NativeConstants,
} from "./tokens/build.js";
export { contrastRatio, textContrastPairs, type ContrastPair } from "./tokens/contrast.js";
export { statusTone, type StatusTone } from "./tokens/status.js";
export { androidFileName, generatedFiles, type AndroidOptions } from "./tokens/generate.js";
export { tokens as neutralTokens, antdTheme as neutralAntdTheme, cssVars as neutralCssVars, native as neutralNative } from "./generated/neutral-theme.js";
/** PcL's house theme ("Steel Rail with signal"), for PcL's own tools: pass pclTokens to ThemeProvider, or load @pcl/quark-ui/pcl.css. */
export { tokens as pclTokens, antdTheme as pclAntdTheme, cssVars as pclCssVars, native as pclNative } from "./generated/pcl-theme.js";
