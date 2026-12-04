"use client";

import { Button, Card, Flex } from "antd";
import { useEffect, useRef, type ReactNode } from "react";
import { useQuarkMessages } from "./language.js";
import { PageHeader, type PageHeaderProps } from "./page-header.js";
import { useComponentStyles } from "./styles.js";

export type SettingsSectionSpec = { key: string; title: string; content: ReactNode };

export type SettingsShellProps = {
  /** The page title. Default: the language's "Settings". */
  title?: string;
  /** A Back control before the title, as PageHeader's. */
  back?: PageHeaderProps["back"];
  /** The section to open at: "account", "device", "app", or an app section's key. It is scrolled into view and outlined, as when a "Printer off" status on another screen opens Settings at Printer. */
  focus?: string;
  /** Account: who is signed in, with what, and Log out. Omit to drop the section. */
  account?: { name: string; signedInAs: string; onLogOut: () => void };
  /** Device, on phone apps: one SettingsRow per permission, each with its one-tap fix. Omit to drop the section. */
  device?: ReactNode;
  /** App: the version, and Update when a newer one exists. Omit to drop the section. */
  app?: { version: string; update?: { version?: string; onUpdate: () => void } };
  /** The app's own sections, after Account, Device and App, such as Printer. */
  sections?: SettingsSectionSpec[];
};

/** One section of Settings: a heading and a card of rows. `focused` scrolls it into view and outlines it. */
export function SettingsSection({ title, children, focused }: { title: string; children: ReactNode; focused?: boolean }) {
  useComponentStyles();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView?.({ block: "start" });
  }, [focused]);
  return (
    <section ref={ref} className="qr-settings-section" aria-label={title}>
      <h2 style={{ margin: "0 0 var(--q-space-2)", fontSize: "var(--q-size-body)", fontWeight: "var(--q-weight-strong)", color: "var(--q-color-muted)" }}>{title}</h2>
      <Card styles={{ body: { padding: 0 } }} style={focused ? { borderColor: "var(--q-color-primary)" } : undefined}>
        {children}
      </Card>
    </section>
  );
}

export type SettingsRowProps = {
  /** What the row is, in one to three words. */
  label: string;
  /** Its value or state: data, such as a number or "Connected". */
  value?: ReactNode;
  /** One action for the row, such as "Change" or "Allow". */
  action?: ReactNode;
};

/**
 * One line of a Settings section: the label, its value, and its action at the end. The row's padding and border sit on
 * a box with no height of its own, and the tap-target height on the line inside it, which has neither, so the row is
 * the same height whatever box-sizing the page uses.
 */
export function SettingsRow({ label, value, action }: SettingsRowProps) {
  return (
    <div className="qr-settings-row" style={{ padding: "var(--q-space-2) var(--q-space-4)" }}>
      <Flex align="center" gap="var(--q-space-3)" wrap style={{ minHeight: "var(--q-layout-tap-target)" }}>
        <span style={{ flex: "1 1 auto", minWidth: 0 }}>
          <span style={{ display: "block", color: "var(--q-color-ink)" }}>{label}</span>
          {value !== undefined ? <span style={{ display: "block", color: "var(--q-color-muted)", overflowWrap: "anywhere" }}>{value}</span> : null}
        </span>
        {action}
      </Flex>
    </div>
  );
}

/**
 * Settings sections: Account, Device and App first, each of which an app may
 * drop, then the app's own sections. One column at the single-column width. Device and printer code
 * belong to the app or silicon-android; this shell lays them out.
 */
export function SettingsShell({ title, back, focus, account, device, app, sections = [] }: SettingsShellProps) {
  const words = useQuarkMessages().settings;
  return (
    <Flex vertical gap="var(--q-space-4)" className="qr-settings" style={{ width: "100%", maxWidth: "var(--q-layout-column-width)" }}>
      <PageHeader title={title ?? words.title} back={back} />
      <Flex vertical gap="var(--q-space-4)">
        {account ? (
          <SettingsSection title={words.account} focused={focus === "account"}>
            <SettingsRow label={account.name} value={account.signedInAs} action={<Button danger onClick={account.onLogOut}>{words.logOut}</Button>} />
          </SettingsSection>
        ) : null}
        {device ? (
          <SettingsSection title={words.device} focused={focus === "device"}>
            {device}
          </SettingsSection>
        ) : null}
        {app ? (
          <SettingsSection title={words.app} focused={focus === "app"}>
            <SettingsRow label={words.version} value={app.version} action={app.update && !app.update.version ? <Button type="primary" onClick={app.update.onUpdate}>{words.update}</Button> : undefined} />
            {app.update?.version ? (
              // The newer version is its own value on its own row, not joined to the current one.
              <SettingsRow label={words.available} value={app.update.version} action={<Button type="primary" onClick={app.update.onUpdate}>{words.update}</Button>} />
            ) : null}
          </SettingsSection>
        ) : null}
        {sections.map((s) => (
          <SettingsSection key={s.key} title={s.title} focused={focus === s.key}>
            {s.content}
          </SettingsSection>
        ))}
      </Flex>
    </Flex>
  );
}
