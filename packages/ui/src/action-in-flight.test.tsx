import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Button } from "antd";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { useDoneButton } from "./done-button.js";
import { ApprovalCard, SPOKEN, type Stage } from "./story-examples/approval-card.js";
import { BUSY_CSS, COMPONENT_CSS, DONE_CSS } from "./styles.js";
import { ThemeProvider } from "./theme-provider.js";
import { zh } from "./zh.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const blocks = (css: string) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({
    selector: m[1]!.trim().replace(/\s+/g, " "),
    decls: m[2]!.split(";").map((d) => d.trim()).filter(Boolean).sort(),
  }));
const quark = readFileSync(join(root, "src", "quark.css"), "utf8");

function Done({ word }: { word?: string }) {
  return <Button {...useDoneButton(word)} />;
}

describe("an action in flight", () => {
  it("a Button with loading under ThemeProvider draws Quark's ring, keeps focus and ignores clicks", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <ThemeProvider>
        <Button type="primary" loading aria-busy onClick={onClick}>
          Approving…
        </Button>
      </ThemeProvider>,
    );
    const button = screen.getByRole("button", { name: "Approving…" });
    expect(button.querySelector(".qr-spinner")).not.toBeNull();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).not.toBeDisabled();
    button.focus();
    expect(button).toHaveFocus();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("useDoneButton's button is named exactly its word, with a hidden check, aria-disabled and focusable", () => {
    render(
      <ThemeProvider>
        <Done />
        <ThemeProvider language={zh}>
          <Done />
        </ThemeProvider>
        <Done word="Approved" />
      </ThemeProvider>,
    );
    for (const name of ["Done", "已完成", "Approved"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveClass("qr-button--done");
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(button).not.toBeDisabled();
      expect(button.querySelector(".anticon-check")?.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("a done button does nothing on Enter or Space", () => {
    render(
      <ThemeProvider>
        <Done />
      </ThemeProvider>,
    );
    const button = screen.getByRole("button", { name: "Done" });
    expect(fireEvent.keyDown(button, { key: "Enter" })).toBe(false);
    expect(fireEvent.keyUp(button, { key: " " })).toBe(false);
    expect(fireEvent.click(button)).toBe(false);
  });

  it("the button keeps keyboard focus from busy to done: it stays the same element", () => {
    const view = render(
      <ThemeProvider>
        <ApprovalCard stage="running" />
      </ThemeProvider>,
    );
    const busy = screen.getByRole("button", { name: "Approving…" });
    busy.focus();
    view.rerender(
      <ThemeProvider>
        <ApprovalCard stage="done" />
      </ThemeProvider>,
    );
    const done = screen.getByRole("button", { name: "Done" });
    expect(done).toBe(busy);
    expect(document.activeElement).toBe(busy);
  });

  it("a polite live region says each stage", () => {
    const stages: Stage[] = ["waiting", "passkey", "running", "done", "failed"];
    const view = render(
      <ThemeProvider>
        <ApprovalCard stage="waiting" />
      </ThemeProvider>,
    );
    for (const stage of stages) {
      view.rerender(
        <ThemeProvider>
          <ApprovalCard stage={stage} />
        </ThemeProvider>,
      );
      const live = screen.getByRole("status");
      expect(live).toHaveTextContent(SPOKEN[stage]);
    }
    expect(screen.getByRole("status").textContent).toBe("Failed: GitHub refused the change.");
  });

  it("the spinner and the done button write the same rules as quark.css", () => {
    const pairs: [string, string, string][] = [
      [BUSY_CSS, ".qr-spinner", ".q-spinner"],
      [DONE_CSS, ".qr-button--done", ".q-button--done"],
    ];
    for (const [css, ours, theirs] of pairs) {
      const mine = blocks(css).filter((b) => b.selector.startsWith(ours) && !b.selector.includes("aria-disabled"));
      const twin = blocks(quark).filter((b) => b.selector.startsWith(theirs));
      expect(mine.length, ours).toBeGreaterThan(0);
      expect(mine.map((b) => ({ selector: b.selector.replace(/qr-/g, "q-"), decls: b.decls.map((d) => d.replace(/qr-/g, "q-")) }))).toEqual(twin.map((b) => ({ selector: b.selector, decls: b.decls })));
    }
    expect(quark).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.q-spinner \{\s*animation-duration: 2\.4s;/);
    expect(BUSY_CSS).toContain("@media (prefers-reduced-motion: reduce) { .qr-spinner { animation-duration: 2.4s; } }");
    // Ant already ignores a loading button's clicks; Quark keeps its hover and tooltips.
    expect(BUSY_CSS).not.toContain("pointer-events");
    expect(COMPONENT_CSS).toContain(DONE_CSS);
  });

  it("a busy or done q-button keeps its look: quark.css's disabled look skips them", () => {
    expect(quark).toContain('.q-button[aria-disabled="true"]:where(:not([aria-busy="true"], .q-button--done)) {');
  });
});
