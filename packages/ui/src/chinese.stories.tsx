import { CameraOutlined, CarOutlined } from "@ant-design/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Flex, Pagination, Tag } from "antd";
import { useState, type ReactNode } from "react";
import { CodeInput } from "./code-input.js";
import { PageHeader } from "./page-header.js";
import { PhoneInput } from "./phone-input.js";
import { RecordTable } from "./record-table.js";
import { ClickableList, ClickableListItem, RowLink } from "./rows.js";
import { SettingsRow, SettingsShell } from "./settings.js";
import { SetupChecks } from "./setup-checks.js";
import { StatusHeader } from "./status-header.js";
import { StatusPill } from "./status-pill.js";
import { TableBar, type TableBarValues } from "./table-bar.js";
import { ThemeProvider } from "./theme-provider.js";
import { zh } from "./zh.js";

// The CJK pass : Quark's components in Chinese, and with Chinese and English on one line, as a driver
// app shows them. quark-check's text-fit rule measures these stories at 390 and 1440 like every other.

const meta: Meta = {
  title: "Checks/Chinese",
  parameters: {
    docs: {
      description: {
        component:
          "Quark's components with `language={zh}` (\"@pcl/quark-ui/zh\"): Quark's own words and Ant's zh_CN together. One story is all Chinese; one mixes Chinese and English on the same line (a Chinese label beside an English address, job number or unit). quark-check's `text-fit` rule checks that every line is drawn whole: nothing cut off without an ellipsis, nothing running out of its box, no lines overlapping.",
      },
    },
  },
  globals: { viewport: { value: "phone390", isRotated: false } },
};
export default meta;
type Story = StoryObj;

/** Chinese words over whichever tokens the toolbar picked: the inner ThemeProvider keeps them. */
const InChinese = ({ children }: { children: ReactNode }) => (
  <ThemeProvider language={zh}>
    <Flex vertical gap="var(--q-space-4)" style={{ maxWidth: "var(--q-layout-column-width)" }}>
      {children}
    </Flex>
  </ThemeProvider>
);

type Stop = { id: string; place: string; status: { tone: "success" | "progress" | "neutral"; word: string } };

function DriverDay({ stops, title, status, actions }: { stops: Stop[]; title: string; status: [string, string]; actions: [string, string] }) {
  return (
    <>
      <StatusHeader tone="neutral" icon={<CarOutlined />} title={status[0]} detail={status[1]} actions={<Button>{actions[0]}</Button>} />
      <PageHeader title={title} back={{ href: "#today" }} status={<StatusPill tone="progress">{stops[0]!.status.word}</StatusPill>} actions={<><Button icon={<CameraOutlined />}>{actions[1]}</Button><Button type="primary">{actions[0]}</Button></>} more={[{ key: "x", label: "x" }]} />
      <ClickableList>
        {stops.map((s) => (
          <ClickableListItem key={s.id} link={<RowLink href={`#${s.id}`}>{s.id}</RowLink>} meta={s.place} status={<StatusPill tone={s.status.tone}>{s.status.word}</StatusPill>} />
        ))}
      </ClickableList>
    </>
  );
}

function Checks({ labels }: { labels: [string, string, string] }) {
  return (
    <SetupChecks
      title={labels[0]}
      checks={[
        { key: "gps", label: labels[1], state: "ok" },
        { key: "battery", label: labels[2], state: "action", reason: "电池优化会让应用在后台停止。点按以关闭 Battery optimisation。", onFix: () => {} },
      ]}
    />
  );
}

function ListScreen({ count, summary, filters }: { count: string; summary: string; filters: [string, string] }) {
  const [values, setValues] = useState<TableBarValues>({ date: { preset: "last-7-days" } });
  const [search, setSearch] = useState("");
  const rows = [
    { id: "J-1042", site: "东区仓库三号门 Tuas South Ave 7", net: "12.5 t", status: { tone: "progress" as const, word: "进行中" } },
    { id: "J-1043", site: "北场 North depot", net: "8.2 t", status: { tone: "success" as const, word: "已送达" } },
  ];
  return (
    <>
      <TableBar
        filters={[
          { id: "date", label: filters[0], kind: "date-range", promoted: true },
          { id: "site", label: filters[1], kind: "select", promoted: true, options: [{ value: "n", label: "北场 North depot" }] },
        ]}
        values={values}
        onChange={setValues}
        search={search}
        onSearchChange={setSearch}
        count={count}
        summary={summary}
      />
      <RecordTable
        rowKey="id"
        dataSource={rows}
        pagination={false}
        columns={[
          { title: "单号", dataIndex: "id", render: (id: string) => <RowLink href={`#${id}`}>{id}</RowLink> },
          { title: "地点", dataIndex: "site", ellipsis: true },
          { title: "净重", dataIndex: "net", align: "right" },
          { title: "状态", dataIndex: "status", render: (s: Stop["status"]) => <StatusPill tone={s.tone}>{s.word}</StatusPill> },
        ]}
        phone={{ primary: "id", status: (r) => <StatusPill tone={r.status.tone}>{r.status.word}</StatusPill>, href: (r) => `#${r.id}` }}
      />
      <Pagination total={60} showSizeChanger align="center" />
    </>
  );
}

export const AllChinese: Story = {
  name: "A driver's screens, all Chinese",
  render: () => (
    <InChinese>
      <DriverDay
        title="今天的行程"
        status={["运输中", "前往东区仓库"]}
        actions={["已到达", "拍照"]}
        stops={[
          { id: "第一站", place: "东区仓库三号门", status: { tone: "progress", word: "进行中" } },
          { id: "第二站", place: "北场", status: { tone: "neutral", word: "待处理" } },
        ]}
      />
      <Checks labels={["设备", "定位", "电池优化"]} />
      <ListScreen count="12 单" summary="共 98.4 吨" filters={["日期", "地点"]} />
      <SettingsShell account={{ name: "陈伟", signedInAs: "+65 9123 4567", onLogOut: () => {} }} app={{ version: "1.4.2", update: { version: "1.4.3", onUpdate: () => {} } }} sections={[{ key: "printer", title: "打印机", content: <SettingsRow label="已配对打印机" value="小票打印机 2" action={<Button>更换</Button>} /> }]} />
      <PhoneInput defaultCountry="SG" />
      <CodeInput />
    </InChinese>
  ),
};

export const MixedLines: Story = {
  name: "Chinese and English on one line",
  render: () => (
    <InChinese>
      <DriverDay
        title="今天的行程 Today's run"
        status={["运输中 On the road", "前往 Tuas South Ave 7"]}
        actions={["已到达 Arrived", "拍照 Photo"]}
        stops={[
          { id: "J-1042 东区仓库", place: "Tuas South Avenue 7, gate 3 三号门", status: { tone: "progress", word: "进行中 Loading" } },
          { id: "J-1043 北场", place: "North depot 北场", status: { tone: "success", word: "已送达 Delivered" } },
        ]}
      />
      <Checks labels={["设备 Device", "定位 Location", "电池优化 Battery"]} />
      <ListScreen count="12 jobs 单" summary="98.4 t 吨" filters={["日期 Date", "地点 Site"]} />
      <Flex gap="var(--q-space-2)" wrap>
        <Tag>重货 Heavy load</Tag>
        <Tag color="warning">需要两人批准 Two approvals</Tag>
      </Flex>
    </InChinese>
  ),
};
