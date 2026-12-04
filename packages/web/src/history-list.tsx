"use client";

import { clickableRow, RowLink, useQuarkMessages, usePhoneWidth } from "@pcl/quark-ui";
import { Descriptions, Drawer, Flex, Input, Select, Table, Tag, Tooltip, Typography, type TableColumnsType } from "antd";
import dayjs from "dayjs";
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import {
  actorName,
  filterHistory,
  historyActorKey,
  type HistoryEntry,
  type HistoryFieldChange,
  type HistoryFilter,
  type HistoryMessages,
} from "./history.js";

/**
 * The columns HistoryList can show. Default order: when, who, grant, kind, record, change, reason, before, after,
 * where grant shows only when an entry was made under a grant and kind only when the entries cover more than
 * one kind of record (historyColumns). Each holds one value: until v0.1.50 the Who cell joined the
 * grant to the person and the Change cell joined the kind to the action.
 * v0.1.18 removed "beforeAfter", the combined Before and after column of 0.1.16: use "before" and "after".
 */
export type HistoryColumnKey = "when" | "who" | "grant" | "kind" | "record" | "change" | "reason" | "before" | "after";

/**
 * One column of HistoryList: which built-in column, and optionally its header, its width and how its
 * cell is drawn. Every cell is kept to one line; text that does not fit ends in an ellipsis, and the
 * row opens the whole entry in a panel.
 */
export type HistoryColumn = {
  key: HistoryColumnKey;
  /** Header text. Default: the language's "When", "Who", "Grant", "Type", "Record", "Change", "Reason", "Before" or "After". */
  title?: ReactNode;
  /** Width in pixels. Default: when 150, who 180, grant 160, kind 120, record 220 and change 180; reason, before and after share the rest of the table. */
  width?: number;
  /** Draws the cell. Default: Quark's own cell for the column. Keep it to one line. */
  render?: (entry: HistoryEntry) => ReactNode;
};

/**
 * How one field shows in Before and After. The app passes its own labels and formats here; Quark keeps
 * no field mapping of its own. A listed format takes priority over the entry's own beforeText and
 * afterText; the per-entry label, beforeText and afterText remain the base mechanism.
 */
export type HistoryField = {
  /** The field's label. Default: the change's own label. */
  label?: string;
  /**
 * The text for a value that is present (an absent value reads "—"). Default: the change's beforeText
 * or afterText, else the raw value.
 */
  format?: (value: string, entry: HistoryEntry) => string;
};

/** Per-field labels and formats, keyed by the change's field name. */
export type HistoryFields = Readonly<Record<string, HistoryField>>;

export const HISTORY_COLUMNS: readonly HistoryColumnKey[] = ["when", "who", "grant", "kind", "record", "change", "reason", "before", "after"];

/**
 * The default columns for these entries: HISTORY_COLUMNS without grant when no entry was made under a grant,
 * and without kind when every entry is the same kind of record, because an empty or unvarying column answers nothing.
 */
export function historyColumns(entries: readonly HistoryEntry[]): HistoryColumnKey[] {
  const granted = entries.some((entry) => actorGrant(entry) != null);
  const kinds = new Set(entries.map((entry) => entry.recordKind)).size > 1;
  return HISTORY_COLUMNS.filter((key) => (key === "grant" ? granted : key === "kind" ? kinds : true));
}

/** The grant the entry's person acted under, or null. */
function actorGrant(entry: HistoryEntry): string | null {
  return typeof entry.actor === "object" ? (entry.actor.grant ?? null) : null;
}

const COLUMN_DEFAULTS: Record<HistoryColumnKey, { width?: number; minWidth: number }> = {
  when: { width: 150, minWidth: 150 },
  who: { width: 180, minWidth: 180 },
  grant: { width: 160, minWidth: 160 },
  kind: { width: 120, minWidth: 120 },
  record: { width: 220, minWidth: 220 },
  change: { width: 180, minWidth: 180 },
  reason: { minWidth: 160 },
  before: { minWidth: 180 },
  after: { minWidth: 180 },
};

export type HistoryListProps = {
  entries: readonly HistoryEntry[];
  kinds?: { value: string; label: string }[];
  /** Default: the language's "Change history". */
  title?: string;
  loading?: boolean;
  initialFilter?: HistoryFilter;
  onFilterChange?: (filter: HistoryFilter) => void;
  /**
 * Show the "All changes / Overrides only" filter. Default: only when at least one entry is an override.
 * Pass true to always show it, or false to never show it.
 */
  showOverrideFilter?: boolean;
  /**
 * Show the Who filter: everyone, or one person's changes. Default: only when the entries hold changes by
 * two or more people. Pass true to always show it, or false to never show it.
 */
  showActorFilter?: boolean;
  /** Custom search: whether an entry matches the typed query. Default: the actor, record, kind, action and reason contain it, ignoring case. */
  match?: (entry: HistoryEntry, query: string) => boolean;
  /** dayjs format for the When column. Default: the language's ("D MMM YYYY HH:mm" in English). */
  dateFormat?: string;
  /**
 * Which columns show, in this order, each a key or a column with its own title, width or cell renderer.
 * Default: historyColumns(entries): When, Who, Grant when an entry has one, Type when the entries cover more
 * than one kind, Record, Change, Reason, Before, After.
 */
  columns?: readonly (HistoryColumnKey | HistoryColumn)[];
  /**
 * Labels and value formats for Before and After, keyed by field name, such as
 * { usual_vehicle_id: { label: "Usual vehicle", format: (id) => plateOf(id) } }. The labels are the
 * app's own; a field not listed keeps the label and text its change carries.
 */
  fields?: HistoryFields;
  /**
 * The address of an entry's own record, such as "/manager/management?section=history&open=42". The row's
 * link then points there, so Control-click, Command-click and a middle click open it in a new tab.
 * Without onOpen, a click follows the link and Quark's drawer does not open. Default: the link is "#".
 */
  rowHref?: (entry: HistoryEntry) => string;
  /**
 * Opens an entry in place of Quark's drawer. A plain click or Enter on the row's link calls it, and the
 * link is not followed. With rowHref, a click with Control, Command, Shift or Alt held, or a middle click,
 * is left to the browser, so it opens the address in a new tab. Default: Quark's drawer opens.
 */
  onOpen?: (entry: HistoryEntry, event: MouseEvent<HTMLAnchorElement>) => void;
};

/** A click the browser opens elsewhere: in a new tab or window, or as a download. */
function elsewhere(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
}

export function HistoryList({
  entries,
  kinds,
  title,
  loading,
  initialFilter,
  onFilterChange,
  showOverrideFilter,
  showActorFilter,
  match,
  dateFormat,
  columns,
  fields,
  rowHref,
  onOpen,
}: HistoryListProps) {
  const words = useQuarkMessages().history;
  const heading = title ?? words.title;
  const format = dateFormat ?? words.dateFormat;
  const [kind, setKind] = useState(initialFilter?.recordKind ?? "");
  const [search, setSearch] = useState(initialFilter?.search ?? "");
  const [overridesOnly, setOverridesOnly] = useState(initialFilter?.overridesOnly ?? false);
  const [actor, setActor] = useState(initialFilter?.actor ?? "");
  // The entry shown in the drawer, and whether the drawer is open: the entry stays while the drawer slides shut.
  const [opened, setOpened] = useState<HistoryEntry | null>(null);
  const [open, setOpen] = useState(false);
  // The name of each person seen, so a chosen person who is not in the current entries still reads by name.
  const names = useRef(new Map<string, string>());
  const phone = usePhoneWidth();

  const filter: HistoryFilter = { recordKind: kind || undefined, search, overridesOnly, actor: actor || undefined };
  const rows = useMemo(() => {
    if (!match || !search.trim()) return filterHistory(entries, filter);
    return filterHistory(entries, { ...filter, search: undefined }).filter((entry) => match(entry, search));
  }, [entries, kind, search, overridesOnly, actor, match]);
  const overrideFilter = showOverrideFilter ?? entries.some((entry) => entry.override);
  const actorOptions = useMemo(() => {
    const options = uniqueActors(entries);
    for (const option of options) names.current.set(option.value, option.label);
    // A chosen person with no change in the current entries stays choosable, by name, never by key.
    if (actor && !options.some((option) => option.value === actor)) options.push({ value: actor, label: names.current.get(actor) ?? actorKeyLabel(actor) });
    return options;
  }, [entries, actor]);
  // A chosen person keeps the filter on screen, so it can be cleared.
  const actorFilter = showActorFilter ?? (actorOptions.length > 1 || actor !== "");

  const kindOptions = kinds ?? uniqueKinds(entries);

  // Quark's own drawer opens a row only when the app gives neither its own address nor its own opener.
  const drawer = !rowHref && !onOpen;
  const specs = (columns ?? historyColumns(entries)).map((c) => (typeof c === "string" ? { key: c } : c));
  const tableWidth = specs.reduce((sum, c) => sum + (c.width ?? COLUMN_DEFAULTS[c.key].minWidth), 0);
  const tableColumns: TableColumnsType<HistoryEntry> = specs.map((c, index) => {
    const fallback = COLUMN_DEFAULTS[c.key];
    const draw = c.render ?? ((entry: HistoryEntry) => defaultCell(c.key, entry, format, words, fields));
    return {
      key: c.key,
      title: c.title ?? words.columns[c.key],
      width: c.width ?? fallback.width,
      // One line per cell: the cell never wraps, and text that does not fit ends in an ellipsis.
// The row opens the whole entry.
      ellipsis: { showTitle: false },
      // The first cell is the row's link: the whole row opens the entry, and the row itself has no handler.
// With rowHref and no onOpen it is a plain link to the record; otherwise a plain click opens the entry in place.
      render: (_: unknown, entry: HistoryEntry) =>
        index === 0 ? (
          <RowLink
            href={rowHref?.(entry) ?? "#"}
            aria-haspopup={drawer ? "dialog" : undefined}
            onClick={(event) => {
              if (rowHref && (!onOpen || elsewhere(event))) return;
              event.preventDefault();
              if (onOpen) {
                onOpen(entry, event);
                return;
              }
              setOpened(entry);
              setOpen(true);
            }}
          >
            {draw(entry)}
          </RowLink>
        ) : (
          draw(entry)
        ),
    };
  });

  return (
    <section className="qr-history-list" aria-label={heading}>
      <Flex justify="space-between" align="center" gap={12} wrap style={{ marginBottom: 12 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          {heading}
        </Typography.Title>
        <Flex gap={8} wrap>
          <Select
            value={kind}
            onChange={(value) => {
              setKind(value);
              onFilterChange?.({ ...filter, recordKind: value || undefined });
            }}
            style={{ width: 180 }}
            aria-label={words.kindFilter}
            options={[{ value: "", label: words.everything }, ...kindOptions]}
          />
          {actorFilter ? (
            <Select
              value={actor}
              onChange={(value) => {
                setActor(value);
                onFilterChange?.({ ...filter, actor: value || undefined });
              }}
              style={{ width: 180 }}
              aria-label={words.actorFilter}
              options={[{ value: "", label: words.everyone }, ...actorOptions]}
            />
          ) : null}
          {overrideFilter ? (
          <Select
            value={overridesOnly ? "overrides" : "all"}
            onChange={(value) => {
              const next = value === "overrides";
              setOverridesOnly(next);
              onFilterChange?.({ ...filter, overridesOnly: next });
            }}
            style={{ width: 160 }}
            aria-label={words.overrideFilter}
            options={[
              { value: "all", label: words.allChanges },
              { value: "overrides", label: words.overridesOnly },
            ]}
          />
          ) : null}
          <Input
            allowClear
            placeholder={words.searchPlaceholder}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              onFilterChange?.({ ...filter, search: e.target.value });
            }}
            style={{ width: 260 }}
            aria-label={words.searchLabel}
          />
        </Flex>
      </Flex>
      <Table<HistoryEntry>
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={rows}
        pagination={rows.length > 50 ? { pageSize: 50 } : false}
        locale={{ emptyText: words.empty }}
        scroll={{ x: tableWidth }}
        rowClassName={clickableRow}
        columns={tableColumns}
      />
      {drawer ? (
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        afterOpenChange={(visible) => {
          if (!visible) setOpened(null);
        }}
        title={opened?.recordLabel}
        styles={{ title: { overflowWrap: "anywhere" } }}
        size={phone ? "100%" : undefined}
      >
        {opened ? <HistoryEntryDetail entry={opened} dateFormat={format} words={words} fields={fields} /> : null}
      </Drawer>
      ) : null}
    </section>
  );
}

/** One entry in full, nothing cut off: when, who, the record, the change, the reason, and every field before and after. */
function HistoryEntryDetail({ entry, dateFormat, words, fields }: { entry: HistoryEntry; dateFormat: string; words: HistoryMessages; fields?: HistoryFields }) {
  const grant = actorGrant(entry);
  const wrap = { overflowWrap: "anywhere" as const };
  return (
    <Flex vertical gap="var(--q-space-4)">
      <Descriptions column={1} size="small">
        <Descriptions.Item label={words.columns.when}>{dayjs(entry.at).format(dateFormat)}</Descriptions.Item>
        <Descriptions.Item label={words.columns.who}>
          <span style={wrap}>{actorName(entry.actor)}</span>
        </Descriptions.Item>
        {grant ? (
          <Descriptions.Item label={words.columns.grant}>
            <span style={wrap}>{grant}</span>
          </Descriptions.Item>
        ) : null}
        <Descriptions.Item label={words.columns.kind}>
          <span style={wrap}>{historyKindLabel(entry)}</span>
        </Descriptions.Item>
        <Descriptions.Item label={words.columns.record}>
          <span style={wrap}>{entry.recordLabel}</span>
        </Descriptions.Item>
        <Descriptions.Item label={words.columns.change}>
          <span style={wrap}>
            {entry.override ? <Tag color="warning">{words.override}</Tag> : null}
            {entry.actionLabel ?? entry.action}
          </span>
        </Descriptions.Item>
        <Descriptions.Item label={words.columns.reason}>
          <span style={wrap}>{entry.reason ?? "—"}</span>
        </Descriptions.Item>
      </Descriptions>
      <Flex vertical gap="var(--q-space-2)">
        <Typography.Text strong>{words.changes}</Typography.Text>
        {entry.changes.map((change) => (
          <Flex vertical key={change.field} style={wrap}>
            <Typography.Text strong>{fields?.[change.field]?.label ?? change.label}</Typography.Text>
            <Typography.Text>{`${words.columns.before}: ${fieldValue(entry, change, "before", fields)}`}</Typography.Text>
            <Typography.Text>{`${words.columns.after}: ${fieldValue(entry, change, "after", fields)}`}</Typography.Text>
          </Flex>
        ))}
      </Flex>
    </Flex>
  );
}

/** A person's key as a label when no name is known: "#2" for an account id, the name itself for a name key. */
function actorKeyLabel(key: string): string {
  return key.startsWith("id:") ? `#${key.slice(3)}` : key.replace(/^name:/, "");
}

/**
 * The distinct people in the entries, by actor key, sorted by name. Two people with the same name are told apart by
 * their account id, as "Sam Li · #42".
 */
function uniqueActors(entries: readonly HistoryEntry[]) {
  const seen = new Map<string, { name: string; accountId?: string | number | null }>();
  for (const entry of entries) {
    const key = historyActorKey(entry.actor);
    if (!seen.has(key)) seen.set(key, { name: actorName(entry.actor), accountId: typeof entry.actor === "object" ? entry.actor.accountId : null });
  }
  const names = new Map<string, number>();
  for (const { name } of seen.values()) names.set(name, (names.get(name) ?? 0) + 1);
  return [...seen.entries()]
    .map(([value, { name, accountId }]) => ({ value, label: names.get(name)! > 1 && accountId != null ? `${name} · #${accountId}` : name }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

function uniqueKinds(entries: readonly HistoryEntry[]) {
  const seen = new Map<string, string>();
  for (const entry of entries) {
    if (!seen.has(entry.recordKind)) seen.set(entry.recordKind, entry.recordKindLabel ?? entry.recordKind);
  }
  return [...seen.entries()].map(([value, label]) => ({ value, label }));
}

function defaultCell(key: HistoryColumnKey, entry: HistoryEntry, dateFormat: string, words: HistoryMessages, fields?: HistoryFields): ReactNode {
  switch (key) {
    case "when":
      return dayjs(entry.at).format(dateFormat);
    case "who":
      return actorName(entry.actor);
    case "grant":
      return actorGrant(entry) ?? "—";
    case "kind":
      return historyKindLabel(entry);
    case "record":
      return entry.recordLabel;
    case "change":
      // The tag comes first, so a narrow column's ellipsis cuts the label, never the tag.
      return (
        <>
          {entry.override ? <Tag color="warning">{words.override}</Tag> : null}
          {historyChangeLabel(entry)}
        </>
      );
    case "reason":
      return entry.reason ?? "—";
    case "before":
      return historyBefore(entry, fields);
    case "after":
      return historyAfter(entry, fields);
  }
}

/** The Change column's text: what was done to the record, as "Changed". Until v0.1.50 it began with the kind ("Person · Changed"), which is now the Type column. */
export function historyChangeLabel(entry: HistoryEntry): string {
  return entry.actionLabel ?? entry.action;
}

/** The Type column's text: the kind of record, as "Person". */
export function historyKindLabel(entry: HistoryEntry): string {
  return entry.recordKindLabel ?? entry.recordKind;
}

/** The change's own text for one value: its beforeText or afterText, else the raw value, else "—". */
function ownText(change: HistoryFieldChange, which: "before" | "after"): string {
  return (which === "before" ? (change.beforeText ?? change.before) : (change.afterText ?? change.after)) ?? "—";
}

/** One field's value on one side: the app's format for a present value when it has one, else the change's own text. */
function fieldValue(entry: HistoryEntry, change: HistoryFieldChange, which: "before" | "after", fields?: HistoryFields): string {
  const raw = which === "before" ? change.before : change.after;
  const format = fields?.[change.field]?.format;
  return raw != null && format ? format(raw, entry) : ownText(change, which);
}

/** One side of a change, every field as "Label: value", joined with " · ". */
function sideText(entry: HistoryEntry, which: "before" | "after", fields?: HistoryFields): string {
  if (entry.changes.every((change) => (which === "before" ? change.before : change.after) == null)) return "—";
  return entry.changes.map((change) => `${fields?.[change.field]?.label ?? change.label}: ${fieldValue(entry, change, which, fields)}`).join(" · ");
}

/**
 * The Before column's text: each changed field with its old value, as "Name: Sam Li · Site: North yard".
 * A field with no old value reads "—"; when no field had one (the record was added), the cell is "—".
 * With fields, a listed field takes its label and its format.
 */
export function historyBefore(entry: HistoryEntry, fields?: HistoryFields): string {
  return sideText(entry, "before", fields);
}

/**
 * The After column's text: each changed field with its new value, as "Name: Sam Lee · Site: North depot",
 * in the same order as the Before column. A field with no new value reads "—"; when no field has one (the
 * record was removed), the cell is "—". The reason is its own column. Fields as for historyBefore.
 */
export function historyAfter(entry: HistoryEntry, fields?: HistoryFields): string {
  return sideText(entry, "after", fields);
}

export type OneLineTextProps = {
  /** The full text. It is drawn on one line, cut off with an ellipsis when it does not fit. */
  text: string;
};

/**
 * Text kept to one line, cut off with an ellipsis. When it is cut off, its full text shows in a tooltip:
 * on hover with a mouse, on keyboard focus, and on tap on a phone (tap again, tap elsewhere or press
 * Escape to close).
 * It is a button, so it is reached by keyboard, and its accessible name is the full text, so a screen
 * reader reads all of it whatever is cut off on screen.
 */
export function OneLineText({ text }: OneLineTextProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const pointer = useRef<string | null>(null);
  // The tooltip opens only when the ellipsis has cut the text off.
  const cut = () => !!ref.current && ref.current.scrollWidth > ref.current.clientWidth;
  const show = () => setOpen(cut());

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <Tooltip title={text} open={open} trigger={[]} placement="topLeft">
      <button
        ref={ref}
        type="button"
        onPointerEnter={(e) => e.pointerType === "mouse" && show()}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        onPointerDown={(e) => {
          pointer.current = e.pointerType;
        }}
        onFocus={() => {
          // Keyboard focus shows it; a tap's focus does not, because the tap's click toggles it.
          if (pointer.current === null) show();
        }}
        onBlur={() => {
          pointer.current = null;
          setOpen(false);
        }}
        onClick={() => {
          // A mouse has already shown it on hover; a tap, Enter or Space toggles it.
          if (pointer.current === "mouse") show();
          else setOpen((was) => !was && cut());
          pointer.current = null;
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        style={{
          display: "block",
          width: "100%",
          minHeight: 24,
          padding: 0,
          margin: 0,
          border: 0,
          background: "none",
          font: "inherit",
          color: "inherit",
          textAlign: "start",
          cursor: "default",
          overflow: "hidden",
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
        }}
      >
        {text}
      </button>
    </Tooltip>
  );
}
