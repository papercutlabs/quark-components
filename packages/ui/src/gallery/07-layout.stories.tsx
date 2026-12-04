
import { CalendarOutlined, HomeOutlined, InboxOutlined, SettingOutlined, UnorderedListOutlined } from "@ant-design/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Card, Col, Divider, Flex, Grid, Input, Layout, Menu, Row, Space, Statistic, Typography } from "antd";
import { useState, type ReactNode } from "react";
import { PageHeader } from "../page-header.js";
import { Sidebar, type SidebarItem, type SidebarSection } from "../sidebar.js";

const meta: Meta = { title: "Available/Layout", tags: ["!autodocs"], parameters: { layout: "fullscreen" } };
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


const SECTIONS: SidebarSection[] = [
  {
    key: "work",
    title: "Work",
    items: [
      { key: "today", label: "Today", icon: <HomeOutlined /> },
      { key: "bookings", label: "Bookings", icon: <CalendarOutlined /> },
      { key: "requests", label: "Requests", icon: <UnorderedListOutlined /> },
      { key: "tickets", label: "Tickets", icon: <InboxOutlined /> },
    ],
  },
];
const FOOTER: SidebarItem[] = [{ key: "settings", label: "Settings", icon: <SettingOutlined /> }];
const TABS = SECTIONS[0]!.items.map((i) => ({ key: i.key, label: i.label }));

const KPIS = [
  { title: "Waiting for your approval", value: "$4,797.35" },
  { title: "Open tickets", value: "38" },
  { title: "Rooms free now", value: "5" },
  { title: "Answered within a day", value: "96.4%" },
];

function Kpis() {
  return (
    <Row gutter={[16, 16]}>
      {KPIS.map((k) => (
        <Col key={k.title} xs={24} sm={12} xl={6}>
          <Card size="small">
            <Statistic title={k.title} value={k.value} />
          </Card>
        </Col>
      ))}
    </Row>
  );
}


const TABS_HEIGHT = "calc(var(--q-layout-tap-target) + env(safe-area-inset-bottom))";

function AppFrame() {
  const screens = Grid.useBreakpoint();
  const phone = !screens.md;
  const [selected, setSelected] = useState("today");
  return (
    <Layout style={{ minHeight: "100vh", ...(phone ? { ["--q-layout-bottom-tabs-height" as string]: TABS_HEIGHT } : {}) }}>
      {phone ? null : <Sidebar brand="Office desk" sections={SECTIONS} footer={FOOTER} selectedKey={selected} onSelect={setSelected} />}
      <Layout>
        <Layout.Content style={{ background: "var(--q-color-ground)", minWidth: 0, paddingBottom: phone ? "var(--q-layout-bottom-tabs-height)" : undefined }}>
          <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)" }}>
            <PageHeader title="Today" actions={<Button type="primary">New booking</Button>} />
            <Kpis />
          </Flex>
        </Layout.Content>
        {phone ? (
          <Layout.Footer
            style={{
              position: "fixed",
              insetInline: 0,
              bottom: 0,
              zIndex: 10,
              boxSizing: "border-box",
              height: "var(--q-layout-bottom-tabs-height)",
              padding: "0 0 env(safe-area-inset-bottom)",
              background: "var(--q-color-surface)",
              borderTop: "1px solid var(--q-color-line)",
            }}
          >
            <nav aria-label="Main">
              <Menu
                mode="horizontal"
                disabledOverflow
                selectedKeys={[selected]}
                onSelect={({ key }) => setSelected(key)}
                items={TABS}
                style={{ justifyContent: "space-around", borderBottom: 0, lineHeight: "calc(var(--q-layout-tap-target) - 1px)" }}
              />
            </nav>
          </Layout.Footer>
        ) : null}
      </Layout>
    </Layout>
  );
}

export const AppLayoutDesktop: Story = { name: "Layout: sidebar on a wide screen, bottom tabs on a phone", globals: AT.desktop, render: () => <AppFrame /> };

export const GridStory: Story = {
  name: "Grid: Row and Col",
  globals: AT.desktop,
  render: () => (
    <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)" }}>
      <Typography.Text type="secondary">Four across from 1200px, two across from 576px, one on a phone.</Typography.Text>
      <Kpis />
    </Flex>
  ),
};

const SpaceStory: Story = {
  name: "Space and Flex",
  render: () => (
    <Flex vertical gap="var(--q-space-5)">
      <State label="Space: a row of buttons, small gap">
        <Space size="small">
          <Button>Print</Button>
          <Button>Email</Button>
          <Button type="primary">Submit</Button>
        </Space>
      </State>
      <State label="Space with a separator">
        <Space separator={<Divider orientation="vertical" />}>
          <Typography.Link underline href="#a">Contacts</Typography.Link>
          <Typography.Link underline href="#b">Tickets</Typography.Link>
          <Typography.Link underline href="#c">History</Typography.Link>
        </Space>
      </State>
      <State label="Space.Compact: a field and its button joined">
        <Space.Compact>
          <Input placeholder="Discount code" aria-label="Discount code" style={{ width: 180 }} />
          <Button>Apply</Button>
        </Space.Compact>
      </State>
      <State label="Flex: a row, a label left and actions right, wrapping on a narrow screen (a page's own title and actions are Quark's PageHeader)" width="100%">
        <Flex justify="space-between" align="center" wrap gap="var(--q-space-2)" style={{ border: "1px dashed var(--q-color-line)", padding: "var(--q-space-3)" }}>
          <Typography.Text strong>3 tickets selected</Typography.Text>
          <Flex gap="var(--q-space-2)">
            <Button>Pass to another team</Button>
            <Button type="primary">Resolve 3</Button>
          </Flex>
        </Flex>
      </State>
      <State label="Flex vertical: a stack with one gap" width={320}>
        <Flex vertical gap="var(--q-space-2)" style={{ border: "1px dashed var(--q-color-line)", padding: "var(--q-space-3)" }}>
          <span>T-5521 · Can't print invoices</span>
          <span>T-5522 · New starter needs an email account</span>
          <span>T-5523 · Door entry on floor 2</span>
        </Flex>
      </State>
    </Flex>
  ),
};

const DividerStory: Story = {
  name: "Divider",
  render: () => (
    <Flex vertical style={{ maxWidth: 560 }}>
      <Typography.Text>Billing: 30 days, invoices to accounts@kestrel.example.</Typography.Text>
      <Divider />
      <Typography.Text>Opening hours: weekdays, 08:00 to 16:00.</Typography.Text>
      <Divider titlePlacement="start">Older notes</Divider>
      <Typography.Text type="secondary">Moved premises in March 2026.</Typography.Text>
      <Divider dashed />
      <Flex align="center">
        <span>Draft</span>
        <Divider orientation="vertical" />
        <span>Updated 2 hours ago</span>
      </Flex>
    </Flex>
  ),
};

export const SpacingAndDividers: Story = {
  name: "Space, Flex and Divider",
  render: () => (
    <Page>
      {show(SpaceStory)}
      {show(DividerStory)}
    </Page>
  ),
};
