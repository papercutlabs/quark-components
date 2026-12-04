import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HISTORY_COLUMNS, HistoryList, OneLineText, historyAfter, historyBefore } from "./history-list.js";
import { HistoryRecord } from "./history-record.js";
import { RoleGate } from "./role-gate.js";
import { renderUi } from "./test-utils.js";
import type { HistoryEntry, HistoryFilter } from "./history.js";

const entries: HistoryEntry[] = [
  {
    id: "1",
    at: "2026-10-07T08:00:00.000Z",
    actor: { name: "Amina", accountId: 4 },
    recordKind: "person",
    recordKindLabel: "Person",
    recordId: "p1",
    recordLabel: "Sam Lee",
    action: "edit",
    actionLabel: "changed",
    reason: "spelling",
    override: false,
    changes: [{ field: "name", label: "Name", before: "Sam Li", after: "Sam Lee" }],
  },
  {
    id: "2",
    at: "2026-10-07T09:00:00.000Z",
    actor: "Office",
    recordKind: "request",
    recordKindLabel: "Request",
    recordId: "r9",
    recordLabel: "Request 9",
    action: "correct",
    actionLabel: "corrected",
    reason: "wrong equipment",
    override: true,
    changes: [{ field: "equipment", label: "Equipment", before: "A", after: "B" }],
  },
];

describe("HistoryList", () => {
  it("shows a grant only when the actor carries an authentic grant id", () => {
    renderUi(
      <HistoryList
        entries={[
          {
            ...entries[0]!,
            actor: { name: "Service writer", accountId: "sample-writer", grant: "desk-writer" },
          },
          {
            ...entries[1]!,
            actor: { name: "Mo Manager", accountId: "usr_2", grant: null },
          },
        ]}
      />,
    );
    // The grant is its own column, not joined to the person .
    expect(screen.getByText("Service writer")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Grant" })).toBeInTheDocument();
    expect(screen.getByText("desk-writer")).toBeInTheDocument();
    expect(screen.queryByText(/Grant null/)).not.toBeInTheDocument();
    expect(screen.getByText("Mo Manager")).toBeInTheDocument();
  });

  it("renders actor, reason and override, and filters the list", async () => {
    const user = userEvent.setup();
    renderUi(<HistoryList entries={entries} />);
    expect(screen.getByText("Amina")).toBeInTheDocument();
    expect(screen.getByText("spelling")).toBeInTheDocument();
    expect(screen.getByText("Override")).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "Search the change history" }), "Office");
    expect(screen.queryByText("Amina")).not.toBeInTheDocument();
    expect(screen.getByText("Office")).toBeInTheDocument();
  });

  it("is read-only: it has no edit control on an entry", () => {
    renderUi(<HistoryList entries={entries} />);
    expect(screen.queryByRole("button", { name: /edit|save|correct/i })).not.toBeInTheDocument();
  });
});

describe("HistoryRecord", () => {
  it("shows one record's timeline", () => {
    renderUi(<HistoryRecord entries={entries} recordKind="person" recordId="p1" />);
    expect(screen.getByText(/Amina changed/)).toBeInTheDocument();
    expect(screen.queryByText(/Office corrected/)).not.toBeInTheDocument();
  });

  it("marks an override with its own tag beside the time, not words joined to the time", () => {
    renderUi(<HistoryRecord entries={[{ ...entries[0]!, override: true }]} recordKind="person" recordId="p1" />);
    expect(screen.getByText("Override")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("·");
  });

  it("shows a grant on the timeline only when authentic", () => {
    renderUi(
      <HistoryRecord
        entries={[
          {
            ...entries[0]!,
            actor: { name: "Service writer", grant: "desk-writer" },
          },
        ]}
        recordKind="person"
        recordId="p1"
      />,
    );
    expect(screen.getByText("Grant desk-writer")).toBeInTheDocument();
  });
});

describe("RoleGate", () => {
  it("hides write UI when the host says the role may not change records", () => {
    renderUi(
      <RoleGate allowed={false}>
        <button type="button">Correct</button>
      </RoleGate>,
    );
    expect(screen.queryByRole("button", { name: "Correct" })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("role that may change records");
  });
});

describe("HistoryList options", () => {
  const plain: HistoryEntry[] = entries.map((e) => ({ ...e, override: false }));

  const overrideFilter = () => screen.queryByRole("combobox", { name: "Override filter" });

  // One render per test: the four cases used to share one test, which took over 5 s on a hosted runner .
  it("hides the override filter when no entry is an override", () => {
    renderUi(<HistoryList entries={plain} />);
    expect(overrideFilter()).not.toBeInTheDocument();
  });

  it("shows the override filter when an entry is an override", () => {
    renderUi(<HistoryList entries={entries} />);
    expect(overrideFilter()).toBeInTheDocument();
  });

  it("shows the override filter with no override entry when showOverrideFilter is set", () => {
    renderUi(<HistoryList entries={plain} showOverrideFilter />);
    expect(overrideFilter()).toBeInTheDocument();
  });

  it("hides the override filter with an override entry when showOverrideFilter is false", () => {
    renderUi(<HistoryList entries={entries} showOverrideFilter={false} />);
    expect(overrideFilter()).not.toBeInTheDocument();
  });

  it("searches with a custom match when given one, and with the default otherwise", async () => {
    const user = userEvent.setup();
    const plates: HistoryEntry[] = [
      { ...entries[0]!, id: "a", recordLabel: "SBA 1234 X", actor: "Amina" },
      { ...entries[1]!, id: "b", recordLabel: "SGQ 9 Z", actor: "Office" },
    ];
    const squash = (s: string) => s.replace(/\s+/g, "").toLowerCase();
    const custom = renderUi(<HistoryList entries={plates} match={(e, q) => squash(e.recordLabel).includes(squash(q))} />);
    await user.type(screen.getByRole("textbox", { name: "Search the change history" }), "SBA1234X");
    expect(screen.getByText("SBA 1234 X")).toBeInTheDocument();
    expect(screen.queryByText("SGQ 9 Z")).not.toBeInTheDocument();
    custom.unmount();
    renderUi(<HistoryList entries={plates} />);
    await user.type(screen.getByRole("textbox", { name: "Search the change history" }), "SBA1234X");
    expect(screen.queryByText("SBA 1234 X")).not.toBeInTheDocument();
  });

  it("formats the When column with a given date format", () => {
    renderUi(<HistoryList entries={entries} dateFormat="YYYY-MM-DD" />);
    expect(screen.getAllByText("2026-10-07").length).toBe(2);
  });
});

// These tests mount a Table with tooltips and popovers; locally the slowest takes about 2 s, so on a hosted runner
// (3 to 4 times slower) they come near vitest's 5 s default. run 38096888951 took 5047 ms; runs 38093866676,
// 38077971283 and 38071450048 also timed out. Same remedy as the ManagedList tests (283b512).
describe("HistoryList columns ", { timeout: 30000 }, () => {
  const added: HistoryEntry = {
    id: "3",
    at: "2026-10-08T10:00:00.000Z",
    actor: "Amina",
    recordKind: "person",
    recordKindLabel: "Person",
    recordId: "p2",
    recordLabel: "Jo Tan",
    action: "add",
    actionLabel: "Added",
    reason: null,
    changes: [
      { field: "name", label: "Name", before: null, after: "Jo Tan" },
      { field: "phone", label: "Phone", before: null, after: "+6591234567" },
      { field: "role", label: "Role", before: "Driver", after: "Lead" },
    ],
  };
  // jsdom lays nothing out, so every OneLineText is drawn as cut off unless a test says it fits.
  let fits = false;
  beforeEach(() => {
    fits = false;
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => (fits ? 100 : 400) });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 100 });
  });
  afterEach(() => {
    delete (HTMLElement.prototype as { scrollWidth?: number }).scrollWidth;
    delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
  });
  const headers = () => screen.getAllByRole("columnheader").map((th) => th.textContent);
  const cells = (row: number) => within(screen.getAllByRole("row")[row]!).getAllByRole("cell");

  it("shows Record and Change as two separate columns by default, in the default order", () => {
    renderUi(<HistoryList entries={[added]} />);
    expect(headers()).toEqual(["When", "Who", "Record", "Change", "Reason", "Before", "After"]);
    const [, , record, change, reason, before, after] = cells(1);
    expect(reason).toHaveTextContent(/^—$/);
    expect(record).toHaveTextContent(/^Jo Tan$/);
    expect(change).toHaveTextContent(/^Added$/);
    expect(before).toHaveTextContent(/^Name: — · Phone: — · Role: Driver$/);
    expect(after).toHaveTextContent(/^Name: Jo Tan · Phone: \+6591234567 · Role: Lead$/);
  });

  it("draws every default cell as one line: no block-level breaks and no wrapping", () => {
    renderUi(<HistoryList entries={[...entries, added]} />);
    for (const row of screen.getAllByRole("row").slice(1)) {
      for (const td of within(row).getAllByRole("cell")) {
        expect(td).toHaveClass("ant-table-cell-ellipsis");
        expect(td.querySelector("br, div, p, li, .ant-flex-vertical")).toBeNull();
      }
    }
  });

  it("shows only the chosen columns, in the chosen order, with a custom cell renderer and title", () => {
    renderUi(
      <HistoryList
        entries={[added]}
        columns={["record", { key: "change", title: "What happened", render: (e) => <b>{e.actionLabel}</b> }, "when"]}
      />,
    );
    expect(headers()).toEqual(["Record", "What happened", "When"]);
    const [record, change, when] = cells(1);
    expect(record).toHaveTextContent("Jo Tan");
    expect(change!.querySelector("b")).toHaveTextContent(/^Added$/);
    expect(when).toHaveTextContent("8 Oct 2026");
    expect(screen.queryByText(/Phone:/)).not.toBeInTheDocument();
  });

  it("puts the Override tag first in the Change cell, so the ellipsis cuts the label and not the tag", () => {
    renderUi(<HistoryList entries={entries} />);
    const change = cells(2)[4]!;
    expect(change.firstElementChild).toHaveClass("ant-tag");
    expect(change.firstElementChild).toHaveTextContent("Override");
    expect(change).toHaveTextContent(/^Override\s*corrected$/);
  });

  it("gives the kind and the grant their own columns, each only when the entries need it", () => {
    const { unmount } = renderUi(<HistoryList entries={[added]} />);
    expect(headers()).not.toContain("Type");
    expect(headers()).not.toContain("Grant");
    unmount();
    renderUi(<HistoryList entries={[...entries, { ...added, actor: { name: "Amina", grant: "desk-writer" } }]} />);
    expect(headers()).toEqual(["When", "Who", "Grant", "Type", "Record", "Change", "Reason", "Before", "After"]);
    const [, who, grant, kind, , change] = cells(3);
    expect(who).toHaveTextContent(/^Amina$/);
    expect(grant).toHaveTextContent(/^desk-writer$/);
    expect(kind).toHaveTextContent(/^Person$/);
    expect(change).toHaveTextContent(/^Added$/);
  });

  it("keeps the old props working: no columns prop gives the default layout", () => {
    renderUi(<HistoryList entries={entries} title="History" dateFormat="YYYY-MM-DD" showOverrideFilter={false} />);
    // The entries cover two kinds of record, so the Type column shows (historyColumns).
    expect(headers()).toEqual(["When", "Who", "Type", "Record", "Change", "Reason", "Before", "After"]);
    const [, , , , , reason, before, after] = cells(1);
    expect(reason).toHaveTextContent(/^spelling$/);
    expect(before).toHaveTextContent(/^Name: Sam Li$/);
    expect(after).toHaveTextContent(/^Name: Sam Lee$/);
  });

  it("reads several fields across Before and After in the same order, with the field names as given", () => {
    const moved: HistoryEntry = {
      ...entries[0]!,
      reason: null,
      changes: [
        { field: "name", label: "Name", before: "Sam Li", after: "Sam Lee" },
        { field: "site", label: "Site", before: "North yard", after: "North depot" },
      ],
    };
    renderUi(<HistoryList entries={[moved]} columns={["before", "after"]} />);
    const [before, after] = cells(1);
    expect(before).toHaveTextContent(/^Name: Sam Li · Site: North yard$/);
    expect(after).toHaveTextContent(/^Name: Sam Lee · Site: North depot$/);
  });

  it("shows a dash for Before when the record was added", () => {
    renderUi(<HistoryList entries={[{ ...added, changes: added.changes.slice(0, 2) }]} columns={["before", "after"]} />);
    const [before, after] = cells(1);
    expect(before).toHaveTextContent(/^—$/);
    expect(after).toHaveTextContent(/^Name: Jo Tan · Phone: \+6591234567$/);
  });

  it("shows a dash for After when the record was removed", () => {
    const removed: HistoryEntry = {
      ...added,
      action: "remove",
      actionLabel: "Removed",
      changes: [
        { field: "name", label: "Name", before: "Jo Tan", after: null },
        { field: "role", label: "Role", before: "Driver", after: null },
      ],
    };
    renderUi(<HistoryList entries={[removed]} columns={["before", "after"]} />);
    const [before, after] = cells(1);
    expect(before).toHaveTextContent(/^Name: Jo Tan · Role: Driver$/);
    expect(after).toHaveTextContent(/^—$/);
  });

  it("has no combined beforeAfter column, which v0.1.18 removed", async () => {
    const history = (await import("./history-mod.js")) as Record<string, unknown>;
    expect(history.historyBeforeAfter).toBeUndefined();
    expect(HISTORY_COLUMNS).not.toContain("beforeAfter");
  });

  describe("fields: the app's labels and value formats", () => {
    const assigned: HistoryEntry = {
      ...entries[0]!,
      reason: null,
      changes: [
        { field: "usual_vehicle_id", label: "usual_vehicle_id", before: "V3", after: "V7" },
        { field: "customer_id", label: "customer_id", before: null, after: "C12" },
        { field: "notes", label: "Notes", before: "Gate code 1", after: "Gate code 2" },
      ],
    };
    const plates: Record<string, string> = { V3: "SBA 1234 X", V7: "SGQ 9 Z" };

    it("uses the app's label and a string format in Before and After, and keeps unlisted fields as they are", () => {
      renderUi(
        <HistoryList
          entries={[assigned]}
          columns={["before", "after"]}
          fields={{
            usual_vehicle_id: { label: "Usual vehicle", format: (id) => plates[id] ?? id },
            customer_id: { label: "Customer" },
          }}
        />,
      );
      const [before, after] = cells(1);
      expect(before).toHaveTextContent(/^Usual vehicle: SBA 1234 X · Customer: — · Notes: Gate code 1$/);
      expect(after).toHaveTextContent(/^Usual vehicle: SGQ 9 Z · Customer: C12 · Notes: Gate code 2$/);
    });

    it("lets a listed format take priority over the entry's own afterText", () => {
      const withText: HistoryEntry = { ...assigned, changes: [{ ...assigned.changes[0]!, afterText: "Van 7" }] };
      expect(historyAfter(withText)).toBe("usual_vehicle_id: Van 7");
      expect(historyAfter(withText, { usual_vehicle_id: { format: (id) => plates[id] ?? id } })).toBe("usual_vehicle_id: SGQ 9 Z");
    });

    it("never calls a format for an absent value", () => {
      const seen: string[] = [];
      renderUi(
        <HistoryList
          entries={[assigned]}
          columns={["before"]}
          fields={{ customer_id: { format: (v) => (seen.push(v), v) } }}
        />,
      );
      expect(seen).toEqual([]);
    });

    it("applies to the text helpers", () => {
      const fields = { usual_vehicle_id: { label: "Usual vehicle", format: (id: string) => plates[id] ?? id } };
      expect(historyBefore(assigned, fields)).toBe("Usual vehicle: SBA 1234 X · customer_id: — · Notes: Gate code 1");
    });
  });
});

// OneLineText is still exported for apps' own one-line cells; HistoryList no longer uses it .
describe("OneLineText", { timeout: 30000 }, () => {
  const full = "Name: Jo Tan · Phone: +6591234567 · Role: Lead";
  // jsdom lays nothing out, so the text is drawn as cut off unless a test says it fits.
  let fits = false;
  beforeEach(() => {
    fits = false;
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => (fits ? 100 : 400) });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 100 });
  });
  afterEach(() => {
    delete (HTMLElement.prototype as { scrollWidth?: number }).scrollWidth;
    delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
  });

  it("is drawn on one line, cut off with an ellipsis", () => {
    renderUi(<OneLineText text={full} />);
    expect(screen.getByRole("button", { name: full })).toHaveStyle({ whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" });
  });

  it("shows the full text on hover with a mouse", async () => {
    const user = userEvent.setup();
    renderUi(<OneLineText text={full} />);
    const button = screen.getByRole("button", { name: full });
    await user.hover(button);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(full);
    await user.unhover(button);
    await waitClosed();
  });

  it("shows the full text on a tap, and hides it on a second tap", async () => {
    renderUi(<OneLineText text={full} />);
    const button = screen.getByRole("button", { name: full });
    const tap = () => {
      fireEvent.pointerDown(button, { pointerType: "touch" });
      fireEvent.focus(button);
      fireEvent.click(button);
    };
    act(tap);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Role: Lead");
    act(tap);
    await waitClosed();
  });

  it("closes on a tap elsewhere", async () => {
    renderUi(<OneLineText text={full} />);
    const button = screen.getByRole("button", { name: full });
    act(() => {
      fireEvent.pointerDown(button, { pointerType: "touch" });
      fireEvent.click(button);
    });
    await screen.findByRole("tooltip");
    act(() => {
      fireEvent.pointerDown(document.body, { pointerType: "touch" });
    });
    await waitClosed();
  });

  it("reaches the full text by keyboard, and by name for a screen reader", async () => {
    const user = userEvent.setup();
    renderUi(<OneLineText text={full} />);
    const button = screen.getByRole("button", { name: full });
    await user.tab();
    expect(document.activeElement).toBe(button);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Phone: +6591234567");
    await user.keyboard("{Escape}");
    await waitClosed();
  });

  it("opens no tooltip when the text fits", async () => {
    const user = userEvent.setup();
    fits = true;
    renderUi(<OneLineText text={full} />);
    const button = screen.getByRole("button", { name: full });
    await user.hover(button);
    act(() => {
      fireEvent.pointerDown(button, { pointerType: "touch" });
      fireEvent.click(button);
    });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});

describe("HistoryList: opening an entry in full ", { timeout: 30000 }, () => {
  const long: HistoryEntry = {
    id: "7",
    at: "2026-10-09T14:05:00.000Z",
    actor: { name: "Andrew Ong", accountId: 12, grant: "ops-lead" },
    recordKind: "job",
    recordKindLabel: "Job",
    recordId: "j44",
    recordLabel: "Job 44, Tuas South Avenue 2 container exchange",
    action: "correct",
    actionLabel: "corrected",
    reason: "Customer called to say the container was booked for the wrong yard on Monday morning",
    override: true,
    changes: [
      { field: "site", label: "Site", before: "North yard, gate 3 beside the weighbridge", after: "Tuas South depot, gate 1" },
      { field: "usual_vehicle_id", label: "usual_vehicle_id", before: "V3", after: "V7" },
      { field: "notes", label: "Notes", before: null, after: "Call ahead" },
    ],
  };
  const firstLink = () => within(screen.getAllByRole("row")[1]!).getAllByRole("link")[0]!;
  const panel = () => screen.getByRole("dialog");

  it("makes the first cell the row's link, and gives the row no handler of its own ", () => {
    renderUi(<HistoryList entries={[long]} />);
    const row = screen.getAllByRole("row")[1]!;
    expect(row).toHaveClass("qr-clickable");
    const link = firstLink();
    expect(link).toHaveClass("qr-row-link");
    expect(link).toHaveAttribute("aria-haspopup", "dialog");
    expect(within(row).getAllByRole("cell")[0]).toContainElement(link);
    // The row itself opens nothing: only its link's stretched area does.
    fireEvent.click(row);
    fireEvent.click(within(row).getAllByRole("cell")[4]!);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens as a full-screen sheet under 600px", async () => {
    const user = userEvent.setup();
    const real = window.matchMedia;
    window.matchMedia = ((query: string) => ({ ...real(query), matches: query.includes("max-width") })) as typeof window.matchMedia;
    try {
      renderUi(<HistoryList entries={[long]} />);
      await user.click(firstLink());
      // The full-screen size is set on the drawer itself; with no size it carries no width of its own.
      expect(panel().closest(".ant-drawer-content-wrapper")?.getAttribute("style") ?? "").toContain("width: 100%");
    } finally {
      window.matchMedia = real;
    }
  });

  it("opens the whole entry on a click, nothing cut off", async () => {
    const user = userEvent.setup();
    renderUi(<HistoryList entries={[long]} fields={{ usual_vehicle_id: { label: "Usual vehicle", format: (id, entry) => `Van ${id} (entry ${entry.id})` } }} />);
    await user.click(firstLink());
    const open = panel();
    expect(within(open).getByText("Job 44, Tuas South Avenue 2 container exchange", { selector: ".ant-drawer-title" })).toBeInTheDocument();
    expect(open).toHaveTextContent("9 Oct 2026");
    // Who, the grant, the kind and the record are each their own row .
    expect(open).toHaveTextContent("Andrew Ong");
    expect(open).toHaveTextContent("Grantops-lead");
    expect(open).toHaveTextContent("TypeJob");
    expect(open).not.toHaveTextContent("·");
    expect(within(open).getByText("Override")).toHaveClass("ant-tag");
    expect(open).toHaveTextContent("corrected");
    expect(open).toHaveTextContent("Customer called to say the container was booked for the wrong yard on Monday morning");
    expect(open).toHaveTextContent("Before: North yard, gate 3 beside the weighbridge");
    expect(open).toHaveTextContent("After: Tuas South depot, gate 1");
    expect(open).toHaveTextContent("Usual vehicle");
    expect(open).toHaveTextContent("Before: Van V3 (entry 7)");
    expect(open).toHaveTextContent("After: Van V7 (entry 7)");
    expect(open).toHaveTextContent("Before: —");
    expect(open).toHaveTextContent("After: Call ahead");
    // Nothing in the panel is cut off with an ellipsis.
    expect(open.querySelector(".ant-typography-ellipsis, [style*='text-overflow']")).toBeNull();
  });

  it("opens the entry with Enter on the row's link, and does not change the address", async () => {
    const user = userEvent.setup();
    renderUi(<HistoryList entries={[long]} />);
    const before = window.location.href;
    firstLink().focus();
    await user.keyboard("{Enter}");
    expect(panel()).toHaveTextContent("Tuas South depot, gate 1");
    expect(window.location.href).toBe(before);
  });

  it("opens the entry from a custom first column", async () => {
    const user = userEvent.setup();
    renderUi(<HistoryList entries={[long]} columns={[{ key: "record", render: (e) => <b>{e.recordId}</b> }, "when"]} />);
    expect(firstLink().querySelector("b")).toHaveTextContent("j44");
    await user.click(firstLink());
    expect(panel()).toHaveTextContent("Customer called");
  });

  it("closes the panel", async () => {
    const user = userEvent.setup();
    renderUi(<HistoryList entries={[long]} />);
    await user.click(firstLink());
    await user.click(within(panel()).getByRole("button", { name: /close/i }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("HistoryList: the app's own address and opener for a row ", { timeout: 30000 }, () => {
  const firstLink = () => within(screen.getAllByRole("row")[1]!).getAllByRole("link")[0]!;
  const address = (entry: HistoryEntry) => `/manager/management?section=history&open=${entry.id}`;
  // Whether the click would follow the link: read at the document, after HistoryList's handler, then stopped
  // there, because jsdom cannot navigate.
  const followed = (init?: MouseEventInit) => {
    let result = false;
    const read = (event: Event) => {
      result = !event.defaultPrevented;
      event.preventDefault();
    };
    document.addEventListener("click", read);
    try {
      fireEvent.click(firstLink(), { button: 0, ...init });
    } finally {
      document.removeEventListener("click", read);
    }
    return result;
  };

  it("keeps Quark's drawer and a \"#\" link when the app gives neither", () => {
    renderUi(<HistoryList entries={entries} />);
    expect(firstLink()).toHaveAttribute("href", "#");
    expect(followed()).toBe(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("points the row's link at the record's address, and follows it with no drawer when there is no onOpen", () => {
    renderUi(<HistoryList entries={entries} rowHref={address} />);
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows.map((r) => within(r).getAllByRole("link")[0]!.getAttribute("href"))).toEqual([
      "/manager/management?section=history&open=1",
      "/manager/management?section=history&open=2",
    ]);
    expect(firstLink()).not.toHaveAttribute("aria-haspopup");
    expect(followed()).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // One link per row: the app's first cell returns text.
    expect(within(rows[0]!).getAllByRole("link")).toHaveLength(1);
  });

  it("calls onOpen in place of the drawer on a plain click and on Enter, and does not follow the link", async () => {
    const opened: string[] = [];
    renderUi(<HistoryList entries={entries} rowHref={address} onOpen={(entry, event) => opened.push(`${entry.id}:${event.type}`)} />);
    expect(followed()).toBe(false);
    firstLink().focus();
    await userEvent.setup().keyboard("{Enter}");
    expect(opened).toEqual(["1:click", "1:click"]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("leaves a new-tab click to the browser: Control, Command, Shift, Alt or the middle button", () => {
    const opened: string[] = [];
    renderUi(<HistoryList entries={entries} rowHref={address} onOpen={(entry) => opened.push(entry.id)} />);
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
      expect(followed(init)).toBe(true);
    }
    expect(opened).toEqual([]);
  });

  it("calls onOpen without an address, and never follows the \"#\" link", () => {
    const opened: string[] = [];
    renderUi(<HistoryList entries={entries} onOpen={(entry) => opened.push(entry.id)} />);
    expect(firstLink()).toHaveAttribute("href", "#");
    expect(followed()).toBe(false);
    expect(followed({ ctrlKey: true })).toBe(false);
    expect(opened).toEqual(["1", "1"]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not open the row when a click ends a text selection", () => {
    const opened: string[] = [];
    renderUi(<HistoryList entries={entries} rowHref={address} onOpen={(entry) => opened.push(entry.id)} />);
    const selection = window.getSelection()!;
    selection.selectAllChildren(firstLink());
    try {
      followed();
    } finally {
      selection.removeAllRanges();
    }
    expect(opened).toEqual([]);
  });
});

describe("HistoryList: the Who filter ", { timeout: 30000 }, () => {
  const by = (id: string, actor: HistoryEntry["actor"], recordLabel: string): HistoryEntry => ({ ...entries[0]!, id, actor, recordLabel });
  const three = [
    by("a", { name: "Tim", accountId: 1 }, "Job 1"),
    by("b", { name: "Andrew", accountId: 2 }, "Job 2"),
    by("c", { name: "Tim", accountId: 1 }, "Job 3"),
    by("d", "Office", "Job 4"),
  ];
  const shown = () => screen.getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("cell")[2]!.textContent);
  const choose = async (label: string) => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("combobox", { name: "Person filter" }));
    await user.click(await screen.findByTitle(label));
  };

  const optionLabels = async () => {
    await waitFor(() => expect(document.querySelector(".ant-select-item-option")).not.toBeNull());
    return [...document.querySelectorAll(".ant-select-item-option")].map((o) => o.textContent);
  };

  it("lists Everyone, then each person once, sorted by name", async () => {
    const user = userEvent.setup();
    renderUi(<HistoryList entries={three} />);
    await user.click(screen.getByRole("combobox", { name: "Person filter" }));
    expect(await optionLabels()).toEqual(["Everyone", "Andrew", "Office", "Tim"]);
  });

  it("narrows the list to one person, and reports it through onFilterChange", async () => {
    const changes: HistoryFilter[] = [];
    renderUi(<HistoryList entries={three} onFilterChange={(f) => changes.push(f)} />);
    await choose("Tim");
    expect(shown()).toEqual(["Job 1", "Job 3"]);
    expect(changes.at(-1)).toMatchObject({ actor: "id:1" });
  });

  it("combines with search", async () => {
    const user = userEvent.setup();
    renderUi(<HistoryList entries={three} />);
    await choose("Tim");
    await user.type(screen.getByRole("textbox", { name: "Search the change history" }), "Job 3");
    expect(shown()).toEqual(["Job 3"]);
  });

  it("keeps two people with the same name apart by account", async () => {
    const user = userEvent.setup();
    renderUi(<HistoryList entries={[by("a", { name: "Sam", accountId: 1 }, "Job 1"), by("b", { name: "Sam", accountId: 2 }, "Job 2")]} />);
    await user.click(screen.getByRole("combobox", { name: "Person filter" }));
    expect(await optionLabels()).toEqual(["Everyone", "Sam · #1", "Sam · #2"]);
    await user.click(screen.getByTitle("Sam · #2"));
    expect(shown()).toEqual(["Job 2"]);
  });

  it("starts from initialFilter.actor, and keeps the filter on screen while a person is chosen", () => {
    renderUi(<HistoryList entries={three} initialFilter={{ actor: "name:Office" }} />);
    expect(shown()).toEqual(["Job 4"]);
    renderUi(<HistoryList entries={[three[0]!]} initialFilter={{ actor: "id:2" }} />);
    expect(screen.getAllByRole("combobox", { name: "Person filter" })).toHaveLength(2);
  });

  it("names a chosen person who has no change in the entries, never showing a key", () => {
    renderUi(<HistoryList entries={[three[0]!, three[3]!]} initialFilter={{ actor: "id:2" }} />);
    const select = screen.getByRole("combobox", { name: "Person filter" }).closest(".ant-select")!;
    expect(select).toHaveTextContent("#2");
    expect(select).not.toHaveTextContent("id:");
  });

  it("keeps a chosen person's name when the entries change and they drop out", async () => {
    const { rerender } = renderUi(<HistoryList entries={three} />);
    await choose("Andrew");
    rerender(<HistoryList entries={[three[0]!, three[3]!]} />);
    const select = screen.getByRole("combobox", { name: "Person filter" }).closest(".ant-select")!;
    expect(select).toHaveTextContent("Andrew");
    expect(screen.queryAllByRole("row").slice(1).filter((r) => within(r).queryAllByRole("cell").length > 1)).toHaveLength(0);
  });

  it("hides itself when only one person made the changes, and showActorFilter overrides that", () => {
    const one = [three[0]!, three[2]!];
    const { unmount } = renderUi(<HistoryList entries={one} />);
    expect(screen.queryByRole("combobox", { name: "Person filter" })).not.toBeInTheDocument();
    unmount();
    renderUi(<HistoryList entries={one} showActorFilter />);
    expect(screen.getByRole("combobox", { name: "Person filter" })).toBeInTheDocument();
    renderUi(<HistoryList entries={three} showActorFilter={false} />);
    expect(screen.getAllByRole("combobox", { name: "Person filter" })).toHaveLength(1);
  });
});

async function waitClosed() {
  await waitFor(() => {
    const tip = document.querySelector(".ant-tooltip");
    expect(!tip || tip.classList.contains("ant-tooltip-hidden")).toBe(true);
  });
}
