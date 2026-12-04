// "Available/Navigation": Ant Design 6's navigation components as a PcL app uses them, under Quark's theme.
// Invented examples from a service desk and an approvals app. Docs and stories only: never part of a package
// archive.
import { CheckSquareOutlined, InboxOutlined, LogoutOutlined, SettingOutlined, TeamOutlined, UnorderedListOutlined } from "@ant-design/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Breadcrumb, Flex, Layout, Menu, Pagination, Steps, Tabs, Typography, type MenuProps } from "antd";
import { useState, type ReactNode } from "react";
import { Sidebar, type SidebarItem, type SidebarSection } from "../sidebar.js";

const meta: Meta = { title: "Available/Navigation", tags: ["!autodocs"], parameters: { layout: "fullscreen" } };
export default meta;
type Story = StoryObj;


const show = (s: Story) => (s.render as unknown as () => ReactNode)();

const AT = {
  phone: { viewport: { value: "phone390", isRotated: false } },
  desktop: { viewport: { value: "desktop1440", isRotated: false } },
} as const;


function Page({ children }: { children: ReactNode }) {
  return (
    <Flex vertical gap="var(--q-space-5)" style={{ padding: "var(--q-space-4)" }}>
      {children}
    </Flex>
  );
}

function State({ label, children, width }: { label: string; children: ReactNode; width?: number | string }) {
  return (
    <Flex vertical gap="var(--q-space-2)" style={{ width, maxWidth: "100%", minWidth: 0 }}>
      <Typography.Text type="secondary" style={{ fontSize: "var(--q-size-caption)" }}>
        {label}
      </Typography.Text>
      <div>{children}</div>
    </Flex>
  );
}


function Sheet({ children, minHeight }: { children: ReactNode; minHeight?: number }) {
  return (
    <Flex wrap gap="var(--q-space-5)" align="flex-start" style={{ minHeight }}>
      {children}
    </Flex>
  );
}

// The app's sidebar is Quark's Sidebar : headed sections, every
// item's icon with its label, a group that opens only while one of its pages is current, Settings and Log out
// at the foot. A service desk's jobs.
const SECTIONS: SidebarSection[] = [
  {
    key: "work",
    title: "Work",
    items: [
      { key: "inbox", label: "Inbox", icon: <InboxOutlined /> },
      { key: "tickets", label: "Tickets", icon: <UnorderedListOutlined />, children: [{ key: "open", label: "Open" }, { key: "waiting", label: "Waiting" }, { key: "resolved", label: "Resolved" }] },
      { key: "approvals", label: "Approvals", icon: <CheckSquareOutlined /> },
    ],
  },
  {
    key: "manage",
    title: "Manage",
    items: [{ key: "customers", label: "Customers", icon: <TeamOutlined /> }],
  },
];
const FOOTER: SidebarItem[] = [
  { key: "settings", label: "Settings", icon: <SettingOutlined /> },
  { key: "logout", label: "Log out", icon: <LogoutOutlined /> },
];


const TABS: MenuProps["items"] = ["Inbox", "Tickets", "Approvals", "Customers"].map((l) => ({ key: l.toLowerCase(), label: l }));

function SidebarSpecimen() {
  const [selected, setSelected] = useState("open");
  return (
    <Layout style={{ height: 600 }}>
      <Sidebar brand="Service desk" sections={SECTIONS} footer={FOOTER} selectedKey={selected} onSelect={setSelected} />
    </Layout>
  );
}

export const Menus: Story = {
  name: "Menu: Quark's Sidebar, and bottom tabs on a phone",
  render: () => (
    <Page>
      <Sheet>
        <State label="The app's sidebar: Quark's Sidebar, first item focused" width={240}>
          <SidebarSpecimen />
        </State>
        <State label="Bottom tabs on a phone: Ant's Menu, horizontal" width={390}>
          <Menu mode="horizontal" disabledOverflow defaultSelectedKeys={["tickets"]} items={TABS} style={{ justifyContent: "space-around", border: "1px solid var(--q-color-line)" }} />
        </State>
      </Sheet>
    </Page>
  ),
  play: async ({ userEvent }) => {
    await userEvent.tab();
  },
};

export const TabsStory: Story = {
  name: "Tabs: states",
  render: () => (
    <Page>
      <Sheet>
        <State label="Line tabs, with counts and a disabled tab" width={560}>
          <Tabs
            defaultActiveKey="open"
            items={[
              { key: "open", label: "Open (14)", children: "14 open tickets." },
              { key: "waiting", label: "Waiting (6)", children: "Tickets waiting for the customer." },
              { key: "resolved", label: "Resolved (212)", children: "Resolved tickets." },
              { key: "archived", label: "Archived", disabled: true, children: null },
            ]}
          />
        </State>
        <State label="Card tabs" width={560}>
          <Tabs
            type="card"
            defaultActiveKey="details"
            items={[
              { key: "details", label: "Details", children: "Contact, billing and opening hours." },
              { key: "tickets", label: "Tickets", children: "This customer's tickets." },
              { key: "notes", label: "Notes", children: "Notes." },
            ]}
          />
        </State>
      </Sheet>
    </Page>
  ),
};

const Breadcrumbs: Story = {
  name: "Breadcrumb",
  render: () => (
    <Sheet>
      <State label="Where a record sits" width={480}>
        <Breadcrumb items={[{ title: <a href="#customers">Customers</a> }, { title: <a href="#kestrel">Kestrel Joinery</a> }, { title: "T-5521" }]} />
      </State>
    </Sheet>
  ),
};

const Paginations: Story = {
  name: "Pagination: states",
  render: () => (
    <Sheet>
      <State label="Default, with total" width="100%">
        <Pagination total={212} defaultCurrent={3} showTotal={(t, [a, b]) => `${a} to ${b} of ${t} tickets`} showSizeChanger={false} />
      </State>
      <State label="Simple (phone)" width="100%">
        <Pagination simple total={212} defaultCurrent={3} />
      </State>
      <State label="Disabled" width="100%">
        <Pagination disabled total={212} defaultCurrent={3} showSizeChanger={false} />
      </State>
    </Sheet>
  ),
};

const REQUEST_STEPS = [
  { title: "Submitted", content: "09:12" },
  { title: "Team lead approved", content: "Sam Lee" },
  { title: "With Finance", content: "Since 11:05" },
  { title: "Ordered" },
];

export const StepsStory: Story = {
  name: "Steps: states",
  render: () => (
    <Page>
      <State label="In progress" width="100%">
        <Steps current={2} items={REQUEST_STEPS} />
      </State>
      <State label="Failed at a step" width="100%">
        <Steps current={2} status="error" items={[REQUEST_STEPS[0]!, REQUEST_STEPS[1]!, { title: "Sent back by Finance", content: "No quote attached" }, REQUEST_STEPS[3]!]} />
      </State>
      <State label="Small, for a form in steps" width="100%">
        <Steps size="small" current={1} items={[{ title: "Details" }, { title: "Items" }, { title: "Check and submit" }]} />
      </State>
    </Page>
  ),
};

export const StepsOnPhone: Story = {
  name: "Phone 390: Steps stack vertically",
  globals: AT.phone,
  render: () => (
    <div style={{ padding: "var(--q-space-4)" }}>
      <Steps current={2} orientation="vertical" items={REQUEST_STEPS} />
    </div>
  ),
};

export const BreadcrumbAndPagination: Story = {
  name: "Breadcrumb and Pagination: states",
  render: () => (
    <Page>
      {show(Breadcrumbs)}
      {show(Paginations)}
    </Page>
  ),
};
