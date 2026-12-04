import { render, screen, within } from "@testing-library/react";
import { Button } from "antd";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { markup } from "./class-markup.js";
import { PageHeader } from "./page-header.js";
import { COMPONENT_CSS } from "./styles.js";
import { ThemeProvider } from "./theme-provider.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const real = window.matchMedia;
const ROOM =
  "calc(var(--q-control-height, 32px) + 2 * var(--q-space-3, 12px) + 1px + max(0px, env(safe-area-inset-bottom) - var(--q-layout-bottom-tabs-height, 0px)))";
function screenWidth(width: number) {
  window.matchMedia = vi.fn((query: string) => {
    const max = query.match(/max-width:\s*(\d+)/);
    return { matches: max ? width <= Number(max[1]) : false, media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false };
  }) as unknown as typeof window.matchMedia;
}
afterEach(() => {
  window.matchMedia = real;
});

describe("PageHeader's room for the phone action bar", () => {
  it("sits at the end of the page, not under the header", () => {
    screenWidth(390);
    const { container } = render(
      <ThemeProvider>
        <PageHeader title="People" actions={<Button type="primary">Add person</Button>} />
        <p>The page</p>
      </ThemeProvider>,
    );
    const room = document.body.querySelector<HTMLElement>(".qr-page-header__room");
    expect(room).not.toBeNull();
    expect(container.contains(room)).toBe(false);
    expect(document.body.lastElementChild).toBe(room);
  });

  it("is as tall as the bar is drawn, its top line and the uncovered safe area included, without the theme's variables, each with Ant's default", () => {
    screenWidth(390);
    render(<PageHeader title="People" actions={<Button type="primary">Add person</Button>} />);
    const room = [...document.body.querySelectorAll<HTMLElement>(".qr-page-header__room")].at(-1)!;
    expect(room.style.height).toBe(ROOM);
  });

  it("is not drawn at desktop width", () => {
    screenWidth(1440);
    document.body.querySelectorAll(".qr-page-header__room").forEach((el) => el.remove());
    render(<PageHeader title="People" actions={<Button type="primary">Add person</Button>} />);
    expect(document.body.querySelector(".qr-page-header__room")).toBeNull();
  });
});

describe("PageHeader's phone action bar with the app's bottom tabs ", () => {
  const bar = () => [...document.body.querySelectorAll<HTMLElement>(".qr-page-header__actions--bar")].at(-1)!;

  it("sits as far up as the tabs are tall, and at the bottom without them", () => {
    screenWidth(390);
    render(<PageHeader title="Job J-1042" actions={<Button type="primary">Mark delivered</Button>} />);
    expect(bar().style.bottom).toBe("var(--q-layout-bottom-tabs-height, 0px)");
    expect(bar().style.position).toBe("fixed");
  });

  it("leaves the phone's safe area to the tabs below it, and keeps it itself without them", () => {
    screenWidth(390);
    render(<PageHeader title="Job J-1042" actions={<Button type="primary">Mark delivered</Button>} />);
    // jsdom keeps the shorthand but does not split a value holding env() into its longhands.
    expect(bar().style.padding).toBe("var(--q-space-3) var(--q-space-4) calc(var(--q-space-3) + max(0px, env(safe-area-inset-bottom) - var(--q-layout-bottom-tabs-height, 0px)))");
  });

  it("adds room at the end of the page for the bar alone: the app's own room covers its tabs on every screen", () => {
    screenWidth(390);
    document.body.querySelectorAll(".qr-page-header__room").forEach((el) => el.remove());
    render(
      <div style={{ ["--q-layout-bottom-tabs-height" as string]: "56px" }}>
        <PageHeader title="Job J-1042" actions={<Button type="primary">Mark delivered</Button>} />
      </div>,
    );
    const room = document.body.querySelector<HTMLElement>(".qr-page-header__room")!;
    expect(room.style.height).toBe(ROOM);
  });
});

describe("PageHeader's trail, on pages three or more levels deep", () => {
  const TRAIL = [
    { label: "Customers", href: "/customers" },
    { label: "Kestrel Joinery", href: "/customers/kestrel" },
  ];

  it("shows the levels above the page as links in a named nav's ordered list, above the title, with no Back arrow", () => {
    screenWidth(1440);
    render(<PageHeader title="T-5521" trail={TRAIL} back={{ href: "/customers/kestrel" }} />);
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const list = within(nav).getByRole("list");
    expect(list.tagName).toBe("OL");
    const links = within(list).getAllByRole("link");
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Customers", "/customers"],
      ["Kestrel Joinery", "/customers/kestrel"],
    ]);
    // The current page is the title, not a step.
    expect(within(nav).queryByText("T-5521")).toBeNull();
    const title = screen.getByRole("heading", { level: 1, name: "T-5521" });
    expect(nav.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(nav.closest("header")).not.toBeNull();
    // The trail replaces Back.
    expect(screen.queryByRole("link", { name: "Back" })).toBeNull();
    expect(document.querySelector(".anticon-arrow-left")).toBeNull();
  });

  it("separates the steps with a \"/\" hidden from screen readers, one between each two", () => {
    screenWidth(1440);
    render(<PageHeader title="Line 3" trail={[...TRAIL, { label: "T-5521", href: "/customers/kestrel/t-5521" }]} />);
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const separators = [...nav.querySelectorAll(".qr-page-header__trail-separator")];
    expect(separators.map((s) => [s.textContent, s.getAttribute("aria-hidden")])).toEqual([
      ["/", "true"],
      ["/", "true"],
    ]);
    expect(within(nav).getAllByRole("listitem")).toHaveLength(3);
  });

  it("shows only the last step on a phone, as a link with a back chevron, so the line never wraps", () => {
    screenWidth(390);
    render(<PageHeader title="T-5521" trail={TRAIL} />);
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/customers/kestrel");
    expect(links[0]!.textContent).toBe("Kestrel Joinery");
    const chevron = links[0]!.querySelector(".qr-page-header__trail-chevron");
    expect(chevron).not.toBeNull();
    expect(chevron!.getAttribute("aria-hidden")).toBe("true");
    expect(chevron!.querySelector(".anticon-left")).not.toBeNull();
    expect(nav.querySelector(".qr-page-header__trail-separator")).toBeNull();
    expect(screen.queryByRole("link", { name: "Back" })).toBeNull();
  });

  it("keeps the Back arrow without a trail, or with an empty one", () => {
    screenWidth(1440);
    render(
      <>
        <PageHeader title="Kestrel Joinery" back={{ href: "/customers" }} />
        <PageHeader title="Customers" back={{ href: "/" }} trail={[]} />
      </>,
    );
    expect(screen.getAllByRole("link", { name: "Back" })).toHaveLength(2);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("is drawn by the same rules as quark.css's q-page-header__trail, word for word", () => {
    const quark = readFileSync(join(root, "src", "quark.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const blocks = (css: string) =>
      [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1]!.trim().replace(/\s+/g, " "), decls: m[2]!.split(";").map((d) => d.trim()).filter(Boolean) }));
    const ours = blocks(COMPONENT_CSS).filter((b) => b.selector.includes(".qr-page-header__trail"));
    const theirs = blocks(quark).filter((b) => b.selector.includes(".q-page-header__trail"));
    expect(ours.length).toBeGreaterThan(6);
    expect(ours.map((b) => ({ ...b, selector: b.selector.replace(/qr-/g, "q-") }))).toEqual(theirs);
  });

  it("has the markup quark.css documents: the same elements, classes and attributes as the component's, under q-", () => {
    screenWidth(1440);
    const { container } = render(<PageHeader title="T-5521" trail={TRAIL} />);
    const shape = (root: Element) =>
      [...root.querySelectorAll("nav, nav *")]
        .filter((el) => !el.closest("svg") || el.tagName === "svg")
        .filter((el) => !el.matches(".anticon"))
        .map((el) => [el.tagName.toLowerCase(), (el.getAttribute("class") ?? "").replace(/qr-/g, "q-"), el.getAttribute("aria-label"), el.getAttribute("aria-hidden"), el.getAttribute("href")]);
    const html = document.createElement("div");
    html.innerHTML = markup.pageHeaderTrail;
    expect(html.querySelector("header.q-page-header > nav.q-page-header__trail + .q-page-header__heading > h1.q-page-header__title")).not.toBeNull();
    // The React chevron is Ant's icon around the same svg: compared without its wrapper.
    expect(shape(html)).toEqual(shape(container));
  });
});
