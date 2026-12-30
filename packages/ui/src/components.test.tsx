import { CalendarOutlined, SettingOutlined, TeamOutlined } from "@ant-design/icons";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Button, Table } from "antd";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { ActionLink } from "./action-link.js";
import { tokens as neutral } from "./generated/neutral-theme.js";
import { InfoButton } from "./info-button.js";
import type { ManagedEntry, ManagedListRequest, ManagedListSource } from "./managed-list-contract.js";
import { ManagedList } from "./managed-list.js";
import { PageHeader } from "./page-header.js";
import { ClickableList, ClickableListItem, clickableRow, RowControls, RowLink } from "./rows.js";
import { SettingsRow, SettingsShell } from "./settings.js";
import { Sidebar } from "./sidebar.js";
import { StatusHeader } from "./status-header.js";
import { StatusPill } from "./status-pill.js";
import { COMPONENT_CSS } from "./styles.js";
import { phoneCompactCss, ThemeProvider } from "./theme-provider.js";
import { antdTheme, cssVars, ON_STATUS_BLOCK, stateBlocks, statusBlocks } from "./tokens/build.js";
import { contrastRatio, textContrastPairs } from "./tokens/contrast.js";
import { statusTone } from "./tokens/status.js";
import type { Tokens } from "./tokens/types.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readTokens = (file: string) => JSON.parse(readFileSync(join(root, "tokens", file), "utf8")) as Tokens;
const SETS: Record<string, Tokens> = {
  neutral,
  pcl: readTokens("pcl.json"),
  synthetic: readTokens("synthetic-example.json"),
  dark: readTokens("synthetic-dark.json"),
  light: readTokens("fixture-light-tint.json"),
  info: readTokens("fixture-info-differs.json"),
};

const real = window.matchMedia;
/** Makes matchMedia answer as a screen of the given width with a mouse (hover) or a touch screen. */
function screenIs({ width, hover }: { width: number; hover: boolean }) {
  window.matchMedia = vi.fn((query: string) => {
    const max = query.match(/max-width:\s*(\d+)/);
    const min = query.match(/min-width:\s*(\d+)/);
    let matches = true;
    if (max) matches &&= width <= Number(max[1]);
    if (min) matches &&= width >= Number(min[1]);
    if (/hover:\s*hover/.test(query)) matches &&= hover;
    return { matches, media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false };
  }) as unknown as typeof window.matchMedia;
}
afterEach(() => {
  window.matchMedia = real;
});

const inTheme = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe("link-style actions (Q9, Q10)", () => {
  it("ThemeProvider underlines every link-style button and no other", () => {
    inTheme(
      <>
        <Button type="link">New place</Button>
        <Button>Cancel</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "New place" }).style.textDecoration).toBe("underline");
    expect(screen.getByRole("button", { name: "Cancel" }).style.textDecoration).toBe("");
  });

  it("ActionLink is a link button; inline drops its side padding", () => {
    inTheme(
      <>
        <ActionLink>New place</ActionLink>
        <ActionLink inline>Change</ActionLink>
      </>,
    );
    const plain = screen.getByRole("button", { name: "New place" });
    const inline = screen.getByRole("button", { name: "Change" });
    expect(plain.className).toMatch(/ant-btn-link/);
    expect(plain.style.textDecoration).toBe("underline");
    expect(plain.style.paddingInline).toBe("");
    expect(inline.style.paddingInline).toMatch(/^0(px)?$/);
    expect(inline.style.textDecoration).toBe("underline");
  });
});

describe("a field and its attached button at phone width (Q11)", () => {
  it("gives a joined button 16px when the theme's buttons are smaller, at phone width only", () => {
    const css = phoneCompactCss(antdTheme(neutral) as Parameters<typeof phoneCompactCss>[0]);
    expect(css).toMatch(/@media \(max-width: 575px\)/);
    expect(css).toMatch(/\.ant-btn\.ant-btn-compact-item:not\(\.ant-btn-sm\):not\(\.ant-btn-lg\) \{ font-size: 16px; \}/);
    expect(css).toMatch(/\.ant-btn\.ant-btn-sm\.ant-btn-compact-item \{ font-size: 16px; \}/);
    // The large button is already 16px from a 14px base, so it is left alone.
    expect(css).not.toMatch(/ant-btn-lg\.ant-btn-compact-item/);
  });

  it("writes nothing for a theme whose buttons are already 16px or more", () => {
    const big: Tokens = { ...neutral, base: { ...neutral.base, type: { ...neutral.base.type, size: { ...neutral.base.type.size, body: 16 } } } };
    expect(phoneCompactCss(antdTheme(big) as Parameters<typeof phoneCompactCss>[0])).toBe("");
  });

  it("is written into the page by ThemeProvider", () => {
    inTheme(<span />);
    const style = document.head.querySelector('style[data-quark="phone-compact"]');
    expect(style?.textContent).toMatch(/ant-btn-compact-item/);
  });
});

describe("InfoButton (Q12)", () => {
  it("is an icon-only button named by its label, and a tap opens the explanation on a touch screen", async () => {
    screenIs({ width: 390, hover: false });
    inTheme(<InfoButton label="About auto-start">The trip starts 200 m from the site.</InfoButton>);
    const button = screen.getByRole("button", { name: "About auto-start" });
    expect(button.textContent).toBe("");
    fireEvent.click(button);
    expect(await screen.findByText("The trip starts 200 m from the site.")).toBeInTheDocument();
  });
});

describe("StatusPill (Q12)", () => {
  it("is Ant's Badge, a dot in the tone's token colour and a word", () => {
    const { container } = inTheme(<StatusPill tone="warning">Waiting</StatusPill>);
    expect(screen.getByText("Waiting").closest(".ant-badge")).not.toBeNull();
    expect(container.querySelector(".ant-tag")).toBeNull();
    // In a narrow row the dot stays beside its word.
    expect(container.querySelector<HTMLElement>(".ant-badge")!.style.whiteSpace).toBe("nowrap");
    const dot = container.querySelector(".ant-badge-status-dot") as HTMLElement;
    expect(dot.style.background.toLowerCase()).toBe(statusTone(neutral, "warning").toLowerCase().replace(/^#(..)(..)(..)$/, (_, r, g, b) => `rgb(${parseInt(r, 16)}, ${parseInt(g, 16)}, ${parseInt(b, 16)})`));
  });
});

describe("PageHeader (Q12)", () => {
  it("holds the page's one h1, Back, the status and the actions beside the title on a wide screen", () => {
    screenIs({ width: 1440, hover: true });
    inTheme(<PageHeader title="Job J-1042" back={{ href: "#jobs", label: "Back to Jobs" }} status={<StatusPill>Draft</StatusPill>} actions={<Button>Print</Button>} more={[{ key: "x", label: "Reassign" }]} />);
    expect(screen.getByRole("heading", { level: 1, name: "Job J-1042" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Jobs" })).toHaveAttribute("href", "#jobs");
    expect(screen.getByRole("button", { name: "More actions" })).toBeInTheDocument();
    const actions = screen.getByRole("button", { name: "Print" }).closest(".qr-page-header__actions") as HTMLElement;
    expect(actions.className).not.toMatch(/--bar/);
    expect(actions.closest("header")).not.toBeNull();
  });

  it("moves the actions to a bar fixed at the bottom under 600px", () => {
    screenIs({ width: 390, hover: false });
    inTheme(<PageHeader title="Job J-1042" actions={<Button>Print</Button>} />);
    const bar = screen.getByRole("button", { name: "Print" }).closest(".qr-page-header__actions") as HTMLElement;
    expect(bar.className).toMatch(/qr-page-header__actions--bar/);
    expect(bar.style.position).toBe("fixed");
    expect(bar.closest("header")).toBeNull();
  });
});

describe("status blocks and StatusHeader", () => {
  it("runs under the phone's status bar with underStatusBar: padded by the safe area, no top line; off by default", () => {
    const { container } = inTheme(
      <>
        <StatusHeader tone="success" title="Delivered" underStatusBar />
        <StatusHeader tone="success" title="Done" />
      </>,
    );
    const [under, plain] = [...container.querySelectorAll<HTMLElement>(".qr-status-header")];
    expect(under).toHaveClass("qr-status-header--under-status-bar");
    expect(under!.style.paddingTop).toBe("calc(var(--q-space-4) + env(safe-area-inset-top, 0px))");
    expect(COMPONENT_CSS).toContain(".qr-status-header--under-status-bar { box-shadow: none; }");
    expect(plain).not.toHaveClass("qr-status-header--under-status-bar");
    expect(plain!.style.padding).toBe("var(--q-space-4)");
  });

  for (const [name, tokens] of Object.entries(SETS)) {
    it(`gives every tone a deep colour that white text reads on at 4.5:1 or better (${name})`, () => {
      const blocks = statusBlocks(tokens);
      for (const [tone, colour] of Object.entries(blocks)) expect(contrastRatio(ON_STATUS_BLOCK, colour), `${name} ${tone}`).toBeGreaterThanOrEqual(4.5);
      const vars = cssVars(tokens);
      for (const tone of Object.keys(blocks)) expect(vars[`--q-block-${tone}`]).toBe(blocks[tone as keyof typeof blocks]);
      expect(vars["--q-on-block"]).toBe(ON_STATUS_BLOCK);
      const pairs = textContrastPairs(tokens).filter((p) => p.role.endsWith("status block"));
      expect(pairs).toHaveLength(5 + Object.keys(tokens.states ?? {}).length);
      for (const p of pairs) expect(p.ratio).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("draws success in Quark's neutral green when the tokens give no success colour, never the primary", () => {
    const { success: _drop, ...status } = neutral.base.status;
    const noSuccess: Tokens = { ...neutral, brand: { ...neutral.brand, primary: { ...neutral.brand.primary, value: "#6B3FA0" } }, base: { ...neutral.base, status } };
    expect(statusBlocks(noSuccess).success).toBe(neutral.base.status.success!.fg.toUpperCase());
  });

  it("gives each of a product's own states a block, deepened for white text", () => {
    const synthetic = SETS.synthetic!;
    const states = stateBlocks(synthetic);
    expect(Object.keys(states)).toEqual(Object.keys(synthetic.states!));
    const vars = cssVars(synthetic);
    for (const [name, colour] of Object.entries(states)) {
      expect(contrastRatio(ON_STATUS_BLOCK, colour)).toBeGreaterThanOrEqual(4.5);
      expect(vars[`--q-block-state-${name}`]).toBe(colour);
    }
    const { container } = inTheme(<StatusHeader tone="state:open" title="On the road" />);
    expect((container.querySelector(".qr-status-header") as HTMLElement).style.background).toBe("var(--q-block-state-open, var(--q-block-neutral))");
  });

  it("keeps a tone colour that already passes, and deepens one that does not", () => {
    expect(statusBlocks(neutral).success).toBe(neutral.base.status.success!.fg.toUpperCase());
    const dark = statusBlocks(SETS.dark!);
    expect(dark.success).not.toBe(SETS.dark!.base.status.success!.fg.toUpperCase());
  });

  it("draws the word and an icon from the set inline, white on the tone's block, with a hairline edge at the top", () => {
    const { container } = inTheme(<StatusHeader tone="success" title="Delivered" detail="11:15" />);
    const block = container.querySelector(".qr-status-header") as HTMLElement;
    expect(block.style.background).toBe("var(--q-block-success, var(--q-block-neutral))");
    expect(block.style.color).toBe("var(--q-on-block)");
    // The hairline is the class's, not an inline style, so an app's rule removes it without !important.
    expect(block.style.boxShadow).toBe("");
    expect(COMPONENT_CSS).toContain(".qr-status-header { box-shadow: inset 0 1px 0 color-mix(in srgb, var(--q-on-block) 40%, transparent); }");
    expect(within(block).getByText("Delivered")).toBeInTheDocument();
    const icon = block.querySelector(".qr-status-header__icon");
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(icon?.querySelector("svg")).not.toBeNull();
    expect(block.textContent).not.toMatch(/[✓✔✅]/);
  });
});

describe("clickable rows (Q18)", () => {
  it("puts a real link in the first cell, with no click handler on the row element", () => {
    const { container } = inTheme(
      <Table
        rowKey="id"
        rowClassName={clickableRow}
        pagination={false}
        dataSource={[{ id: "J-1042" }]}
        columns={[
          { title: "Job", dataIndex: "id", render: (id: string) => <RowLink href={`#${id}`}>{id}</RowLink> },
          { title: "", key: "a", render: () => <RowControls><Button aria-label="More actions">x</Button></RowControls> },
        ]}
      />,
    );
    const link = screen.getByRole("link", { name: "J-1042" });
    expect(link).toHaveAttribute("href", "#J-1042");
    expect(link.className).toBe("qr-row-link");
    const row = container.querySelector("tbody tr.qr-clickable") as HTMLElement;
    expect(row).not.toBeNull();
    // The pattern gives the row a class and nothing else: no onRow handler, no onclick.
    expect(typeof clickableRow).toBe("string");
    expect(row.getAttribute("onclick")).toBeNull();
    expect(screen.getByRole("button", { name: "More actions" }).closest(".qr-row-control")).not.toBeNull();
  });

  it("does not follow the link when the click ends a text selection", () => {
    const opened = vi.fn();
    inTheme(<RowLink href="#J-1" onClick={opened}>J-1</RowLink>);
    const link = screen.getByRole("link", { name: "J-1" });
    const selection = vi.spyOn(window, "getSelection").mockReturnValue({ isCollapsed: false, toString: () => "North" } as unknown as Selection);
    const blocked = fireEvent.click(link);
    expect(blocked).toBe(false);
    expect(opened).not.toHaveBeenCalled();
    selection.mockReturnValue({ isCollapsed: true, toString: () => "" } as unknown as Selection);
    fireEvent.click(link);
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it("draws a list of clickable rows with no Ant List, which warns that it is deprecated", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = inTheme(
      <ClickableList aria-label="Jobs">
        <ClickableListItem link={<RowLink href="#a">Job</RowLink>} meta="Site" />
      </ClickableList>,
    );
    expect(container.querySelector("ul.qr-list > li.qr-clickable")?.textContent).toContain("Job");
    expect(container.querySelector(".ant-list")).toBeNull();
    expect(error.mock.calls.filter((c) => /List/.test(String(c[0])))).toEqual([]);
    error.mockRestore();
  });

  it("gives a list row the row class, its controls above the link, and a chevron hidden from screen readers", () => {
    const { container } = inTheme(<ClickableListItem link={<RowLink href="#a">Job</RowLink>} controls={<Button aria-label="More actions">x</Button>} />);
    expect(container.querySelector("li.qr-clickable")).not.toBeNull();
    expect(container.querySelector(".qr-row-chevron")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("writes the row rules into the page once", () => {
    inTheme(<RowLink href="#a">A</RowLink>);
    inTheme(<RowLink href="#b">B</RowLink>);
    expect(document.head.querySelectorAll('style[data-quark="components"]')).toHaveLength(1);
  });

  it("carries the same rules as quark.css's clickable rows", () => {
    const quark = readFileSync(join(root, "src", "quark.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const blocks = (css: string) =>
      [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1]!.trim().replace(/\s+/g, " "), decls: m[2]!.split(";").map((d) => d.trim()).filter(Boolean) }));
    const theirs = blocks(quark);
    const rowRules = blocks(COMPONENT_CSS).filter((b) => /qr-(clickable|list|row-)/.test(b.selector));
    expect(rowRules.length).toBeGreaterThan(8);
    for (const rule of rowRules) {
      // The Table rule is written against Ant's own cell rule; quark.css writes the plain-table form.
      const selector = rule.selector.replace(".ant-table-wrapper .ant-table-tbody > tr.qr-clickable > td", "tr.q-clickable > td").replace(/qr-/g, "q-");
      const same = (a: string) => a.split(",").map((s) => s.trim()).join(", ") === selector.split(",").map((s) => s.trim()).join(", ");
      const matches = theirs.filter((b) => same(b.selector));
      expect(matches.length, selector).toBeGreaterThan(0);
      for (const decl of rule.decls) expect(matches.some((m) => m.decls.includes(decl)), `${selector} ${decl}`).toBe(true);
    }
  });
});

describe("Sidebar ", () => {
  const sections = [
    { key: "work", title: "Work", items: [{ key: "jobs", label: "Jobs", icon: <CalendarOutlined /> }] },
    {
      key: "manage",
      title: "Manage",
      items: [{ key: "management", label: "Management", icon: <TeamOutlined />, children: [{ key: "people", label: "People" }, { key: "places", label: "Places" }] }],
    },
  ];
  const footer = [{ key: "settings", label: "Settings", icon: <SettingOutlined /> }];

  it("shows the product's name as text, the headings, and every item's icon with its label", () => {
    const { container } = render(
      <ThemeProvider tokens={SETS.synthetic!}>
        <Sidebar sections={sections} footer={footer} />
      </ThemeProvider>,
    );
    expect(container.querySelector(".qr-sidebar__brand")?.textContent).toBe(SETS.synthetic!.product!.name);
    expect(container.querySelector(".qr-sidebar__brand img")).toBeNull();
    expect([...container.querySelectorAll(".qr-sidebar__heading")].map((h) => h.textContent)).toEqual(["Work", "Manage"]);
    const items = [...container.querySelectorAll(".qr-sidebar__item")];
    expect(items.map((i) => i.querySelector(".qr-sidebar__label")?.textContent)).toEqual(["Jobs", "Management", "Settings"]);
    for (const item of items) expect(item.querySelector(".qr-sidebar__icon .anticon")).not.toBeNull();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeTruthy();
  });

  it("takes the brand from its prop, and shows none when neither the prop nor the tokens give one", () => {
    const own = inTheme(<Sidebar sections={sections} brand="Example Works" />);
    expect(own.container.querySelector(".qr-sidebar__brand")?.textContent).toBe("Example Works");
    own.unmount();
    const none = inTheme(<Sidebar sections={sections} />);
    expect(none.container.querySelector(".qr-sidebar__brand")).toBeNull();
  });

  it("has no collapse control and stays at full width", () => {
    const { container } = inTheme(<Sidebar sections={sections} footer={footer} />);
    expect(screen.queryByRole("button", { name: /collapse|expand/i })).toBeNull();
    expect((container.querySelector(".ant-layout-sider") as HTMLElement).style.width).toBe("240px");
  });

  it("keeps a group closed unless one of its pages is current, and opens it then", () => {
    const closed = inTheme(<Sidebar sections={sections} selectedKey="jobs" />);
    expect(closed.container.querySelector(".qr-sidebar__children")).toBeNull();
    expect(screen.getByRole("button", { name: "Management" }).getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByRole("button", { name: "Jobs" }).getAttribute("aria-current")).toBe("page");
    closed.unmount();
    const open = inTheme(<Sidebar sections={sections} selectedKey="places" />);
    expect([...open.container.querySelectorAll(".qr-sidebar__child")].map((c) => c.textContent)).toEqual(["People", "Places"]);
    expect(screen.getByRole("button", { name: "Management" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("button", { name: "Places" }).getAttribute("aria-current")).toBe("page");
  });

  it("selects a closed group's first page when its row is chosen, and stays put when the group is open", () => {
    const select = vi.fn();
    const closed = inTheme(<Sidebar sections={sections} selectedKey="jobs" onSelect={select} />);
    fireEvent.click(screen.getByRole("button", { name: "Management" }));
    expect(select).toHaveBeenCalledWith("people");
    fireEvent.click(screen.getByRole("button", { name: "Jobs" }));
    expect(select).toHaveBeenCalledWith("jobs");
    closed.unmount();
    select.mockClear();
    inTheme(<Sidebar sections={sections} selectedKey="places" onSelect={select} />);
    fireEvent.click(screen.getByRole("button", { name: "Management" }));
    expect(select).not.toHaveBeenCalled();
  });

  it("carries the same rules as quark.css's sidebar, word for word", () => {
    const quark = readFileSync(join(root, "src", "quark.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const blocks = (css: string) =>
      [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1]!.trim().replace(/\s+/g, " "), decls: m[2]!.split(";").map((d) => d.trim()).filter(Boolean) }));
    const ours = blocks(COMPONENT_CSS).filter((b) => b.selector.includes(".qr-sidebar"));
    const theirs = blocks(quark).filter((b) => b.selector.includes(".q-sidebar"));
    expect(ours.length).toBeGreaterThan(12);
    expect(ours.map((b) => ({ ...b, selector: b.selector.replace(/qr-/g, "q-") }))).toEqual(theirs);
  });
});

describe("SettingsShell (Q13)", () => {
  it("puts Account, Device and App first, then the app's sections, and drops any it is not given", () => {
    const logOut = vi.fn();
    const { container, unmount } = inTheme(
      <SettingsShell
        account={{ name: "Sam Lee", signedInAs: "+44 7911 123456", onLogOut: logOut }}
        device={<SettingsRow label="Location" value="Allowed" />}
        app={{ version: "1.4.2" }}
        sections={[{ key: "printer", title: "Printer", content: <SettingsRow label="Paired printer" value="Slip printer 2" /> }]}
      />,
    );
    expect([...container.querySelectorAll("section")].map((s) => s.getAttribute("aria-label"))).toEqual(["Account", "Device", "App", "Printer"]);
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(logOut).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Update" })).toBeNull();
    unmount();
    const second = inTheme(<SettingsShell app={{ version: "2.0.0", update: { version: "2.0.1", onUpdate: () => undefined } }} />);
    expect([...second.container.querySelectorAll("section")].map((s) => s.getAttribute("aria-label"))).toEqual(["App"]);
    // The current and the newer version are two values, each on its own row .
    expect(screen.getByText("2.0.0")).toBeInTheDocument();
    expect(screen.getByText("Available")).toBeInTheDocument();
    expect(screen.getByText("2.0.1")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Update" })).toHaveLength(1);
  });

  it("keeps the Update button on the Version row, with no Available row, when the newer version is not known", () => {
    inTheme(<SettingsShell app={{ version: "2.0.0", update: { onUpdate: () => undefined } }} />);
    expect(screen.getByText("2.0.0")).toBeInTheDocument();
    expect(screen.queryByText("Available")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Update" })).toHaveLength(1);
  });
});

// The list mounts a Modal, a Drawer and menus; on a slow hosted runner these tests take several seconds.
describe("ManagedList (Q14)", { timeout: 30000 }, () => {
  const editor = { id: "u1", name: "Priya Nair" };
  const entries: ManagedEntry<"place">[] = [
    { id: "p1", kind: "place", label: "North depot", retired: null, updated: { at: "2026-10-01T08:00:00Z", by: editor } },
    { id: "p2", kind: "place", label: "Old yard", retired: { at: "2026-10-02T08:00:00Z", by: editor }, updated: { at: "2026-10-02T08:00:00Z", by: editor } },
  ];
  const kinds = [{ key: "place" as const, label: "Places", itemName: "place" }];
  const source = (): ManagedListSource<"place"> => ({
    request: vi.fn(async () => undefined),
    history: vi.fn(async () => [{ id: "c1", entryId: "p1", kind: "place" as const, at: "2026-10-01T08:00:00Z", by: editor, action: "renamed" as const, from: "North yard", to: "North depot" }]),
  });

  it("has no delete in its contract: an entry is retired or restored", () => {
    expectTypeOf<ManagedListRequest["action"]>().toEqualTypeOf<"create" | "rename" | "retire" | "restore">();
  });

  it("hides retired entries until asked, and offers only History to a user who may not write", async () => {
    const src = source();
    inTheme(<ManagedList kinds={kinds} entries={entries} access={{ write: false }} source={src} />);
    expect(screen.getByText("North depot")).toBeInTheDocument();
    expect(screen.queryByText("Old yard")).toBeNull();
    expect(screen.queryByRole("button", { name: "New place" })).toBeNull();
    fireEvent.click(screen.getByRole("switch"));
    expect(screen.getByText("Old yard")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Actions for North depot" }));
    expect(await screen.findByText("History")).toBeInTheDocument();
    expect(screen.queryByText("Retire")).toBeNull();
    expect(screen.queryByText("Rename")).toBeNull();
  });

  it("retires at once for a user with write access, and shows an entry's history", async () => {
    const src = source();
    inTheme(<ManagedList kinds={kinds} entries={entries} access={{ write: true }} source={src} />);
    expect(screen.getByRole("button", { name: "New place" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Actions for North depot" }));
    fireEvent.click(await screen.findByText("Retire"));
    await waitFor(() => expect(src.request).toHaveBeenCalledWith({ action: "retire", id: "p1" }));
    fireEvent.click(screen.getByRole("button", { name: "Actions for North depot" }));
    await act(async () => {
      fireEvent.click(await screen.findByText("History"));
    });
    expect(src.history).toHaveBeenCalledWith("p1");
    expect(await screen.findByText("Renamed from North yard to North depot")).toBeInTheDocument();
    // Who made the change is its own value, not joined to the change .
    expect(screen.getByText("Priya Nair")).toBeInTheDocument();
  });

  it("formats history times in the locale the app passes, not a hard-coded one", async () => {
    const src = source();
    const at = "2026-10-01T08:00:00Z";
    const expected = (locale: string) =>
      new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(at));
    expect(expected("en-US")).not.toBe(expected("en-GB"));
    inTheme(<ManagedList kinds={kinds} entries={entries} access={{ write: false }} source={src} locale="en-US" />);
    fireEvent.click(screen.getByRole("button", { name: "Actions for North depot" }));
    await act(async () => {
      fireEvent.click(await screen.findByText("History"));
    });
    expect(await screen.findByText(expected("en-US"))).toBeInTheDocument();
  });
});
