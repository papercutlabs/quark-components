import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Form } from "antd";
import { useState } from "react";
import { Flag } from "./flag.js";
import { COUNTRIES } from "./phone.js";
import { PhoneInput, phoneRules } from "./phone-input.js";

const meta: Meta<typeof PhoneInput> = {
  title: "Components/PhoneInput",
  component: PhoneInput,
  args: { defaultCountry: "GB", placeholder: "07911 123456" },
  render: (args) => {
    const [value, setValue] = useState(args.value ?? "");
    return (
      <div style={{ maxWidth: 360 }}>
        <PhoneInput {...args} value={value} onChange={setValue} />
        <p>Stored value: {value || "(empty)"}</p>
      </div>
    );
  },
};
export default meta;
type Story = StoryObj<typeof PhoneInput>;

export const Empty: Story = {};
export const Filled: Story = { args: { value: "+447911123456" } };
export const AnotherCountry: Story = { args: { defaultCountry: "SG", placeholder: "9123 4567", value: "+6591234567" } };
export const Large: Story = { args: { size: "large" } };
export const Disabled: Story = { args: { disabled: true, value: "+447911123456" } };

export const InAFormWithItsRule: Story = {
  render: (args) => (
    <Form layout="vertical" style={{ maxWidth: 360 }} initialValues={{ phone: "+65912345678" }}>
      <Form.Item label="Mobile number" name="phone" rules={phoneRules({ required: true, country: args.defaultCountry })}>
        <PhoneInput defaultCountry={args.defaultCountry} />
      </Form.Item>
      <Button htmlType="submit" type="primary">
        Save
      </Button>
    </Form>
  ),
};

/** The country list open: each option is the flag (an SVG, loaded only when shown), the country name and the calling code. */
export const CountryListOpen: Story = {
  args: { defaultCountry: "SG", placeholder: "9123 4567" },
  play: async ({ canvas, userEvent }) => {
    const picker = canvas.getByRole("combobox", { name: "Country" });
    await userEvent.click(picker);
    await userEvent.keyboard("{ArrowDown}");
  },
};

/** How options read in the country list, including flags with white areas (Japan, Singapore), which the faint outline keeps visible. */
export const CountryOptions: Story = {
  render: () => (
    <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
      {COUNTRIES.filter((c) => ["SG", "GB", "JP", "US", "MY", "CY"].includes(c.code)).map((c) => (
        <li key={c.code} style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Flag country={c.code} />
          <span>
            {c.name} <span style={{ opacity: 0.55 }}>{c.callingCode}</span>
          </span>
        </li>
      ))}
    </ul>
  ),
};
