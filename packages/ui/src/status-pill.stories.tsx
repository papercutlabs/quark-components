import type { Meta, StoryObj } from "@storybook/react-vite";
import { Flex } from "antd";
import { StatusPill } from "./status-pill.js";
import { markup } from "./class-markup.js";
import "./quark.css";

const meta: Meta<typeof StatusPill> = {
  title: "Components/StatusPill",
  component: StatusPill,
  parameters: {
    docs: {
      description: {
        component:
          "Ant's Badge with a dot in the tone's token colour and text. In quark.css: `q-status` with a `q-status__dot` and its tone, or `q-pill` with its tone modifier.",
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof StatusPill>;

export const Tones: Story = {
  render: () => (
    <Flex gap="var(--q-space-2)" wrap>
      <StatusPill tone="neutral">Draft</StatusPill>
      <StatusPill tone="progress">On the road</StatusPill>
      <StatusPill tone="warning">Waiting</StatusPill>
      <StatusPill tone="danger">Failed</StatusPill>
      <StatusPill tone="success">Delivered</StatusPill>
    </Flex>
  ),
};

const htmlStatus = [markup.pillNeutral, markup.pillDanger, markup.pillWarning, markup.pillSuccess].join("\n");

export const HtmlTones: Story = {
  render: () => <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-start" }} dangerouslySetInnerHTML={{ __html: htmlStatus }} />,
  parameters: { docs: { source: { code: htmlStatus, language: "html" } } },
};
