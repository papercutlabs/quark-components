"use client";

import { RightOutlined } from "@ant-design/icons";
import { List } from "antd";
import type { AnchorHTMLAttributes, ComponentType, MouseEvent, ReactNode } from "react";
import { useComponentStyles } from "./styles.js";

/**
 * The class that makes a row clickable across its whole width: give it to Ant's Table as
 * `rowClassName={clickableRow}`. ClickableListItem sets it on a List row. The row itself gets no click
 * handler: its first cell's RowLink is the one real link, and its clickable area is stretched over the row.
 */
export const clickableRow = "qr-clickable";

/** True while the user has text selected on the page: a click that ends a selection does not open the row. */
function selecting(): boolean {
  const selection = typeof window === "undefined" ? null : window.getSelection();
  return !!selection && !selection.isCollapsed && selection.toString().trim() !== "";
}

export type RowLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  /** The record's own address. */
  href?: string;
  /** A router's link component (for example react-router's Link), given the same props as an `<a>`. */
  as?: ComponentType<AnchorHTMLAttributes<HTMLAnchorElement> & Record<string, unknown>>;
  /** Extra props for `as`, such as react-router's `to`. */
  linkProps?: Record<string, unknown>;
  children: ReactNode;
};

/**
 * The first cell of a clickable row: the record's name or number as a real, keyboard-reachable link,
 * styled as a link. Its clickable area covers the whole row (a stretched ::after), so the row opens the
 * record wherever it is clicked, while a screen reader and the keyboard meet one link. A click that ends
 * a text selection does not follow it.
 */
export function RowLink({ as: Component, linkProps, className, onClick, children, ...anchor }: RowLinkProps) {
  useComponentStyles();
  const guarded = (event: MouseEvent<HTMLAnchorElement>) => {
    if (selecting()) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  const props = { ...anchor, ...linkProps, className: ["qr-row-link", className].filter(Boolean).join(" "), onClick: guarded };
  return Component ? <Component {...props}>{children}</Component> : <a {...props}>{children}</a>;
}

/** Holds a row's own controls, such as its ⋯ menu, above the stretched link, so they work on their own. */
export function RowControls({ children }: { children: ReactNode }) {
  useComponentStyles();
  return (
    <span className="qr-row-control" style={{ display: "inline-flex", alignItems: "center", gap: "var(--q-space-1)" }}>
      {children}
    </span>
  );
}

/** The trailing chevron that says a row opens: shown under 600px only, and hidden from screen readers. */
export function RowChevron() {
  useComponentStyles();
  return (
    <span className="qr-row-chevron" aria-hidden="true">
      <RightOutlined />
    </span>
  );
}

export type ClickableListItemProps = {
  /** The RowLink: the record's name or number. */
  link: ReactNode;
  /** Data under or beside the name: one line, such as the site and the time. */
  meta?: ReactNode;
  /** A status, such as a StatusPill. */
  status?: ReactNode;
  /** The row's own controls, such as a ⋯ menu; they sit above the link's area. */
  controls?: ReactNode;
};

/**
 * One row of an Ant List that opens a record: the link first, then its data and status, its own controls,
 * and at phone width a trailing chevron. Hovering highlights the whole row.
 */
export function ClickableListItem({ link, meta, status, controls }: ClickableListItemProps) {
  useComponentStyles();
  return (
    <List.Item className={clickableRow} style={{ gap: "var(--q-space-3)", minHeight: "var(--q-layout-tap-target)", flexWrap: "nowrap" }}>
      <div style={{ flex: "1 1 auto", minWidth: 0 }}>
        <div>{link}</div>
        {meta ? <div style={{ color: "var(--q-color-muted)" }}>{meta}</div> : null}
      </div>
      {status}
      {controls ? <RowControls>{controls}</RowControls> : null}
      <RowChevron />
    </List.Item>
  );
}
