import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarOutlined, EllipsisOutlined, UnorderedListOutlined, UserOutlined } from "@ant-design/icons";
import { Button, Flex, Typography } from "antd";
import { PageHeader } from "./page-header.js";
import { StatusPill } from "./status-pill.js";

const meta: Meta<typeof PageHeader> = {
  title: "Components/PageHeader",
  component: PageHeader,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The top of a page's content : Back, or on a page three or more levels deep the trail of the levels above it (`trail`, in place of Back; under 600px only its last step, with a back chevron), the title as the page's h1, its status, and the page's own actions on the right, with secondary actions under ⋯. Under 600px the actions become a bar fixed at the bottom of the screen, its buttons sharing the width, as the conversion table gives. With bottom tabs the bar sits directly above them, both visible, when the app's tab bar sets `--q-layout-bottom-tabs-height` . In quark.css: `q-page-header`, with `q-page-header__trail`.",
      },
    },
  },
  args: {
    title: "Job J-1042",
    back: { href: "#jobs", label: "Back to Jobs" },
    status: <StatusPill tone="progress">On the road</StatusPill>,
    actions: (
      <>
        <Button>Print</Button>
        <Button type="primary">Mark delivered</Button>
      </>
    ),
    more: [
      { key: "reassign", label: "Reassign" },
      { type: "divider" },
      { key: "cancel", label: "Cancel job", danger: true },
    ],
  },
  render: (args) => (
    <div style={{ padding: 16, minHeight: 240 }}>
      <PageHeader {...args} />
    </div>
  ),
};
export default meta;
type Story = StoryObj<typeof PageHeader>;

export const Desktop: Story = { globals: { viewport: { value: "desktop1440", isRotated: false } } };
export const Phone: Story = { name: "Phone 390: actions in a bottom bar", globals: { viewport: { value: "phone390", isRotated: false } } };
export const TitleOnly: Story = { args: { back: undefined, status: undefined, actions: undefined, more: undefined, title: "Jobs" } };

/** A page three levels deep, a customer's job: the levels above it as a trail over the title, in place of Back. */
const TRAIL = [
  { label: "Customers", href: "#customers" },
  { label: "Kestrel Joinery", href: "#kestrel" },
];
export const TrailDesktop: Story = {
  name: "Desktop 1440: the trail on a page three levels deep",
  args: { back: undefined, trail: TRAIL },
  globals: { viewport: { value: "desktop1440", isRotated: false } },
};
export const TrailPhone: Story = {
  name: "Phone 390: the trail's last step, with a back chevron",
  args: { back: undefined, trail: TRAIL },
  globals: { viewport: { value: "phone390", isRotated: false } },
};

/** A page long enough to scroll, so its last line meets the bar: the job's stops, one per line. */
function Stops() {
  return (
    <Flex vertical gap="var(--q-space-3)">
      {Array.from({ length: 24 }, (_, i) => (
        <Typography.Text key={i}>
          Stop {i + 1}: {["North yard", "Harbourline depot", "East warehouse", "Riverside office"][i % 4]}, {2 + (i % 5)} pallets
        </Typography.Text>
      ))}
    </Flex>
  );
}

/** A page longer than the screen with no bottom tabs: at its end the last stop sits just above the action bar. */
export const PhoneLongPage: Story = {
  name: "Phone 390: a long page, its last line above the bar",
  globals: { viewport: { value: "phone390", isRotated: false } },
  render: (args) => (
    <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)", background: "var(--q-color-ground)" }}>
      <PageHeader {...args} />
      <Stops />
    </Flex>
  ),
};

/** The tab bar's height: one tap target, plus the phone's safe area, which the tabs keep. */
const TABS_HEIGHT = "calc(var(--q-layout-tap-target) + env(safe-area-inset-bottom))";
const TABS = [
  { key: "jobs", label: "Jobs", icon: <UnorderedListOutlined /> },
  { key: "schedule", label: "Schedule", icon: <CalendarOutlined /> },
  { key: "people", label: "People", icon: <UserOutlined /> },
  { key: "more", label: "More", icon: <EllipsisOutlined /> },
];

/**
 * An app frame on a phone with bottom tabs: the tab bar is fixed at the very bottom and the frame sets
 * --q-layout-bottom-tabs-height to its height, so PageHeader's action bar sits directly above it. The frame
 * leaves room at the end of the page for its own tabs; PageHeader adds the room for its bar.
 */
export const PhoneWithTabs: Story = {
  name: "Phone 390: action bar above the bottom tabs",
  globals: { viewport: { value: "phone390", isRotated: false } },
  render: (args) => (
    <div style={{ ["--q-layout-bottom-tabs-height" as string]: TABS_HEIGHT, minHeight: "100vh", background: "var(--q-color-ground)" }}>
      <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)", paddingBottom: "calc(var(--q-space-4) + var(--q-layout-bottom-tabs-height))" }}>
        <PageHeader {...args} />
        <Stops />
      </Flex>
      <nav
        aria-label="Main"
        style={{
          position: "fixed",
          insetInline: 0,
          bottom: 0,
          zIndex: 10,
          display: "flex",
          boxSizing: "border-box",
          height: "var(--q-layout-bottom-tabs-height)",
          paddingBottom: "env(safe-area-inset-bottom)",
          background: "var(--q-color-surface)",
          borderTop: "1px solid var(--q-color-line)",
        }}
      >
        {TABS.map((t) => (
          <Button
            key={t.key}
            type="text"
            aria-current={t.key === "jobs" ? "page" : undefined}
            style={{ flex: 1, height: "100%", display: "flex", flexDirection: "column", gap: 0, color: t.key === "jobs" ? "var(--q-color-primary)" : undefined }}
          >
            {t.icon}
            <span style={{ fontSize: "var(--q-size-caption)" }}>{t.label}</span>
          </Button>
        ))}
      </nav>
    </div>
  ),
};
