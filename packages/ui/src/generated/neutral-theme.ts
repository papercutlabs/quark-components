// Generated from tokens/neutral.json by quark-theme (@pcl/quark-ui). Do not edit; change the tokens and run quark-theme again.
import type { ThemeConfig } from "antd";
import type { Tokens } from "../tokens/types.js";

/** The tokens this file was generated from. Pass them to ThemeProvider. */
export const tokens: Tokens = {
  "$description": "Token values for this theme.",
  "base": {
    "type": {
      "family": {
        "body": "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif",
        "mono": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      },
      "size": {
        "caption": 12,
        "body": 14,
        "lead": 16,
        "headline": 20,
        "display": 24
      },
      "weight": {
        "regular": 400,
        "strong": 600
      }
    },
    "space": {
      "1": 4,
      "2": 8,
      "3": 12,
      "4": 16,
      "5": 24,
      "6": 32
    },
    "radius": {
      "control": 6,
      "sheet": 8
    },
    "shadow": {
      "raised": "0 1px 2px #1C20240F, 0 2px 8px #1C20240A"
    },
    "layout": {
      "tapTarget": 48,
      "columnWidth": 480
    },
    "neutral": {
      "ink": "#1C2024",
      "muted": "#5A6169",
      "line": "#D5D9DE",
      "surface": "#FFFFFF",
      "ground": "#F5F6F8"
    },
    "status": {
      "warning": {
        "fg": "#7A4D00",
        "bg": "#FFF4D1"
      },
      "danger": {
        "fill": "#C42B2B",
        "onFill": "#FFFFFF",
        "fg": "#A31F1F",
        "bg": "#FDECEC"
      },
      "success": {
        "fg": "#1D7A3E",
        "bg": "#E3F5E8"
      }
    }
  },
  "brand": {
    "primary": {
      "value": "#1F5FC7",
      "on": "#FFFFFF",
      "use": "Primary buttons, links and selected states. White text on it 5.97:1."
    }
  }
};

/** Ant Design 6 theme. */
export const antdTheme: ThemeConfig = {
  "token": {
    "colorPrimary": "#1F5FC7",
    "colorInfo": "#1F5FC7",
    "colorLink": "#1F5FC7",
    "colorLinkHover": "#3C6DB1",
    "colorLinkActive": "#1244A1",
    "colorSuccess": "#1D7A3E",
    "colorWarning": "#7A4D00",
    "colorWarningBg": "#FFF4D1",
    "colorError": "#C42B2B",
    "colorSuccessBg": "#E3F5E8",
    "colorErrorBg": "#FDECEC",
    "boxShadowTertiary": "0 1px 2px #1C20240F, 0 2px 8px #1C20240A",
    "controlOutline": "#1F5FC7",
    "colorErrorOutline": "#C42B2B",
    "colorWarningOutline": "#7A4D00",
    "colorTextBase": "#1C2024",
    "colorBgBase": "#FFFFFF",
    "colorBgLayout": "#F5F6F8",
    "colorBgContainer": "#FFFFFF",
    "colorBgElevated": "#FFFFFF",
    "controlItemBgActive": "#E0E9F7",
    "controlItemBgActiveHover": "#D4E1F4",
    "colorBorder": "#D5D9DE",
    "fontFamily": "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif",
    "fontFamilyCode": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    "fontSize": 14,
    "fontWeightStrong": 600,
    "borderRadius": 6,
    "colorTextSecondary": "#5A6169",
    "colorTextTertiary": "#5A6169",
    "colorTextDescription": "#5A6169",
    "colorTextPlaceholder": "#5A6169",
    "colorTextDisabled": "#5A6169"
  },
  "components": {
    "Layout": {
      "headerBg": "#FFFFFF",
      "headerColor": "#1C2024",
      "bodyBg": "#F5F6F8",
      "siderBg": "#FFFFFF",
      "triggerBg": "#FFFFFF",
      "triggerColor": "#1C2024"
    },
    "Button": {
      "primaryColor": "#FFFFFF",
      "dangerColor": "#FFFFFF",
      "primaryShadow": "0 2px 0 rgba(5,138,255,0.06)",
      "dangerShadow": "0 2px 0 rgba(230,17,17,0.08)",
      "colorPrimaryHover": "#4076C2",
      "colorErrorBgActive": "#F7E1E1",
      "colorErrorHover": "#AD4A46"
    }
  }
};

/** CSS variables, the same values as neutral.css. */
export const cssVars: Record<string, string> = {
  "--q-color-ink": "#1C2024",
  "--q-color-muted": "#5A6169",
  "--q-color-line": "#D5D9DE",
  "--q-color-surface": "#FFFFFF",
  "--q-color-ground": "#F5F6F8",
  "--q-color-primary": "#1F5FC7",
  "--q-color-on-primary": "#FFFFFF",
  "--q-warning-fg": "#7A4D00",
  "--q-warning-bg": "#FFF4D1",
  "--q-danger-fill": "#C42B2B",
  "--q-danger-on-fill": "#FFFFFF",
  "--q-danger-fg": "#A31F1F",
  "--q-danger-bg": "#FDECEC",
  "--q-success-fg": "#1D7A3E",
  "--q-success-bg": "#E3F5E8",
  "--q-font": "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif",
  "--q-font-mono": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  "--q-size-caption": "12px",
  "--q-size-body": "14px",
  "--q-size-lead": "16px",
  "--q-size-headline": "20px",
  "--q-size-display": "24px",
  "--q-weight-regular": "400",
  "--q-weight-strong": "600",
  "--q-space-1": "4px",
  "--q-space-2": "8px",
  "--q-space-3": "12px",
  "--q-space-4": "16px",
  "--q-space-5": "24px",
  "--q-space-6": "32px",
  "--q-radius-control": "6px",
  "--q-radius-sheet": "8px",
  "--q-shadow-raised": "0 1px 2px #1C20240F, 0 2px 8px #1C20240A",
  "--q-layout-tap-target": "48px",
  "--q-layout-column-width": "480px",
  "--q-block-neutral": "#1C2024",
  "--q-block-progress": "#1F5FC7",
  "--q-block-success": "#1D7A3E",
  "--q-block-warning": "#7A4D00",
  "--q-block-danger": "#C42B2B",
  "--q-on-block": "#FFFFFF",
  "--q-layout-sidebar-width": "240px",
  "--q-layout-sidebar-item-height": "40px",
  "--q-layout-sidebar-child-height": "32px",
  "--q-layout-sidebar-icon-size": "18px",
  "--q-layout-sidebar-brand-height": "96px",
  "--q-layout-sidebar-heading-tracking": "0.08em",
  "--q-sidebar-bg": "#122036",
  "--q-sidebar-bg-end": "#0E1A2B",
  "--q-sidebar-ink": "#D0D4DB",
  "--q-sidebar-muted": "#989EAA",
  "--q-sidebar-heading": "#808895",
  "--q-sidebar-divider": "#283449",
  "--q-sidebar-hover-bg": "#233045",
  "--q-sidebar-active-bg": "#1F5FC7",
  "--q-sidebar-active-ink": "#FFFFFF",
  "--q-sidebar-brand-ink": "#FFFFFF",
  "--q-sidebar-line": "#0E1A2B",
  "--q-classes-theme": "none",
  "--q-classes-theme-0-1-15": "none",
  "--q-classes-theme-0-1-18": "none",
  "--q-control-space-xs": "8px",
  "--q-control-space-sm": "12px",
  "--q-control-space-md": "16px",
  "--q-control-space-lg": "24px",
  "--q-control-height": "32px",
  "--q-control-height-large": "40px",
  "--q-control-size-small": "12px",
  "--q-control-size-large": "16px",
  "--q-control-line-height": "22px",
  "--q-control-line-ratio": "1.5714285714285714",
  "--q-control-line-height-small": "20px",
  "--q-control-line-height-large": "24px",
  "--q-control-radius-small": "4px",
  "--q-control-dot-size": "6px",
  "--q-control-radius-large": "8px",
  "--q-color-line-soft": "#F0F0F0",
  "--q-color-line-disabled": "#D9D9D9",
  "--q-color-split": "rgba(5,5,5,0.06)",
  "--q-warning-border": "#A18A4D",
  "--q-danger-border": "#EBABA4",
  "--q-success-border": "#74A17F",
  "--q-color-primary-hover": "#4076C2",
  "--q-color-primary-active": "#1244A1",
  "--q-control-outlined-hover": "#4076C2",
  "--q-control-outlined-active": "#1244A1",
  "--q-control-link-hover": "#3C6DB1",
  "--q-control-link-active": "#1244A1",
  "--q-control-item-active": "#E0E9F7",
  "--q-control-outline": "rgba(5,138,255,0.06)",
  "--q-danger-outline": "rgba(230,17,17,0.08)",
  "--q-control-border-hover": "#4480D4",
  "--q-control-shadow-raised": "0 1px 2px #1C20240F, 0 2px 8px #1C20240A",
  "--q-danger-border-hover": "#DE7F78",
  "--q-danger-fill-hover": "#AD4A46",
  "--q-danger-fill-active": "#9E1B1F"
};

/** For code that cannot read CSS variables (map lines, the browser theme colour, the web manifest, a native shell). */
export const native = {
  "appName": null,
  "color": {
    "ink": "#1C2024",
    "muted": "#5A6169",
    "line": "#D5D9DE",
    "surface": "#FFFFFF",
    "ground": "#F5F6F8",
    "primary": "#1F5FC7",
    "onPrimary": "#FFFFFF",
    "warning": "#7A4D00",
    "danger": "#C42B2B",
    "dangerFg": "#A31F1F",
    "success": "#1D7A3E"
  },
  "state": {},
  "android": {}
} as const;
