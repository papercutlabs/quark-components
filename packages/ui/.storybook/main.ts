import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  // quark-web keeps its stories beside its components; they are shown here, in the one Quark Storybook.
  stories: ["../src/**/*.stories.tsx", "../../web/src/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs"],
  framework: { name: "@storybook/react-vite", options: {} },
  staticDirs: ["./public"],
  core: { disableTelemetry: true },
};

export default config;
