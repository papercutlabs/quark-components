import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sidebar, type SidebarItem } from "./sidebar.js";
import { COMPONENT_CSS } from "./styles.js";
import { ThemeProvider } from "./theme-provider.js";

const real = window.matchMedia;
beforeEach(() => {
  window.matchMedia = vi.fn((query: string) => ({ matches: /max-width:\s*599/.test(query), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as unknown as typeof window.matchMedia;
});
afterEach(() => {
  window.matchMedia = real;
});

const items = (...labels: string[]): SidebarItem[] => labels.map((label) => ({ key: label.toLowerCase(), label, icon: <i /> }));
const tabNames = () => within(screen.getByRole("navigation", { name: "Main" })).getAllByRole("button").map((b) => b.textContent);
const height = () => document.documentElement.style.getPropertyValue("--q-layout-bottom-tabs-height");

describe("Sidebar on a phone", () => {
  it("is one tab per item up to five, with no More, and holds the tabs' height on :root while it shows", () => {
    const view = render(
      <ThemeProvider>
        <Sidebar brand="Example" sections={[{ key: "a", title: "Work", items: items("Today", "Jobs", "People") }, { key: "b", items: items("Places", "Reports") }]} selectedKey="jobs" />
      </ThemeProvider>,
    );
    expect(tabNames()).toEqual(["Today", "Jobs", "People", "Places", "Reports"]);
    expect(screen.getByRole("button", { name: "Jobs" })).toHaveAttribute("aria-current", "page");
    expect(height()).toContain("--q-layout-tap-target");
    view.unmount();
    expect(height()).toBe("");
  });

  it("gives a label with no room on one line a second line, and the tabs the height for it", () => {
    const label = COMPONENT_CSS.match(/\.qr-tabs__label \{[^}]*\}/)![0];
    expect(label).not.toContain("nowrap");
    expect(label).toContain("-webkit-line-clamp: 2");
    const view = render(<Sidebar brand="Example" sections={[{ key: "a", items: items("To do (14)", "My deliveries") }]} />);
    expect(height()).toContain("2 * 1.25 * var(--q-size-caption, 12px)");
    view.unmount();
  });

  it("puts the sixth item, a group's pages and the footer under More, which closes on a choice", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const group: SidebarItem = { key: "lists", label: "Lists", icon: <i />, children: [{ key: "sites", label: "Sites" }, { key: "makers", label: "Makers" }] };
    render(
      <ThemeProvider>
        <Sidebar sections={[{ key: "a", items: [...items("Today", "Jobs"), group, ...items("People", "Places", "Reports", "Files")] }]} footer={items("Settings")} selectedKey="sites" onSelect={onSelect} />
      </ThemeProvider>,
    );
    expect(tabNames()).toEqual(["Today", "Jobs", "People", "Places", "More"]);
    const more = screen.getByRole("button", { name: "More" });
    expect(more).toHaveAttribute("aria-current", "true");
    await user.click(more);
    const sheet = await screen.findByRole("dialog");
    const rows = within(sheet).getAllByRole("button").map((b) => b.textContent).filter(Boolean);
    expect(rows).toEqual(["Sites", "Makers", "Reports", "Files", "Settings"]);
    await user.click(within(sheet).getByRole("button", { name: "Makers" }));
    expect(onSelect).toHaveBeenCalledWith("makers");
    expect(more).toHaveAttribute("aria-expanded", "false");
  });
});
