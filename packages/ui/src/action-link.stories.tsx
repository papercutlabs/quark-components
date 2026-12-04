import type { Meta, StoryObj } from "@storybook/react-vite";
import { Flex, Form, Select } from "antd";
import { ActionLink } from "./action-link.js";

const meta: Meta<typeof ActionLink> = {
  title: "Components/ActionLink",
  component: ActionLink,
  parameters: {
    docs: {
      description: {
        component:
          "A link-style action : words alone, in the primary colour, always underlined. `ThemeProvider` underlines every link-style Button, so `<Button type=\"link\">` gets the same; `ActionLink` adds `inline`, which drops the side padding for an action beside a label or in a line of text. A product that themes Ant without ThemeProvider passes `linkButtonStyles` to its ConfigProvider as `button={{ styles: linkButtonStyles }}`. In quark.css: `q-button q-button--link`, plus `q-button--inline`.",
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof ActionLink>;

export const Default: Story = { args: { children: "New place" } };
export const Inline: Story = { args: { children: "Change", inline: true } };
export const Danger: Story = { args: { children: "Remove photo", danger: true } };
export const Disabled: Story = { args: { children: "Attach photo", disabled: true } };

/** Beside a field's label, inline: its words line up with the label's. */
export const BesideALabel: Story = {
  render: () => (
    <Form layout="vertical" style={{ maxWidth: 360 }}>
      <Form.Item
        label={
          <Flex gap="var(--q-space-3)" align="baseline">
            <span>Deliver to</span>
            <ActionLink inline size="small">
              New place
            </ActionLink>
          </Flex>
        }
      >
        <Select aria-label="Deliver to" placeholder="Place" options={[{ value: "north", label: "North depot" }]} />
      </Form.Item>
    </Form>
  ),
};
