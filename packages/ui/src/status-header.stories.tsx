import { CarOutlined } from "@ant-design/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Flex } from "antd";
import { StatusHeader } from "./status-header.js";

const meta: Meta<typeof StatusHeader> = {
  title: "Components/StatusHeader",
  component: StatusHeader,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A screen's one main state as one full-width block: the live job, done or failed, at most one per screen. It is the screen's standing state, such as a live job: never a report of one click's result; when an action changes the screen's standing state, the block shows the new state . A deep colour from the theme (`--q-block-<tone>`, deepened until white text reads at 4.5:1), the word and an icon from the set inline at title size, and a light hairline along its top so it keeps an edge where it meets the phone's status bar. In quark.css: `q-status-header`.",
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof StatusHeader>;

export const Delivered: Story = { args: { tone: "success", title: "Delivered", detail: "Signed by A. Tan" } };
export const LiveJob: Story = { args: { tone: "neutral", icon: <CarOutlined />, title: "On the road", detail: "To North depot", actions: <Button>Arrived</Button> } };
export const Failed: Story = { args: { tone: "danger", title: "Not delivered", detail: "Site closed" } };

/** A product's own state: the tone "state:<name>" draws that state's band, deepened for white text. Under the synthetic tokens "state:open" is its own colour; a theme without the state falls back to the neutral block. */
export const ProductState: Story = { args: { tone: "state:open", title: "On the road", detail: "To North depot" } };

/** Every tone, for the contrast probe: white text on each block. */
export const AllTones: Story = {
  render: () => (
    <Flex vertical gap="var(--q-space-4)" className="probe-status-headers">
      <StatusHeader tone="neutral" title="On the road" detail="J-1042" />
      <StatusHeader tone="progress" title="Loading" detail="J-1042" />
      <StatusHeader tone="success" title="Delivered" detail="J-1042" />
      <StatusHeader tone="warning" title="Waiting" detail="J-1042" />
      <StatusHeader tone="danger" title="Not delivered" detail="J-1042" />
    </Flex>
  ),
};

/** At 390, under a status bar of the block's own colour: the hairline keeps the edge. */
export const UnderAStatusBar: Story = {
  globals: { viewport: { value: "phone390", isRotated: false } },
  render: () => (
    <Flex vertical>
      <div aria-hidden="true" style={{ height: 24, background: "var(--q-block-success)" }} />
      <StatusHeader tone="success" title="Delivered" detail="11:15" />
    </Flex>
  ),
};

/** `underStatusBar`: a header at the very top of an edge-to-edge phone app. It runs up under the phone's status bar, its colour behind the bar and its content padded down by `env(safe-area-inset-top)`, with no top line. In quark.css: `q-status-header--under-status-bar`. */
export const UnderTheStatusBarFullBleed: Story = {
  globals: { viewport: { value: "phone390", isRotated: false } },
  args: { tone: "success", title: "Delivered", detail: "11:15", underStatusBar: true },
};
