import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, DatePicker, Flex, Input, Select, Space } from "antd";

const meta: Meta = {
  title: "Components/Field with a button",
  parameters: {
    docs: {
      description: {
        component:
          "A compound control (Ant's Space.Compact) is sized as a whole . At phone width `ThemeProvider` gives every field 16px, so iOS Safari does not zoom, and gives a button joined to a field the same 16px, so the input and its attached button match. Nothing to import: it is part of the theme (`phoneCompactCss` for a product without ThemeProvider). In quark.css: `q-compact`.",
      },
    },
  },
  globals: { viewport: { value: "phone390", isRotated: false } },
};
export default meta;
type Story = StoryObj;

export const AtPhoneWidth: Story = {
  name: "Phone 390: field and button at 16px",
  render: () => (
    <Flex vertical gap="var(--q-space-4)" style={{ maxWidth: 360 }}>
      <Space.Compact block>
        <Input aria-label="Ticket number" placeholder="Ticket number" />
        <Button>Find</Button>
      </Space.Compact>
      <Space.Compact block>
        <Select aria-label="Country" defaultValue="sg" options={[{ value: "sg", label: "+65" }]} style={{ width: 96 }} />
        <Input aria-label="Mobile number" placeholder="Mobile number" />
        <Button type="primary">Send</Button>
      </Space.Compact>
      <Space.Compact block>
        <DatePicker aria-label="Day" />
        <Button>Today</Button>
      </Space.Compact>
    </Flex>
  ),
};

export const AtDesktopWidth: Story = { ...AtPhoneWidth, name: "Desktop 1440: Ant's own sizes", globals: { viewport: { value: "desktop1440", isRotated: false } } };
