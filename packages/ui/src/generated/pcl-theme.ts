// Generated from tokens/pcl.json by quark-theme (@pcl/quark-ui). Do not edit; change the tokens and run quark-theme again.
import type { ThemeConfig } from "antd";
import type { Tokens } from "../tokens/types.js";

/** The tokens this file was generated from. Pass them to ThemeProvider. */
export const tokens: Tokens = {
  "$description": "Token values for this theme.",
  "base": {
    "type": {
      "family": {
        "body": "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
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
    "layout": {
      "tapTarget": 48,
      "columnWidth": 480
    },
    "neutral": {
      "ink": "#1A1A1A",
      "muted": "#56636F",
      "line": "#D6DEE6",
      "surface": "#FFFFFF",
      "ground": "#F3F5F8"
    },
    "sidebar": {
      "bg": "#16232F",
      "ink": "#D3DEE8",
      "activeBg": "#2A4560",
      "activeInk": "#FFFFFF"
    },
    "status": {
      "warning": {
        "fg": "#C2410C",
        "bg": "#FAF0EC"
      },
      "danger": {
        "fill": "#C42B2B",
        "onFill": "#FFFFFF",
        "fg": "#A31F1F",
        "bg": "#FDECEC"
      },
      "success": {
        "fg": "#1F6B47",
        "bg": "#E9F0ED"
      }
    }
  },
  "brand": {
    "primary": {
      "value": "#3F78A4",
      "on": "#FFFFFF",
      "use": "PcL steel: primary buttons, selected states and the focus ring. White text on it 4.74:1."
    },
    "link": {
      "value": "#35668C",
      "use": "Steel deep: links and link-style actions, 5.60:1 on the page ground."
    }
  }
};

/** Ant Design 6 theme. */
export const antdTheme: ThemeConfig = {
  "token": {
    "colorPrimary": "#3F78A4",
    "colorInfo": "#3F78A4",
    "colorLink": "#35668C",
    "colorLinkHover": "#4D738C",
    "colorLinkActive": "#224666",
    "colorSuccess": "#1F6B47",
    "colorWarning": "#C2410C",
    "colorWarningBg": "#FAF0EC",
    "colorError": "#C42B2B",
    "colorSuccessBg": "#E9F0ED",
    "colorErrorBg": "#FDECEC",
    "colorPrimaryBg": "#F7FAFB",
    "colorInfoBg": "#F7FAFB",
    "colorInfoBorder": "#B2C9DB",
    "controlOutline": "#3F78A4",
    "colorErrorOutline": "#C42B2B",
    "colorWarningOutline": "#C2410C",
    "colorTextBase": "#1A1A1A",
    "colorBgBase": "#FFFFFF",
    "colorBgLayout": "#F3F5F8",
    "colorBgContainer": "#FFFFFF",
    "colorBgElevated": "#FFFFFF",
    "controlItemBgActive": "#F7FAFB",
    "controlItemBgActiveHover": "#F7FAFB",
    "colorBorder": "#D6DEE6",
    "fontFamily": "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif",
    "fontFamilyCode": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    "fontSize": 14,
    "fontWeightStrong": 600,
    "borderRadius": 6,
    "colorTextSecondary": "#56636F",
    "colorTextTertiary": "#56636F",
    "colorTextDescription": "#56636F",
    "colorTextPlaceholder": "#56636F",
    "colorTextDisabled": "#56636F"
  },
  "components": {
    "Layout": {
      "headerBg": "#FFFFFF",
      "headerColor": "#1A1A1A",
      "bodyBg": "#F3F5F8",
      "siderBg": "#FFFFFF",
      "triggerBg": "#FFFFFF",
      "triggerColor": "#1A1A1A"
    },
    "Button": {
      "primaryColor": "#FFFFFF",
      "dangerColor": "#FFFFFF",
      "primaryShadow": "0 2px 0 rgba(8,67,90,0.17)",
      "dangerShadow": "0 2px 0 rgba(230,17,17,0.08)",
      "colorPrimaryHover": "#517892",
      "colorErrorBgActive": "#F7E1E1",
      "colorErrorHover": "#AC4844"
    }
  }
};

/** CSS variables, the same values as pcl.css. */
export const cssVars: Record<string, string> = {
  "--q-color-ink": "#1A1A1A",
  "--q-color-muted": "#56636F",
  "--q-color-line": "#D6DEE6",
  "--q-color-surface": "#FFFFFF",
  "--q-color-ground": "#F3F5F8",
  "--q-color-primary": "#3F78A4",
  "--q-color-on-primary": "#FFFFFF",
  "--q-color-link": "#35668C",
  "--q-warning-fg": "#C2410C",
  "--q-warning-bg": "#FAF0EC",
  "--q-danger-fill": "#C42B2B",
  "--q-danger-on-fill": "#FFFFFF",
  "--q-danger-fg": "#A31F1F",
  "--q-danger-bg": "#FDECEC",
  "--q-success-fg": "#1F6B47",
  "--q-success-bg": "#E9F0ED",
  "--q-font": "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif",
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
  "--q-shadow-raised": "0 1px 2px #1A1A1A0F, 0 2px 8px #1A1A1A0A",
  "--q-layout-tap-target": "48px",
  "--q-layout-column-width": "480px",
  "--q-block-neutral": "#1A1A1A",
  "--q-block-progress": "#3F78A4",
  "--q-block-success": "#1F6B47",
  "--q-block-warning": "#C2410C",
  "--q-block-danger": "#C42B2B",
  "--q-on-block": "#FFFFFF",
  "--q-layout-sidebar-width": "240px",
  "--q-layout-sidebar-item-height": "40px",
  "--q-layout-sidebar-child-height": "32px",
  "--q-layout-sidebar-icon-size": "18px",
  "--q-layout-sidebar-brand-height": "96px",
  "--q-layout-sidebar-heading-tracking": "0.08em",
  "--q-sidebar-bg": "#16232F",
  "--q-sidebar-bg-end": "#16232F",
  "--q-sidebar-ink": "#D3DEE8",
  "--q-sidebar-muted": "#8D99A4",
  "--q-sidebar-heading": "#7E8A95",
  "--q-sidebar-divider": "#293642",
  "--q-sidebar-hover-bg": "#25323E",
  "--q-sidebar-active-bg": "#2A4560",
  "--q-sidebar-active-ink": "#FFFFFF",
  "--q-sidebar-brand-ink": "#FFFFFF",
  "--q-sidebar-line": "#16232F",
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
  "--q-warning-border": "#E8A67D",
  "--q-danger-border": "#EBABA4",
  "--q-success-border": "#70917E",
  "--q-color-primary-hover": "#517892",
  "--q-color-primary-active": "#29567D",
  "--q-control-outlined-hover": "#517892",
  "--q-control-outlined-active": "#29567D",
  "--q-control-link-hover": "#4D738C",
  "--q-control-link-active": "#224666",
  "--q-control-item-active": "#F7FAFB",
  "--q-control-outline": "rgba(8,67,90,0.17)",
  "--q-danger-outline": "rgba(230,17,17,0.08)",
  "--q-control-border-hover": "#5F90B0",
  "--q-control-shadow-raised": "0 1px 2px 0 rgba(0,0,0,0.05), 0 1px 6px -1px rgba(0,0,0,0.03), 0 2px 4px 0 rgba(0,0,0,0.03)",
  "--q-danger-border-hover": "#DE7F78",
  "--q-danger-fill-hover": "#AC4844",
  "--q-danger-fill-active": "#9E1B1F"
};

/** For code that cannot read CSS variables (map lines, the browser theme colour, the web manifest, a native shell). */
export const native = {
  "appName": null,
  "color": {
    "ink": "#1A1A1A",
    "muted": "#56636F",
    "line": "#D6DEE6",
    "surface": "#FFFFFF",
    "ground": "#F3F5F8",
    "primary": "#3F78A4",
    "link": "#35668C",
    "onPrimary": "#FFFFFF",
    "warning": "#C2410C",
    "danger": "#C42B2B",
    "dangerFg": "#A31F1F",
    "success": "#1F6B47"
  },
  "state": {},
  "android": {}
} as const;
