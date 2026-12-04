import type { Meta, StoryObj } from "@storybook/react-vite";
import { App, Badge, Button } from "antd";
import { SettingsRow, SettingsShell } from "./settings.js";

const meta: Meta<typeof SettingsShell> = {
  title: "Components/Settings",
  parameters: {
    docs: {
      description: {
        component:
          "SettingsShell renders Account, Device, App and supplied sections in one column. `SettingsSection` and `SettingsRow` build an app's sections; `focus` opens Settings at one section, as a \"Printer off\" status elsewhere does. The code behind Device and Printer is the app's or silicon-android's.",
      },
    },
  },
  globals: { viewport: { value: "phone390", isRotated: false } },
  render: (args) => {
    const { message } = App.useApp();
    return (
      <SettingsShell
        {...args}
        account={{ name: "Sam Lee", signedInAs: "+44 7911 123456", onLogOut: () => void message.info("Logged out") }}
        app={{ version: "1.4.2", update: { version: "1.4.3", onUpdate: () => void message.info("Updating") } }}
      />
    );
  },
};
export default meta;
type Story = StoryObj<typeof SettingsShell>;

export const Defaults: Story = {
  name: "Account, Device, App and an app's Printer section",
  args: {
    device: (
      <>
        <SettingsRow label="Location" value={<Badge status="success" text="Allowed" />} />
        <SettingsRow label="Notifications" value={<Badge status="warning" text="Off" />} action={<Button>Turn on</Button>} />
      </>
    ),
    sections: [
      {
        key: "printer",
        title: "Printer",
        content: (
          <>
            <SettingsRow label="Paired printer" value="Slip printer 2" action={<Button>Change</Button>} />
            <SettingsRow label="Status" value={<Badge status="error" text="Off" />} action={<Button>Reconnect</Button>} />
          </>
        ),
      },
    ],
  },
};

export const OpenedAtPrinter: Story = { name: "Opened at Printer", args: { ...Defaults.args, focus: "printer", back: { href: "#today", label: "Back to Today" } } };
export const AccountAndAppOnly: Story = { name: "An app that drops Device", args: {} };
