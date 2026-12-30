import { act, fireEvent, render, screen } from "@testing-library/react";
import { Input, theme as antTheme, type ThemeConfig } from "antd";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { tokens as neutral } from "./generated/neutral-theme.js";
import { phoneFieldTheme, ThemeProvider } from "./theme-provider.js";
import { antdTheme } from "./tokens/build.js";
import type { Tokens } from "./tokens/types.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const light = JSON.parse(readFileSync(join(root, "tokens", "fixture-light-tint.json"), "utf8")) as Tokens;

describe("fields at phone width (iOS Safari zooms on a field under 16px)", () => {
  it("raises every field size under 16px to 16px, and leaves larger sizes alone", () => {
    for (const set of [neutral, light]) {
      const config = antdTheme(set) as ThemeConfig;
      const design = antTheme.getDesignToken(config);
      const phone = phoneFieldTheme(config).components!;
      for (const key of ["Input", "InputNumber", "DatePicker", "Mentions"] as const) {
        const c = phone[key] as Record<string, number>;
        expect(c.inputFontSize).toBe(Math.max(16, design.fontSize));
        expect(c.inputFontSizeLG).toBe(Math.max(16, design.fontSizeLG));
        expect(c.inputFontSizeSM).toBe(16);
      }
      for (const key of ["Select", "Cascader", "TreeSelect"] as const) {
        const c = phone[key] as Record<string, number>;
        expect(Math.min(c.fontSize!, c.fontSizeLG!, c.fontSizeSM!)).toBeGreaterThanOrEqual(16);
      }
      expect(phone.Layout).toEqual(config.components!.Layout);
      expect(phone.Button).toEqual(config.components!.Button);
    }
  });

  describe("ThemeProvider", () => {
    const real = window.matchMedia;
    afterEach(() => {
      window.matchMedia = real;
      document.head.innerHTML = "";
    });
    const widthIs = (phone: boolean) => {
      window.matchMedia = vi.fn((query: string) => ({
        matches: phone ? /max-width:\s*599/.test(query) : /min-width/.test(query),
        media: query,
        onchange: null,
        addListener() {},
        removeListener() {},
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent: () => false,
      })) as unknown as typeof window.matchMedia;
    };
    const inputFontSizes = () => [...document.head.querySelectorAll("style")].map((s) => s.textContent ?? "").join("").match(/--ant-input-input-font-size:\s*([\d.]+px)/g) ?? [];

    it("gives Ant's Input 16px at phone width", () => {
      widthIs(true);
      render(
        <ThemeProvider>
          <Input aria-label="Name" />
        </ThemeProvider>,
      );
      expect(inputFontSizes().join(" ")).toMatch(/16px/);
      expect(inputFontSizes().join(" ")).not.toMatch(/14px/);
    });

    it("keeps what was typed when the width crosses the phone line, and its controls are then at least 44px tall", () => {
      let phone = false;
      const listeners = new Set<() => void>();
      window.matchMedia = vi.fn((query: string) => ({
        get matches() {
          return phone && /max-width:\s*599/.test(query);
        },
        media: query,
        addListener() {},
        removeListener() {},
        addEventListener: (_: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
      })) as unknown as typeof window.matchMedia;
      render(
        <ThemeProvider>
          <Input aria-label="Name" />
        </ThemeProvider>,
      );
      const field = screen.getByLabelText<HTMLInputElement>("Name");
      fireEvent.change(field, { target: { value: "Half typed" } });
      act(() => {
        phone = true;
        for (const listener of [...listeners]) listener();
      });
      expect(screen.getByLabelText("Name")).toBe(field);
      expect(field.value).toBe("Half typed");
      const heights = [...document.head.querySelectorAll("style")].flatMap((s) => [...(s.textContent ?? "").matchAll(/--ant-control-height:\s*([\d.]+)px/g)].map((m) => Number(m[1])));
      expect(Math.max(...heights)).toBeGreaterThanOrEqual(44);
    });

    it("keeps Ant's Input at the token size on a wide screen", () => {
      widthIs(false);
      render(
        <ThemeProvider>
          <Input aria-label="Name" />
        </ThemeProvider>,
      );
      expect(inputFontSizes().join(" ")).toMatch(/14px/);
    });
  });
});
