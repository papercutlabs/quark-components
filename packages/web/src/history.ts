import { enMessages, type QuarkMessages } from "@pcl/quark-ui/messages";

/** The history helpers' words: QuarkMessages' history group (useQuarkMessages().history). Default: English. */
export type HistoryMessages = QuarkMessages["history"];

export type HistoryActor = {
  name: string;
  accountId?: string | number | null;
  grant?: string | null;
};

export type HistoryFieldChange = {
  field: string;
  label: string;
  before: string | null;
  after: string | null;
  beforeText?: string;
  afterText?: string;
};

export type HistoryEntry = {
  id: string;
  at: string;
  actor: HistoryActor | string;
  recordKind: string;
  recordKindLabel?: string;
  recordId: string;
  recordLabel: string;
  action: string;
  actionLabel?: string;
  reason: string | null;
  override?: boolean;
  changes: HistoryFieldChange[];
};

export type HistoryFilter = {
  recordKind?: string;
  recordId?: string;
  search?: string;
  overridesOnly?: boolean;
  /** Only this person's changes: an actor key from historyActorKey. */
  actor?: string;
};

export function actorName(actor: HistoryActor | string): string {
  return typeof actor === "string" ? actor : actor.name;
}

/**
 * Who made a change, as one key: "id:<accountId>" when the actor carries an account id, else "name:<name>".
 * Two people with the same name and different accounts get different keys.
 */
export function historyActorKey(actor: HistoryActor | string): string {
  if (typeof actor === "object" && actor.accountId != null) return `id:${actor.accountId}`;
  return `name:${actorName(actor)}`;
}

/** The words argument when it is one: `.map(fieldText)` and `.map(historySentence)` pass an index there instead. */
const wordsOf = (words: unknown): HistoryMessages => (words && typeof words === "object" ? (words as HistoryMessages) : enMessages.history);

export function fieldText(change: HistoryFieldChange, which: "before" | "after", wordsArg?: HistoryMessages | number): string {
  const words = wordsOf(wordsArg);
  if (which === "before") return change.beforeText ?? change.before ?? words.none;
  return change.afterText ?? change.after ?? words.none;
}

export function historySentence(entry: HistoryEntry, wordsArg?: HistoryMessages | number): string {
  const words = wordsOf(wordsArg);
  const who = actorName(entry.actor);
  const verb = entry.actionLabel ?? entry.action.replace(/_/g, " ");
  const parts = entry.changes.map((change) => {
    if (change.before == null) return words.set(change.label, fieldText(change, "after", words));
    return words.changed(change.label, fieldText(change, "before", words), fieldText(change, "after", words));
  });
  const sentence = words.sentence(who, verb, parts, entry.reason);
  return entry.override ? `${sentence}${words.overrideSentence}` : sentence;
}

export function filterHistory(entries: readonly HistoryEntry[], filter: HistoryFilter = {}): HistoryEntry[] {
  const search = filter.search?.trim().toLowerCase() ?? "";
  return entries.filter((entry) => {
    if (filter.recordKind && entry.recordKind !== filter.recordKind) return false;
    if (filter.recordId && entry.recordId !== filter.recordId) return false;
    if (filter.overridesOnly && !entry.override) return false;
    if (filter.actor && historyActorKey(entry.actor) !== filter.actor) return false;
    if (!search) return true;
    const hay = [actorName(entry.actor), entry.recordLabel, entry.recordKind, entry.recordKindLabel, entry.action, entry.actionLabel, entry.reason]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(search);
  });
}
