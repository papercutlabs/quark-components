import { CheckCircleOutlined, ClockCircleOutlined, DownloadOutlined, EllipsisOutlined, InfoCircleOutlined, UserOutlined } from "@ant-design/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Collapse,
  Descriptions,
  Dropdown,
  Empty,
  Flex,
  List,
  Popover,
  Row,
  Statistic,
  Tag,
  Timeline,
  Tooltip,
  Typography,
  type TableColumnsType,
} from "antd";
import type { ReactNode } from "react";
import { SpinsSpecimen } from "./05-feedback.stories.js";
import { Image, ImageGroup } from "../image.js";
import { RecordTable } from "../record-table.js";
import { ClickableListItem, RowChevron, RowControls, RowLink } from "../rows.js";
import { StatusPill } from "../status-pill.js";
import type { StatusTone } from "../tokens/status.js";

const meta: Meta = { title: "Available/Data display", tags: ["!autodocs"], parameters: { layout: "fullscreen" } };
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

type RequestStatus = "draft" | "waiting" | "approved" | "rejected";
type Request = { id: string; item: string; requester: string; submitted: string; amount: number; status: RequestStatus };

const STATUS: Record<RequestStatus, { label: string; tone: StatusTone }> = {
  draft: { label: "Draft", tone: "neutral" },
  waiting: { label: "Waiting for approval", tone: "progress" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
};
const Status = ({ s }: { s: RequestStatus }) => <StatusPill tone={STATUS[s].tone}>{STATUS[s].label}</StatusPill>;

const REQUESTS: Request[] = [
  { id: "PR-2291", item: "Two laptops for new starters", requester: "Hannah Price", submitted: "1 Oct 2026", amount: 2360.0, status: "waiting" },
  { id: "PR-2290", item: "Office chairs, floor 3", requester: "Sam Lee", submitted: "28 Sep 2026", amount: 412.4, status: "rejected" },
  { id: "PR-2289", item: "Training course: first aid", requester: "Priya Nair", submitted: "25 Sep 2026", amount: 1265.75, status: "approved" },
  { id: "PR-2288", item: "Printer toner, 6 boxes", requester: "Tom Becker", submitted: "22 Sep 2026", amount: 860.0, status: "approved" },
  { id: "PR-2287", item: "Software licence renewal", requester: "Dana Ruiz", submitted: "20 Sep 2026", amount: 145.2, status: "draft" },
];

const amount = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ROW_MENU = { items: [{ key: "remind", label: "Remind the approver" }, { key: "pdf", label: "Download PDF" }, { type: "divider" as const }, { key: "withdraw", label: "Withdraw request", danger: true }] };

const COLUMNS: TableColumnsType<Request> = [
  {
    title: "Request",
    dataIndex: "id",
    fixed: "left",
    width: 120,
    render: (id: string) => (
      <RowLink href={`#${id}`} onClick={(e) => e.preventDefault()}>
        {id}
      </RowLink>
    ),
  },
  { title: "For", dataIndex: "item", ellipsis: true },
  { title: "Requested by", dataIndex: "requester", width: 160 },
  { title: "Submitted", dataIndex: "submitted", width: 130 },
  { title: "Amount ($)", dataIndex: "amount", align: "right", width: 130, render: amount },
  { title: "Status", dataIndex: "status", width: 200, render: (s: RequestStatus) => <Status s={s} /> },
  {
    key: "actions",
    width: 56,
    render: (_, r) => (
      <RowControls>
        <Dropdown menu={ROW_MENU} trigger={["click"]}>
          <Button type="text" icon={<EllipsisOutlined />} aria-label={`More actions for ${r.id}`} />
        </Dropdown>
      </RowControls>
    ),
  },
  { key: "chevron", width: 32, render: () => <RowChevron /> },
];

function RequestTable({ data = REQUESTS, loading = false }: { data?: Request[]; loading?: boolean }) {
  return (
    <RecordTable<Request>
      rowKey="id"
      columns={COLUMNS}
      dataSource={data}
      loading={loading}
      pagination={false}
      scroll={{ x: 980 }}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No requests match these filters." /> }}
      phone={{ primary: "item", status: (r) => <Status s={r.status} />, href: (r) => `#${r.id}` }}
    />
  );
}

export const TableDefault: Story = {
  name: "Table: clickable rows, as Quark's RecordTable",
  globals: AT.desktop,
  render: () => (
    <Page>
      <RequestTable />
    </Page>
  ),
};

const TableEmpty: Story = {
  name: "Table: empty",
  render: () => <RequestTable data={[]} />,
};

function RequestList({ data = REQUESTS, loading = false }: { data?: Request[]; loading?: boolean }) {
  return (
    <List
      bordered
      loading={loading}
      dataSource={data}
      style={{ background: "var(--q-color-surface)" }}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No requests yet." /> }}
      renderItem={(r) => (
        <ClickableListItem
          link={
            <RowLink href={`#${r.id}`} onClick={(e) => e.preventDefault()}>
              {r.item}
            </RowLink>
          }
          meta={`${r.id}, ${money(r.amount)}, ${r.requester}`}
          status={<Status s={r.status} />}
        />
      )}
    />
  );
}

export const Lists: Story = {
  name: "List: states",
  render: () => (
    <Page>
      <Sheet>
        <State label="Default" width={420}>
          <RequestList data={REQUESTS.slice(0, 3)} />
        </State>
        <State label="Empty" width={420}>
          <RequestList data={[]} />
        </State>
      </Sheet>
    </Page>
  ),
};

export const DescriptionsStory: Story = {
  name: "Descriptions: a record's details",
  globals: AT.desktop,
  render: () => (
    <Page>
      <Descriptions
        title="Kestrel Joinery"
        bordered
        column={{ xs: 1, sm: 2, lg: 3 }}
        items={[
          { key: "contact", label: "Contact", children: "Dana Ruiz" },
          { key: "phone", label: "Phone", children: "+1 555 0142" },
          { key: "email", label: "Email", children: "office@kestrel.example" },
          { key: "plan", label: "Support plan", children: "Business, replies within 4 hours" },
          { key: "open", label: "Open tickets", children: "3" },
          { key: "status", label: "Status", children: <StatusPill tone="success">Active</StatusPill> },
          { key: "address", label: "Address", span: "filled", children: "Unit 4, Mill Road Trading Estate, Riverton" },
        ]}
      />
      <Descriptions
        title="Without borders, as on a phone"
        column={1}
        size="small"
        items={[
          { key: "id", label: "Ticket", children: "T-5521" },
          { key: "opened", label: "Opened", children: "9 Oct 2026, 08:40" },
          { key: "assigned", label: "Assigned to", children: "IT support" },
          { key: "notes", label: "Notes", children: <Typography.Text type="secondary">None</Typography.Text> },
        ]}
      />
    </Page>
  ),
};

const Tags: Story = {
  name: "Tag and Badge: states",
  render: () => (
    <Sheet>
      <State label="Category tags">
        <Flex gap="var(--q-space-2)" wrap>
          <Tag>Hardware</Tag>
          <Tag>Access</Tag>
          <Tag>Billing</Tag>
          <Tag>Travel</Tag>
        </Flex>
      </State>
      <State label="Removable tags">
        <Flex gap="var(--q-space-2)" wrap>
          <Tag closable>Hardware</Tag>
          <Tag closable>Floor 3</Tag>
        </Flex>
      </State>
      <State label="Badge: count, dot and status">
        <Flex gap="var(--q-space-5)" align="center" wrap>
          <Badge count={4}>
            <Avatar shape="square" icon={<ClockCircleOutlined />} aria-label="Waiting for your approval" />
          </Badge>
          <Badge count={120} overflowCount={99}>
            <Avatar shape="square" icon={<InfoCircleOutlined />} aria-label="Messages" />
          </Badge>
          <Badge count={0} showZero>
            <Avatar shape="square" icon={<CheckCircleOutlined />} aria-label="Problems" />
          </Badge>
          <Badge dot>
            <span>Inbox</span>
          </Badge>
        </Flex>
      </State>
      <State label="Status: a dot and a word (Quark's StatusPill)">
        <Flex vertical gap="var(--q-space-1)">
          <StatusPill tone="success">Email: working</StatusPill>
          <StatusPill tone="progress">Payroll export: running</StatusPill>
          <StatusPill tone="warning">Printer, floor 3: low on toner</StatusPill>
          <StatusPill tone="danger">Door entry: not working</StatusPill>
          <StatusPill tone="neutral">Backup: not scheduled</StatusPill>
        </Flex>
      </State>
    </Sheet>
  ),
};

const Avatars: Story = {
  name: "Avatar: states",
  render: () => (
    <Sheet>
      <State label="Initials">
        <Flex gap="var(--q-space-2)">
          <Avatar>HP</Avatar>
          <Avatar>SL</Avatar>
          <Avatar size="large">PN</Avatar>
        </Flex>
      </State>
      <State label="No photo">
        <Avatar icon={<UserOutlined />} aria-label="Not assigned" />
      </State>
      <State label="Group, with more">
        <Avatar.Group max={{ count: 3 }}>
          <Avatar>HP</Avatar>
          <Avatar>SL</Avatar>
          <Avatar>PN</Avatar>
          <Avatar>TB</Avatar>
          <Avatar>DR</Avatar>
        </Avatar.Group>
      </State>
    </Sheet>
  ),
};

export const Overlays: Story = {
  name: "Tooltip and Popover: open",
  render: () => (
    <Page>
      <Sheet minHeight={228}>
        <State label="Tooltip on an icon button" width={260}>
          <div style={{ paddingTop: 48 }}>
            <Tooltip title="Download PDF" open getPopupContainer={(n) => n.parentElement ?? document.body}>
              <Button icon={<DownloadOutlined />} aria-label="Download PDF" />
            </Tooltip>
          </div>
        </State>
        <State label="Popover with detail" width={320}>
          <Popover
            open
            placement="bottomLeft"
            title="Hannah Price"
            content={
              <Flex vertical gap="var(--q-space-1)">
                <span>Finance, 3 requests waiting</span>
                <Typography.Text type="secondary">Last approved 18 Sep 2026</Typography.Text>
              </Flex>
            }
            getPopupContainer={(n) => n.parentElement ?? document.body}
          >
            <Button type="link">Hannah Price</Button>
          </Popover>
        </State>
      </Sheet>
    </Page>
  ),
};

const Empties: Story = {
  name: "Empty: states",
  render: () => (
    <Sheet>
      <State label="First use, with the next action" width={320}>
        <Empty description="No requests yet.">
          <Button type="primary">New request</Button>
        </Empty>
      </State>
      <State label="Nothing matches (simple image)" width={320}>
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No tickets match these filters.">
          <Button>Clear filters</Button>
        </Empty>
      </State>
    </Sheet>
  ),
};

const Statistics: Story = {
  name: "Statistic: states",
  render: () => (
    <Row gutter={[16, 16]}>
      {[
        { title: "Waiting for your approval", value: 4797.35, prefix: "$", precision: 2 },
        { title: "Open tickets", value: 38 },
        { title: "Rooms free now", value: 5 },
        { title: "Answered within a day", value: 96.4, suffix: "%", precision: 1 },
      ].map((s) => (
        <Col xs={12} lg={6} key={s.title}>
          <Card size="small">
            <Statistic {...s} />
          </Card>
        </Col>
      ))}
    </Row>
  ),
};

const Timelines: Story = {
  name: "Timeline: a request's history",
  render: () => (
    <Sheet>
      <State label="History" width={360}>
        <Timeline
          items={[
            { title: "09:12", content: "PR-2291 submitted by Hannah Price" },
            { title: "10:40", content: "Approved by Sam Lee, team lead", color: "green" },
            { title: "11:05", content: "Sent to Finance", color: "blue" },
            { title: "Now", content: "Waiting for Finance", color: "gray", loading: true },
          ]}
        />
      </State>
    </Sheet>
  ),
};

const Collapses: Story = {
  name: "Collapse: states",
  render: () => (
    <Sheet>
      <State label="One open" width={480}>
        <Collapse
          defaultActiveKey={["billing"]}
          items={[
            { key: "billing", label: "Billing", children: <Typography.Text>Invoices go to accounts@kestrel.example, 30 days.</Typography.Text> },
            { key: "hours", label: "Opening hours", children: <Typography.Text>Weekdays, 08:00 to 16:00.</Typography.Text> },
            { key: "archived", label: "Archived notes (none)", collapsible: "disabled", children: null },
          ]}
        />
      </State>
    </Sheet>
  ),
};

const Cards: Story = {
  name: "Card: states",
  render: () => (
    <Sheet>
      <State label="With title and action" width={320}>
        <Card title="Room 3.2" extra={<Button type="link">Book</Button>}>
          <Flex vertical gap="var(--q-space-2)">
            <span>Booked until 15:30, then free.</span>
            <StatusPill tone="progress">In use</StatusPill>
          </Flex>
        </Card>
      </State>
      <State label="Borderless on the ground" width={320}>
        <Card variant="borderless" size="small" title="Today">
          12 tickets opened, 9 resolved.
        </Card>
      </State>
    </Sheet>
  ),
};

// The loading states in one story, Feedback's Spin and Skeleton included: a busy indicator keeps a screen "not
// ready" for the checker until its deadline, so the deliberate loading specimens share one screen rather than
// costing that wait on several.
export const Loading: Story = {
  name: "Loading: Table, List, Statistic, Card, Spin and Skeleton",
  render: () => (
    <Page>
      <State label="Table">
        <RequestTable loading />
      </State>
      <Flex wrap gap="var(--q-space-5)" align="flex-start">
        <State label="List" width={420}>
          <RequestList data={REQUESTS.slice(0, 2)} loading />
        </State>
        <State label="Statistic" width={200}>
          <Card size="small">
            <Statistic title="Approved today" value={0} prefix="$" loading />
          </Card>
        </State>
        <State label="Card" width={320}>
          <Card title="Room 3.4" loading>
            Not shown while loading.
          </Card>
        </State>
      </Flex>
      {show(SpinsSpecimen)}
    </Page>
  ),
};

export const EmptyStates: Story = {
  name: "Empty: a list and a table with nothing in them",
  render: () => (
    <Page>
      {show(Empties)}
      {show(TableEmpty)}
    </Page>
  ),
};

export const TagsBadgesAvatars: Story = {
  name: "Tag, Badge and Avatar: states",
  render: () => (
    <Page>
      {show(Tags)}
      {show(Avatars)}
    </Page>
  ),
};

export const StatisticsAndCards: Story = {
  name: "Statistic and Card: states",
  render: () => (
    <Page>
      {show(Statistics)}
      {show(Cards)}
    </Page>
  ),
};

export const TimelineAndCollapse: Story = {
  name: "Timeline and Collapse",
  render: () => (
    <Page>
      {show(Timelines)}
      {show(Collapses)}
    </Page>
  ),
};

export const Images: Story = {
  name: "Image: on its plate, bare, and a set",
  render: () => (
    <Page>
      <Flex wrap gap="var(--q-space-5)" align="flex-start">
        <State label="Transparent PNG on its plate">
          <Image src="image-transparent.png" alt="Request, review and approve, as three steps" width={240} />
        </State>
        <State label="Without the plate">
          <Image src="image-screenshot-1.png" alt="The jobs screen" width={240} plate={false} />
        </State>
      </Flex>
      <State label="A set: the arrow keys move between them">
        <ImageGroup>
          <Flex wrap gap="var(--q-space-2)">
            <Image src="image-screenshot-1.png" alt="The jobs screen" width={160} />
            <Image src="image-screenshot-2.png" alt="The approvals screen" width={160} />
            <Image src="image-screenshot-3.png" alt="The settings screen" width={160} />
          </Flex>
        </ImageGroup>
      </State>
    </Page>
  ),
};
