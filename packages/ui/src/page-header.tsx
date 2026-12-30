"use client";

import { ArrowLeftOutlined, LeftOutlined, MoreOutlined } from "@ant-design/icons";
import { Button, Dropdown, Flex, type MenuProps } from "antd";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useQuarkMessages } from "./language.js";
import { usePhoneWidth } from "./media.js";
import { useComponentStyles } from "./styles.js";

/** How far up the phone action bar sits: the height of the app's bottom tabs, or 0 with none. */
const BAR_BOTTOM = "var(--q-layout-bottom-tabs-height, 0px)";
/** The bar's own padding plus whatever of the phone's safe area the tabs below it do not already cover. */
const BAR_PADDING_BOTTOM = "calc(var(--q-space-3) + max(0px, env(safe-area-inset-bottom) - var(--q-layout-bottom-tabs-height, 0px)))";

/**
 * The room at the end of the page: the bar's drawn height. Read at the end of the document, it sees
 * --q-layout-bottom-tabs-height only when the app sets it on :root; set on a nearer element, the room keeps the
 * safe area too, which leaves extra space and never covers anything.
 */
const ROOM_HEIGHT =
  "calc(var(--q-control-height, 32px) + 2 * var(--q-space-3, 12px) + 1px + max(0px, env(safe-area-inset-bottom) - var(--q-layout-bottom-tabs-height, 0px)))";

/** One level above the page in PageHeader's trail: its name and the link to it. */
export type PageHeaderTrailStep = { label: ReactNode; href: string };

export type PageHeaderProps = {
  /** The page's title: a noun phrase. It is the page's one h1. */
  title: ReactNode;
  /** A Back control before the title: `href` renders a link, `onClick` a button. Its accessible name is `label` (default: the language's "Back"). */
  back?: { href?: string; onClick?: () => void; label?: string };
  /**
   * When supplied, the levels above it, the top first, each a link; the page itself is the
   * title and is not repeated. Shown above the title in place of Back, which is then not drawn (an empty list is no
   * trail). Under 600px only the last step shows, with a back chevron, on one line.
   */
  trail?: PageHeaderTrailStep[];
  /** A status beside the title, such as a StatusPill. */
  status?: ReactNode;
  /**
   * The page's own actions (buttons), in the supplied order. At phone width they move to a bar fixed at the bottom of the
   * screen, directly above the app's bottom tabs when the app sets `--q-layout-bottom-tabs-height` (see below).
   * The buttons share the bar's width there: one fills it, two take half each, so leave `block` off them. An icon-only
   * button keeps its size. The bar is one line: at 320px it holds two with short names. Others go in `more`.
   */
  actions?: ReactNode;
  /** Secondary actions under a ⋯ menu at the end of the header. */
  more?: MenuProps["items"];
  /** The ⋯ menu's accessible name. Default: the language's "More actions". */
  moreLabel?: string;
};

/**
 * The top of a page's content: Back, the title and its status, and the page's own actions on the right.
 * Under 600px the actions become a bar fixed at the bottom of the screen, its buttons sharing the width, and the
 * secondary actions stay under ⋯.
 *
 * With bottom tabs, the tabs stay
 * at the very bottom and the action bar sits directly above them, both visible. The app's tab bar is fixed to the
 * bottom of the screen and the app sets `--q-layout-bottom-tabs-height` to its height, on `:root` or on an element
 * that holds both the page and the tabs; the bar then sits that far up, and leaves the phone's safe area at the
 * bottom to the tabs. The app already leaves room at the end of its pages for its own tabs, on every screen, so
 * the room this component adds at the end of the page is the bar's alone, as tall as the bar is drawn.
 *
 * When supplied, `trail` shows the levels above it over the title, in place of Back. It is a nav named by the language's "Breadcrumb" holding an ordered list of links, "/" between them.
 */
export function PageHeader({ title, back, trail, status, actions, more, moreLabel }: PageHeaderProps) {
  useComponentStyles();
  const phone = usePhoneWidth();
  const words = useQuarkMessages();
  const backLabel = back?.label ?? words.back;
  // On a phone only the last step, so the line never wraps; the width query in its styles does the same before the first effect.
  const steps = trail?.length ? (phone ? trail.slice(-1) : trail) : null;
  return (
    <>
      <Flex component="header" className="qr-page-header" align="center" gap="var(--q-space-3)" wrap>
        {steps ? (
          <nav className="qr-page-header__trail" aria-label={words.breadcrumb}>
            <ol className="qr-page-header__trail-list">
              {steps.map((step, i) => (
                <li key={`${i}-${step.href}`} className="qr-page-header__trail-step">
                  {i > 0 ? (
                    <span className="qr-page-header__trail-separator" aria-hidden="true">
                      /
                    </span>
                  ) : null}
                  <a className="qr-page-header__trail-link" href={step.href}>
                    <span className="qr-page-header__trail-chevron" aria-hidden="true">
                      <LeftOutlined />
                    </span>
                    <span className="qr-page-header__trail-label">{step.label}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : back ? (
          <Button type="text" icon={<ArrowLeftOutlined />} aria-label={backLabel} href={back.href} onClick={back.onClick} />
        ) : null}
        <Flex className="qr-page-header__heading" align="center" gap="var(--q-space-2)" wrap style={{ flex: "1 1 auto", minWidth: 0 }}>
          <h1 className="qr-page-header__title" style={{ margin: 0, fontFamily: "var(--q-font)", fontSize: "var(--q-size-headline)", fontWeight: "var(--q-weight-strong)", lineHeight: 1.4, color: "var(--q-color-ink)", overflowWrap: "anywhere" }}>
            {title}
          </h1>
          {status}
        </Flex>
        {actions && !phone ? (
          <Flex className="qr-page-header__actions" gap="var(--q-space-2)" wrap>
            {actions}
          </Flex>
        ) : null}
        {more?.length ? (
          <Dropdown menu={{ items: more }} trigger={["click"]}>
            <Button type="text" icon={<MoreOutlined />} aria-label={moreLabel ?? words.moreActions} />
          </Dropdown>
        ) : null}
      </Flex>
      {actions && phone && typeof document !== "undefined"
        ? // Room at the end of the page for the fixed bar, so it never covers the last of the content. It goes
          // at the end of the document, not under the header, where it would only push the page down. Outside
          // the ThemeProvider's element, a scoped theme's variables may not reach it, so each has Ant's default.
          // Its height is the bar's drawn height: the controls, the padding above and below them, the safe area the
          // tabs do not cover, and the bar's 1px top line.
          createPortal(<div className="qr-page-header__room" aria-hidden="true" style={{ height: ROOM_HEIGHT }} />, document.body)
        : null}
      {actions && phone ? (
        <Flex
          className="qr-page-header__actions qr-page-header__actions--bar"
          gap="var(--q-space-2)"
          justify="flex-end"
          style={{
            position: "fixed",
            insetInline: 0,
            bottom: BAR_BOTTOM,
            zIndex: 10,
            padding: `var(--q-space-3) var(--q-space-4) ${BAR_PADDING_BOTTOM}`,
            background: "var(--q-color-surface)",
            borderTop: "1px solid var(--q-color-line)",
          }}
        >
          {actions}
        </Flex>
      ) : null}
    </>
  );
}
