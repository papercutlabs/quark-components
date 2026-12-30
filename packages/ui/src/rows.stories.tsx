import { MoreOutlined } from "@ant-design/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { App, Button, Dropdown, Table, type TableColumnsType } from "antd";
import type { MouseEvent } from "react";
import { usePhoneWidth } from "./media.js";
import { ClickableList, ClickableListItem, clickableRow, RowChevron, RowControls, RowLink } from "./rows.js";
import { StatusPill } from "./status-pill.js";

const meta: Meta = {
  title: "Components/Clickable rows",
  parameters: {
    docs: {
      description: {
        component:
          "The clickable-row pattern for Ant's Table and for ClickableList. `RowLink` in the first cell is a real, keyboard-reachable link, styled as a link, whose clickable area is stretched over the whole row; `clickableRow` as the Table's `rowClassName` (or `ClickableListItem` for a List) makes the row its area and highlights the whole row on hover. A click that ends a text selection does not open the row. `RowControls` keeps the row's own controls, such as ⋯, working on their own; `RowChevron` ends the row under 600px. The row element gets no click handler. In quark.css: `q-row-link`, `q-clickable`, `q-row-control`, `q-row-chevron`.",
      },
    },
  },
};
export default meta;
type Story = StoryObj;

type Job = { id: string; work: string; site: string; tone: "success" | "progress" | "warning"; status: string };
const JOBS: Job[] = [
  { id: "J-1042", work: "Replace pump seal", site: "North depot", tone: "success", status: "Delivered" },
  { id: "J-1043", work: "Collect old fridge", site: "Harbour yard", tone: "progress", status: "On the road" },
  { id: "J-1044", work: "Inspect roof drains", site: "Hill clinic", tone: "warning", status: "Waiting" },
];

function useOpen() {
  const { message } = App.useApp();
  return (job: Job) => (event: MouseEvent) => {
    event.preventDefault();
    void message.success(`Opened ${job.id}`);
  };
}

function Menu({ job }: { job: Job }) {
  const { message } = App.useApp();
  return (
    <Dropdown trigger={["click"]} menu={{ items: [{ key: "reassign", label: "Reassign" }], onClick: () => void message.info(`Reassign ${job.id}`) }}>
      <Button type="text" aria-label={`More actions, job ${job.id}`} icon={<MoreOutlined />} />
    </Dropdown>
  );
}

/** On a phone the table takes its phone form, list rows with a chevron. */
function JobsTable() {
  const open = useOpen();
  const phone = usePhoneWidth();
  const columns: TableColumnsType<Job> = [
    { title: "Job", dataIndex: "id", width: 100, render: (_, j) => <RowLink href={`#${j.id}`} onClick={open(j)}>{j.id}</RowLink> },
    { title: "Work", dataIndex: "work", ellipsis: true },
    { title: "Site", dataIndex: "site", width: 160 },
    { title: "Status", key: "status", width: 150, render: (_, j) => <StatusPill tone={j.tone}>{j.status}</StatusPill> },
    { title: "", key: "actions", width: 56, render: (_, j) => <RowControls><Menu job={j} /></RowControls> },
    { title: "", key: "chevron", width: 32, render: () => <RowChevron /> },
  ];
  if (phone) return <JobsList />;
  return <Table size="middle" rowKey="id" rowClassName={clickableRow} columns={columns} dataSource={JOBS} pagination={false} style={{ maxWidth: 820 }} />;
}

export const InATable: Story = { render: () => <JobsTable /> };

function JobsList() {
  const open = useOpen();
  return (
    <ClickableList style={{ maxWidth: 480 }}>
      {JOBS.map((j) => (
        <ClickableListItem key={j.id} link={<RowLink href={`#${j.id}`} onClick={open(j)}>{j.work}</RowLink>} meta={j.site} status={<StatusPill tone={j.tone}>{j.status}</StatusPill>} controls={<Menu job={j} />} />
      ))}
    </ClickableList>
  );
}

export const InAList: Story = { render: () => <JobsList /> };
export const InAListAtPhoneWidth: Story = { name: "In a list, phone 390: the chevron", globals: { viewport: { value: "phone390", isRotated: false } }, render: () => <JobsList /> };
