"use client";

import { CalendarOutlined, CloseOutlined, DownOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Drawer, Dropdown, Flex, Form, Input, Popover, Radio, Select } from "antd";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuarkMessages } from "./language.js";
import { usePhoneWidth } from "./media.js";
import { enMessages, type DatePresetKey, type QuarkMessages } from "./messages.js";
import { useComponentStyles } from "./styles.js";

/** One date preset: its key, which the app turns into dates, and its words. */
export type DatePresetOption = { value: string; label: string };

/**
 * The default presets of a date-range filter, looking back. "Custom" always follows a filter's presets. TableBar
 * shows these presets (and FORWARD_DATE_PRESETS) in the language's words (messages.tableBar.presets); the labels
 * here are the English ones.
 */
export const DATE_PRESETS: readonly DatePresetOption[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last-7-days", label: "Last 7 days" },
  { value: "this-month", label: "This month" },
  { value: "last-month", label: "Last month" },
];

/** Presets looking forward, for a filter on dates to come (deliveries due, bookings): pass as `presets`. */
export const FORWARD_DATE_PRESETS: readonly DatePresetOption[] = [
  { value: "tomorrow", label: "Tomorrow" },
  { value: "next-7-days", label: "Next 7 days" },
  { value: "this-month", label: "This month" },
];

/** The preset that opens From and To. */
const CUSTOM: DatePresetOption = { value: "custom", label: "Custom" };

/** Quark's own presets, which take the language's words; an app's own presets keep their labels. */
const BUILT_IN = new Set<DatePresetOption>([...DATE_PRESETS, ...FORWARD_DATE_PRESETS]);

/** A preset's key: one of the filter's presets, or "custom". */
export type DatePreset = string;

/** A date-range filter's value: a preset, or "custom" with ISO dates (YYYY-MM-DD). The app turns a preset into dates. */
export type DateRangeValue = { preset: DatePreset; from?: string; to?: string };

/** One filter's value: a string (select, text), a list of strings (multi-select) or a date range. */
export type TableBarValue = string | string[] | DateRangeValue;

/** Every filter's current value, by filter id. A missing or empty value is a filter that is not set. */
export type TableBarValues = Record<string, TableBarValue | undefined>;

export type TableBarFilter = {
  /** The key of this filter's value in `values`. */
  id: string;
  /** The filter's name, as the chip shows it before its value: "Customer". */
  label: string;
  /**
   * `toggle` is on or off, such as "Waiting on you (20)": one chip, always on the line, that a press turns on and off.
   * Its value is "on" while it is on.
   */
  kind: "select" | "multi-select" | "date-range" | "text" | "toggle";
  /** The choices of a select or multi-select. */
  options?: { value: string; label: string }[];
  /** How many records a toggle leaves, shown after its label. At 0 it cannot be turned on. */
  count?: number;
  /** One of the one or two filters most people use: always on the filter line, a date range first. */
  promoted?: boolean;
  /** A date range's presets, in order; "Custom" follows them. Default DATE_PRESETS; FORWARD_DATE_PRESETS looks ahead. */
  presets?: readonly DatePresetOption[];
};

type TableBarMessages = QuarkMessages["tableBar"];

const presetsOf = (filter: TableBarFilter, words: TableBarMessages): readonly DatePresetOption[] =>
  [...(filter.presets ?? DATE_PRESETS), CUSTOM].map((p) =>
    p === CUSTOM ? { ...p, label: words.custom } : BUILT_IN.has(p) ? { ...p, label: words.presets[p.value as DatePresetKey] } : p,
  );

export type TableBarProps = {
  filters: TableBarFilter[];
  values: TableBarValues;
  /** Called with every filter's value after a change. Clear calls it with `{}`. */
  onChange: (values: TableBarValues) => void;
  search: string;
  onSearchChange: (search: string) => void;
  /** The search field's placeholder. Default: the language's "Search". */
  searchPlaceholder?: string;
  /** The count of what the table shows: "113 jobs". */
  count: ReactNode;
  /** The totals after the count: "1,511,703 kg". */
  summary?: ReactNode;
};

/** Whether a value sets its filter. */
export function isFilterSet(value: TableBarValue | undefined): boolean {
  if (value === undefined) return false;
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  return value.preset !== "custom" || !!value.from || !!value.to;
}

/**
 * A set filter's value in words: an option's label, labels joined, a preset's words or the custom dates. `words` is the
 * language's tableBar group (useQuarkMessages().tableBar); default: English.
 */
export function filterValueText(filter: TableBarFilter, value: TableBarValue | undefined, wordsArg?: TableBarMessages | number): string {
  // Only an object is the words; `.map` passes an index there.
  const words = wordsArg && typeof wordsArg === "object" ? wordsArg : enMessages.tableBar;
  if (!isFilterSet(value)) return "";
  const optionLabel = (v: string) => filter.options?.find((o) => o.value === v)?.label ?? v;
  if (filter.kind === "toggle") return filter.label;
  if (typeof value === "string") return filter.kind === "text" ? value : optionLabel(value);
  if (Array.isArray(value)) return value.map(optionLabel).join(", ");
  const range = value as DateRangeValue;
  if (range.preset !== "custom") return presetsOf(filter, words).find((p) => p.value === range.preset)?.label ?? range.preset;
  if (range.from && range.to) return `${range.from} – ${range.to}`;
  return range.from ? words.fromDate(range.from) : words.untilDate(range.to ?? "");
}

const without = (values: TableBarValues, id: string): TableBarValues => {
  const next = { ...values };
  delete next[id];
  return next;
};

const withValue = (values: TableBarValues, id: string, value: TableBarValue | undefined): TableBarValues => (isFilterSet(value) ? { ...values, [id]: value } : without(values, id));

/**
 * The date presets and, for Custom, From and To. Custom with no date yet is held here, not in the values,
 * since a range without a date sets nothing.
 */
function DateRangeEditor({ filter, value, onChange, onDone, inPanel }: { filter: TableBarFilter; value: TableBarValue | undefined; onChange: (v: TableBarValue | undefined) => void; onDone?: () => void; inPanel?: boolean }) {
  const words = useQuarkMessages().tableBar;
  const range = value && typeof value === "object" && !Array.isArray(value) ? value : undefined;
  const [custom, setCustom] = useState(range?.preset === "custom");
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // In a chip's popover, focus moves into the choices, as it does for the other kinds.
    if (inPanel) return;
    const timer = setTimeout(() => (group.current?.querySelector<HTMLInputElement>("input:checked") ?? group.current?.querySelector<HTMLInputElement>("input"))?.focus());
    return () => clearTimeout(timer);
  }, [inPanel]);
  const dates = range?.preset === "custom" ? range : { preset: "custom" as const };
  return (
    <Flex vertical gap="var(--q-space-3)">
      <div ref={group}>
        <Radio.Group
          id={`qr-table-bar-${filter.id}`}
          aria-label={filter.label}
          value={custom ? "custom" : range?.preset}
          onChange={(e) => {
            const preset = e.target.value as DatePreset;
            setCustom(preset === "custom");
            if (preset === "custom") onChange(range?.preset === "custom" ? range : undefined);
            else {
              onChange({ preset });
              onDone?.();
            }
          }}
          style={{ display: "flex", flexDirection: "column", gap: "var(--q-space-2)" }}
          options={presetsOf(filter, words).map((p) => ({ value: p.value, label: p.label }))}
        />
      </div>
      {custom ? (
        <Flex gap="var(--q-space-2)" wrap>
          {(["from", "to"] as const).map((end) => (
            <Flex key={end} component="label" vertical gap="var(--q-space-1)">
              <span>{end === "from" ? words.from : words.to}</span>
              <Input type="date" value={dates[end] ?? ""} {...(end === "from" ? { max: dates.to } : { min: dates.from })} onChange={(e) => onChange({ ...dates, [end]: e.target.value || undefined })} />
            </Flex>
          ))}
        </Flex>
      ) : null}
    </Flex>
  );
}

/** The control that sets one filter: in a chip's popover on a wide screen, in the Filters panel on a phone. */
function FilterEditor({ filter, value, onChange, onDone, inPanel }: { filter: TableBarFilter; value: TableBarValue | undefined; onChange: (v: TableBarValue | undefined) => void; onDone?: () => void; inPanel?: boolean }) {
  const id = `qr-table-bar-${filter.id}`;
  const container = (node: HTMLElement) => node.parentElement ?? document.body;
  switch (filter.kind) {
    case "select":
      return (
        <Select
          id={id}
          aria-label={filter.label}
          showSearch={{ optionFilterProp: "label" }}
          allowClear
          autoFocus={!inPanel}
          defaultOpen={!inPanel}
          placeholder={filter.label}
          options={filter.options}
          value={typeof value === "string" ? value : undefined}
          onChange={(v: string | undefined) => {
            onChange(v);
            onDone?.();
          }}
          getPopupContainer={inPanel ? undefined : container}
          style={{ width: inPanel ? "100%" : "calc(var(--q-space-6) * 8)" }}
        />
      );
    case "multi-select":
      return (
        <Select
          id={id}
          aria-label={filter.label}
          mode="multiple"
          showSearch={{ optionFilterProp: "label" }}
          allowClear
          autoFocus={!inPanel}
          placeholder={filter.label}
          options={filter.options}
          value={Array.isArray(value) ? value : []}
          onChange={(v: string[]) => onChange(v)}
          getPopupContainer={inPanel ? undefined : container}
          style={{ width: inPanel ? "100%" : "calc(var(--q-space-6) * 8)" }}
        />
      );
    case "text":
      return (
        <Input
          id={id}
          aria-label={filter.label}
          allowClear
          autoFocus={!inPanel}
          placeholder={filter.label}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          onPressEnter={() => onDone?.()}
          style={{ width: inPanel ? "100%" : "calc(var(--q-space-6) * 8)" }}
        />
      );
    case "date-range":
      return <DateRangeEditor filter={filter} value={value} onChange={onChange} onDone={onDone} inPanel={inPanel} />;
    // A toggle is its own chip on the line.
    case "toggle":
      return null;
  }
}

/**
 * Keeps track of whether a sideways-scrolling row has more past its right edge, for the fade.
 * Returns the ref for the row and whether more is past the edge.
 */
export function useMorePastEdge(deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { ref, more };
}

/**
 * What sits above a table, under the page's PageHeader: one filter line (search, the date range and the one or two common filters as chips, "Filter"
 * to add another as a chip, Clear), and the count and totals directly above the table. Every set filter
 * shows as a chip with its value; a toggle is a chip that is always there. Under 600px: search and "Filters (n)", which opens a panel with Apply;
 * the set filters scroll sideways as chips under it, each capped with "…", a fade at the right edge when
 * more are past it, and a tap on a chip shows its full value.
 *
 * Controlled: the app holds the values and the search, and fetches nothing through this component. The app
 * renders its PageHeader (title and actions) above it, in a q-page or another parent whose gap spaces them.
 */
export function TableBar({ filters: allFilters, values, onChange, search, onSearchChange, searchPlaceholder, count, summary }: TableBarProps) {
  useComponentStyles();
  const words = useQuarkMessages().tableBar;
  const searchWords = searchPlaceholder ?? words.search;
  const phone = usePhoneWidth();
  const [openId, setOpenId] = useState<string | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const [panel, setPanel] = useState<TableBarValues | null>(null);
  const latest = useRef(values);
  latest.current = values;

  const toggles = allFilters.filter((f) => f.kind === "toggle");
  const filters = allFilters.filter((f) => f.kind !== "toggle");
  const active = filters.filter((f) => isFilterSet(values[f.id]));
  const promoted = [...filters.filter((f) => f.promoted && f.kind === "date-range"), ...filters.filter((f) => f.promoted && f.kind !== "date-range")];
  const others = filters.filter((f) => !f.promoted && (isFilterSet(values[f.id]) || added.includes(f.id)));
  const addable = filters.filter((f) => !f.promoted && !isFilterSet(values[f.id]) && !added.includes(f.id));
  const anything = active.length > 0 || toggles.some((f) => isFilterSet(values[f.id])) || search !== "" || added.length > 0;
  const chipsShown = [...promoted, ...others].filter((f) => isFilterSet(values[f.id]));
  const { ref: chipRow, more } = useMorePastEdge([phone, toggles.map((f) => `${f.label}:${f.count}`).join("|"), chipsShown.map((f) => `${f.id}:${filterValueText(f, values[f.id], words)}`).join("|")]);

  const set = (id: string, value: TableBarValue | undefined) => onChange(withValue(values, id, value));
  const clear = () => {
    setAdded([]);
    setOpenId(null);
    onChange({});
    onSearchChange("");
  };
  const line = useRef<HTMLDivElement>(null);
  const closeEditor = (open: boolean, id: string) => {
    setOpenId(open ? id : null);
    // Back to the chip, so a keyboard user keeps their place (the popover sits at the end of the page).
    if (!open) setTimeout(() => line.current?.querySelector<HTMLElement>(`[data-filter="${CSS.escape(id)}"]`)?.focus());
    if (!open) setAdded((ids) => ids.filter((x) => x !== id || isFilterSet(latest.current[x])));
  };
  const searchField = (
    <Input
      className="qr-table-bar__search"
      aria-label={searchWords}
      placeholder={searchWords}
      prefix={<SearchOutlined />}
      allowClear
      value={search}
      onChange={(e) => onSearchChange(e.target.value)}
      style={phone ? { flex: "1 1 auto", minWidth: 0 } : { width: "calc(var(--q-space-6) * 8)" }}
    />
  );

  const chipText = (f: TableBarFilter) => (isFilterSet(values[f.id]) ? words.chip(f.label, filterValueText(f, values[f.id], words)) : f.label);

  const toggleChip = (f: TableBarFilter) => {
    const on = isFilterSet(values[f.id]);
    return (
      <button key={f.id} type="button" className={on ? "qr-chip qr-chip--toggle qr-chip--set" : "qr-chip qr-chip--toggle"} aria-pressed={on} disabled={f.count === 0 && !on} onClick={() => set(f.id, on ? undefined : "on")}>
        <span className="qr-chip__text">{f.count === undefined ? f.label : words.toggle(f.label, f.count)}</span>
      </button>
    );
  };

  const deskChip = (f: TableBarFilter) => {
    const on = isFilterSet(values[f.id]);
    return (
      <span key={f.id} className={on ? "qr-chip qr-chip--set" : "qr-chip"}>
        <Popover
          trigger="click"
          placement="bottomLeft"
          open={openId === f.id}
          onOpenChange={(open) => closeEditor(open, f.id)}
          content={<FilterEditor filter={f} value={values[f.id]} onChange={(v) => set(f.id, v)} onDone={() => closeEditor(false, f.id)} />}
        >
          <button type="button" className="qr-chip__value" data-filter={f.id} aria-haspopup="dialog" aria-expanded={openId === f.id}>
            {f.kind === "date-range" ? <CalendarOutlined aria-hidden /> : null}
            <span className="qr-chip__text">{chipText(f)}</span>
            {on ? null : <DownOutlined aria-hidden />}
          </button>
        </Popover>
        {on ? (
          <button
            type="button"
            className="qr-chip__remove"
            aria-label={words.remove(f.label)}
            onClick={() => {
              setAdded((ids) => ids.filter((x) => x !== f.id));
              set(f.id, undefined);
            }}
          >
            <CloseOutlined aria-hidden />
          </button>
        ) : null}
      </span>
    );
  };

  const phoneChip = (f: TableBarFilter) => (
    <span key={f.id} className="qr-chip qr-chip--set">
      <Popover trigger="click" placement="bottomLeft" content={<div style={{ maxWidth: "calc(var(--q-space-6) * 9)", overflowWrap: "anywhere" }}>{chipText(f)}</div>}>
        <button type="button" className="qr-chip__value">
          {f.kind === "date-range" ? <CalendarOutlined aria-hidden /> : null}
          <span className="qr-chip__text">{chipText(f)}</span>
        </button>
      </Popover>
    </span>
  );

  return (
    <div className="qr-table-bar">
      {phone ? (
        <>
          <div className="qr-table-bar__line qr-table-bar__line--phone">
            {searchField}
            {filters.length ? (
              <Button aria-haspopup="dialog" onClick={() => setPanel({ ...values })}>
                {active.length ? words.filtersCount(active.length) : words.filters}
              </Button>
            ) : null}
          </div>
          {toggles.length || chipsShown.length ? (
            <div ref={chipRow} className="qr-chips" data-more={more ? "" : undefined}>
              {toggles.map(toggleChip)}
              {chipsShown.map(phoneChip)}
            </div>
          ) : null}
          <Drawer
            title={words.filters}
            placement="bottom"
            size="auto"
            open={panel !== null}
            onClose={() => setPanel(null)}
            styles={{ section: { maxHeight: "85vh" } }}
            footer={
              <Flex justify="flex-end" gap="var(--q-space-2)">
                <Button onClick={() => setPanel(Object.fromEntries(toggles.map((f) => [f.id, values[f.id]])))}>{words.clear}</Button>
                <Button
                  type="primary"
                  onClick={() => {
                    onChange(panel ?? {});
                    setPanel(null);
                  }}
                >
                  {words.apply}
                </Button>
              </Flex>
            }
          >
            {panel ? (
              <Form layout="vertical" component="div">
                {[...promoted, ...filters.filter((f) => !f.promoted)].map((f) => (
                  <Form.Item key={f.id} label={f.label} htmlFor={f.kind === "date-range" ? undefined : `qr-table-bar-${f.id}`}>
                    <FilterEditor inPanel filter={f} value={panel[f.id]} onChange={(v) => setPanel((p) => withValue(p ?? {}, f.id, v))} />
                  </Form.Item>
                ))}
              </Form>
            ) : null}
          </Drawer>
        </>
      ) : (
        <div ref={line} className="qr-table-bar__line">
          {searchField}
          {toggles.map(toggleChip)}
          {[...promoted, ...others].map(deskChip)}
          {addable.length ? (
            <Dropdown
              trigger={["click"]}
              menu={{
                items: addable.map((f) => ({ key: f.id, label: f.label })),
                onClick: ({ key }) => {
                  setAdded((ids) => [...ids, key]);
                  setOpenId(key);
                },
              }}
            >
              <Button type="text">{words.filter}</Button>
            </Dropdown>
          ) : null}
          {anything ? (
            <Button type="link" onClick={clear}>
              {words.clear}
            </Button>
          ) : null}
        </div>
      )}
      <p className="qr-table-bar__count" role="status">
        <span className="qr-table-bar__number">{count}</span>
        {summary ? (
          <>
            {" "}
            <span className="qr-table-bar__total">{summary}</span>
          </>
        ) : null}
      </p>
    </div>
  );
}
