import { describe, expect, it } from "vitest";
import { filterHistory, historySentence, type HistoryEntry } from "./history.js";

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
    actor: { name: "Office", grant: "service:desk" },
    recordKind: "request",
    recordKindLabel: "Request",
    recordId: "r9",
    recordLabel: "Request 9",
    action: "correct",
    actionLabel: "corrected",
    reason: "wrong equipment",
    override: true,
    changes: [{ field: "equipment", label: "Equipment", before: "A", after: "B", beforeText: "Kit A", afterText: "Kit B" }],
  },
];

describe("history DTOs", () => {
  it("writes a sentence with actor, fields, reason and override", () => {
    expect(historySentence(entries[0]!)).toBe("Amina changed: Name from Sam Li to Sam Lee: spelling");
    expect(historySentence(entries[1]!)).toBe("Office corrected: Equipment from Kit A to Kit B: wrong equipment (override)");
  });

  it("filters by kind, override and search without mutating the source", () => {
    expect(filterHistory(entries, { recordKind: "request" }).map((e) => e.id)).toEqual(["2"]);
    expect(filterHistory(entries, { overridesOnly: true }).map((e) => e.id)).toEqual(["2"]);
    expect(filterHistory(entries, { search: "amina" }).map((e) => e.id)).toEqual(["1"]);
    expect(entries).toHaveLength(2);
  });
});
