import { DownloadOutlined, PlusOutlined } from "@ant-design/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Flex } from "antd";
import { useState } from "react";
import { screen } from "storybook/test";
import { PageHeader } from "./page-header.js";
import { RecordTable } from "./record-table.js";
import { RowLink } from "./rows.js";
import { StatusPill } from "./status-pill.js";
import type { StatusTone } from "./tokens/status.js";
import { FORWARD_DATE_PRESETS, TableBar, type TableBarFilter, type TableBarValues } from "./table-bar.js";

// Invented example data: a weighbridge office's jobs. No client names.
const FILTERS: TableBarFilter[] = [
  { id: "date", label: "Date", kind: "date-range", promoted: true },
  {
    id: "customer",
    label: "Customer",
    kind: "select",
    promoted: true,
    options: [
      { value: "harbourline", label: "Harbourline Builders Group" },
      { value: "northfield", label: "Northfield Aggregates" },
      { value: "riverside", label: "Riverside Civil" },
    ],
  },
  {
    id: "status",
    label: "Status",
    kind: "multi-select",
    options: [
      { value: "open", label: "Open" },
      { value: "in-progress", label: "In progress" },
      { value: "done", label: "Done" },
    ],
  },
  {
    id: "driver",
    label: "Driver",
    kind: "select",
    options: [
      { value: "sam", label: "Sam Lee" },
      { value: "priya", label: "Priya Nair" },
    ],
  },
  { id: "due", label: "Due", kind: "date-range", presets: FORWARD_DATE_PRESETS },
  { id: "ticket", label: "Ticket number", kind: "text" },
];

type Row = { id: string; customer: string; net: string; status: string; tone: StatusTone };
const ROWS: Row[] = [
  { id: "J-1042", customer: "Harbourline Builders Group", net: "18,420", status: "Weighed", tone: "success" },
  { id: "J-1043", customer: "Northfield Aggregates", net: "12,960", status: "On site", tone: "progress" },
  { id: "J-1044", customer: "Riverside Civil", net: "9,300", status: "Weighed", tone: "success" },
];

const TO_APPROVE: TableBarFilter = { id: "mine", label: "Waiting on you", kind: "toggle", count: 20 };

function Screen({ initial, filters = FILTERS }: { initial: TableBarValues; filters?: TableBarFilter[] }) {
  const [values, setValues] = useState<TableBarValues>(initial);
  const [search, setSearch] = useState("");
  const set = Object.keys(values).length;
  // The page's own PageHeader above the table bar; the page stack's gap (q-page in quark.css) spaces the page's sections, and the
  // smaller gap below keeps the count directly above the table.
  return (
    <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)", maxWidth: 1200 }}>
      <PageHeader
        title="Jobs"
        actions={
          <>
            <Button icon={<DownloadOutlined />}>Export</Button>
            <Button type="primary" icon={<PlusOutlined />}>
              New
            </Button>
          </>
        }
      />
      <Flex vertical gap="var(--q-space-2)">
        <TableBar
          filters={filters}
          values={values}
          onChange={setValues}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search jobs"
          count={set ? "113 jobs" : "1,204 jobs"}
          summary={set ? "1,511,703 kg" : "16,034,880 kg"}
        />
        <RecordTable<Row>
          size="middle"
          rowKey="id"
          pagination={false}
          dataSource={ROWS}
          columns={[
            { title: "Job", dataIndex: "id", render: (id: string) => <RowLink href={`#${id}`}>{id}</RowLink> },
            { title: "Customer", dataIndex: "customer", ellipsis: true },
            { title: "Status", dataIndex: "status", render: (_: unknown, r) => <StatusPill tone={r.tone}>{r.status}</StatusPill> },
            { title: "Net (kg)", dataIndex: "net", align: "right" },
          ]}
          phone={{ primary: "id", status: (r) => <StatusPill tone={r.tone}>{r.status}</StatusPill>, href: (r) => `#${r.id}` }}
        />
      </Flex>
    </Flex>
  );
}

const meta: Meta<typeof TableBar> = {
  title: "Components/TableBar",
  component: TableBar,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "What sits above a table , under the page's own PageHeader, which the app renders above it in a `q-page` or another gap parent: one filter line with search, the date range and the common filters as chips, \"Filter\" to add another as a chip, and Clear; and the count and totals directly above the table. Under 600px: search and \"Filters (n)\", which opens a panel with Apply, and the set filters as chips that scroll sideways, capped with \"…\", fading at the right edge, each showing its full value on a tap. A date-range filter takes its `presets` (default `DATE_PRESETS`, looking back; `FORWARD_DATE_PRESETS` looks ahead), and Custom opens From and To. A `toggle` filter is on or off, such as \"Waiting on you (20)\": a chip that is always there and that one press turns on. Controlled: the app holds the values and the search. In quark.css: `q-table-bar`, `q-chip`, `q-chips`.",
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof TableBar>;

/** At 1440: two filters set, Customer and Status, each a chip with its value and its remove control. */
export const DesktopTwoFiltersSet: Story = {
  name: "Desktop: two filters set",
  globals: { viewport: { value: "desktop1440", isRotated: false } },
  render: () => <Screen initial={{ customer: "harbourline", status: ["in-progress"] }} />,
};

/** At 390: four set filters as chips that scroll sideways under "Filters (4)", one with a long value cut with "…". */
export const PhoneFourChips: Story = {
  name: "Phone: four chips, one long",
  globals: { viewport: { value: "phone390", isRotated: false } },
  render: () => <Screen initial={{ date: { preset: "this-month" }, customer: "harbourline", status: ["in-progress", "open"], driver: "sam" }} />,
};

/** A toggle filter, first on the line: one press turns it on and off, and it shows how many records it leaves. */
export const Toggle: Story = {
  name: "Desktop: a filter that is on or off",
  globals: { viewport: { value: "desktop1440", isRotated: false } },
  render: () => <Screen filters={[TO_APPROVE, ...FILTERS]} initial={{ mine: "on" }} />,
};

/** At 390 with no other filter: the toggle under the search, and no Filters button. */
export const PhoneToggleOnly: Story = {
  name: "Phone: only a filter that is on or off",
  globals: { viewport: { value: "phone390", isRotated: false } },
  render: () => <Screen filters={[TO_APPROVE]} initial={{}} />,
};

/** At 390 with others set: the toggle leads the chips. */
export const PhoneToggleAndChips: Story = {
  name: "Phone: an on or off filter and two chips",
  globals: { viewport: { value: "phone390", isRotated: false } },
  render: () => <Screen filters={[TO_APPROVE, ...FILTERS]} initial={{ mine: "on", customer: "harbourline", driver: "sam" }} />,
};

/** Nothing set: the date range and Customer wait as chips with their names, and there is nothing to Clear. */
export const Empty: Story = {
  name: "Empty: no filter set",
  render: () => <Screen initial={{}} />,
};

/** "Filter" adds Driver: its chip joins the line and opens its choices. */
export const AddAFilter: Story = {
  name: "Filter adds a chip",
  globals: { viewport: { value: "desktop1440", isRotated: false } },
  render: () => <Screen initial={{ customer: "harbourline" }} />,
  play: async ({ canvas, userEvent }) => {
    // On a phone the panel holds every filter, so there is no "Filter" button to press.
    const add = canvas.queryByRole("button", { name: /Filter$/ });
    if (!add) return;
    await userEvent.click(add);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Driver" }));
  },
};
