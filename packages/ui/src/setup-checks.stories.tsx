import type { Meta, StoryObj } from "@storybook/react-vite";
import { App, Flex } from "antd";
import { useState } from "react";
import { PageHeader } from "./page-header.js";
import { SettingsRow, SettingsShell } from "./settings.js";
import { SetupChecks, type SetupCheck } from "./setup-checks.js";

// Invented example checks in plain words: no client's app, no client's copy.
const LOCATION_OFF: SetupCheck = { key: "location", label: "Location", state: "action", tone: "danger", actionText: "Off", reason: "The office can't see where you are. Tap to turn it on." };
const LOCATION_ON: SetupCheck = { key: "location", label: "Location", state: "ok", okText: "On" };
const NOTIFICATIONS_ON: SetupCheck = { key: "notifications", label: "Notifications", state: "ok", okText: "On" };
const BATTERY_LIMITS: SetupCheck = { key: "battery", label: "Battery saving", state: "action", actionText: "Limits the app", reason: "The phone may close this app while you drive. Tap to fix." };
const BATTERY_OK: SetupCheck = { key: "battery", label: "Battery saving", state: "ok", okText: "Allowed" };
const PRINTER_ON: SetupCheck = { key: "printer", label: "Printer", state: "ok", okText: "Connected" };
const DND_NEEDED: SetupCheck = { key: "dnd", label: "Do Not Disturb access", state: "action", actionText: "Not allowed", reason: "Alerts are silenced in Do Not Disturb. Tap to let them through." };

const meta: Meta = {
  title: "Components/SetupChecks",
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The device conditions an app needs, one line each, with a tap to fix. The name is on the left and the status, a dot and a word, on the right. A row that needs action adds a muted reason line, what is wrong and what to do in the user's words, and is one button: tapping it calls the check's `onFix`, and the row shows \"Checking\", keeps focus and ignores taps until a returned promise settles. Healthy rows stay one line and are not interactive. Reading the device is the app's job: pass fresh `checks` when the status changes, and read the status again when the app returns to the foreground. `title` adds a heading and a card, as a Settings section; inside `SettingsShell`'s `device`, omit it. In quark.css: `q-checks` and `q-check`.",
      },
    },
  },
};
export default meta;
type Story = StoryObj;

/** A phone app's guided setup: the checks, each fixed in place, and the app's own copy. */
function Setup({ initial, title = "This phone" }: { initial: SetupCheck[]; title?: string }) {
  const { message } = App.useApp();
  const [checks, setChecks] = useState(initial);
  // Stands in for the app's native plugin: the fix "opens Settings", and the app reads the status again on return.
  const withFix = checks.map((c) =>
    c.state === "action"
      ? {
          ...c,
          onFix: () =>
            new Promise<void>((done) =>
              setTimeout(() => {
                setChecks((all) => all.map((x) => (x.key === c.key ? { ...x, state: "ok" as const, okText: x.key === "dnd" ? "Allowed" : "On" } : x)));
                void message.success(`${c.label} fixed`);
                done();
              }, 900),
            ),
        }
      : c,
  );
  return (
    <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)", maxWidth: "var(--q-layout-column-width)" }}>
      <PageHeader title="Set up this phone" />
      <SetupChecks title={title} checks={withFix} />
    </Flex>
  );
}

const PHONE = { viewport: { value: "phone390", isRotated: false } } as const;
const DESKTOP = { viewport: { value: "desktop1440", isRotated: false } } as const;

/** Every check is ok: four lines, one each, nothing to tap. */
export const AllOkPhone: Story = { name: "All ok at 390", globals: PHONE, render: () => <Setup initial={[LOCATION_ON, NOTIFICATIONS_ON, BATTERY_OK, PRINTER_ON]} /> };

/** Two checks need action: each says what is wrong and what to do, and the whole row is the fix. */
export const TwoNeedActionPhone: Story = { name: "Two need action at 390", globals: PHONE, render: () => <Setup initial={[LOCATION_OFF, NOTIFICATIONS_ON, BATTERY_LIMITS, PRINTER_ON]} /> };

/** The fix for Location is running: the row shows "Checking", drops its chevron and ignores taps until the fix settles. */
export const BusyPhone: Story = {
  name: "One busy at 390",
  globals: PHONE,
  render: () => (
    <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)", maxWidth: "var(--q-layout-column-width)" }}>
      <PageHeader title="Set up this phone" />
      <SetupChecks
        title="This phone"
        // A fix that has not come back yet: the app is still waiting on the phone's Settings page.
        checks={[{ ...LOCATION_OFF, onFix: () => new Promise<void>(() => {}) }, NOTIFICATIONS_ON, { ...BATTERY_LIMITS, onFix: () => {} }, PRINTER_ON]}
      />
    </Flex>
  ),
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>("button.qr-check")?.click();
  },
};

/** An alert channel that Do Not Disturb silences: the user grants access themselves, through a deep link the app opens. */
export const DoNotDisturbPhone: Story = {
  name: "Do Not Disturb access at 390",
  globals: PHONE,
  render: () => <Setup title="Alerts" initial={[NOTIFICATIONS_ON, { ...BATTERY_OK, okText: "Unrestricted" }, DND_NEEDED]} />,
};

/** In Settings under Device, with no title of its own: the Device section is SettingsShell's. */
function InSettings() {
  const { message } = App.useApp();
  return (
    <Flex vertical style={{ padding: "var(--q-space-4)" }}>
      <SettingsShell
        account={{ name: "Sam Lee", signedInAs: "+44 7700 900123", onLogOut: () => void message.info("Logged out") }}
        device={<SetupChecks checks={[{ ...LOCATION_OFF, onFix: () => void message.info("Opens Location settings") }, NOTIFICATIONS_ON, { ...BATTERY_LIMITS, onFix: () => void message.info("Opens Battery settings") }]} />}
        app={{ version: "1.4.2" }}
        sections={[{ key: "printer", title: "Printer", content: <SettingsRow label="Paired printer" value="Slip printer 2" /> }]}
      />
    </Flex>
  );
}

/** Settings at 390: the checks are the Device section. */
export const InSettingsPhone: Story = { name: "In Settings at 390", globals: PHONE, render: () => <InSettings /> };

/** Settings at 1440: the same single column, capped at the column width. */
export const InSettingsDesktop: Story = { name: "In Settings at 1440", globals: DESKTOP, render: () => <InSettings /> };

/** Two need action at 1440: a setup screen opened on a wide screen keeps its one column. */
export const TwoNeedActionDesktop: Story = { name: "Two need action at 1440", globals: DESKTOP, render: () => <Setup initial={[LOCATION_OFF, NOTIFICATIONS_ON, BATTERY_LIMITS, PRINTER_ON]} /> };

/** At 320, the narrowest phone: a long label wraps rather than being cut. */
export const NarrowPhone: Story = {
  name: "Long label at 320",
  globals: { viewport: { value: "small320", isRotated: false } },
  render: () => <Setup title="Alerts" initial={[NOTIFICATIONS_ON, DND_NEEDED, { ...DND_NEEDED, key: "dnd-ok", state: "ok", okText: "Allowed" }]} />,
};
