"use client";

import { DeleteOutlined } from "@ant-design/icons";
import { App, Button, Flex, Form, Tooltip } from "antd";
import type { FormListFieldData, FormListOperation } from "antd";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ForwardedRef, type KeyboardEvent, type ReactElement, type ReactNode, type Ref } from "react";
import { ActionLink } from "./action-link.js";
import { useQuarkMessages } from "./language.js";
import { useComponentStyles } from "./styles.js";

/** A name in an Ant Form, as Form.List takes it. */
type NamePath = Parameters<typeof Form.List>[0]["name"];

/** One row as Ant's Form.List gives it: `name` is the row's index, to prefix each field's own name. */
export type RepeatableRowField = FormListFieldData;

/** What a RepeatableRows outside a Form gives its parent through `ref`. */
export type RepeatableRowsHandle<Row> = {
  /** Checks every row's rules, showing each error on its own row. Resolves with the filled rows; rejects while any row has an error. */
  validate: () => Promise<Row[]>;
};

export type RepeatableRowsProps<Row> = {
  /**
 * Inside an Ant Form: the list's name in the form, as Form.List takes it. The form's own value is the array of rows,
 * empty rows included; call `filledRows` on it when saving. Leave it out to use `value` and `onChange` instead.
 */
  name?: NamePath;
  /** Outside a Form: the rows, as an array. An empty or missing array shows one empty row. */
  value?: Row[];
  /** Outside a Form: called with every row, empty ones included, after each change. */
  onChange?: (rows: Row[]) => void;
  /** One empty row: "" for a row of one field, an object of empty fields for a row of several. */
  emptyRow: Row;
  /**
 * One row's fields: Form.Items named under the row, such as `<Form.Item name={[field.name, "email"]}>`, or
 * `name={field.name}` for a row of one value. Give each input an accessible name with the row's position. A row of
 * several fields gives each Form.Item its label; only the first row shows them, as column heads.
 */
  renderRow: (field: RepeatableRowField, index: number) => ReactNode;
  /** The most rows. At the most, Add another is disabled. Default: no limit. */
  max?: number;
  /** One row's noun, singular and lower case, for each remove button's name: "Remove recipient 2". Default "row". */
  itemName?: string;
  /** The words for a removed row in the Undo offer. Default: a text row's own text, or a row's first filled field. */
  describeRow?: (row: Row) => string;
  /** The visible add action's words. Default: the language's (messages.repeatableRows.addAnother). */
  addLabel?: string;
  className?: string;
};

const blank = (v: unknown) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

/** True when a row holds nothing: an empty or blank text, or an object whose every field is empty or blank. */
export function isEmptyRow(row: unknown): boolean {
  if (row && typeof row === "object" && !Array.isArray(row)) return Object.values(row as Record<string, unknown>).every(blank);
  return blank(row);
}

/** The rows to save: every row that holds something, each exactly as typed. Empty rows are dropped. */
export function filledRows<Row>(rows: readonly Row[] | undefined | null): Row[] {
  return (rows ?? []).filter((row) => !isEmptyRow(row));
}

function defaultDescribe(row: unknown): string {
  if (typeof row === "string") return row;
  if (row && typeof row === "object") {
    const first = Object.values(row as Record<string, unknown>).find((v) => !blank(v));
    return first === undefined ? "" : String(first);
  }
  return row === undefined || row === null ? "" : String(row);
}

const composing = (e: KeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229;

/**
 * Enter in a row's single-line field never submits the form around it. A textarea keeps its new line, and a
 * Select or other control that handled the key itself has already done so before it reaches here.
 */
function holdEnter(e: KeyboardEvent<HTMLDivElement>) {
  if (e.key !== "Enter" || composing(e)) return;
  if (e.target instanceof HTMLInputElement) e.preventDefault();
}

const CONTROLLED = "rows";

/**
 * A field that holds a list, as a column of rows: each row one ordinary field, or a few fields where a job needs
 * several. "Add another" under the last row adds one empty row and moves focus into it. Each row's remove button
 * acts at once and offers Undo, which puts the row back where it was with what it held.
 * Each row's errors show on that row. Enter in a row's field does not submit the form around it. Ant's Form.List
 * holds the rows: inside an Ant Form give `name`; outside one give `value` and `onChange`, and `ref` for `validate()`.
 */
export const RepeatableRows = forwardRef(function RepeatableRows<Row>(props: RepeatableRowsProps<Row>, ref: ForwardedRef<RepeatableRowsHandle<Row>>) {
  return props.name === undefined ? <ControlledRows {...props} handle={ref} /> : <RowList {...props} name={props.name} />;
}) as <Row>(props: RepeatableRowsProps<Row> & { ref?: Ref<RepeatableRowsHandle<Row>> }) => ReactElement;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const shown = <Row,>(rows: Row[] | undefined, emptyRow: Row) => (rows && rows.length > 0 ? rows : [emptyRow]);

function ControlledRows<Row>({ value, onChange, handle, emptyRow, ...rest }: RepeatableRowsProps<Row> & { handle: ForwardedRef<RepeatableRowsHandle<Row>> }) {
  const [form] = Form.useForm<{ [CONTROLLED]: Row[] }>();
  const watched = Form.useWatch(CONTROLLED, form) as Row[] | undefined;
  // The rows as last given by the parent or sent to it, so a value the parent hands back is not applied twice.
  const known = useRef(JSON.stringify(shown(value, emptyRow)));
  const empty = useRef(emptyRow);
  empty.current = emptyRow;

  // A new value from the parent replaces the rows; the rows' own change, handed back as value, does not. Only a new
  // value runs this: an emptyRow written inline is a new object on every render and must not reset typed text.
  useEffect(() => {
    const wanted = shown(value, empty.current);
    if (JSON.stringify(wanted) === known.current) return;
    known.current = JSON.stringify(wanted);
    if (!same(wanted, form.getFieldValue(CONTROLLED))) form.setFieldValue(CONTROLLED, wanted);
  }, [value, form]);

  useEffect(() => {
    if (watched === undefined) return;
    const text = JSON.stringify(watched);
    if (text === known.current) return;
    known.current = text;
    onChange?.(watched);
  }, [watched, onChange]);

  useImperativeHandle(
    handle,
    () => ({
      validate: async () => {
        await form.validateFields();
        return filledRows(form.getFieldValue(CONTROLLED) as Row[]);
      },
    }),
    [form],
  );

  return (
    <Form form={form} component={false} layout="vertical" initialValues={{ [CONTROLLED]: shown(value, emptyRow) }}>
      <RowList {...rest} emptyRow={emptyRow} name={CONTROLLED} />
    </Form>
  );
}

/**
 * Holds the list's current rows. It sits in a Form.Item with the list's own name, beside the Form.List, so Ant resolves
 * the name exactly as it resolves the list's, also inside a parent Form.List where the name is relative to that list.
 */
function RowsValue<Row>({ holder, value }: { holder: { current: Row[] }; value?: Row[] }) {
  holder.current = Array.isArray(value) ? value : [];
  return null;
}

/**
 * One row's place in the list, kept after it is removed, so an Undo puts it back among the rows it sat between even
 * after other rows were added, removed or put back. The live entries, in order, are the rows on screen.
 */
type Slot = { id: number; live: boolean; placeholder?: boolean };
type Removed<Row> = { slot: number; row: Row; label: string; key: string };

/** How long the Undo message stays once it has neither focus nor the pointer, as ManagedList's message does. */
const OFFER_MS = 8000;

/**
 * The Undo message's content. Its Undo takes focus when it appears, so a keyboard user can press it at once; Tab or
 * Escape on it goes back to the row now in the removed row's place. While it has focus or the pointer it stays open.
 */
function UndoOffer({ text, name, undo, onUndo, onLeave, onHold }: { text: string; name: string; undo: string; onUndo: () => void; onLeave: () => void; onHold: (held: boolean) => void }) {
  const focused = useRef(false);
  return (
    <Flex align="center" gap="var(--q-space-2)" component="span" onMouseEnter={() => onHold(true)} onMouseLeave={() => onHold(false)} onFocus={() => onHold(true)} onBlur={() => onHold(false)}>
      <span>{text}</span>
      <Button
        ref={(el) => {
          if (el && !focused.current) {
            focused.current = true;
            el.focus();
          }
        }}
        type="link"
        size="small"
        aria-label={name}
        onClick={onUndo}
        onKeyDown={(e) => {
          if (e.key !== "Tab" && e.key !== "Escape") return;
          e.preventDefault();
          onLeave();
        }}
      >
        {undo}
      </Button>
    </Flex>
  );
}

function RowList<Row>({ name, emptyRow, renderRow, max, itemName, describeRow, addLabel, className }: Omit<RepeatableRowsProps<Row>, "name" | "value" | "onChange"> & { name: NamePath }) {
  useComponentStyles();
  const words = useQuarkMessages().repeatableRows;
  const { message } = App.useApp();
  const listRef = useRef<HTMLDivElement>(null);
  const rows = useRef<Row[]>([]);
  const slots = useRef<Slot[]>([]);
  const nextId = useRef(0);
  const mounted = useRef(true);
  const [announcement, setAnnouncement] = useState("");
  const [focusRow, setFocusRow] = useState<number | null>(null);
  const listOps = useRef<{ ops: FormListOperation; count: number } | null>(null);
  const noun = itemName ?? "row";

  // A list with no rows, such as a Form's list with no initial value, shows one empty row, as `value` does.
  useEffect(() => {
    const list = listOps.current;
    if (list && list.count === 0) list.ops.add(emptyRow);
  });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (focusRow === null) return;
    const row = listRef.current?.querySelector(`[data-row="${focusRow}"]`);
    const field = row?.querySelector<HTMLElement>("input:not([type=hidden]), textarea, [contenteditable=true]");
    field?.focus();
    setFocusRow(null);
  });

  const slot = (fields: Partial<Slot> = {}): Slot => ({ id: nextId.current++, live: true, ...fields });
  /** The slots, made to match the rows on screen when something other than this control changed their count. */
  const synced = (count: number) => {
    if (slots.current.filter((s) => s.live).length !== count) slots.current = Array.from({ length: count }, () => slot());
    return slots.current;
  };
  const liveIndex = (list: Slot[], id: number) => list.filter((s) => s.live).findIndex((s) => s.id === id);

  const add = (ops: FormListOperation, count: number) => {
    synced(count).push(slot());
    ops.add(emptyRow);
    setFocusRow(count);
  };

  const remove = (index: number, ops: FormListOperation) => {
    const now = rows.current;
    const list = synced(now.length);
    const gone = list.filter((s) => s.live)[index]!;
    const row = now[index] as Row;
    ops.remove(index);
    gone.live = false;
    gone.placeholder = false;
    const left = now.length - 1;
    if (left === 0) {
      list.push(slot({ placeholder: true }));
      ops.add(emptyRow);
    }
    const place = left === 0 ? 0 : Math.min(index, left - 1);
    if (isEmptyRow(row)) {
      slots.current = list.filter((s) => s !== gone);
      setFocusRow(place);
      return;
    }
    const label = (describeRow ?? defaultDescribe)(row);
    const item: Removed<Row> = { slot: gone.id, row, label, key: `quark-rows-${gone.id}` };
    setAnnouncement(words.removed(label));
    // The message closes OFFER_MS after it last had focus or the pointer. If focus was left nowhere, it returns to the row.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const close = () => {
      message.destroy(item.key);
      if (mounted.current && (document.activeElement === document.body || document.activeElement === null)) setFocusRow(place);
    };
    const hold = (held: boolean) => {
      clearTimeout(timer);
      if (!held) timer = setTimeout(close, OFFER_MS);
    };
    message.success({
      key: item.key,
      duration: 0,
      content: (
        <UndoOffer
          text={words.removed(label)}
          name={words.undoRemoving(label)}
          undo={words.undo}
          onUndo={() => {
            clearTimeout(timer);
            undo(item, ops);
          }}
          onLeave={() => {
            if (mounted.current) setFocusRow(place);
          }}
          onHold={hold}
        />
      ),
    });
    timer = setTimeout(close, OFFER_MS);
  };

  const undo = (item: Removed<Row>, ops: FormListOperation) => {
    message.destroy(item.key);
    // The control has gone: its rows are no longer on screen, so nothing is written.
    if (!mounted.current) return;
    let now = [...rows.current];
    const list = synced(now.length);
    const drop = (s: Slot) => {
      const at = liveIndex(list, s.id);
      ops.remove(at);
      now.splice(at, 1);
      list.splice(list.indexOf(s), 1);
    };
    // The empty row that removing the only row left behind goes, if it is still there and still empty.
    const placeholder = list.find((s) => s.live && s.placeholder);
    if (placeholder && isEmptyRow(now[liveIndex(list, placeholder.id)])) drop(placeholder);
    if (max !== undefined && now.length >= max) {
      // At the most rows, an empty row makes room; with none, the row stays removed and the person is told why.
      const emptyAt = now.findIndex((r) => isEmptyRow(r));
      if (emptyAt < 0) {
        message.warning(words.full(max));
        return;
      }
      drop(list.filter((s) => s.live)[emptyAt]!);
    }
    let target = list.find((s) => s.id === item.slot);
    if (!target) {
      target = slot({ live: false });
      list.push(target);
    }
    const at = list.slice(0, list.indexOf(target)).filter((s) => s.live).length;
    ops.add(item.row, at);
    target.live = true;
    now = [...now.slice(0, at), item.row, ...now.slice(at)];
    rows.current = now;
    setAnnouncement("");
    setFocusRow(at);
  };

  return (
    <>
      <Form.Item name={name} noStyle>
        <RowsValue holder={rows} />
      </Form.Item>
      <Form.List name={name}>
        {(fields, ops) => {
          listOps.current = { ops, count: fields.length };
          const full = max !== undefined && fields.length >= max;
          return (
            <div className={["qr-rows", className].filter(Boolean).join(" ")} onKeyDown={holdEnter}>
              <div className="qr-rows__list" ref={listRef}>
                {fields.map((field, index) => (
                  <div className="qr-rows__row" key={field.key} data-row={index}>
                    <div className="qr-rows__fields">{renderRow(field, index)}</div>
                    <Tooltip title={words.remove}>
                      <Button className="qr-rows__remove" danger type="text" icon={<DeleteOutlined />} aria-label={words.removeRow(noun, index + 1)} onClick={() => remove(index, ops)} />
                    </Tooltip>
                  </div>
                ))}
              </div>
              <ActionLink inline disabled={full} onClick={() => add(ops, fields.length)}>
                {addLabel ?? words.addAnother}
              </ActionLink>
              <div className="qr-rows__status" role="status" aria-live="polite">
                {announcement}
              </div>
            </div>
          );
        }}
      </Form.List>
    </>
  );
}
