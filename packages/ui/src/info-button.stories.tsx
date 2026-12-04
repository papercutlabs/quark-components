import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge, Flex } from "antd";
import { InfoButton } from "./info-button.js";

const meta: Meta<typeof InfoButton> = {
  title: "Components/InfoButton",
  component: InfoButton,
  parameters: {
    docs: {
      description: {
        component:
          "The home of an explanation : an icon-only info button beside the element it explains, named by `label`. With a mouse it opens on hover and on keyboard focus; on a touch screen a tap opens it and a tap outside closes it. The label stays a label; the sentence goes here.",
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof InfoButton>;

export const BesideAStatus: Story = {
  render: () => (
    <Flex align="center" gap="var(--q-space-1)" style={{ paddingTop: 80 }}>
      <Badge status="warning" text="Location off" />
      <InfoButton label="About Location off">Arrival will not record itself while location is off. Press Arrived on site.</InfoButton>
    </Flex>
  ),
};
