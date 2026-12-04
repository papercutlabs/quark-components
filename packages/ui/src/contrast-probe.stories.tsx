// The page the contrast probe  measures in a real browser: an open Select
// with a selected option, a menu with a selected item, primary and danger buttons, and an open image
// preview. Docs only.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ClockCircleOutlined } from "@ant-design/icons";
import { Alert, Avatar, Badge, Button, Dropdown, Flex, Form, Image, Input, Menu, Select, Steps, Tag, Tooltip } from "antd";

const meta: Meta = { title: "Checks/Contrast probe", tags: ["!autodocs"] };
export default meta;

const PICTURE = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='120' height='80'><rect width='120' height='80' fill-opacity='0.3'/></svg>");

export const Probe: StoryObj = {
  render: () => (
    <Flex vertical gap={16} style={{ minHeight: 420 }}>
      <Flex gap={8}>
        <Button type="primary" className="probe-primary">
          Save
        </Button>
        <Button type="primary" danger className="probe-danger">
          Delete
        </Button>
        <Button type="link" className="probe-link">
          New place
        </Button>
      </Flex>
      <Menu
        className="probe-menu"
        mode="inline"
        selectedKeys={["people"]}
        style={{ width: 240 }}
        items={[
          { key: "requests", label: "Requests" },
          { key: "people", label: "People" },
          { key: "history", label: "History" },
        ]}
      />
      <Select
        className="probe-select"
        open
        value="b"
        style={{ width: 240 }}
        options={[
          { value: "a", label: "Singapore +65" },
          { value: "b", label: "United Kingdom +44" },
          { value: "c", label: "United States +1" },
        ]}
      />
    </Flex>
  ),
};

export const PreviewOpen: StoryObj = {
  render: () => <Image width={120} src={PICTURE} alt="Probe picture" preview={{ open: true }} />,
};

/** Destructive actions in every form: danger primary, default, text and link buttons, a danger Menu item and a danger Dropdown item. */
export const Danger: StoryObj = {
  render: () => (
    <Flex vertical gap={16} style={{ minHeight: 420 }}>
      <Flex gap={8} wrap>
        <Button type="primary" danger className="probe-d-primary">
          Delete
        </Button>
        <Button danger className="probe-d-default">
          Remove
        </Button>
        <Button type="text" danger className="probe-d-text">
          Discard
        </Button>
        <Button type="link" danger className="probe-d-link">
          Cancel job
        </Button>
      </Flex>
      <Menu
        className="probe-d-menu"
        mode="inline"
        selectable={false}
        style={{ width: 240 }}
        items={[
          { key: "edit", label: "Edit" },
          { key: "delete", label: "Delete job", danger: true },
        ]}
      />
      <div style={{ height: 40 }} />
      <Dropdown
        open
        menu={{
          className: "probe-d-dropdown",
          items: [
            { key: "edit", label: "Edit" },
            { key: "delete", label: "Delete job", danger: true },
          ],
        }}
      >
        <Button>Actions</Button>
      </Dropdown>
    </Flex>
  ),
};

/**
 * The status and display components the gallery found under 4.5:1 on some token sets : every
 * Alert type, the status Tags, a Badge count, Avatar initials, an open Tooltip and the Steps numbers. Also
 * a focused field and Select (the focus ring, 3:1), a form error above the next label (the gap) and an
 * empty Select (its plain empty text).
 */
export const Components: StoryObj = {
  render: () => (
    <Flex vertical gap={16} style={{ minHeight: 900, maxWidth: 560 }}>
      <Flex vertical gap={8} className="probe-alerts">
        <Alert type="info" showIcon title="Prices change on 1 November." />
        <Alert type="success" showIcon title="Payment recorded." />
        <Alert type="warning" showIcon title="Van 3 is due a service." description="Book it before the Friday round." />
        <Alert type="error" showIcon title="The invoice could not be sent." description="The billing email bounced." />
      </Flex>
      <Flex gap={8} wrap className="probe-tags">
        <Tag>Draft</Tag>
        <Tag color="processing">Sent</Tag>
        <Tag color="success">Paid</Tag>
        <Tag color="warning">Part paid</Tag>
        <Tag color="error">Overdue</Tag>
      </Flex>
      <Flex gap={24} align="center">
        <span className="probe-badge">
          <Badge count={4}>
            <Avatar shape="square" icon={<ClockCircleOutlined />} aria-label="Waiting approvals" />
          </Badge>
        </span>
        <span className="probe-avatar">
          <Avatar>DR</Avatar>
        </span>
        <span className="probe-tooltip" style={{ paddingTop: 40 }}>
          <Tooltip title="Download PDF" open placement="right" getPopupContainer={(node) => node.parentElement ?? document.body}>
            <Button>PDF</Button>
          </Tooltip>
        </span>
      </Flex>
      <Steps
        className="probe-steps"
        current={1}
        items={[{ title: "Ordered" }, { title: "Packed" }, { title: "Delivered" }]}
      />
      <Form layout="vertical" className="probe-form" style={{ maxWidth: 320 }}>
        <Form.Item label="Billing email" validateStatus="error" help="This is not a full email address.">
          <Input className="probe-focus-input" defaultValue="accounts@kestrel" />
        </Form.Item>
        <Form.Item label="Customer" className="probe-form-next">
          <Select className="probe-focus-select" placeholder="Choose a customer" options={[{ value: "k", label: "Kestrel Joinery" }]} />
        </Form.Item>
        <Form.Item label="Their reference">
          <Input className="probe-focus-plain" />
        </Form.Item>
      </Form>
      <div className="probe-empty" style={{ minHeight: 160 }}>
        <Select open options={[]} placeholder="No customers yet" style={{ width: 240 }} getPopupContainer={(node) => node.parentElement ?? document.body} />
      </div>
    </Flex>
  ),
};
