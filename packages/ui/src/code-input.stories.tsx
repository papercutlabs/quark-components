import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { CodeInput } from "./code-input.js";

const meta: Meta<typeof CodeInput> = {
  title: "Components/CodeInput",
  component: CodeInput,
  parameters: {
    docs: {
      description: {
        component:
          "Ant's Input.OTP: one box per digit. Only digits are kept, the phone offers its numeric keyboard, and an SMS code offered by the phone (autocomplete one-time-code) or a pasted code fills every box.",
      },
    },
  },
  render: (args) => {
    const [value, setValue] = useState(args.value ?? "");
    return (
      <div style={{ maxWidth: "var(--q-layout-column-width)" }}>
        <CodeInput {...args} value={value} onChange={setValue} />
        <p>Value: {value || "(empty)"}</p>
      </div>
    );
  },
};
export default meta;
type Story = StoryObj<typeof CodeInput>;

export const Empty: Story = {};
export const PartlyTyped: Story = { args: { value: "246" } };
export const Complete: Story = { args: { value: "246810" } };
export const FourDigits: Story = { args: { length: 4 } };
export const Disabled: Story = { args: { disabled: true, value: "246810" } };

/** A pasted code fills every box; letters and spaces in it are dropped. */
export const PastedCode: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getAllByRole("textbox")[0]!);
    await userEvent.paste("24 68 10");
  },
};
