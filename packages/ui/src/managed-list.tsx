"use client";

import { MoreOutlined } from "@ant-design/icons";
import { App, Button, Drawer, Dropdown, Empty, Flex, Form, Input, List, Modal, Segmented, Switch, Timeline, Typography, type MenuProps } from "antd";
import { useMemo, useState } from "react";
import { useQuarkMessages } from "./language.js";
import type { ManagedChange, ManagedEntry, ManagedListAccess, ManagedListSource } from "./managed-list-contract.js";
import type { QuarkMessages } from "./messages.js";
import { StatusPill } from "./status-pill.js";

export type ManagedListKind<Kind extends string> = {
  key: Kind;
  /** The list's name, plural, such as "Places". */
  label: string;
  /** One entry's name, singular and lower case, such as "place": used in "New place" (the language's managedList.newItem). */
  itemName: string;
};

export type ManagedListProps<Kind extends string> = {
  kinds: ManagedListKind<Kind>[];
  entries: ManagedEntry<Kind>[];
  /** What the signed-in user may do, from the server. Without write, the list is read-only. */
  access: ManagedListAccess;
  /** The app's side of the contract: writes and history. */
  source: ManagedListSource<Kind>;
  /** The kind shown first. Default: the first kind. */
  initialKind?: Kind;
  /**
 * The locale for the default time format, such as "en-GB". Default: the browser's own locale for English, and the
 * language's (messages.intl) for any other.
 * Ignored when formatTime is given.
 */
  locale?: string;
  /** Formats a change's time. Default: day, short month, hours and minutes, in the locale and in messages.timeZone, else the browser's zone. */
  formatTime?: (iso: string) => string;
};

const timeIn = (locale?: string, timeZone?: string) => (iso: string) =>
  new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone }).format(new Date(iso));

/** What a change did, such as "Renamed from North yard to North depot". Who and when are their own values beside it. */
function describe(change: ManagedChange, words: QuarkMessages["managedList"]): string {
  switch (change.action) {
    case "renamed":
      return words.renamedChange(change.from ?? "?", change.to ?? "?");
    case "created":
      return words.created;
    case "retired":
      return words.retiredChange;
    case "restored":
      return words.restoredChange;
  }
}

/** One change in the history drawer: what it did, then who made it and when, each its own value. */
function ChangeLine({ change, time, words }: { change: ManagedChange; time: string; words: QuarkMessages["managedList"] }) {
  return (
    <Flex vertical>
      <Typography.Text className="qr-managed-change__what">{describe(change, words)}</Typography.Text>
      <Flex wrap gap="var(--q-space-4)">
        <Typography.Text type="secondary" className="qr-managed-change__who">
          {change.by.name}
        </Typography.Text>
        <Typography.Text type="secondary" className="qr-managed-change__when">
          {time}
        </Typography.Text>
      </Flex>
    </Flex>
  );
}

type Dialog<Kind extends string> = { mode: "create"; kind: ManagedListKind<Kind> } | { mode: "rename"; entry: ManagedEntry<Kind> } | null;

/**
 * A managed list's UI: entries by kind, retire in place of delete, each entry's change history, and writes
 * only for users with write access, as the server decides it. Retiring happens at once, with Undo; a retired entry is
 * hidden until "Show retired" is on, and can be restored. The server side is the app's: it implements
 * ManagedListSource and decides ManagedListAccess.
 */
export function ManagedList<Kind extends string>({ kinds, entries, access, source, initialKind, locale, formatTime }: ManagedListProps<Kind>) {
  const messages = useQuarkMessages();
  const words = messages.managedList;
  // English keeps the browser's own locale (en-GB or en-US as the reader has it); another language formats in its own.
  const timeLocale = locale ?? (messages.intl === "en" ? undefined : messages.intl);
  const timeOf = useMemo(() => formatTime ?? timeIn(timeLocale, messages.timeZone), [formatTime, timeLocale, messages.timeZone]);
  const { message } = App.useApp();
  const [kindKey, setKindKey] = useState<Kind>(initialKind ?? kinds[0]!.key);
  const [showRetired, setShowRetired] = useState(false);
  const [dialog, setDialog] = useState<Dialog<Kind>>(null);
  const [history, setHistory] = useState<{ entry: ManagedEntry<Kind>; changes: ManagedChange<Kind>[] | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm<{ label: string }>();
  const kind = kinds.find((k) => k.key === kindKey) ?? kinds[0]!;
  const ofKind = useMemo(() => entries.filter((e) => e.kind === kind.key), [entries, kind.key]);
  const retiredCount = ofKind.filter((e) => e.retired).length;
  const shown = showRetired ? ofKind : ofKind.filter((e) => !e.retired);

  const run = async (request: Parameters<ManagedListSource<Kind>["request"]>[0], done?: string, undo?: () => void) => {
    setBusy(true);
    const key = `managed-${Date.now()}`;
    try {
      await source.request(request);
      if (done)
        message.success({
          key,
          content: (
            <Flex align="center" gap="var(--q-space-2)" component="span">
              <span>{done}</span>
              {undo ? (
                <Button
                  type="link"
                  size="small"
                  onClick={() => {
                    message.destroy(key);
                    undo();
                  }}
                >
                  {words.undo}
                </Button>
              ) : null}
            </Flex>
          ),
        });
      return true;
    } catch (error) {
      message.error(error instanceof Error ? error.message : String(error));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const openHistory = async (entry: ManagedEntry<Kind>) => {
    setHistory({ entry, changes: null });
    try {
      const changes = await source.history(entry.id);
      setHistory((h) => (h?.entry.id === entry.id ? { entry, changes } : h));
    } catch (error) {
      message.error(error instanceof Error ? error.message : String(error));
      setHistory(null);
    }
  };

  const rowMenu = (entry: ManagedEntry<Kind>): MenuProps["items"] => {
    const items: NonNullable<MenuProps["items"]> = [{ key: "history", label: words.history, onClick: () => void openHistory(entry) }];
    if (!access.write) return items;
    if (entry.retired) {
      items.unshift({ key: "restore", label: words.restore, onClick: () => void run({ action: "restore", id: entry.id }, words.restoredDone(entry.label)) });
    } else {
      items.unshift({ key: "rename", label: words.rename, onClick: () => { form.setFieldsValue({ label: entry.label }); setDialog({ mode: "rename", entry }); } });
      items.push({ type: "divider" }, {
        key: "retire",
        label: words.retire,
        danger: true,
        onClick: () => void run({ action: "retire", id: entry.id }, words.retiredDone(entry.label), () => void run({ action: "restore", id: entry.id }, words.restoredDone(entry.label))),
      });
    }
    return items;
  };

  const submit = async () => {
    // A rejected validation shows its message on the field; nothing more to do.
    const values = await form.validateFields().catch(() => null);
    if (!values) return;
    const { label } = values;
    const trimmed = label.trim();
    if (!dialog) return;
    const ok =
      dialog.mode === "create"
        ? await run({ action: "create", kind: dialog.kind.key, label: trimmed }, words.addedDone(trimmed))
        : await run({ action: "rename", id: dialog.entry.id, label: trimmed }, words.renamedDone(trimmed));
    if (ok) {
      setDialog(null);
      form.resetFields();
    }
  };

  return (
    <Flex vertical gap="var(--q-space-4)" className="qr-managed-list">
      {kinds.length > 1 ? <Segmented aria-label={words.list} value={kind.key} onChange={(v) => setKindKey(v as Kind)} options={kinds.map((k) => ({ value: k.key, label: k.label }))} /> : null}
      <Flex align="center" gap="var(--q-space-3)" wrap>
        {access.write ? (
          <Button type="primary" onClick={() => { form.resetFields(); setDialog({ mode: "create", kind }); }}>
            {words.newItem(kind.itemName)}
          </Button>
        ) : null}
        {retiredCount ? (
          <Flex align="center" gap="var(--q-space-2)" component="label">
            <Switch size="small" checked={showRetired} onChange={setShowRetired} />
            <span>{words.showRetired(retiredCount)}</span>
          </Flex>
        ) : null}
      </Flex>
      <List
        bordered
        dataSource={shown}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={words.empty(kind.label)} /> }}
        renderItem={(entry) => (
          <List.Item style={{ gap: "var(--q-space-3)" }}>
            <div style={{ flex: "1 1 auto", minWidth: 0 }}>
              <Typography.Text type={entry.retired ? "secondary" : undefined}>{entry.label}</Typography.Text>
              {entry.detail ? <div style={{ color: "var(--q-color-muted)" }}>{entry.detail}</div> : null}
            </div>
            {entry.retired ? <StatusPill tone="neutral">{words.retired}</StatusPill> : null}
            <Dropdown menu={{ items: rowMenu(entry) }} trigger={["click"]}>
              <Button type="text" icon={<MoreOutlined />} aria-label={words.actionsFor(entry.label)} />
            </Dropdown>
          </List.Item>
        )}
      />
      <Modal
        open={dialog !== null}
        title={dialog?.mode === "create" ? words.newItem(dialog.kind.itemName) : dialog?.mode === "rename" ? words.renameTitle(dialog.entry.label) : undefined}
        okText={dialog?.mode === "create" ? words.add : words.save}
        onOk={() => void submit()}
        confirmLoading={busy}
        onCancel={() => setDialog(null)}
        forceRender
      >
        <Form form={form} layout="vertical" onFinish={() => void submit()}>
          <Form.Item name="label" label={words.name} rules={[{ required: true, whitespace: true, message: words.enterName }]}>
            <Input autoFocus />
          </Form.Item>
        </Form>
      </Modal>
      <Drawer open={history !== null} title={history ? words.historyTitle(history.entry.label) : undefined} onClose={() => setHistory(null)}>
        {history?.changes ? (
          <Timeline items={history.changes.map((c) => ({ key: c.id, children: <ChangeLine change={c} time={timeOf(c.at)} words={words} /> }))} />
        ) : (
          <Typography.Text type="secondary">{words.loading}</Typography.Text>
        )}
      </Drawer>
    </Flex>
  );
}
