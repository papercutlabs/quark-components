// The data contract of a managed list: the reference lists an app's admins keep (places, vehicles,
// customers, reasons), whose entries other records point at. Types only: the server side (storage, the
// write-access check, the history) stays with the app, which implements this contract behind its own routes.
//
// The contract's three promises:
// 1. Entries are held by kind: one list per kind, one kind per entry.
// 2. An entry is retired, never deleted, so every record that points at it keeps its label. A retired
// entry is left out of new choices and can be restored. There is no delete request.
// 3. Every change is kept as history: who, when, what, and the value before and after.
// Writes are for users with write access, as the app defines it: the server answers `access.write` for the
// signed-in user and refuses a write from anyone else; the UI only hides what the server would refuse.

/** Who made a change. */
export type ManagedActor = { id: string; name: string };

/** One entry of a managed list. */
export type ManagedEntry<Kind extends string = string> = {
  id: string;
  kind: Kind;
  /** What users see and choose, such as "North yard". */
  label: string;
  /** Optional data shown under the label, such as a code or an address. */
  detail?: string;
  /** Set when the entry is retired; null while it is in use. */
  retired: { at: string; by: ManagedActor } | null;
  /** The last change, for the row's data. */
  updated: { at: string; by: ManagedActor };
};

/** One change to an entry, newest first in a history. */
export type ManagedChange<Kind extends string = string> = {
  id: string;
  entryId: string;
  kind: Kind;
  /** ISO time of the change. */
  at: string;
  by: ManagedActor;
  action: "created" | "renamed" | "retired" | "restored";
  /** The name before and after, for "renamed". */
  from?: string;
  to?: string;
};

/** What the signed-in user may do, as the server decides it. */
export type ManagedListAccess = {
  /** True only for users with write access, as the app decides it; the server refuses a write from anyone else. */
  write: boolean;
};

/** Every write a managed list accepts. Retire stands where delete would be. */
export type ManagedListRequest<Kind extends string = string> =
  | { action: "create"; kind: Kind; label: string; detail?: string }
  | { action: "rename"; id: string; label: string }
  | { action: "retire"; id: string }
  | { action: "restore"; id: string };

/** The app's side of the contract, as the UI calls it. */
export type ManagedListSource<Kind extends string = string> = {
  /** Applies one write; resolves once the server has stored it, rejects with a message the user can act on. */
  request: (request: ManagedListRequest<Kind>) => Promise<void>;
  /** An entry's history, newest first. */
  history: (entryId: string) => Promise<ManagedChange<Kind>[]>;
};
