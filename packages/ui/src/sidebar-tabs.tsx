"use client";

import { MoreOutlined } from "@ant-design/icons";
import { Drawer } from "antd";
import { useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useQuarkMessages } from "./language.js";
import type { SidebarItem, SidebarProps } from "./sidebar.js";
import { BOTTOM_TABS_HEIGHT } from "./tokens/build.js";

/**
 * The tabs' whole height: an icon over two lines of label, with the space around them and the top line, and the phone's
 * safe area. It is the same with one line, so nothing moves when a label's number grows. On :root a scoped theme's
 * variables may not reach it, so each has its default.
 */
const HEIGHT =
  "calc(max(var(--q-layout-tap-target, 48px), var(--q-layout-sidebar-icon-size, 18px) + 2 * 1.25 * var(--q-size-caption, 12px) + var(--q-space-1, 4px)) + var(--q-space-2, 8px) + 1px + env(safe-area-inset-bottom, 0px))";
const MOST_TABS = 5;

/**
 * Sidebar's phone form: its items as tabs fixed at the bottom of the screen, at most five. When there are more, or the
 * sidebar has groups or a footer, the last tab is More, which opens a sheet with the rest, each group's pages under its name.
 */
export function SidebarTabs({ sections, footer = [], selectedKey, onSelect, label }: SidebarProps) {
  const words = useQuarkMessages();
  const [more, setMore] = useState(false);
  const items = sections.flatMap((section) => section.items);
  const single = items.filter((item) => !item.children?.length);
  const needsMore = single.length > MOST_TABS || single.length < items.length || footer.length > 0;
  const tabs = needsMore ? single.slice(0, MOST_TABS - 1) : single;
  const rest = [...items.filter((item) => !tabs.includes(item)), ...footer];
  const inRest = rest.some((item) => item.key === selectedKey || item.children?.some((page) => page.key === selectedKey));

  useEffect(() => {
    const root = document.documentElement.style;
    const before = root.getPropertyValue(BOTTOM_TABS_HEIGHT);
    root.setProperty(BOTTOM_TABS_HEIGHT, HEIGHT);
    return () => {
      if (before) root.setProperty(BOTTOM_TABS_HEIGHT, before);
      else root.removeProperty(BOTTOM_TABS_HEIGHT);
    };
  }, []);

  const choose = (key: string) => {
    setMore(false);
    onSelect?.(key);
  };

  return (
    <>
      <nav className="qr-tabs" aria-label={label ?? words.sidebar}>
        {tabs.map((item) => (
          <button key={item.key} type="button" className="qr-tabs__tab" aria-current={item.key === selectedKey ? "page" : undefined} onClick={() => choose(item.key)}>
            <TabFace icon={item.icon}>{item.label}</TabFace>
          </button>
        ))}
        {needsMore ? (
          <button type="button" className="qr-tabs__tab" aria-haspopup="dialog" aria-expanded={more} aria-current={inRest ? "true" : undefined} onClick={() => setMore(true)}>
            <TabFace icon={<MoreOutlined />}>{words.more}</TabFace>
          </button>
        ) : null}
      </nav>
      {needsMore ? (
        <Drawer title={words.more} placement="bottom" size="auto" open={more} onClose={() => setMore(false)} styles={{ section: { maxHeight: "85vh" }, body: { padding: "var(--q-space-2)" } }}>
          <ul className="qr-tabs__more">
            {rest.map((item) => (
              <MoreItem key={item.key} item={item} selectedKey={selectedKey} onSelect={choose} />
            ))}
          </ul>
        </Drawer>
      ) : null}
      {/* Room at the end of the page, so the tabs never cover the last of its content (as PageHeader's bar has). */}
      {createPortal(<div aria-hidden="true" style={{ height: HEIGHT }} />, document.body)}
    </>
  );
}

function TabFace({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <>
      <span className="qr-tabs__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="qr-tabs__label">{children}</span>
    </>
  );
}

function MoreItem({ item, selectedKey, onSelect }: { item: SidebarItem; selectedKey?: string; onSelect: (key: string) => void }) {
  const id = useId();
  const face = (
    <>
      <span className="qr-tabs__icon" aria-hidden="true">
        {item.icon}
      </span>
      {item.label}
    </>
  );
  if (!item.children?.length)
    return (
      <li>
        <button type="button" className="qr-tabs__row" aria-current={item.key === selectedKey ? "page" : undefined} onClick={() => onSelect(item.key)}>
          {face}
        </button>
      </li>
    );
  return (
    <li>
      <div className="qr-tabs__group" id={id}>
        {face}
      </div>
      <ul className="qr-tabs__more" aria-labelledby={id}>
        {item.children.map((page) => (
          <li key={page.key}>
            <button type="button" className="qr-tabs__row qr-tabs__row--page" aria-current={page.key === selectedKey ? "page" : undefined} onClick={() => onSelect(page.key)}>
              {page.label}
            </button>
          </li>
        ))}
      </ul>
    </li>
  );
}
