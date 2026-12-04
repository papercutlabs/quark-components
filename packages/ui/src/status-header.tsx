"use client";

import { CheckCircleFilled, CloseCircleFilled, ExclamationCircleFilled, InfoCircleFilled, SyncOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";
import { useComponentStyles } from "./styles.js";
import type { StatusBlockTone } from "./tokens/build.js";

export type StatusHeaderProps = {
  /** Which state: neutral (a live job on the dark band), progress, success, warning or danger; or "state:<name>", one of the product's own states (tokens.states), drawn in its band colour deepened for white text, such as a charcoal live-job band. */
  tone: StatusBlockTone | `state:${string}`;
  /** The state in a word or two, such as "Delivered". Always present: colour is never the only signal. */
  title: string;
  /** An icon from the set in place of the tone's own (success a tick, danger a cross, warning an exclamation, progress the turning arrows, neutral an info mark). Never a text character or emoji. */
  icon?: ReactNode;
  /** One line under the title: data, such as the job and the time. */
  detail?: ReactNode;
  /** Actions for the state, at the end of the block. */
  actions?: ReactNode;
  /**
 * For a header at the very top of a phone app drawn edge to edge: the block runs up under the phone's status bar,
 * its colour filling behind the bar, its content padded down by the bar's height (env(safe-area-inset-top)), and it
 * draws no top line, since it has no edge against the bar. Default: off, a block below the bar with a light line
 * along its top.
 */
  underStatusBar?: boolean;
};

const ICONS: Record<StatusBlockTone, ReactNode> = {
  neutral: <InfoCircleFilled />,
  progress: <SyncOutlined />,
  success: <CheckCircleFilled />,
  warning: <ExclamationCircleFilled />,
  danger: <CloseCircleFilled />,
};

/**
 * A full-width status block: the live job, done or failed.
 * A deep colour from the theme (--q-block-<tone>, deepened until white text keeps
 * 4.5:1), white text, the word and an icon from the set inline at title size. A light hairline along its
 * top edge keeps a visible edge where it meets the phone's status bar, whatever colour the bar is. The line is the
 * class `qr-status-header`'s, so an app's own rule changes or removes it without !important; `underStatusBar` runs the
 * block up under the status bar instead, with no line.
 */
export function StatusHeader({ tone, title, icon, detail, actions, underStatusBar = false }: StatusHeaderProps) {
  useComponentStyles();
  // "state:liveJob" names the theme's --q-block-state-live-job.
  const block = tone.replace(":", "-").replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
  return (
    <div
      className={`qr-status-header qr-status-header--${block}${underStatusBar ? " qr-status-header--under-status-bar" : ""}`}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--q-space-3)",
        width: "100%",
        boxSizing: "border-box",
        padding: "var(--q-space-4)",
        ...(underStatusBar ? { paddingTop: "calc(var(--q-space-4) + env(safe-area-inset-top, 0px))" } : {}),
        background: `var(--q-block-${block}, var(--q-block-neutral))`,
        color: "var(--q-on-block)",
        fontFamily: "var(--q-font)",
      }}
    >
      <div className="qr-status-header__body" style={{ flex: "1 1 auto", minWidth: 0 }}>
        <div className="qr-status-header__title" style={{ display: "flex", alignItems: "center", gap: "var(--q-space-2)", fontSize: "var(--q-size-headline)", fontWeight: "var(--q-weight-strong)", lineHeight: 1.4 }}>
          <span aria-hidden="true" className="qr-status-header__icon" style={{ display: "inline-flex" }}>
            {icon ?? (tone.startsWith("state:") ? ICONS.neutral : ICONS[tone as StatusBlockTone])}
          </span>
          <span>{title}</span>
        </div>
        {detail ? (
          <div className="qr-status-header__detail" style={{ fontSize: "var(--q-size-body)", lineHeight: "var(--q-control-line-ratio)" }}>
            {detail}
          </div>
        ) : null}
      </div>
      {actions ? <div style={{ display: "flex", gap: "var(--q-space-2)", flex: "none" }}>{actions}</div> : null}
    </div>
  );
}
