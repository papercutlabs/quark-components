import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CODE_INPUT_ATTRS, CodeInput } from "./code-input.js";
import { LAYER_ORDER } from "./layers.js";
import { renderUi } from "./test-utils.js";

const boxes = () => screen.getAllByRole("textbox");
const typed = () => boxes().map((b) => (b as HTMLInputElement).value).join("");

function Bound({ onValue }: { onValue?: (v: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <>
      <CodeInput
        value={value}
        onChange={(v) => {
          setValue(v);
          onValue?.(v);
        }}
      />
      <output aria-label="Code value">{value}</output>
    </>
  );
}

describe("CodeInput markup", () => {
  it("is one labelled group of one box per digit, each a numeric one-time-code field", () => {
    renderUi(<CodeInput />);
    expect(screen.getByRole("group", { name: "One-time code" })).toBeInTheDocument();
    expect(boxes()).toHaveLength(6);
    for (const box of boxes()) {
      expect(box).toHaveAttribute("autocomplete", CODE_INPUT_ATTRS.autoComplete);
      expect(box).toHaveAttribute("inputMode", "numeric");
    }
  });

  it("keeps only digits, one per box", async () => {
    const user = userEvent.setup();
    renderUi(<Bound />);
    await user.click(boxes()[0]!);
    await user.keyboard("12a34b5c6");
    expect(typed()).toBe("123456");
    expect(screen.getByLabelText("Code value")).toHaveTextContent("123456");
  });

  it("never holds more than the code length", async () => {
    const user = userEvent.setup();
    renderUi(<Bound />);
    await user.click(boxes()[0]!);
    await user.keyboard("1234567");
    expect(typed()).toHaveLength(6);
    expect(typed().startsWith("12345")).toBe(true);
  });
});

describe("CodeInput layout", () => {
  it("spans its field's full width as equal tap-target boxes with the digit at the display size", () => {
    renderUi(<CodeInput length={4} />);
    expect(screen.getByRole("group", { name: "One-time code" })).toHaveClass("qr-code-input");
    const css = document.head.querySelector('style[data-quark="code-input"]')?.textContent ?? "";
    expect(css).toContain("width: 100%");
    expect(css).toContain("flex: 1 1 0");
    expect(css).toContain("var(--q-layout-tap-target)");
    expect(css).toContain("var(--q-space-2)");
    expect(css).toContain("var(--q-size-display)");
    expect(css).toContain("16px");
    expect(css).not.toContain("max-width");
  });
  it("writes its CSS inside @layer quark, after the layer order ", () => {
    renderUi(<CodeInput />);
    const css = document.head.querySelector('style[data-quark="code-input"]')?.textContent ?? "";
    expect(css.startsWith(`${LAYER_ORDER}\n@layer quark {`)).toBe(true);
  });
});

describe("CodeInput paste and partial input", () => {
  it("fills every box from one pasted code", async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    renderUi(<Bound onValue={onValue} />);
    await user.click(boxes()[0]!);
    await user.paste("246810");
    expect(typed()).toBe("246810");
    expect(onValue).toHaveBeenLastCalledWith("246810");
  });

  it("fills every box from a pasted code with separators", async () => {
    const user = userEvent.setup();
    renderUi(<Bound />);
    await user.click(boxes()[0]!);
    await user.paste("24 68-10");
    expect(typed()).toBe("246810");
  });

  it("rejects a pasted code's non-digits", async () => {
    const user = userEvent.setup();
    renderUi(<Bound />);
    await user.click(boxes()[0]!);
    await user.paste("a1 b2");
    expect(typed()).toBe("12");
  });

  it("reports the digits typed so far, not only a complete code", async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    renderUi(<Bound onValue={onValue} />);
    await user.click(boxes()[0]!);
    await user.keyboard("12");
    expect(onValue).toHaveBeenLastCalledWith("12");
  });
});
