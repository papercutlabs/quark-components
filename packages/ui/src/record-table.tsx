"use client";

import { RightOutlined } from "@ant-design/icons";
import { Empty, Pagination, Spin, Table, type TableProps } from "antd";
import { useState, type AnchorHTMLAttributes, type ComponentType, type Key, type ReactNode } from "react";
import { usePhoneWidth } from "./media.js";
import { clickableRow } from "./rows.js";
import { useComponentStyles } from "./styles.js";

/** A field of a record, by its key, or the record turned into what to show. */
export type RecordField<T> = keyof T | ((record: T) => ReactNode);

export type RecordTablePhone<T> = {
  /** The record's primary field, the name people say: on the left, in bold, cut with "…" when too long. */
  primary: RecordField<T>;
  /** The record's status, on the right: a dot and a word, such as a StatusPill. */
  status?: RecordField<T>;
  /**
   * The record's own address: the row is one link to it. Leave it out for records that open nothing, or return undefined
   * for one that doesn't: its row is no link, has no chevron, shows its primary field in full and `detail` under it.
   */
  href?: (record: T) => string | undefined;
  /** The rest of a record that opens nothing, muted under its primary field. A row that opens leaves it to the record's page. */
  detail?: RecordField<T>;
  /** A router's link component (for example react-router's Link), given the same props as an `<a>`. */
  linkAs?: ComponentType<AnchorHTMLAttributes<HTMLAnchorElement> & Record<string, unknown>>;
  /** Extra props for `linkAs` per record, such as react-router's `to`. */
  linkProps?: (record: T) => Record<string, unknown>;
};

export type RecordTableProps<T> = TableProps<T> & {
  /** The phone form (under 600px): one line per record, the primary field, the status and a chevron. */
  phone: RecordTablePhone<T>;
  /** For records that sit under one another: how many levels down a record is, 0 at the top. Its first column is indented by it, always open. */
  depth?: (record: T) => number;
};

const show = <T,>(field: RecordField<T> | undefined, record: T): ReactNode => (field === undefined ? null : typeof field === "function" ? field(record) : (record[field] as ReactNode));

/** The columns with the first one (the first under a group heading, too) indented by the record's depth. */
function indented<T>(columns: TableProps<T>["columns"], depth: (record: T) => number): TableProps<T>["columns"] {
  const [first, ...rest] = columns ?? [];
  if (!first) return columns;
  if ("children" in first) return [{ ...first, children: indented(first.children, depth) ?? [] }, ...rest];
  const onCell: typeof first.onCell = (record, index) => {
    const cell = first.onCell?.(record, index);
    return { ...cell, className: ["qr-depth", cell?.className].filter(Boolean).join(" "), style: { ...cell?.style, ["--q-depth" as string]: depth(record) } };
  };
  return [{ ...first, onCell }, ...rest];
}

/**
 * A table of records. From 600px it is
 * Ant's Table, with every Table prop, and the rows of records that open (`phone.href`) clickable: their first column must
 * render a RowLink, the record's one real link, whose area covers the row. Under 600px each
 * record is one line: the primary field on the left, the status as a dot and a word on the right, and a
 * chevron; the whole row is one link that opens the record, unless the record opens nothing. The list is Quark's own markup (quark.css's
 * q-phone-list), and keeps the table's data, loading, empty text, paging and className. The switch is
 * usePhoneWidth (PHONE_QUERY), which a product can use to match it in its own code.
 */
export function RecordTable<T extends object>({ phone, depth, rowClassName, ...table }: RecordTableProps<T>) {
  useComponentStyles();
  const narrow = usePhoneWidth();
  if (!narrow) {
    const rowClass: TableProps<T>["rowClassName"] = (record, index, indent) =>
      [phone.href?.(record) !== undefined && clickableRow, typeof rowClassName === "function" ? rowClassName(record, index, indent) : rowClassName].filter(Boolean).join(" ");
    return <Table<T> {...table} columns={depth ? indented(table.columns, depth) : table.columns} rowClassName={rowClass} />;
  }
  return <PhoneList<T> phone={phone} depth={depth} table={table} />;
}

/**
 * The phone form: Quark's own list markup, the same as quark.css's q-phone-list and q-phone-row, with the
 * table's loading, empty text, paging (its onChange too) and className on the list's root.
 */
function PhoneList<T extends object>({ phone, depth, table }: { phone: RecordTablePhone<T>; depth?: (record: T) => number; table: Omit<TableProps<T>, "rowClassName"> }) {
  const { dataSource, rowKey, loading, locale, pagination, className, style } = table;
  const all = dataSource ? [...dataSource] : [];
  const paging = pagination === false ? null : { hideOnSinglePage: true, ...(pagination ?? {}) };
  // Uncontrolled unless the app passes current or pageSize, as Ant's Table pages (10 a page by default).
  const [ownPage, setOwnPage] = useState(paging?.defaultCurrent ?? 1);
  const [ownSize, setOwnSize] = useState(paging?.defaultPageSize ?? 10);
  const size = paging?.pageSize ?? ownSize;
  // Server paging, as Ant's Table reads it: a total above the records given, and no more records than a page,
  // means the app passed this page's records only, so they are shown as they are.
  const serverPaged = !!paging && paging.total !== undefined && all.length < paging.total && all.length <= size;
  const total = paging?.total ?? all.length;
  // A page past the end, after the data shrank, shows the last page, as Ant's Table does.
  const page = Math.min(paging?.current ?? ownPage, Math.max(1, Math.ceil(total / size)));
  // The Table's own pager options (showTotal, simple, size and the rest) apply here too; position is the Table's.
  const { position: _position, ...pagerProps } = paging ?? {};
  const shown = !paging || serverPaged ? all : all.slice((page - 1) * size, page * size);
  const keyOf = (record: T, index: number): Key =>
    typeof rowKey === "function" ? rowKey(record, index) : typeof rowKey === "string" ? (record[rowKey as keyof T] as Key) : ((record as { key?: Key }).key ?? index);
  const Link = phone.linkAs;
  const empty = locale?.emptyText !== undefined ? (typeof locale.emptyText === "function" ? locale.emptyText() : locale.emptyText) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />;
  const spinning = typeof loading === "object" ? loading.spinning !== false : !!loading;
  return (
    <div className={["qr-record-list", className].filter(Boolean).join(" ")} style={{ display: "flex", flexDirection: "column", gap: "var(--q-space-3)", ...style }}>
      <Spin spinning={spinning}>
        {shown.length ? (
          <ul className="qr-phone-list">
            {shown.map((record, i) => {
              const key = keyOf(record, all.indexOf(record) === -1 ? i : all.indexOf(record));
              const href = phone.href?.(record);
              const style = depth ? { ["--q-depth" as string]: depth(record) } : undefined;
              const status = show(phone.status, record);
              if (href === undefined) {
                const detail = show(phone.detail, record);
                return (
                  <li key={key} className="qr-phone-row qr-phone-row--plain" style={style}>
                    <div className="qr-phone-row__primary">
                      {show(phone.primary, record)}
                      {detail !== null && detail !== undefined ? <div className="qr-phone-row__detail">{detail}</div> : null}
                    </div>
                    {status !== null && status !== undefined ? <span className="qr-phone-row__status">{status}</span> : null}
                  </li>
                );
              }
              const props = { className: "qr-phone-row", style, href, ...(phone.linkProps?.(record) ?? {}) };
              const content = (
                <>
                  <span className="qr-phone-row__primary">{show(phone.primary, record)}</span>
                  {status !== null && status !== undefined ? <span className="qr-phone-row__status">{status}</span> : null}
                  <span className="qr-phone-row__chevron" aria-hidden="true">
                    <RightOutlined />
                  </span>
                </>
              );
              return <li key={key}>{Link ? <Link {...props}>{content}</Link> : <a {...props}>{content}</a>}</li>;
            })}
          </ul>
        ) : spinning ? (
          // While loading, a placeholder the height of a row, not the empty text: the list is not empty yet.
          <div className="qr-record-list__loading" style={{ minHeight: "var(--q-layout-tap-target, 48px)" }} />
        ) : (
          empty
        )}
      </Spin>
      {paging ? (
        <Pagination
          {...pagerProps}
          className={["qr-record-list__pager", paging.className].filter(Boolean).join(" ")}
          align={paging.align ?? "center"}
          total={total}
          current={page}
          pageSize={size}
          onChange={(next, nextSize) => {
            setOwnPage(next);
            setOwnSize(nextSize);
            paging.onChange?.(next, nextSize);
            // The table's own onChange hears a page change on a phone too, as it does from the table's pager.
            table.onChange?.({ ...(pagination || {}), current: next, pageSize: nextSize }, {}, [], { action: "paginate", currentDataSource: all });
          }}
        />
      ) : null}
    </div>
  );
}
