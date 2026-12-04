import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "antd";
import { useState } from "react";
import { LoginCodePanel } from "./login-code-panel.js";

const meta: Meta<typeof LoginCodePanel> = {
  title: "Components/LoginCodePanel",
  component: LoginCodePanel,
  render: (args) => {
    const [code, setCode] = useState("");
    return <LoginCodePanel {...args} code={code} onCodeChange={setCode} />;
  },
  // A sign-in panel sits in the layout column, so on a wide canvas it does not stretch across the page.
  decorators: [(Story) => <div style={{ maxWidth: "var(--q-layout-column-width)" }}><Story /></div>],
  args: { phone: "+447911123456", onUseDifferentNumber: () => undefined, onResend: () => undefined, onSubmit: () => undefined },
};
export default meta;
type Story = StoryObj<typeof LoginCodePanel>;

export const Desktop: Story = {
  decorators: [(Story) => <div style={{ maxWidth: "var(--q-layout-column-width)" }}><Card title="Sign in"><Story /></Card></div>],
};

/** A 390px-wide phone: the two links wrap onto separate lines with a gap instead of touching. */
export const Phone390: Story = {
  name: "Phone, 390px",
  decorators: [(Story) => <div className="probe-phone-390" style={{ width: 390, boxSizing: "border-box", padding: 24 }}><Card title="Sign in"><Story /></Card></div>],
};

export const ResendCountdown: Story = { args: { resendInSeconds: 42 } };
export const Busy: Story = { args: { busy: true } };
export const WithError: Story = { args: { error: "That code is not right. Check the SMS and try again." } };

/** The app's own waiting line, passed as codeSentText in place of the language's default. */
export const CustomCodeSentLine: Story = {
  name: "Custom code-sent line",
  args: { codeSentText: "If this number is registered, a code is on its way." },
};
