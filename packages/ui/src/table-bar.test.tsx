import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TABLE_BAR_CSS } from "./styles.js";
import { DATE_PRESETS, FORWARD_DATE_PRESETS, TableBar, filterValueText, isFilterSet, type TableBarFilter, type TableBarProps, type TableBarValues } from "./table-bar.js";
import { ThemeProvider } from "./theme-provider.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const real = window.matchMedia;
/** Makes matchMedia answer as a screen of the given width. */
function screenWidth(width: number) {
  window.matchMedia = vi.fn((query: string) => {
    const max = query.match(/max-width:\s*(\d+)/);
    const matches = max ? width <= Number(max[1]) : false;
    return { matches, media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false };
  }) as unknown as typeof window.matchMedia;
}
afterEach(() => {
  window.matchMedia = real;
});

const FILTERS: TableBarFilter[] = [
  { id: "date", label: "Date", kind: "date-range", promoted: true },
  { id: "customer", label: "Customer", kind: "select", promoted: true, options: [{ value: "hb", label: "Harbourline Builders Group" }] },
  { id: "status", label: "Status", kind: "multi-select", options: [{ value: "open", label: "Open" }, { value: "done", label: "Done" }] },
  { id: "driver", label: "Driver", kind: "select", options: [{ value: "sam", label: "Sam Lee" }] },
  { id: "ticket", label: "Ticket number", kind: "text" },
];

/** The table bar with its values and search held in state, as an app holds them, and the callbacks spied on. */
function Harness({ initial = {}, onChange, onSearchChange, ...rest }: { initial?: TableBarValues } & Partial<TableBarProps>) {
  const [values, setValues] = useState<TableBarValues>(initial);
  const [search, setSearch] = useState(rest.search ?? "");
  return (
    <ThemeProvider>
      <TableBar
        filters={FILTERS}
        count="113 jobs"
        summary="1,511,703 kg"
        {...rest}
        values={values}
        onChange={(v) => {
          onChange?.(v);
          setValues(v);
        }}
        search={search}
        onSearchChange={(s) => {
          onSearchChange?.(s);
          setSearch(s);
        }}
      />
    </ThemeProvider>
  );
}

describe("TableBar's toggle filter", () => {
  const mine: TableBarFilter = { id: "mine", label: "Waiting on you", kind: "toggle", count: 20 };

  it("turns on and off with one press, and Clear turns it off", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness filters={[...FILTERS, mine]} onChange={onChange} />);
    const chip = () => screen.getByRole("button", { name: "Waiting on you (20)" });
    expect(chip()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText("Clear")).toBeNull();
    await user.click(chip());
    expect(onChange).toHaveBeenLastCalledWith({ mine: "on" });
    expect(chip()).toHaveAttribute("aria-pressed", "true");
    await user.click(chip());
    expect(onChange).toHaveBeenLastCalledWith({});
    await user.click(chip());
    await user.click(screen.getByText("Clear"));
    expect(chip()).toHaveAttribute("aria-pressed", "false");
  });

  it("cannot be turned on when it leaves no records, and can still be turned off", () => {
    const { unmount } = render(<Harness filters={[{ ...mine, count: 0 }]} />);
    expect(screen.getByRole("button", { name: "Waiting on you (0)" })).toBeDisabled();
    unmount();
    render(<Harness filters={[{ ...mine, count: 0 }]} initial={{ mine: "on" }} />);
    expect(screen.getByRole("button", { name: "Waiting on you (0)" })).toBeEnabled();
  });
});

describe("TableBar on a wide screen", () => {
  it("puts search, the date range, the promoted filter, the set filters, Filter and Clear on one line, in that order", () => {
    const { container } = render(<Harness initial={{ customer: "hb", status: ["open"] }} />);
    const line = container.querySelector(".qr-table-bar__line") as HTMLElement;
    const parts = [...line.children].map((el) => (el.querySelector("input") ? "search" : el.textContent?.trim()));
    expect(parts).toEqual(["search", "Date", "Customer: Harbourline Builders Group", "Status: Open", "Filter", "Clear"]);
  });

  it("reaches every part of the line from the keyboard, each chip part a real button", async () => {
    const user = userEvent.setup();
    render(<Harness initial={{ customer: "hb" }} />);
    const order = [];
    for (let i = 0; i < 6; i++) {
      await user.tab();
      // Ant's clear button inside the search field takes a Tab stop of its own; it is the field's, not the line's.
      if ((document.activeElement as HTMLElement).matches(".ant-input-clear-icon")) await user.tab();
      const el = document.activeElement as HTMLElement;
      order.push(el.getAttribute("aria-label") ?? el.textContent?.trim());
      if (el.tagName !== "INPUT") expect(el.tagName).toBe("BUTTON");
    }
    expect(order).toEqual(["Search", "Date", "Customer: Harbourline Builders Group", "Remove Customer", "Filter", "Clear"]);
  });

  it("opens a chip's choices from the keyboard, sets the value it shows, and returns focus to the chip", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    screen.getByRole("button", { name: "Date" }).focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Today" })));
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith({ date: { preset: "today" } });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Date: Today" })));
    await user.click(screen.getByRole("button", { name: "Remove Date" }));
    expect(onChange).toHaveBeenLastCalledWith({});
  });

  it("takes custom dates: Custom shows From and To, and a date sets the range", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Date" }));
    await user.click(await screen.findByRole("radio", { name: "Custom" }));
    const from = await screen.findByLabelText("From");
    fireEvent.change(from, { target: { value: "2026-10-01" } });
    expect(onChange).toHaveBeenLastCalledWith({ date: { preset: "custom", from: "2026-10-01" } });
    expect(screen.getByRole("button", { name: "Date: From 2026-10-01" })).toBeInTheDocument();
  });

  it("keeps a picked From and To in order: From no later than To, To no earlier than From", async () => {
    const user = userEvent.setup();
    render(<Harness initial={{ date: { preset: "custom", from: "2026-10-01", to: "2026-10-09" } }} />);
    await user.click(screen.getByRole("button", { name: "Date: 2026-10-01 – 2026-10-09" }));
    expect(await screen.findByLabelText("From")).toHaveAttribute("max", "2026-10-09");
    expect(screen.getByLabelText("To")).toHaveAttribute("min", "2026-10-01");
  });

  it("offers a date range's own presets, such as the forward ones, then Custom", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness filters={[{ id: "due", label: "Due", kind: "date-range", promoted: true, presets: FORWARD_DATE_PRESETS }]} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Due" }));
    const radios = await screen.findAllByRole("radio");
    expect(radios.map((r) => r.closest("label")?.textContent)).toEqual(["Tomorrow", "Next 7 days", "This month", "Custom"]);
    await user.click(screen.getByRole("radio", { name: "Next 7 days" }));
    expect(onChange).toHaveBeenLastCalledWith({ due: { preset: "next-7-days" } });
    expect(screen.getByRole("button", { name: "Due: Next 7 days" })).toBeInTheDocument();
    expect(DATE_PRESETS.map((p) => p.label)).toEqual(["Today", "Yesterday", "Last 7 days", "This month", "Last month"]);
  });

  it('adds any other filter as a chip on the same line with "Filter"', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Filter" }));
    await user.click(await screen.findByRole("menuitem", { name: "Driver" }));
    const line = container.querySelector(".qr-table-bar__line") as HTMLElement;
    expect(within(line).getByRole("button", { name: "Driver" })).toHaveAttribute("aria-expanded", "true");
  });

  it("Clear empties every filter and the search", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onSearchChange = vi.fn();
    render(<Harness initial={{ customer: "hb", status: ["open"] }} search="crane" onChange={onChange} onSearchChange={onSearchChange} />);
    await user.click(screen.getByText("Clear"));
    expect(onChange).toHaveBeenLastCalledWith({});
    expect(onSearchChange).toHaveBeenLastCalledWith("");
    expect(screen.queryByText("Clear")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Customer:/ })).toBeNull();
  });

  it("shows no Clear when nothing is set", () => {
    render(<Harness />);
    expect(screen.queryByText("Clear")).toBeNull();
  });
});

describe("TableBar's count and totals", () => {
  it("writes the count, then the totals, as two values in one status line", () => {
    render(<Harness />);
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("113 jobs 1,511,703 kg");
    expect(status.textContent).not.toContain("·");
    expect(status.querySelector(".qr-table-bar__number")?.textContent).toBe("113 jobs");
    expect(status.querySelector(".qr-table-bar__total")?.textContent).toBe("1,511,703 kg");
  });

  it("writes the count alone when there are no totals", () => {
    render(<Harness summary={undefined} />);
    expect(screen.getByRole("status").textContent).toBe("113 jobs");
  });
});

describe("TableBar on a phone", () => {
  const four = { date: { preset: "this-month" as const }, customer: "hb", status: ["open", "done"], driver: "sam" };

  it('shows search and "Filters (n)", and every set filter as a chip under them', () => {
    screenWidth(390);
    const { container } = render(<Harness initial={four} />);
    expect(screen.getByRole("button", { name: "Filters (4)" })).toBeInTheDocument();
    const chips = [...container.querySelectorAll(".qr-chips .qr-chip")].map((c) => c.textContent);
    expect(chips).toEqual(["Date: This month", "Customer: Harbourline Builders Group", "Status: Open, Done", "Driver: Sam Lee"]);
    expect(container.querySelector(".qr-chips .qr-chip__remove")).toBeNull();
  });

  it("shows a toggle as a chip under the search and leaves it out of the panel, whose Clear keeps it", async () => {
    screenWidth(390);
    const user = userEvent.setup();
    const onChange = vi.fn();
    const mine: TableBarFilter = { id: "mine", label: "Waiting on you", kind: "toggle", count: 20 };
    const { container } = render(<Harness filters={[...FILTERS, mine]} initial={{ mine: "on", customer: "hb" }} onChange={onChange} />);
    expect([...container.querySelectorAll(".qr-chips .qr-chip")].map((c) => c.textContent)).toEqual(["Waiting on you (20)", "Customer: Harbourline Builders Group"]);
    await user.click(screen.getByRole("button", { name: "Filters (1)" }));
    const panel = await screen.findByRole("dialog");
    expect(within(panel).queryByText(/Waiting on you/)).toBeNull();
    await user.click(within(panel).getByText("Clear"));
    await user.click(within(panel).getByRole("button", { name: "Apply" }));
    expect(onChange).toHaveBeenLastCalledWith({ mine: "on" });
  });

  it("shows no Filters button when the app gives no filters", () => {
    screenWidth(390);
    render(<TableBar filters={[]} values={{}} onChange={() => {}} search="" onSearchChange={() => {}} searchPlaceholder="Search jobs" count="113 jobs" />);
    expect(screen.getByRole("textbox", { name: "Search jobs" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Filters" })).toBeNull();
  });

  it("caps each chip with an ellipsis, on one line, keeping the whole value as its name", () => {
    screenWidth(390);
    render(<Harness initial={four} />);
    const chip = screen.getByRole("button", { name: "Customer: Harbourline Builders Group" });
    expect(chip.className).toBe("qr-chip__value");
    expect(chip.querySelector(".qr-chip__text")?.textContent).toBe("Customer: Harbourline Builders Group");
    expect(TABLE_BAR_CSS).toMatch(/@media \(max-width: 599px\) \{ \.qr-chip__value \{ max-width: calc\(var\(--q-space-6\) \* 6\); \}/);
    expect(TABLE_BAR_CSS).toMatch(/\.qr-chip__text \{[^}]*overflow: hidden; text-overflow: ellipsis; white-space: nowrap;/);
    expect(TABLE_BAR_CSS).toMatch(/\.qr-chips \{[^}]*overflow-x: auto;/);
  });

  it("shows a chip's full value on a tap, and on Enter from the keyboard", async () => {
    screenWidth(390);
    const user = userEvent.setup();
    render(<Harness initial={four} />);
    await user.click(screen.getByRole("button", { name: "Customer: Harbourline Builders Group" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Customer: Harbourline Builders Group");
    await user.keyboard("{Escape}");
    screen.getByRole("button", { name: "Driver: Sam Lee" }).focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getAllByRole("tooltip").some((t) => t.textContent === "Driver: Sam Lee")).toBe(true));
  });

  it("fades the right edge while more chips are past it", () => {
    screenWidth(390);
    const size = { scrollWidth: 800, clientWidth: 358 };
    const spies = [vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockImplementation(() => size.scrollWidth), vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => size.clientWidth)];
    const { container } = render(<Harness initial={four} />);
    const row = container.querySelector(".qr-chips") as HTMLElement;
    expect(row).toHaveAttribute("data-more");
    act(() => {
      row.scrollLeft = 442;
      fireEvent.scroll(row);
    });
    expect(row).not.toHaveAttribute("data-more");
    for (const spy of spies) spy.mockRestore();
    expect(TABLE_BAR_CSS).toMatch(/\.qr-chips\[data-more\] \{ mask-image: linear-gradient\(to right, var\(--q-color-ink\) calc\(100% - var\(--q-space-6\)\), transparent\); \}/);
  });

  it('opens a panel from "Filters (n)" whose changes apply only on Apply', async () => {
    screenWidth(390);
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness initial={{ customer: "hb" }} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Filters (1)" }));
    const panel = await screen.findByRole("dialog");
    await user.click(within(panel).getByRole("radio", { name: "Yesterday" }));
    expect(onChange).not.toHaveBeenCalled();
    await user.click(within(panel).getByRole("button", { name: "Apply" }));
    expect(onChange).toHaveBeenLastCalledWith({ customer: "hb", date: { preset: "yesterday" } });
    expect(screen.getByRole("button", { name: "Filters (2)" })).toBeInTheDocument();
  });
});

describe("TableBar's search", () => {
  it("is plain search: Enter changes no filter", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await user.type(screen.getByRole("textbox", { name: "Search" }), "harbourline last week{Enter}");
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("filter values", () => {
  it("counts a filter as set only when it has a value", () => {
    expect([undefined, "", " ", [], { preset: "custom" as const }].map(isFilterSet)).toEqual([false, false, false, false, false]);
    expect(["a", ["a"], { preset: "today" as const }, { preset: "custom" as const, from: "2026-10-01" }].map(isFilterSet)).toEqual([true, true, true, true]);
  });

  it("writes a value in words", () => {
    expect(filterValueText(FILTERS[1]!, "hb")).toBe("Harbourline Builders Group");
    expect(filterValueText(FILTERS[2]!, ["open", "done"])).toBe("Open, Done");
    expect(filterValueText(FILTERS[0]!, { preset: "custom", from: "2026-10-01", to: "2026-10-09" })).toBe("2026-10-01 – 2026-10-09");
    expect(filterValueText(FILTERS[4]!, "T-88")).toBe("T-88");
  });
});

describe("TableBar's rules in quark.css", () => {
  it("are the same rules as the component's, with q- classes", () => {
    const quark = readFileSync(join(root, "src", "quark.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const blocks = (css: string) =>
      [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1]!.trim().replace(/\s+/g, " "), decls: m[2]!.split(";").map((d) => d.trim()).filter(Boolean) }));
    const theirs = blocks(quark);
    const ours = blocks(TABLE_BAR_CSS);
    expect(ours.length).toBeGreaterThan(12);
    const norm = (s: string) => s.split(",").map((x) => x.trim()).join(", ");
    for (const rule of ours) {
      const selector = norm(rule.selector.replace(/qr-/g, "q-"));
      const matches = theirs.filter((b) => norm(b.selector) === selector);
      expect(matches.length, selector).toBeGreaterThan(0);
      for (const decl of rule.decls) expect(matches.some((m) => m.decls.includes(decl)), `${selector} ${decl}`).toBe(true);
    }
    // And the other way: quark.css has no table bar rule or declaration the component lacks.
    const mine = ours.map((b) => ({ ...b, selector: norm(b.selector.replace(/qr-/g, "q-")) }));
    for (const rule of theirs.filter((b) => /\.q-(chip|chips|table-bar)\b/.test(b.selector))) {
      const matches = mine.filter((b) => b.selector === norm(rule.selector));
      expect(matches.length, rule.selector).toBeGreaterThan(0);
      for (const decl of rule.decls) expect(matches.some((m) => m.decls.includes(decl)), `${rule.selector} ${decl}`).toBe(true);
    }
  });
});
