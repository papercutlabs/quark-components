import type { Meta, StoryObj } from "@storybook/react-vite";
import { useMemo, useState } from "react";
import type { ManagedChange, ManagedEntry, ManagedListRequest, ManagedListSource } from "./managed-list-contract.js";
import { ManagedList } from "./managed-list.js";

type Kind = "place" | "vehicle";
const EDITOR = { id: "u1", name: "Priya Nair" };
const at = (day: number, hour: number) => new Date(Date.UTC(2026, 9, day, hour)).toISOString();

const START: ManagedEntry<Kind>[] = [
  { id: "p1", kind: "place", label: "North depot", detail: "12 Harbour road", retired: null, updated: { at: at(2, 9), by: EDITOR } },
  { id: "p2", kind: "place", label: "Hill clinic", detail: "4 Hill street", retired: null, updated: { at: at(5, 10), by: EDITOR } },
  { id: "p3", kind: "place", label: "Old yard", retired: { at: at(8, 16), by: EDITOR }, updated: { at: at(8, 16), by: EDITOR } },
  { id: "v1", kind: "vehicle", label: "Truck 12", detail: "Empty 7,820 kg", retired: null, updated: { at: at(1, 8), by: EDITOR } },
];
const HISTORY: ManagedChange<Kind>[] = [
  { id: "c2", entryId: "p1", kind: "place", at: at(2, 9), by: EDITOR, action: "renamed", from: "North yard", to: "North depot" },
  { id: "c1", entryId: "p1", kind: "place", at: at(1, 8), by: EDITOR, action: "created" },
];

/** An in-memory stand-in for the app's server: it applies writes and keeps the history, newest first. */
function useMemorySource(write: boolean) {
  const [entries, setEntries] = useState(START);
  const [history, setHistory] = useState(HISTORY);
  const source = useMemo<ManagedListSource<Kind>>(
    () => ({
      request: async (r: ManagedListRequest<Kind>) => {
        if (!write) throw new Error("You do not have write access to this list");
        const now = new Date().toISOString();
        const log = (entryId: string, kind: Kind, change: Pick<ManagedChange<Kind>, "action" | "from" | "to">) =>
          setHistory((h) => [{ id: `c${h.length + 1}`, entryId, kind, at: now, by: EDITOR, ...change }, ...h]);
        if (r.action === "create") {
          const id = `n${Date.now()}`;
          setEntries((e) => [...e, { id, kind: r.kind, label: r.label, retired: null, updated: { at: now, by: EDITOR } }]);
          log(id, r.kind, { action: "created" });
          return;
        }
        setEntries((list) =>
          list.map((e) => {
            if (e.id !== r.id) return e;
            if (r.action === "rename") {
              log(e.id, e.kind, { action: "renamed", from: e.label, to: r.label });
              return { ...e, label: r.label, updated: { at: now, by: EDITOR } };
            }
            log(e.id, e.kind, { action: r.action === "retire" ? "retired" : "restored" });
            return { ...e, retired: r.action === "retire" ? { at: now, by: EDITOR } : null, updated: { at: now, by: EDITOR } };
          }),
        );
      },
      history: async (entryId) => history.filter((c) => c.entryId === entryId),
    }),
    [write, history],
  );
  return { entries, source };
}

function Demo({ write }: { write: boolean }) {
  const { entries, source } = useMemorySource(write);
  return (
    <div style={{ maxWidth: 520 }}>
      <ManagedList<Kind>
        kinds={[
          { key: "place", label: "Places", itemName: "place" },
          { key: "vehicle", label: "Vehicles", itemName: "vehicle" },
        ]}
        entries={entries}
        access={{ write }}
        source={source}
      />
    </div>
  );
}

const meta: Meta = {
  title: "Components/ManagedList",
  parameters: {
    docs: {
      description: {
        component:
          "A reference list an app's admins keep, such as places or vehicles . Entries are held by kind; an entry is retired, never deleted, so records that point at it keep its label, and it can be restored; every change is kept as history; only users with write access write, and the app decides who has it (`access.write`). Times show in the browser's locale unless the app passes `locale` or `formatTime`. Quark ships the UI and the data contract as types (`ManagedEntry`, `ManagedChange`, `ManagedListRequest`, `ManagedListAccess`, `ManagedListSource`); the server side (storage, the write-access check, the history) stays with the app. Retire happens at once with Undo, as a reversible action does .",
      },
    },
  },
};
export default meta;
type Story = StoryObj;

export const WithWriteAccess: Story = { name: "With write access", render: () => <Demo write /> };
export const ReadOnly: Story = { name: "Without write access: read and history only", render: () => <Demo write={false} /> };
