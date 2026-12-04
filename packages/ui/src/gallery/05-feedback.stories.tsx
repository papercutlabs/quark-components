// "Available/Feedback": Ant Design 6's feedback components as a PcL app uses them, under Quark's theme.
// Invented examples from a service desk, an approvals app and a general operations app. Docs and stories
// only: never part of a package archive.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Alert, App, Button, Drawer, Flex, Form, Input, InputNumber, Modal, Popconfirm, Progress, Result, Skeleton, Spin, Typography } from "antd";
import { useEffect, type ReactNode } from "react";
import { StatusHeader } from "../status-header.js";

const meta: Meta = { title: "Available/Feedback", tags: ["!autodocs"], excludeStories: ["SpinsSpecimen"], parameters: { layout: "fullscreen" } };
export default meta;
type Story = StoryObj;

/** Renders another story's specimen inside a combined story, so related components share one screen. */
const show = (s: Story) => (s.render as unknown as () => ReactNode)();

const AT = {
  phone: { viewport: { value: "phone390", isRotated: false } },
  desktop: { viewport: { value: "desktop1440", isRotated: false } },
} as const;

/** The story's page: its blocks one under another, spaced by the stack's gap, never by a margin. */
function Page({ children, minHeight }: { children: ReactNode; minHeight?: number }) {
  return (
    <Flex vertical gap="var(--q-space-5)" style={{ padding: "var(--q-space-4)", minHeight }}>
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

/** A row of states that wraps on a narrow screen. */
function Sheet({ children, minHeight }: { children: ReactNode; minHeight?: number }) {
  return (
    <Flex wrap gap="var(--q-space-5)" align="flex-start" style={{ minHeight }}>
      {children}
    </Flex>
  );
}

export const Alerts: Story = {
  name: "Alert: types",
  render: () => (
    <Page>
      <Flex vertical gap="var(--q-space-3)" style={{ maxWidth: 720 }}>
        <Alert type="info" showIcon title="Prices change on 1 November. Quotes sent before then keep the old price." />
        <Alert type="success" showIcon title="Payment of $412.40 from Brightwater Bakery recorded." />
        <Alert
          type="warning"
          showIcon
          title="The printer on floor 3 is out of toner."
          description="Anything you send to it waits until new toner arrives on Thursday. To print today, use the printer on floor 2."
        />
        <Alert
          type="error"
          showIcon
          title="Your reply did not reach Hannah Price."
          description="Her email address bounced, so she has not seen it. Check hannah.price@brightwater.example and send again."
          action={<Button size="small">Edit email</Button>}
        />
        <Alert type="info" closable showIcon title="Ticket counts were last updated at 08:00." />
      </Flex>
    </Page>
  ),
};

/** Opens a message of each type and two notifications when the story loads; they stay until closed. */
function Announcer({ kind }: { kind: "message" | "notification" }) {
  const { message, notification } = App.useApp();
  useEffect(() => {
    if (kind === "message") {
      message.success({ content: "Reply sent to Hannah Price.", duration: 0 });
      message.info({ content: "Draft saved.", duration: 0 });
      message.loading({ content: "Sending 12 reminders", duration: 0 });
    } else {
      notification.success({ title: "Request approved", description: "Sam Lee approved PR-2289, $1,265.75.", duration: 0 });
      notification.error({
        title: "Calendar sync stopped at 07:42",
        description: "Bookings made since then are not in the calendar, so those rooms show as free. Retry, or check a room here before you book it.",
        duration: 0,
        actions: <Button size="small">Retry sync</Button>,
      });
    }
    return () => {
      message.destroy();
      notification.destroy();
    };
  }, [kind, message, notification]);
  return null;
}

const Messages: Story = {
  name: "Message: types",
  render: () => (
    <div style={{ minHeight: 320 }}>
      <Typography.Text type="secondary">Short confirmation at the top of the screen. Shown here held open.</Typography.Text>
      <Announcer kind="message" />
    </div>
  ),
};

const Notifications: Story = {
  name: "Notification: types",
  render: () => (
    <div style={{ minHeight: 360 }}>
      <Typography.Text type="secondary">An event the user did not just cause, top right. Shown here held open.</Typography.Text>
      <Announcer kind="notification" />
    </div>
  ),
};

export const ModalStory: Story = {
  name: "Modal: open",
  render: () => (
    <div style={{ minHeight: 480 }}>
      <Modal open title="Change the reply time" okText="Save reply time" cancelText="Cancel" getContainer={false} mask={{ closable: false }}>
        <Form layout="vertical">
          <Form.Item label="Customer">
            <Input defaultValue="Kestrel Joinery" disabled />
          </Form.Item>
          <Form.Item label="Reply within (hours)" tooltip="Applies to new tickets only. Open tickets keep the time they had.">
            <InputNumber min={1} defaultValue={4} style={{ width: "100%" }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  ),
};

export const DrawerStory: Story = {
  name: "Drawer: open",
  render: () => (
    <div style={{ minHeight: 560, position: "relative", overflow: "hidden" }}>
      <Drawer
        open
        title="T-5521 · Can't print invoices"
        getContainer={false}
        size={420}
        footer={
          <Flex gap="var(--q-space-2)" justify="flex-end">
            <Button>Close</Button>
            <Button type="primary">Resolve ticket</Button>
          </Flex>
        }
      >
        <Flex vertical gap="var(--q-space-2)">
          <Typography.Text strong>Hannah Price, Finance</Typography.Text>
          <span>Floor 3, opened 9 Oct at 08:40</span>
          <Typography.Text type="secondary">"It started after Monday's update. Every printer on floor 3 does it."</Typography.Text>
        </Flex>
      </Drawer>
    </div>
  ),
};

export const DrawerOnPhone: Story = {
  name: "Phone 390: Drawer from the bottom",
  globals: AT.phone,
  render: () => (
    <div style={{ minHeight: "100vh", position: "relative", overflow: "hidden" }}>
      <Drawer open placement="bottom" title="Filters" getContainer={false} size={360} footer={<Button type="primary" block size="large">Show 18 tickets</Button>}>
        <Form layout="vertical">
          <Form.Item label="Requested by">
            <Input placeholder="Anyone" />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  ),
};

export const Popconfirms: Story = {
  name: "Popconfirm: open",
  render: () => (
    <Page>
      <Sheet minHeight={240}>
        <State label="Confirm a destructive action in place" width={360}>
          <div style={{ paddingTop: 150 }}>
            <Popconfirm
              open
              title="Delete ticket T-5521?"
              description="Its replies and attachments go too. This can't be undone."
              okText="Delete ticket"
              okButtonProps={{ danger: true }}
              cancelText="Keep it"
              getPopupContainer={(n) => n.parentElement ?? document.body}
            >
              <Button danger>Delete ticket</Button>
            </Popconfirm>
          </div>
        </State>
      </Sheet>
    </Page>
  ),
};

export const Progresses: Story = {
  name: "Progress: states",
  render: () => (
    <Page>
      <Sheet>
        <State label="In progress" width={320}>
          <Progress percent={46} />
        </State>
        <State label="Running" width={320}>
          <Progress percent={70} status="active" />
        </State>
        <State label="Done" width={320}>
          <Progress percent={100} />
        </State>
        <State label="Failed" width={320}>
          <Progress percent={38} status="exception" />
        </State>
        <State label="Steps (checks done)" width={320}>
          <Progress percent={50} steps={8} />
        </State>
        <State label="Circle">
          <Flex gap="var(--q-space-4)">
            <Progress type="circle" percent={75} size={80} />
            <Progress type="circle" percent={100} size={80} />
            <Progress type="circle" percent={20} size={80} status="exception" />
          </Flex>
        </State>
      </Sheet>
    </Page>
  ),
};

export const SpinsSpecimen: Story = {
  name: "Spin and Skeleton: loading",
  render: () => (
    <Sheet>
      <State label="Spin, small and default" width={160}>
        <Flex gap="var(--q-space-4)" align="center">
          <Spin size="small" />
          <Spin />
        </Flex>
      </State>
      <State label="Spin over content that is refreshing" width={320}>
        <Spin spinning description="Refreshing">
          <div style={{ padding: "var(--q-space-4)", border: "1px solid var(--q-color-line)", borderRadius: "var(--q-radius-sheet)" }}>
            <Typography.Text strong>Open tickets</Typography.Text>
            <div>38</div>
          </div>
        </Spin>
      </State>
      <State label="Skeleton for a record" width={360}>
        <Skeleton active avatar paragraph={{ rows: 3 }} />
      </State>
      <State label="Skeleton for fields and buttons" width={320}>
        <Flex vertical gap="var(--q-space-3)">
          <Skeleton.Input active block />
          <Skeleton.Input active block />
          <Flex gap="var(--q-space-2)">
            <Skeleton.Button active />
            <Skeleton.Button active />
          </Flex>
        </Flex>
      </State>
    </Sheet>
  ),
};

export const Results: Story = {
  name: "Result: states",
  render: () => (
    <Page>
      <Sheet>
        <State label="Success" width={420}>
          <Result
            status="success"
            title="Request submitted"
            subTitle="PR-2291 is with Sam Lee for approval."
            extra={[
              <Button type="primary" key="next">
                New request
              </Button>,
              <Button key="back">Back to requests</Button>,
            ]}
          />
        </State>
        <State label="Error" width={420}>
          <Result status="error" title="The payment did not go through" subTitle="The card was declined. Nothing was charged." extra={<Button type="primary">Try another card</Button>} />
        </State>
        <State label="Not allowed (403)" width={420}>
          <Result status="403" title="You cannot open payroll" subTitle="Ask an owner of this account for access." />
        </State>
        <State label="Not found (404)" width={420}>
          <Result status="404" title="This ticket no longer exists" subTitle="It may have been merged into another ticket." extra={<Button>Back to tickets</Button>} />
        </State>
      </Sheet>
    </Page>
  ),
};

export const MainStateBlockOnPhone: Story = {
  name: "Phone 390: Result as the screen's one main state",
  globals: AT.phone,
  render: () => (
    <Flex vertical style={{ minHeight: "100vh", background: "var(--q-color-ground)" }}>
      <StatusHeader tone="success" title="Approved" detail="PR-2291, at 11:48" />
      <div style={{ padding: "var(--q-space-4)" }}>
        <Typography.Text>Two laptops for new starters, $2,360.00. Approved by Sam Lee.</Typography.Text>
      </div>
    </Flex>
  ),
};

export const MessagesAndNotifications: Story = {
  name: "Message and Notification: types",
  render: () => (
    <Page>
      {show(Messages)}
      {show(Notifications)}
    </Page>
  ),
};

