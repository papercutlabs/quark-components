import { fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecordTable } from "./record-table.js";
import { StatusPill } from "./status-pill.js";
import { PHONE_LIST_CSS } from "./styles.js";
import { ThemeProvider } from "./theme-provider.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const real = window.matchMedia;
function screenWidth(width: number) {
  window.matchMedia = vi.fn((query: string) => {
    const max = query.match(/max-width:\s*(\d+)/);
    return { matches: max ? width <= Number(max[1]) : false, media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false };
  }) as unknown as typeof window.matchMedia;
}
afterEach(() => {
  window.matchMedia = real;
});

type Person = { id: string; name: string; role: string; signedIn: boolean };
const PEOPLE: Person[] = [
  { id: "p1", name: "Alex Morgan", role: "Driver", signedIn: false },
  { id: "p2", name: "Carlos Mendes", role: "Office", signedIn: true },
];

function People({ primary = "name" as const }: { primary?: "name" | ((p: Person) => string) }) {
  return (
    <ThemeProvider>
      <RecordTable<Person>
        rowKey="id"
        dataSource={PEOPLE}
        columns={[
          { title: "Name", dataIndex: "name" },
          { title: "Role", dataIndex: "role" },
        ]}
        phone={{ primary, status: (p) => <StatusPill tone={p.signedIn ? "success" : "warning"}>{p.signedIn ? "Logged in" : "Never logged in"}</StatusPill>, href: (p) => `/people/${p.id}` }}
      />
    </ThemeProvider>
  );
}

describe("RecordTable", () => {
  it("is Ant's Table with clickable rows from 600px", () => {
    screenWidth(1440);
    const { container } = render(<People />);
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(container.querySelectorAll("tbody tr.qr-clickable")).toHaveLength(2);
    expect(container.querySelector(".qr-phone-list")).toBeNull();
  });

  it("is one line per record on a phone: the primary field, the status, a chevron, and the row one link", () => {
    screenWidth(390);
    const { container } = render(<People />);
    expect(screen.queryByRole("table")).toBeNull();
    const links = screen.getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/people/p1", "/people/p2"]);
    const first = links[0]!;
    expect(first.className).toBe("qr-phone-row");
    expect(first.querySelector(".qr-phone-row__primary")?.textContent).toBe("Alex Morgan");
    expect(first.querySelector(".qr-phone-row__status")?.textContent).toBe("Never logged in");
    expect(first.querySelector(".qr-phone-row__chevron")?.getAttribute("aria-hidden")).toBe("true");
    expect(first.textContent).toBe("Alex MorganNever logged in");
    expect(container.textContent).not.toContain("Driver");
  });

  it("reaches every row from the keyboard as a link", () => {
    screenWidth(390);
    render(<People />);
    for (const link of screen.getAllByRole("link")) {
      link.focus();
      expect(document.activeElement).toBe(link);
    }
  });

  it("takes the primary field as a key or as a function", () => {
    screenWidth(390);
    render(<People primary={(p) => `${p.name} (${p.role})`} />);
    expect(within(screen.getAllByRole("link")[1]!).getByText("Carlos Mendes (Office)")).toBeInTheDocument();
  });

  it("keeps the phone row on one line, the primary field cut with an ellipsis", () => {
    expect(PHONE_LIST_CSS).toMatch(/\.qr-phone-row__primary \{[^}]*overflow: hidden;[^}]*text-overflow: ellipsis; white-space: nowrap;/);
    expect(PHONE_LIST_CSS).toMatch(/\.qr-phone-row__status \{ flex: none; white-space: nowrap; \}/);
    expect(PHONE_LIST_CSS).toMatch(/\.qr-phone-row \{[^}]*min-height: var\(--q-layout-tap-target\);/);
  });

  it("writes the same phone row rules as quark.css, with q- classes, both ways", () => {
    const quark = readFileSync(join(root, "src", "quark.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const blocks = (css: string) => [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1]!.trim().replace(/\s+/g, " "), decls: m[2]!.split(";").map((d) => d.trim()).filter(Boolean) }));
    const ours = blocks(PHONE_LIST_CSS).map((b) => ({ ...b, selector: b.selector.replace(/qr-/g, "q-") }));
    const theirs = blocks(quark).filter((b) => b.selector.startsWith(".q-phone-"));
    expect(ours.length).toBe(11);
    expect(theirs.map((b) => b.selector).sort()).toEqual(ours.map((b) => b.selector).sort());
    for (const rule of ours) expect(theirs.find((b) => b.selector === rule.selector)?.decls.sort(), rule.selector).toEqual([...rule.decls].sort());
  });

  describe("with records that open nothing, and records under one another", () => {
    const asks = (width: number) => {
      screenWidth(width);
      return render(
        <ThemeProvider>
          <RecordTable<Person>
            rowKey="id"
            dataSource={PEOPLE}
            columns={[{ title: "Name", dataIndex: "name", onCell: () => ({ className: "own" }) }, { title: "Role", dataIndex: "role" }]}
            depth={(p) => (p.id === "p2" ? 1 : 0)}
            phone={{ primary: "name", detail: "role", status: () => "Open", href: (p) => (p.id === "p1" ? "/people/p1" : undefined) }}
          />
        </ThemeProvider>,
      );
    };

    it("makes only the rows that open clickable, and indents the first column, from 600px", () => {
      const { container } = asks(1440);
      const rows = [...container.querySelectorAll<HTMLElement>("tbody tr.ant-table-row")];
      expect(rows.map((r) => r.classList.contains("qr-clickable"))).toEqual([true, false]);
      const first = rows.map((r) => r.querySelector("td")!);
      expect(first.map((td) => td.style.getPropertyValue("--q-depth"))).toEqual(["0", "1"]);
      expect(first[1]!.className).toContain("qr-depth own");
      expect(container.querySelectorAll("tbody td.qr-depth")).toHaveLength(2);
    });

    it("draws the others on a phone as a line that is no link and has no chevron, with the rest of the record under its name", () => {
      const { container } = asks(390);
      expect(screen.getAllByRole("link")).toHaveLength(1);
      expect(screen.getByRole("link").textContent).toBe("Alex MorganOpen");
      const plain = container.querySelector<HTMLElement>("li.qr-phone-row--plain")!;
      expect(plain.textContent).toBe("Carlos MendesOfficeOpen");
      expect(plain.querySelector(".qr-phone-row__chevron")).toBeNull();
      expect(plain.style.getPropertyValue("--q-depth")).toBe("1");
    });
  });

  it("tells the table's onChange of a page change on a phone", async () => {
    screenWidth(390);
    const onChange = vi.fn();
    const many = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, name: `Person ${i}`, role: "Driver", signedIn: false }));
    render(
      <ThemeProvider>
        <RecordTable<Person> rowKey="id" dataSource={many} columns={[{ title: "Name", dataIndex: "name" }]} pagination={{ pageSize: 5 }} onChange={onChange} phone={{ primary: "name", href: (p) => `/people/${p.id}` }} />
      </ThemeProvider>,
    );
    fireEvent.click(within(screen.getByTitle("2")).getByText("2"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![0]).toMatchObject({ current: 2, pageSize: 5 });
    expect(onChange.mock.calls[0]![3]).toMatchObject({ action: "paginate" });
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual(["Person 5", "Person 6", "Person 7", "Person 8", "Person 9"]);
  });

  it("draws its phone list in Quark's own markup, the same as quark.css's, with no Ant List", () => {
    screenWidth(390);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(<People />);
    expect(container.querySelector(".ant-list")).toBeNull();
    const list = container.querySelector("ul.qr-phone-list")!;
    expect([...list.children].map((li) => li.tagName)).toEqual(["LI", "LI"]);
    expect(list.querySelector(":scope > li > a.qr-phone-row")).not.toBeNull();
    const said = [...warn.mock.calls, ...error.mock.calls].map((c) => String(c[0]));
    expect(said.filter((m) => /\bList\b/.test(m))).toEqual([]);
  });

  it("puts the table's className and style on the phone list's root", () => {
    screenWidth(390);
    const { container } = render(
      <ThemeProvider>
        <RecordTable<Person> className="people-list" style={{ maxWidth: 480 }} rowKey="id" dataSource={PEOPLE} columns={[{ title: "Name", dataIndex: "name" }]} phone={{ primary: "name", href: (p) => `/people/${p.id}` }} />
      </ThemeProvider>,
    );
    const root = container.querySelector(".people-list") as HTMLElement;
    expect(root).not.toBeNull();
    expect(root.classList.contains("qr-record-list")).toBe(true);
    expect(root.querySelector("ul.qr-phone-list")).not.toBeNull();
    expect(root.style.maxWidth).toBe("480px");
  });

  it("shows the table's empty text when there are no records", () => {
    screenWidth(390);
    render(
      <ThemeProvider>
        <RecordTable<Person> rowKey="id" dataSource={[]} locale={{ emptyText: "Nobody yet" }} columns={[{ title: "Name", dataIndex: "name" }]} phone={{ primary: "name", href: (p) => `/people/${p.id}` }} />
      </ThemeProvider>,
    );
    expect(screen.getByText("Nobody yet")).toBeInTheDocument();
  });
});

describe("RecordTable's phone paging and states", () => {
  const people = (n: number, from = 0) => Array.from({ length: n }, (_, i) => ({ id: `p${from + i}`, name: `Person ${from + i}`, role: "Driver", signedIn: false }));
  const list = (props: Partial<Parameters<typeof RecordTable<Person>>[0]>) =>
    render(
      <ThemeProvider>
        <RecordTable<Person> rowKey="id" columns={[{ title: "Name", dataIndex: "name" }]} phone={{ primary: "name", href: (p) => `/people/${p.id}` }} {...props} />
      </ThemeProvider>,
    );

  it("shows a server page's records as given: 10 records on page 2 of 25", () => {
    screenWidth(390);
    list({ dataSource: people(10, 10), pagination: { current: 2, pageSize: 10, total: 25 } });
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(10);
    expect(links[0]!.textContent).toBe("Person 10");
    expect(screen.getByTitle("3")).toBeInTheDocument();
  });

  it("does not say empty while loading", () => {
    screenWidth(390);
    const { container } = list({ dataSource: [], loading: true, locale: { emptyText: "Nobody yet" } });
    expect(screen.queryByText("Nobody yet")).toBeNull();
    expect(container.querySelector(".qr-record-list__loading")).not.toBeNull();
    expect(container.querySelector(".ant-spin-spinning")).not.toBeNull();
  });

  it("keeps the table's pager options, such as showTotal", () => {
    screenWidth(390);
    list({ dataSource: people(25), pagination: { pageSize: 10, showTotal: (total) => `${total} people` } });
    expect(screen.getByText("25 people")).toBeInTheDocument();
  });

  it("shows the last page when the data shrinks under the current page", () => {
    screenWidth(390);
    const { rerender } = list({ dataSource: people(25), pagination: { pageSize: 10 } });
    fireEvent.click(within(screen.getByTitle("3")).getByText("3"));
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual(people(5, 20).map((p) => p.name));
    rerender(
      <ThemeProvider>
        <RecordTable<Person> rowKey="id" columns={[{ title: "Name", dataIndex: "name" }]} phone={{ primary: "name", href: (p) => `/people/${p.id}` }} dataSource={people(12)} pagination={{ pageSize: 10 }} />
      </ThemeProvider>,
    );
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual(["Person 10", "Person 11"]);
  });
});

describe("the phone-width switch", () => {
  it("is exported, so a product can match RecordTable's 600px switch in code", async () => {
    const quark = await import("./index.js");
    expect(quark.PHONE_QUERY).toBe("(max-width: 599px)");
    // The string lives in a module without "use client", so a server component gets the string itself.
    const breakpoints = readFileSync(join(root, "src", "breakpoints.ts"), "utf8");
    expect(breakpoints).not.toMatch(/^\s*["']use client["']/m);
    expect((await import("./breakpoints.js")).PHONE_QUERY).toBe(quark.PHONE_QUERY);
    expect(typeof quark.usePhoneWidth).toBe("function");
    function Probe() {
      return <span>{quark.usePhoneWidth() ? "phone" : "wide"}</span>;
    }
    screenWidth(390);
    render(<Probe />);
    expect(await screen.findByText("phone")).toBeInTheDocument();
  });
});
