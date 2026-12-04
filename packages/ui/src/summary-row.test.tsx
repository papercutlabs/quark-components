import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { COMPONENT_CSS, SUMMARY_ROW_CSS } from "./styles.js";
import { SummaryRow, type SummaryRowProps } from "./summary-row.js";
import { ThemeProvider } from "./theme-provider.js";
import { zh } from "./zh.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE: SummaryRowProps = { currency: "SGD", total: 48210, previous: 43480, count: 41, noun: "services" };
const value = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling as HTMLElement;

describe("SummaryRow", () => {
  it("shows the totals, the change as an amount and a percentage, and the count, in the language's format", () => {
    render(<SummaryRow {...BASE} />);
    expect(value("This period")).toHaveTextContent("SGD 48,210.00");
    expect(value("Previous period")).toHaveTextContent("SGD 43,480.00");
    expect(value("Change")).toHaveTextContent("+SGD 4,730.00 (+10.9%)");
    expect(value("Count")).toHaveTextContent("41 services");
  });

  it("figures are text, not controls", () => {
    render(<SummaryRow {...BASE} flags={[{ key: "a", label: "Unused", count: 2 }]} />);
    const figures = document.querySelector(".qr-summary__figures") as HTMLElement;
    expect(within(figures).queryAllByRole("button")).toHaveLength(0);
    expect(within(figures).queryAllByRole("link")).toHaveLength(0);
  });

  it("a rise is bad by default and good with goodDirection up, always with a named arrow", () => {
    const { rerender } = render(<SummaryRow {...BASE} />);
    expect(value("Change")).toHaveClass("qr-summary__change--bad");
    expect(within(value("Change")).getByRole("img", { name: "Up, unfavourable" })).toBeInTheDocument();
    rerender(<SummaryRow {...BASE} goodDirection="up" />);
    expect(value("Change")).toHaveClass("qr-summary__change--good");
    expect(within(value("Change")).getByRole("img", { name: "Up, favourable" })).toBeInTheDocument();
    rerender(<SummaryRow {...BASE} total={40000} />);
    expect(value("Change")).toHaveClass("qr-summary__change--good");
    expect(within(value("Change")).getByRole("img", { name: "Down, favourable" })).toBeInTheDocument();
    expect(value("Change")).toHaveTextContent("-SGD 3,480.00 (-8.0%)");
  });

  it("no change is neutral in words; a previous total of 0 gives no percentage; no previous total gives no change", () => {
    const { rerender } = render(<SummaryRow {...BASE} previous={48210} />);
    expect(value("Change")).toHaveTextContent("No change");
    expect(value("Change").className).not.toMatch(/--good|--bad/);
    rerender(<SummaryRow {...BASE} previous={0} />);
    expect(value("Change")).toHaveTextContent(/^\+SGD 48,210\.00$/);
    rerender(<SummaryRow {...BASE} previous={undefined} />);
    expect(screen.queryByText("Change")).toBeNull();
    expect(screen.queryByText("Previous period")).toBeNull();
  });

  it("chooses the direction from the change rounded to the currency's digits, so sign, arrow and tone agree", () => {
    const { rerender } = render(<SummaryRow {...BASE} total={0.1 + 0.2} previous={0.3} />);
    expect(value("Change")).toHaveTextContent("No change");
    expect(value("Change").className).not.toMatch(/--good|--bad/);
    expect(within(value("Change")).queryByRole("img")).toBeNull();
    rerender(<SummaryRow {...BASE} currency="KWD" total={1.0004} previous={1} />);
    expect(value("Change")).toHaveTextContent("No change");
    rerender(<SummaryRow {...BASE} total={100040} previous={100000} />);
    expect(value("Change")).toHaveTextContent("+SGD 40.00 (+0.0%)");
    expect(within(value("Change")).getByRole("img", { name: "Up, unfavourable" })).toBeInTheDocument();
  });

  it("takes the percentage of the previous total's size, so a rise from a negative total reads as a rise", () => {
    render(<SummaryRow {...BASE} total={-50} previous={-100} />);
    expect(value("Change")).toHaveTextContent("+SGD 50.00 (+50.0%)");
    expect(within(value("Change")).getByRole("img", { name: "Up, unfavourable" })).toBeInTheDocument();
  });

  it("shows a dash for a total that is not a finite number, with no direction, percentage or tone", () => {
    for (const [total, previous] of [
      [Number.NaN, 100],
      [100, Number.POSITIVE_INFINITY],
    ] as const) {
      const { unmount, container } = render(<SummaryRow {...BASE} total={total} previous={previous} />);
      expect(value("Change").textContent).toBe("—");
      expect(value("Change").className).not.toMatch(/--good|--bad/);
      expect(container.textContent).not.toMatch(/NaN|∞|%/);
      expect(container.textContent).toContain("—");
      unmount();
    }
  });

  it("never prints a negative zero, and takes the app's region name", () => {
    render(<SummaryRow {...BASE} total={-0} previous={undefined} label="October spend" />);
    expect(value("This period").textContent).toBe("SGD\u00a00.00");
    expect(screen.getByRole("region", { name: "October spend" })).toBeInTheDocument();
  });

  it("takes the app's period labels", () => {
    render(<SummaryRow {...BASE} currentLabel="October" previousLabel="September" />);
    expect(value("October")).toHaveTextContent("SGD 48,210.00");
    expect(value("September")).toHaveTextContent("SGD 43,480.00");
  });

  it("in Chinese: the labels, full-width brackets and the app's noun", () => {
    render(
      <ThemeProvider language={zh}>
        <SummaryRow {...BASE} noun="项服务" />
      </ThemeProvider>,
    );
    expect(value("本期")).toBeInTheDocument();
    expect(value("变化")).toHaveTextContent("+SGD 4,730.00 （+10.9%）");
    expect(value("变化").textContent).not.toMatch(/[()]/);
    expect(value("数量").textContent).toBe("41项服务");
    expect(within(value("变化")).getByRole("img", { name: "上升，不利" })).toBeInTheDocument();
  });

  it("flags are toggle buttons: pressed when active, and a press asks the app to toggle", async () => {
    const user = userEvent.setup();
    const onFlagChange = vi.fn();
    render(
      <SummaryRow
        {...BASE}
        onFlagChange={onFlagChange}
        flags={[
          { key: "unused", label: "Unused", count: 3, active: true },
          { key: "over", label: "Over budget", count: 5 },
        ]}
      />,
    );
    const group = screen.getByRole("group", { name: "Flags" });
    const unused = within(group).getByRole("button", { name: "Unused 3" });
    const over = within(group).getByRole("button", { name: "Over budget 5" });
    expect(unused).toHaveAttribute("aria-pressed", "true");
    expect(over).toHaveAttribute("aria-pressed", "false");
    await user.click(unused);
    await user.click(over);
    expect(onFlagChange.mock.calls).toEqual([
      ["unused", false],
      ["over", true],
    ]);
  });

  it("a flag with no records is disabled, not focusable, its count still shown; an active one can still be turned off", async () => {
    const user = userEvent.setup();
    const onFlagChange = vi.fn();
    render(
      <SummaryRow
        {...BASE}
        onFlagChange={onFlagChange}
        flags={[
          { key: "owner", label: "No owner", count: 0 },
          { key: "seats", label: "Over seats", count: 0, active: true },
        ]}
      />,
    );
    const empty = screen.getByRole("button", { name: "No owner 0" });
    expect(empty).toBeDisabled();
    await user.tab();
    expect(empty).not.toHaveFocus();
    await user.click(empty);
    expect(onFlagChange).not.toHaveBeenCalledWith("owner", expect.anything());
    const on = screen.getByRole("button", { name: "Over seats 0" });
    expect(on).toBeEnabled();
    await user.click(on);
    expect(onFlagChange).toHaveBeenCalledWith("seats", false);
  });

  it("writes the same rules as quark.css, with q- classes", () => {
    const blocks = (css: string) =>
      [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({
        selector: m[1]!.trim().replace(/\s+/g, " "),
        decls: m[2]!.split(";").map((d) => d.trim()).filter(Boolean).sort(),
      }));
    const quark = readFileSync(join(root, "src", "quark.css"), "utf8");
    const ours = blocks(SUMMARY_ROW_CSS).map((b) => ({ ...b, selector: b.selector.replace(/qr-/g, "q-") }));
    const theirs = blocks(quark).filter((b) => /\.q-(summary|flag)/.test(b.selector));
    expect(ours.length).toBeGreaterThan(10);
    expect(theirs).toEqual(ours);
    expect(COMPONENT_CSS).toContain(SUMMARY_ROW_CSS);
  });
});

describe("SummaryRow's story wiring", () => {
  it("pressed flags combine as any of, like a multi-select filter", async () => {
    const { Spend } = await import("./summary-row.stories.js");
    const user = userEvent.setup();
    render(<ThemeProvider>{(Spend.render as () => ReactElement)()}</ThemeProvider>);
    await user.click(screen.getByRole("button", { name: "Unused 2" }));
    await user.click(screen.getByRole("button", { name: "No owner 2" }));
    // Unused: Diagramming, Survey tool. No owner: Password manager, Survey tool. Any of: three services.
    expect(value("Count")).toHaveTextContent("3 services");
  });
});
