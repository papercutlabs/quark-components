import type { Preview } from "@storybook/react-vite";
import { tokens as neutral } from "../src/generated/neutral-theme.js";
import { tokens as pcl } from "../src/generated/pcl-theme.js";
import { ThemeProvider } from "../src/theme-provider.js";
import type { Tokens } from "../src/tokens/types.js";
import dark from "../tokens/synthetic-dark.json";
import infoDiffers from "../tokens/fixture-info-differs.json";
import light from "../tokens/fixture-light-tint.json";
import synthetic from "../tokens/synthetic-example.json";

const TOKEN_SETS: Record<string, Tokens> = { neutral, pcl, synthetic: synthetic as Tokens, dark: dark as Tokens, light: light as Tokens, info: infoDiffers as Tokens };

const preview: Preview = {
  globalTypes: {
    tokens: {
      description: "Which tokens the stories are themed with",
      toolbar: {
        title: "Tokens",
        icon: "paintbrush",
        items: [
          { value: "neutral", title: "Neutral (Quark default)" },
          { value: "pcl", title: "PcL house (Steel Rail)" },
          { value: "synthetic", title: "Synthetic example product" },
          { value: "dark", title: "Synthetic dark product" },
          { value: "light", title: "Light fixture (14% tint fails)" },
          { value: "info", title: "Info differs from primary (fixture)" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { tokens: "neutral" },
  decorators: [
    (Story, context) => (
      <ThemeProvider tokens={TOKEN_SETS[String(context.globals.tokens)] ?? neutral}>
        <Story />
      </ThemeProvider>
    ),
  ],
  parameters: {
    options: {
      storySort: { order: ["Components", "Available", "Checks"] },
    },
    // Widths for web and Android (phone) layouts. Phone stories open at "Phone 390".
    viewport: {
      options: {
        phone390: { name: "Phone 390", styles: { width: "390px", height: "844px" }, type: "mobile" },
        small320: { name: "Small 320", styles: { width: "320px", height: "640px" }, type: "mobile" },
        tablet768: { name: "Tablet 768", styles: { width: "768px", height: "1024px" }, type: "tablet" },
        desktop1440: { name: "Desktop 1440", styles: { width: "1440px", height: "900px" }, type: "desktop" },
      },
    },
  },
};

export default preview;
