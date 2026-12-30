// "Available/Actions": Ant Design 6's action components as a PcL app uses them, under Quark's theme.
// Invented examples from a service desk, an approvals app and a general operations app. Docs and stories
// only: never part of a package archive.
import { DeleteOutlined, DownloadOutlined, DownOutlined, EllipsisOutlined, PrinterOutlined } from "@ant-design/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Dropdown, Flex, Space, Tooltip, Typography, type MenuProps } from "antd";
import type { ReactNode } from "react";
import { ActionLink } from "../action-link.js";

const meta: Meta = { title: "Available/Actions", tags: ["!autodocs"], parameters: { layout: "fullscreen" } };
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


function State({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Flex vertical gap="var(--q-space-2)" style={{ minWidth: 0 }}>
      <Typography.Text type="secondary" style={{ fontSize: "var(--q-size-caption)" }}>
        {label}
      </Typography.Text>
      <div>{children}</div>
    </Flex>
  );
}


function Sheet({ children }: { children: ReactNode }) {
  return (
    <Flex wrap gap="var(--q-space-5)" align="flex-start">
      {children}
    </Flex>
  );
}

const Buttons: Story = {
  name: "Button: types and states",
  render: () => (
    <>
      <Sheet>
        <State label="Primary (one per screen)">
          <Button type="primary">Submit request</Button>
        </State>
        <State label="Default">
          <Button>Save draft</Button>
        </State>
        <State label="Dashed (add to a list)">
          <Button type="dashed">Add a line</Button>
        </State>
        <State label="Text (quiet, inside a panel)">
          <Button type="text">Clear filters</Button>
        </State>
        <State label="Icon only, with a name and tooltip">
          <Tooltip title="Print ticket">
            <Button icon={<PrinterOutlined />} aria-label="Print ticket" />
          </Tooltip>
        </State>
      </Sheet>
      <Sheet>
        <State label="Disabled">
          <Space>
            <Button type="primary" disabled>
              Submit request
            </Button>
            <Button disabled>Save draft</Button>
          </Space>
        </State>
        <State label="Loading">
          <Space>
            <Button type="primary" loading>
              Submitting
            </Button>
            <Button loading>Saving</Button>
          </Space>
        </State>
        <State label="Danger">
          <Space wrap>
            <Button danger type="primary">
              Delete team
            </Button>
            <Button danger>Withdraw request</Button>
            <Tooltip title="Delete line">
              <Button danger type="text" icon={<DeleteOutlined />} aria-label="Delete line" />
            </Tooltip>
          </Space>
        </State>
      </Sheet>
      <Sheet>
        <State label="Small">
          <Button size="small">Add note</Button>
        </State>
        <State label="Middle (default)">
          <Button>Add note</Button>
        </State>
        <State label="Large">
          <Button size="large">Add note</Button>
        </State>
        <State label="Block (phone footer action)">
          <div style={{ width: 280 }}>
            <Button type="primary" block size="large">
              Resolve ticket
            </Button>
          </div>
        </State>
      </Sheet>
      <Typography.Text type="secondary">Hover and press: point at or click any button. Focus: the first button opens focused, as after pressing Tab.</Typography.Text>
    </>
  ),
  play: async ({ userEvent }) => {
    await userEvent.tab();
  },
};

const LinkButtons: Story = {
  name: "Link button: states",
  render: () => (
    <Sheet>
      <State label="Default">
        <Button type="link">View history</Button>
      </State>
      <State label="Beside a field label">
        <Flex gap="var(--q-space-3)" align="baseline">
          <span>Assigned to</span>
          <ActionLink inline>Assign to me</ActionLink>
        </Flex>
      </State>
      <State label="Disabled">
        <Button type="link" disabled>
          Download receipt
        </Button>
      </State>
      <State label="Danger">
        <Button type="link" danger>
          Remove attachment
        </Button>
      </State>
      <State label="Loading">
        <Button type="link" loading>
          Refreshing
        </Button>
      </State>
    </Sheet>
  ),
};

const ROW_MENU: MenuProps["items"] = [
  { key: "edit", label: "Edit ticket" },
  { key: "merge", label: "Merge into another ticket" },
  { key: "pdf", label: "Download PDF", icon: <DownloadOutlined /> },
  { type: "divider" },
  { key: "delete", label: "Delete ticket", danger: true },
];

export const Dropdowns: Story = {
  name: "Dropdown: states",
  render: () => (
    <Page>
      <div style={{ minHeight: 288 }}>
        <Sheet>
          <State label="Row actions (closed)">
            <Dropdown menu={{ items: ROW_MENU }} trigger={["click"]}>
              <Button icon={<EllipsisOutlined />} aria-label="More actions for ticket T-5521" />
            </Dropdown>
          </State>
          <State label="Split button">
            <Space.Compact>
              <Button>New request</Button>
              <Dropdown menu={{ items: [{ key: "t", label: "From a template" }, { key: "c", label: "Copy my last request" }] }} trigger={["click"]}>
                <Button icon={<DownOutlined />} aria-label="More ways to start a request" />
              </Dropdown>
            </Space.Compact>
          </State>
          <State label="Disabled">
            <Dropdown menu={{ items: ROW_MENU }} disabled>
              <Button icon={<EllipsisOutlined />} aria-label="More actions" disabled />
            </Dropdown>
          </State>
          <State label="Open, with a destructive item last">
            <Dropdown menu={{ items: ROW_MENU }} open placement="bottomLeft" getPopupContainer={(n) => n.parentElement ?? document.body}>
              <Button>
                Ticket T-5521 <DownOutlined />
              </Button>
            </Dropdown>
          </State>
        </Sheet>
      </div>
    </Page>
  ),
};

export const ActionsOnPhone: Story = {
  name: "Phone 390: actions in a footer and row menu",
  globals: AT.phone,
  render: () => (
    <Flex vertical style={{ minHeight: "100vh", background: "var(--q-color-ground)" }}>
      <Flex vertical gap="var(--q-space-3)" style={{ flex: 1, padding: "var(--q-space-4)" }}>
        <Flex justify="space-between" align="center" gap="var(--q-space-2)" style={{ background: "var(--q-color-surface)", padding: "var(--q-space-3)", border: "1px solid var(--q-color-line)", borderRadius: "var(--q-radius-sheet)" }}>
          <Flex vertical style={{ minWidth: 0 }}>
            <Typography.Text strong>T-5521 · Can't print invoices</Typography.Text>
            <Typography.Text type="secondary">Hannah Price, Finance</Typography.Text>
          </Flex>
          <Dropdown menu={{ items: ROW_MENU }} trigger={["click"]}>
            <Button size="large" icon={<EllipsisOutlined />} aria-label="More actions for ticket T-5521" />
          </Dropdown>
        </Flex>
      </Flex>
      <Flex vertical gap="var(--q-space-2)" style={{ position: "sticky", bottom: 0, background: "var(--q-color-surface)", borderTop: "1px solid var(--q-color-line)", padding: "var(--q-space-4)" }}>
        <Button type="primary" size="large" block>
          Resolve ticket
        </Button>
        <Button size="large" block>
          Pass to another team
        </Button>
      </Flex>
    </Flex>
  ),
};

export const ButtonsAndLinks: Story = {
  name: "Button and link button: types and states",
  render: () => (
    <Page>
      {show(Buttons)}
      {show(LinkButtons)}
    </Page>
  ),
  play: Buttons.play,
};
