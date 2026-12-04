import { act, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { SettingsShell } from "./settings.js";
import { SetupChecks, type SetupCheck } from "./setup-checks.js";
import { COMPONENT_CSS, SETUP_CHECKS_CSS } from "./styles.js";
import { ThemeProvider } from "./theme-provider.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const OK: SetupCheck = { key: "notifications", label: "Notifications", state: "ok", okText: "On" };
const DND: SetupCheck = { key: "dnd", label: "Do Not Disturb access", state: "action", actionText: "Not allowed", reason: "Alerts are silenced in Do Not Disturb. Tap to let them through." };

function draw(checks: SetupCheck[], title?: string) {
  return render(
    <ThemeProvider>
      <SetupChecks checks={checks} title={title} />
    </ThemeProvider>,
  );
}

describe("SetupChecks", () => {
  it("draws one line per check: the label on the left, the status as a dot and a word on the right", () => {
    const { container } = draw([OK, { key: "printer", label: "Printer", state: "ok" }]);
    const rows = [...container.querySelectorAll("ul.qr-checks > li > .qr-check")];
    expect(rows).toHaveLength(2);
    expect(rows[0]!.querySelector(".qr-check__label")?.textContent).toBe("Notifications");
    expect(rows[0]!.querySelector(".qr-check__status .ant-badge-status-text")?.textContent).toBe("On");
    expect(rows[0]!.querySelector(".qr-check__status .ant-badge-status-dot")).not.toBeNull();
    // The default words.
    expect(rows[1]!.querySelector(".qr-check__status")?.textContent).toBe("Ready");
  });

  it("keeps healthy rows one line and not interactive: no button, no reason, no chevron", () => {
    const { container } = draw([{ ...OK, reason: "Not shown while ok", onFix: vi.fn() }]);
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector(".qr-check")?.tagName).toBe("DIV");
    expect(container.querySelector(".qr-check__reason")).toBeNull();
    expect(container.querySelector(".qr-check__chevron")).toBeNull();
    expect(container.textContent).not.toContain("Not shown while ok");
  });

  it("makes a row that needs action one button named by its label, state and reason, with the reason muted under it", () => {
    const { container } = draw([OK, { ...DND, onFix: vi.fn() }]);
    const button = screen.getByRole("button", { name: "Do Not Disturb access: Not allowed. Alerts are silenced in Do Not Disturb. Tap to let them through." });
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(button.className).toBe("qr-check");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.querySelector(".qr-check__reason")?.textContent).toBe(DND.reason);
    expect(button.querySelector(".qr-check__chevron")?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelectorAll(".qr-check__reason")).toHaveLength(1);
  });

  it("calls onFix when the row is tapped", () => {
    const onFix = vi.fn();
    draw([{ ...DND, onFix }]);
    fireEvent.click(screen.getByRole("button"));
    expect(onFix).toHaveBeenCalledTimes(1);
  });

  it("is busy and disabled while onFix's promise runs, shows Checking, and comes back when it settles", async () => {
    let finish!: () => void;
    const onFix = vi.fn(() => new Promise<void>((done) => (finish = done)));
    draw([{ ...DND, onFix }]);
    const button = screen.getByRole("button");
    button.focus();
    fireEvent.click(button);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.querySelector(".qr-check__status")?.textContent).toBe("Checking");
    // While busy the name drops the "Tap to…" reason: there is nothing to tap.
    expect(button.getAttribute("aria-label")).toBe("Do Not Disturb access: Checking.");
    expect(button.querySelector(".qr-check__chevron")).toBeNull();
    fireEvent.click(button);
    expect(onFix).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(button.hasAttribute("aria-disabled")).toBe(false);
    expect(button.hasAttribute("aria-busy")).toBe(false);
    expect(button.getAttribute("aria-label")).toBe(`Do Not Disturb access: Not allowed. ${DND.reason}`);
    expect(button.querySelector(".qr-check__status")?.textContent).toBe("Not allowed");
  });

  it("ends the busy state when the fix fails, without an unhandled rejection", async () => {
    let fail!: (e: Error) => void;
    draw([{ ...DND, onFix: () => new Promise<void>((_, reject) => (fail = reject)) }]);
    const button = screen.getByRole("button");
    fireEvent.click(button);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    await act(async () => fail(new Error("Settings did not open")));
    expect(button.hasAttribute("aria-disabled")).toBe(false);
  });

  it("ends a fix that throws at once, as a rejected one, and the row can be tapped again", () => {
    const onFix = vi.fn(() => {
      throw new Error("No settings page");
    });
    draw([{ ...DND, onFix }]);
    const button = screen.getByRole("button");
    expect(() => fireEvent.click(button)).not.toThrow();
    expect(button.hasAttribute("aria-busy")).toBe(false);
    expect(button.hasAttribute("aria-disabled")).toBe(false);
    fireEvent.click(button);
    expect(onFix).toHaveBeenCalledTimes(2);
  });

  it("keeps keyboard focus on the row while its fix runs", () => {
    draw([{ ...DND, onFix: () => new Promise<void>(() => {}) }]);
    const button = screen.getByRole("button");
    button.focus();
    fireEvent.click(button);
    expect(button).not.toBeDisabled();
    expect(document.activeElement).toBe(button);
  });

  it("moves focus to the next row that needs action when a fixed row becomes a plain line", () => {
    const location: SetupCheck = { key: "location", label: "Location", state: "action", reason: "Tap to turn it on.", onFix: vi.fn() };
    const battery: SetupCheck = { key: "battery", label: "Battery saving", state: "action", reason: "Tap to fix.", onFix: vi.fn() };
    const { rerender } = draw([location, OK, battery]);
    screen.getByRole("button", { name: /^Location/ }).focus();
    act(() => {
      rerender(
        <ThemeProvider>
          <SetupChecks checks={[{ ...location, state: "ok" }, OK, battery]} />
        </ThemeProvider>,
      );
    });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Battery saving/ }));
  });

  it("moves focus to the list when the fixed row was the last that needed action", () => {
    const { container, rerender } = draw([OK, { ...DND, onFix: vi.fn() }]);
    screen.getByRole("button").focus();
    act(() => {
      rerender(
        <ThemeProvider>
          <SetupChecks checks={[OK, { ...DND, state: "ok" }]} />
        </ThemeProvider>,
      );
    });
    const list = container.querySelector("ul.qr-checks");
    expect(document.activeElement).toBe(list);
    expect(list?.getAttribute("tabindex")).toBe("-1");
  });

  it("shows the check's own tone when it has one, such as danger for a condition that blocks the work", () => {
    const { container } = render(
      <ThemeProvider>
        <SetupChecks checks={[{ ...DND, tone: "danger", onFix: vi.fn() }, OK]} />
      </ThemeProvider>,
    );
    const dots = [...container.querySelectorAll<HTMLElement>(".ant-badge-status-dot")];
    expect(dots[0]!.style.background || dots[0]!.style.backgroundColor).not.toBe(dots[1]!.style.background || dots[1]!.style.backgroundColor);
  });

  it("does not go busy for a fix that returns nothing", () => {
    draw([{ ...DND, onFix: () => {} }]);
    const button = screen.getByRole("button");
    fireEvent.click(button);
    expect(button.hasAttribute("aria-busy")).toBe(false);
  });

  it("shows a check that needs action but has no fix with its reason, not as a button", () => {
    const { container } = draw([DND]);
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector(".qr-check__reason")?.textContent).toBe(DND.reason);
    expect(container.querySelector(".qr-check__chevron")).toBeNull();
  });

  it("shows unknown and checking as one line with their words, never as a button", () => {
    const { container } = draw([
      { key: "a", label: "Location", state: "unknown", reason: "hidden", onFix: vi.fn() },
      { key: "b", label: "Printer", state: "checking", onFix: vi.fn() },
    ]);
    expect(screen.queryByRole("button")).toBeNull();
    expect([...container.querySelectorAll(".qr-check__status")].map((s) => s.textContent)).toEqual(["Unknown", "Checking"]);
    expect(container.querySelector(".qr-check__reason")).toBeNull();
  });

  it("with a title, sits in a Settings section: a heading and a card", () => {
    const { container } = draw([OK], "This phone");
    expect(screen.getByRole("heading", { name: "This phone" })).toBeInTheDocument();
    expect(container.querySelector("section.qr-settings-section .ant-card ul.qr-checks")).not.toBeNull();
  });

  it("without a title, is the bare list, for SettingsShell's Device section", () => {
    const { container } = render(
      <ThemeProvider>
        <SettingsShell device={<SetupChecks checks={[OK]} />} />
      </ThemeProvider>,
    );
    expect(screen.getByRole("heading", { name: "Device" })).toBeInTheDocument();
    expect(container.querySelectorAll("h2")).toHaveLength(1);
    expect(container.querySelector('section[aria-label="Device"] ul.qr-checks')).not.toBeNull();
  });

  it("writes its rules into the component stylesheet: no outer margin, the tap target's height, a label that wraps", () => {
    expect(COMPONENT_CSS).toContain(SETUP_CHECKS_CSS);
    expect(SETUP_CHECKS_CSS).toMatch(/\.qr-checks \{ margin: 0;/);
    expect(SETUP_CHECKS_CSS).toMatch(/\.qr-check \{[^}]*min-height: var\(--q-layout-tap-target\);[^}]*margin: 0;/);
    // A long label wraps rather than being cut: "Do Not Disturb access" at 320.
    expect(SETUP_CHECKS_CSS).toMatch(/\.qr-check__label \{[^}]*overflow-wrap: anywhere;/);
    expect(SETUP_CHECKS_CSS).not.toMatch(/\.qr-check__label \{[^}]*(ellipsis|nowrap)/);
    // Busy is aria-disabled, never disabled, so the row keeps keyboard focus.
    expect(SETUP_CHECKS_CSS).not.toMatch(/:disabled/);
    expect(SETUP_CHECKS_CSS).toMatch(/\.qr-check__reason \{ color: var\(--q-color-muted\); \}/);
  });

  it("writes the same rules as quark.css, with q- classes, both ways", () => {
    const quark = readFileSync(join(root, "src", "quark.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const blocks = (css: string) => [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1]!.trim().replace(/\s+/g, " "), decls: m[2]!.split(";").map((d) => d.trim()).filter(Boolean) }));
    const ours = blocks(SETUP_CHECKS_CSS).map((b) => ({ ...b, selector: b.selector.replace(/qr-/g, "q-") }));
    const theirs = blocks(quark).filter((b) => b.selector.includes(".q-check"));
    expect(ours.length).toBe(13);
    expect(theirs.map((b) => b.selector).sort()).toEqual(ours.map((b) => b.selector).sort());
    for (const rule of ours) expect(theirs.find((b) => b.selector === rule.selector)?.decls.sort(), rule.selector).toEqual([...rule.decls].sort());
  });
});
