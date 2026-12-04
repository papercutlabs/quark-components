"use client";

import { RightOutlined } from "@ant-design/icons";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQuarkMessages } from "./language.js";
import type { QuarkMessages } from "./messages.js";
import { SettingsSection } from "./settings.js";
import { StatusPill } from "./status-pill.js";
import { useComponentStyles } from "./styles.js";
import type { StatusTone } from "./tokens/status.js";

/** Where a check stands: "ok" needs nothing; "action" needs the user; "unknown" could not be read; "checking" is being read. */
export type SetupCheckState = "ok" | "action" | "unknown" | "checking";

export type SetupCheck = {
  /** Unique among the checks. */
  key: string;
  /** What the check is, in one to three of the user's words: "Location", "Battery saving". */
  label: string;
  state: SetupCheckState;
  /**
 * Shown only while the state is "action": what is wrong and what to do, in the user's words, as one or two
 * short sentences ("Alerts are silenced in Do Not Disturb. Tap to let them through.").
 */
  reason?: string;
  /**
 * The dot's tone, when the default does not fit: ok is "success", action "warning", unknown "neutral" and checking
 * "progress". Use "danger" for a condition that blocks the work, such as location off for a driver.
 */
  tone?: StatusTone;
  /** The status word when ok, in one to three words. Default: the language's "Ready". */
  okText?: string;
  /** The status word when it needs action, in one to three words. Default: the language's "Not ready". */
  actionText?: string;
  /**
 * Fixes the check: asks for the permission or opens the exact settings page. Called when the user taps a row that
 * needs action; the row is busy until a returned promise settles, and a rejection or a throw ends that too. Without
 * it the row is not tappable.
 */
  onFix?: () => void | Promise<void>;
};

export type SetupChecksProps = {
  checks: SetupCheck[];
  /** A heading and a card around the list, as a Settings section. Omit inside SettingsShell's `device`, or a card of the app's own. */
  title?: string;
};

const TONE: Record<SetupCheckState, StatusTone> = { ok: "success", action: "warning", unknown: "neutral", checking: "progress" };

function word(check: SetupCheck, words: QuarkMessages["setupChecks"]): string {
  if (check.state === "ok") return check.okText ?? words.ready;
  if (check.state === "action") return check.actionText ?? words.notReady;
  return check.state === "checking" ? words.checking : words.unknown;
}

/**
 * The device conditions an app needs, one line each, with a tap to fix:
 * the name on the left and the status as a dot and a word on the right. A row that needs action adds a muted reason
 * line and is one button: tapping it calls the check's `onFix`, and the row shows "Checking" until that settles.
 * Healthy rows stay one line and are not interactive.
 *
 * Reading the device is the app's job (its own native plugin): pass fresh `checks` whenever the status changes, and
 * read it again when the app returns to the foreground, because a fix usually happens in Android Settings.
 */
export function SetupChecks({ checks, title }: SetupChecksProps) {
  useComponentStyles();
  const words = useQuarkMessages().setupChecks;
  const [busy, setBusy] = useState<ReadonlySet<string>>(() => new Set());
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Focus: a row keeps it while its fix runs (aria-disabled, not disabled). When a fixed row turns into a plain line,
  // its button leaves the page; focus then moves to the next row that needs action, or to the list.
  const listRef = useRef<HTMLUListElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const focused = useRef<string | null>(null);
  const order = useRef<string[]>([]);
  useLayoutEffect(() => {
    const key = focused.current;
    const previous = order.current;
    order.current = checks.map((c) => c.key);
    if (key === null || buttons.current.has(key)) return;
    focused.current = null;
    const active = document.activeElement;
    if (active && active !== document.body && document.contains(active)) return;
    const from = previous.indexOf(key);
    const next = previous.slice(from + 1).map((k) => buttons.current.get(k)).find(Boolean);
    (next ?? listRef.current)?.focus();
  });

  const done = (key: string) => {
    if (!mounted.current) return;
    setBusy((b) => {
      const next = new Set(b);
      next.delete(key);
      return next;
    });
  };
  const fix = (check: SetupCheck) => {
    if (busy.has(check.key)) return;
    let result: void | Promise<void>;
    try {
      result = check.onFix?.();
    } catch {
      // A fix that throws ends as a rejected one does; telling the user is the app's handler's job.
      done(check.key);
      return;
    }
    if (!result || typeof (result as Promise<void>).finally !== "function") return;
    setBusy((b) => new Set(b).add(check.key));
    void (result as Promise<void>)
      .finally(() => done(check.key))
      // A failed fix ends the busy state; telling the user is the app's handler's job.
      .catch(() => {});
  };

  const list = (
    <ul className="qr-checks" ref={listRef} tabIndex={-1}>
      {checks.map((check) => {
        const isBusy = busy.has(check.key);
        const needs = check.state === "action";
        const state = isBusy ? "checking" : check.state;
        const status = word({ ...check, state }, words);
        const line = (
          <span className="qr-check__line">
            <span className="qr-check__label">{check.label}</span>
            <span className="qr-check__status">
              <StatusPill tone={isBusy || !check.tone ? TONE[state] : check.tone}>{status}</StatusPill>
            </span>
            {needs && check.onFix && !isBusy ? (
              <span className="qr-check__chevron" aria-hidden="true">
                <RightOutlined />
              </span>
            ) : null}
          </span>
        );
        const reason = needs && check.reason ? <span className="qr-check__reason">{check.reason}</span> : null;
        if (needs && check.onFix)
          return (
            <li key={check.key}>
              <button
                type="button"
                className="qr-check"
                ref={(el) => {
                  if (el) buttons.current.set(check.key, el);
                  else buttons.current.delete(check.key);
                }}
                aria-label={words.aria(check.label, status, isBusy ? undefined : check.reason)}
                aria-busy={isBusy || undefined}
                aria-disabled={isBusy || undefined}
                onFocus={() => (focused.current = check.key)}
                onBlur={(event) => {
                  // A blur because the row turned into a plain line keeps the key, so focus can move on from it.
                  const el = event.currentTarget;
                  setTimeout(() => {
                    if (el.isConnected && focused.current === check.key && document.activeElement !== el) focused.current = null;
                  });
                }}
                onClick={() => fix(check)}
              >
                {line}
                {reason}
              </button>
            </li>
          );
        return (
          <li key={check.key}>
            <div className="qr-check">
              {line}
              {reason}
            </div>
          </li>
        );
      })}
    </ul>
  );
  return title ? <SettingsSection title={title}>{list}</SettingsSection> : list;
}
