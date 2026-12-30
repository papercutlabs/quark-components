"use client";

import { DownOutlined } from "@ant-design/icons";
import { Layout } from "antd";
import { useId, type ReactNode } from "react";
import { useQuarkMessages } from "./language.js";
import { usePhoneWidth } from "./media.js";
import { SidebarTabs } from "./sidebar-tabs.js";
import { useComponentStyles } from "./styles.js";
import { useTokens } from "./theme-provider.js";
import { SIDEBAR_WIDTH } from "./tokens/build.js";

/** A page in a group's second level: a label only, indented under the group. */
export type SidebarPage = { key: string; label: string };

export type SidebarItem = {
  key: string;
  label: string;
  /** The item's icon, from the set. It always shows beside the label. */
  icon: ReactNode;
  /**
 * A group's second level. The group opens only while one of these pages is the current page
 * (`selectedKey`); choosing the group's row while it is closed selects its first page, and does nothing while it is open.
 */
  children?: SidebarPage[];
};

/** A run of items under one heading, such as WORK or MANAGE. Without a title, the items stand alone. */
export type SidebarSection = { key: string; title?: string; items: SidebarItem[] };

export type SidebarProps = {
  sections: SidebarSection[];
  /** Items at the bottom of the sidebar, above a divider, such as Settings and Log out. */
  footer?: SidebarItem[];
  /** The current page: an item's key, or a second-level page's key. */
  selectedKey?: string;
  onSelect?: (key: string) => void;
  /** The product's name at the top, as text. Default: the tokens' product name; none when they have none. */
  brand?: ReactNode;
  /** The navigation's accessible name. Default: the language's "Main". */
  label?: string;
};

function isOpen(item: SidebarItem, selectedKey?: string): boolean {
  return !!item.children?.some((page) => page.key === selectedKey);
}

function Item({ item, selectedKey, onSelect }: { item: SidebarItem; selectedKey?: string; onSelect?: (key: string) => void }) {
  const group = item.children?.length ? item.children : null;
  const open = group ? isOpen(item, selectedKey) : false;
  const current = !group && item.key === selectedKey;
  return (
    <li>
      <button
        type="button"
        className="qr-sidebar__item"
        aria-current={current ? "page" : undefined}
        aria-expanded={group ? open : undefined}
        onClick={() => {
          // A closed group opens at its first page; an open one stays on the page that is current.
          if (!group) onSelect?.(item.key);
          else if (!open) onSelect?.(group[0]!.key);
        }}
      >
        <span className="qr-sidebar__icon" aria-hidden="true">
          {item.icon}
        </span>
        <span className="qr-sidebar__label">{item.label}</span>
        {group ? (
          <span className="qr-sidebar__chevron" aria-hidden="true">
            <DownOutlined />
          </span>
        ) : null}
      </button>
      {group && open ? (
        <ul className="qr-sidebar__children">
          {group.map((page) => (
            <li key={page.key}>
              <button type="button" className="qr-sidebar__child" aria-current={page.key === selectedKey ? "page" : undefined} onClick={() => onSelect?.(page.key)}>
                <span className="qr-sidebar__label">{page.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function Section({ section, selectedKey, onSelect }: { section: SidebarSection; selectedKey?: string; onSelect?: (key: string) => void }) {
  const id = useId();
  const list = (
    <ul className="qr-sidebar__list" aria-labelledby={section.title ? id : undefined}>
      {section.items.map((item) => (
        <Item key={item.key} item={item} selectedKey={selectedKey} onSelect={onSelect} />
      ))}
    </ul>
  );
  return (
    <div className="qr-sidebar__group">
      {section.title ? (
        <div className="qr-sidebar__heading" id={id}>
          {section.title}
        </div>
      ) : null}
      {list}
    </div>
  );
}

/**
 * A 240px sidebar with sections, current-page selection, groups and footer items. Colours come from base.sidebar or the primary.
 *
 * It is as tall as what it stands in. Beside the content in Ant's `<Layout style={{ minHeight: "100vh" }}>` it reaches the
 * foot of the window on a short page too; with something above the layout, take that height off the 100vh.
 *
 * Under 600px it is tabs fixed at the bottom of the screen: the items, at most five, with the rest, the groups' pages and
 * the footer under More. While the tabs show, `--q-layout-bottom-tabs-height` on `:root` holds their height, so PageHeader's
 * action bar sits above them, and the document has that much room at its end. An app that scrolls a pane of its own
 * instead of the document pads that pane's end with the variable.
 */
export function Sidebar(props: SidebarProps) {
  useComponentStyles();
  return usePhoneWidth() ? <SidebarTabs {...props} /> : <SidebarColumn {...props} />;
}

function SidebarColumn({ sections, footer = [], selectedKey, onSelect, brand, label }: SidebarProps) {
  const words = useQuarkMessages();
  const tokens = useTokens();
  const name = brand ?? tokens.product?.name;
  return (
    <Layout.Sider width={SIDEBAR_WIDTH} theme="light" style={{ background: "transparent" }}>
      <nav className="qr-sidebar" aria-label={label ?? words.sidebar}>
        {name ? <div className="qr-sidebar__brand">{name}</div> : null}
        <div className="qr-sidebar__nav">
          {sections.map((section) => (
            <Section key={section.key} section={section} selectedKey={selectedKey} onSelect={onSelect} />
          ))}
        </div>
        {footer.length ? (
          <ul className="qr-sidebar__footer">
            {footer.map((item) => (
              <Item key={item.key} item={item} selectedKey={selectedKey} onSelect={onSelect} />
            ))}
          </ul>
        ) : null}
      </nav>
    </Layout.Sider>
  );
}
