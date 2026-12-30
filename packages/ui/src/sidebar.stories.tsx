import { CalendarOutlined, FileTextOutlined, LogoutOutlined, SettingOutlined, TeamOutlined, UnorderedListOutlined } from "@ant-design/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Card, Flex, Layout, Typography } from "antd";
import { useState } from "react";
import { PageHeader } from "./page-header.js";
const AT = { phone: { viewport: { value: "phone390", isRotated: false } }, desktop: { viewport: { value: "desktop1440", isRotated: false } } } as const;
import { Sidebar, type SidebarItem, type SidebarSection } from "./sidebar.js";
import { useTokens } from "./theme-provider.js";

// Neutral example data: an example operations app with two jobs sections and a management group.
const SECTIONS: SidebarSection[] = [
  {
    key: "work",
    title: "Work",
    items: [
      { key: "jobs", label: "Jobs", icon: <UnorderedListOutlined /> },
      { key: "schedule", label: "Schedule", icon: <CalendarOutlined /> },
      { key: "invoices", label: "Invoices", icon: <FileTextOutlined /> },
    ],
  },
  {
    key: "manage",
    title: "Manage",
    items: [
      {
        key: "management",
        label: "Management",
        icon: <TeamOutlined />,
        children: [
          { key: "people", label: "People" },
          { key: "customers", label: "Customers" },
          { key: "places", label: "Places" },
          { key: "vehicles", label: "Vehicles" },
        ],
      },
    ],
  },
];
const FOOTER: SidebarItem[] = [
  { key: "settings", label: "Settings", icon: <SettingOutlined /> },
  { key: "logout", label: "Log out", icon: <LogoutOutlined /> },
];
const TITLES: Record<string, string> = Object.fromEntries(
  [...SECTIONS.flatMap((s) => s.items.flatMap((i) => [i, ...(i.children ?? [])])), ...FOOTER].map((i) => [i.key, i.label]),
);

/** The sidebar as the frame of an app screen at full height: the product's name from the tokens, or an example name. */
function AppFrame({ start }: { start: string }) {
  const [selected, setSelected] = useState(start);
  const name = useTokens().product?.name ?? "Example Works";
  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sidebar brand={name} sections={SECTIONS} footer={FOOTER} selectedKey={selected} onSelect={setSelected} />
      <Layout.Content style={{ background: "var(--q-color-ground)", minWidth: 0, overflow: "auto" }}>
        <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-5)" }}>
          <PageHeader title={TITLES[selected] ?? "Jobs"} actions={<Button type="primary">New</Button>} />
          <Card>
            <Typography.Text>Twelve open, three due today.</Typography.Text>
          </Card>
        </Flex>
      </Layout.Content>
    </Layout>
  );
}

const meta: Meta<typeof Sidebar> = {
  title: "Components/Sidebar",
  component: Sidebar,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The left sidebar for a role with two or more jobs, and the app's frame . Always open at 240px on a desktop, never collapsed to a rail. Its background is the brand's deep colour (the tokens' `base.sidebar`, or derived from the primary, with a gradient), the product's name stands at the top as text in white, sections carry small muted capital headings, every item shows its icon with its label, and the current page is a solid pill in a brighter brand colour. A group such as Management opens only while one of its pages is current; choosing the group while it is closed selects its first page. Settings and Log out sit at the foot. In quark.css: `q-sidebar`.",
      },
    },
  },
  globals: AT.desktop,
};
export default meta;
type Story = StoryObj<typeof Sidebar>;

export const Neutral1440: Story = { name: "Neutral at 1440", globals: { ...AT.desktop, tokens: "neutral" }, render: () => <AppFrame start="jobs" /> };
export const Pcl1440: Story = { name: "PcL house at 1440", globals: { ...AT.desktop, tokens: "pcl" }, render: () => <AppFrame start="jobs" /> };
export const Synthetic1440: Story = { name: "Synthetic product at 1440", globals: { ...AT.desktop, tokens: "synthetic" }, render: () => <AppFrame start="jobs" /> };
/** Under 600px: the items as tabs at the bottom of the screen; the group's pages, Settings and Log out are under More. */
export const Phone390: Story = { name: "Bottom tabs at 390", globals: AT.phone, render: () => <AppFrame start="jobs" /> };
export const PhoneMoreCurrent: Story = { name: "Bottom tabs at 390, a page under More", globals: AT.phone, render: () => <AppFrame start="customers" /> };
export const PhoneMoreOpen: Story = {
  name: "Bottom tabs at 390, More open",
  globals: AT.phone,
  render: () => <AppFrame start="customers" />,
  play: async ({ canvas, userEvent }) => {
    // On a wide screen it is the sidebar, which has no More.
    const more = canvas.queryByRole("button", { name: "More" });
    if (more) await userEvent.click(more);
  },
};
const FIVE_TABS: SidebarItem[] = [
  { key: "todo", label: "To do (14)", icon: <UnorderedListOutlined /> },
  { key: "deliveries", label: "My deliveries", icon: <CalendarOutlined /> },
  { key: "customers", label: "Customers", icon: <TeamOutlined /> },
  { key: "invoices", label: "Invoices", icon: <FileTextOutlined /> },
  { key: "settings", label: "Settings", icon: <SettingOutlined /> },
];
/** Five tabs on the narrowest phone: a label with no room on one line takes two, and none is cut. */
export const PhoneFiveTabs: Story = {
  name: "Five bottom tabs at 320",
  globals: { viewport: { value: "small320", isRotated: false } },
  render: function FiveTabs() {
    const [selected, setSelected] = useState("deliveries");
    return (
      <Flex vertical style={{ padding: "var(--q-space-4)" }}>
        <Sidebar brand="Example Works" sections={[{ key: "all", items: FIVE_TABS }]} selectedKey={selected} onSelect={setSelected} />
        <PageHeader title="My deliveries" actions={<Button type="primary">New</Button>} />
      </Flex>
    );
  },
};
export const GroupOpensWhenCurrent: Story = { name: "Group opens when current", render: () => <AppFrame start="customers" /> };
