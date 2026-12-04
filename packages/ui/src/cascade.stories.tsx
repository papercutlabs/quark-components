// These specimens exercise application styles overriding component defaults through cascade layers.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchOutlined, SettingOutlined } from "@ant-design/icons";
import { StyleProvider } from "@ant-design/cssinjs";
import { Alert, Button, ConfigProvider, Menu, Select, Typography, type ConfigProviderProps } from "antd";
import en_GB_module from "antd/es/locale/en_GB.js";
import { ThemeProvider } from "./theme-provider.js";
import { useInsertionEffect } from "react";
import "./quark.css";

const meta: Meta = { title: "Checks/Cascade layers", tags: ["!autodocs"] };
export default meta;

/** An app stylesheet put first in the document head, before quark.css and before Ant's styles. */
function AppStylesheetFirst({ id, css }: { id: string; css: string }) {
  useInsertionEffect(() => {
    const el = document.createElement("style");
    el.dataset.appBeforeQuark = id;
    el.textContent = css;
    document.head.prepend(el);
    return () => el.remove();
  }, [id, css]);
  return null;
}

/**
 * Bug 1: an app class pads the top of a status block (the app's safe-area inset, written here as 40px so it
 * shows off a phone). quark.css's `.q-status-header { padding: var(--q-space-4) }` has the same weight and
 * loads later; the app's top padding must survive.
 */
export const AppPaddingOnAQuarkClass: StoryObj = {
  render: () => (
    <>
      <AppStylesheetFirst id="padding" css=".app-safe-top { padding-top: 40px; }" />
      <div data-cascade="padding" className="q-status-header q-status-header--success app-safe-top">
        <div className="q-status-header__body">
          <div className="q-status-header__title">Delivered</div>
        </div>
      </div>
    </>
  ),
};

/**
 * Bug 2: an app class gives an Ant component a 16px margin below. Ant's own `margin: 0` on the component has
 * the same weight and is written later, when the component renders; the app's margin must survive.
 */
export const AppMarginOnAnAntComponent: StoryObj = {
  render: () => (
    <div style={{ padding: 16, maxWidth: 480 }}>
      <AppStylesheetFirst id="margin" css=".app-gap-below { margin-bottom: 16px; }" />
      <Alert data-cascade="margin" className="app-gap-below" type="info" title="The job was moved to Thursday" />
      <Typography.Text>Next block</Typography.Text>
    </div>
  ),
};

const en_GB = en_GB_module as unknown as ConfigProviderProps["locale"];

/** A select, a button and a menu item, each drawing an Ant icon. */
function Icons() {
  return (
    <div data-cascade="icons" style={{ display: "flex", flexDirection: "column", gap: 16, padding: 16, maxWidth: 360 }}>
      <Select aria-label="Depot" defaultValue="north" options={[{ value: "north", label: "North depot" }]} />
      <Button icon={<SearchOutlined />}>Search</Button>
      <Menu items={[{ key: "settings", icon: <SettingOutlined />, label: "Settings" }]} />
    </div>
  );
}

/**
 * Bug 3 (0.1.17), the wrong nesting: an app wraps ThemeProvider in its own Ant ConfigProvider, here for its
 * locale. That ConfigProvider sits above ThemeProvider's StyleProvider, so Ant writes its icon base style
 * (`.anticon`) for it outside `@layer antd`, where it beats Ant's own layered rules and shifts every select,
 * button and menu icon by 1 to 2px. Quark cannot reach a provider above it; ThemeProvider warns in
 * development. `StyleProvider layer={false}` stands in for the app root, which has no StyleProvider.
 */
export const AppConfigProviderOutsideThemeProvider: StoryObj = {
  render: () => (
    <StyleProvider layer={false}>
      <ConfigProvider locale={en_GB}>
        <ThemeProvider>
          <Icons />
        </ThemeProvider>
      </ConfigProvider>
    </StyleProvider>
  ),
};

/** The fix: the locale goes through ThemeProvider, and any other ConfigProvider sits inside it. */
export const AppConfigProviderInsideThemeProvider: StoryObj = {
  render: () => (
    <StyleProvider layer={false}>
      <ThemeProvider locale={en_GB}>
        <ConfigProvider componentSize="middle">
          <Icons />
        </ConfigProvider>
      </ThemeProvider>
    </StyleProvider>
  ),
};

/** The other fix, when the outer ConfigProvider must stay: the app root is wrapped in StyleProvider layer. */
export const AppRootStyleProviderLayer: StoryObj = {
  render: () => (
    <StyleProvider layer={false}>
      <StyleProvider layer>
        <ConfigProvider locale={en_GB}>
          <ThemeProvider>
            <Icons />
          </ThemeProvider>
        </ConfigProvider>
      </StyleProvider>
    </StyleProvider>
  ),
};
