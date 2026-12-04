// , 0.1.17: an Ant ConfigProvider above ThemeProvider makes Ant write its icon style outside
// @layer antd. Quark cannot reach that provider, so ThemeProvider names the fix in development, and only
// for that case: any other unlayered style gets a neutral message.
import { createTheme, StyleProvider, useStyleRegister } from "@ant-design/cssinjs";
import { render } from "@testing-library/react";
import { ConfigProvider } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { unlayeredAntSelectors } from "./layers.js";
import { resetUnlayeredWarningForTests, ThemeProvider } from "./theme-provider.js";

const quarkWarnings = (warn: { mock: { calls: unknown[][] } }) => warn.mock.calls.map((args) => String(args[0])).filter((m) => m.startsWith("@pcl/quark-ui ThemeProvider:"));

beforeEach(() => {
  for (const el of document.head.querySelectorAll("style[data-css-hash]")) el.remove();
  resetUnlayeredWarningForTests();
});

/** A third-party style registered through the same engine, with no layer. */
const probeTheme = createTheme(() => ({}));
function ThirdParty() {
  useStyleRegister({ theme: probeTheme, token: {}, hashId: "x", path: ["third-party"] }, () => ({ ".third-party-box": { margin: 4 } }));
  return null;
}

describe("styles outside @layer antd", () => {
  it("are none under ThemeProvider alone, and it does not warn", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<ThemeProvider>x</ThemeProvider>);
    expect(unlayeredAntSelectors(document)).toEqual([]);
    expect(quarkWarnings(warn)).toEqual([]);
    warn.mockRestore();
  });

  it("include the icon style under an outer ConfigProvider, and ThemeProvider warns once with the ConfigProvider fix", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const text of ["x", "y"])
      render(
        <ConfigProvider>
          <ThemeProvider>{text}</ThemeProvider>
        </ConfigProvider>,
      );
    expect(unlayeredAntSelectors(document).some((s) => s.includes(".anticon"))).toBe(true);
    const ours = quarkWarnings(warn);
    expect(ours).toHaveLength(1);
    expect(ours[0]).toMatch(/icon style outside @layer antd/);
    expect(ours[0]).toMatch(/ConfigProvider above ThemeProvider/);
    expect(ours[0]).toMatch(/StyleProvider layer/);
    warn.mockRestore();
  });

  it("from a third party get a neutral warning, never the ConfigProvider cause or fix", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <StyleProvider layer={false}>
        <ThirdParty />
        <ThemeProvider>x</ThemeProvider>
      </StyleProvider>,
    );
    expect(unlayeredAntSelectors(document).some((s) => s.includes(".third-party-box"))).toBe(true);
    const ours = quarkWarnings(warn);
    expect(ours).toHaveLength(1);
    expect(ours[0]).toMatch(/outside any cascade layer/);
    expect(ours[0]).not.toMatch(/ConfigProvider/);
    expect(ours[0]).not.toMatch(/\.anticon/);
    warn.mockRestore();
  });
});
