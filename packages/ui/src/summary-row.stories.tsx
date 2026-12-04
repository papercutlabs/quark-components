import type { Meta, StoryObj } from "@storybook/react-vite";
import { Flex } from "antd";
import { useState } from "react";
import { PageHeader } from "./page-header.js";
import { RecordTable } from "./record-table.js";
import { RowLink } from "./rows.js";
import { SummaryRow, type SummaryFlag } from "./summary-row.js";
import { TableBar, type TableBarFilter, type TableBarValues } from "./table-bar.js";
import { ThemeProvider } from "./theme-provider.js";
import { zh } from "./zh.js";

// Invented example data: an operations team's paid services, by month, in Singapore dollars.
type Service = { id: string; name: string; owner: string | null; october: number; september: number; seats: number; used: number; budget: number };
const SERVICES: Service[] = [
  { id: "S-01", name: "Design suite", owner: "Mei", october: 1840, september: 1840, seats: 12, used: 11, budget: 2000 },
  { id: "S-02", name: "Video calls", owner: "Arun", october: 960, september: 880, seats: 40, used: 38, budget: 1000 },
  { id: "S-03", name: "Project tracker", owner: "Mei", october: 2410, september: 1980, seats: 30, used: 22, budget: 2000 },
  { id: "S-04", name: "Password manager", owner: null, october: 420, september: 420, seats: 35, used: 35, budget: 500 },
  { id: "S-05", name: "Diagramming", owner: "Jun", october: 180, september: 180, seats: 6, used: 0, budget: 200 },
  { id: "S-06", name: "Cloud hosting", owner: "Arun", october: 6920, september: 5650, seats: 1, used: 1, budget: 6000 },
  { id: "S-07", name: "Survey tool", owner: null, october: 95, september: 95, seats: 3, used: 0, budget: 100 },
  { id: "S-08", name: "Accounting", owner: "Jun", october: 610, september: 610, seats: 4, used: 4, budget: 650 },
];

/** Each flag's test: the app's, never Quark's. */
const TESTS: Record<string, (s: Service) => boolean> = {
  unused: (s) => s.used === 0,
  over: (s) => s.october > s.budget,
  owner: (s) => s.owner === null,
  seats: (s) => s.used > s.seats,
};
const FLAG_LABELS: Record<string, string> = { unused: "Unused", over: "Over budget", owner: "No owner", seats: "Over seats" };

// The flags are one TableBar filter, a multi-select whose options are the flags: a pressed chip and the filter's chip are
// the same value, so Clear and the filter's own chip turn the flags off too.
const FILTERS: TableBarFilter[] = [
  { id: "owner", label: "Owner", kind: "select", promoted: true, options: ["Mei", "Arun", "Jun"].map((o) => ({ value: o, label: o })) },
  { id: "flags", label: "Flags", kind: "multi-select", options: Object.entries(FLAG_LABELS).map(([value, label]) => ({ value, label })) },
];

function SpendScreen() {
  const [values, setValues] = useState<TableBarValues>({});
  const [search, setSearch] = useState("");
  const active = (values.flags as string[] | undefined) ?? [];
  const owner = values.owner as string | undefined;
  // The rows every filter but the flags allows. Each flag's count is how many of these it matches. Pressed flags combine as
  // "any of", like every multi-select filter: the table shows the rows that match at least one.
  const base = SERVICES.filter((s) => (!owner || s.owner === owner) && s.name.toLowerCase().includes(search.toLowerCase()));
  const shown = active.length ? base.filter((s) => active.some((key) => TESTS[key]!(s))) : base;
  const flags: SummaryFlag[] = Object.keys(FLAG_LABELS).map((key) => ({ key, label: FLAG_LABELS[key]!, count: base.filter(TESTS[key]!).length, active: active.includes(key) }));
  const sum = (key: "october" | "september") => shown.reduce((t, s) => t + s[key], 0);
  return (
    <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)", maxWidth: 1200 }}>
      <PageHeader title="Spend" />
      <SummaryRow
        currency="SGD"
        currentLabel="October"
        previousLabel="September"
        total={sum("october")}
        previous={sum("september")}
        count={shown.length}
        noun={shown.length === 1 ? "service" : "services"}
        flags={flags}
        onFlagChange={(key, on) => setValues({ ...values, flags: on ? [...active, key] : active.filter((k) => k !== key) })}
      />
      <Flex vertical gap="var(--q-space-2)">
        <TableBar
          filters={FILTERS}
          values={values}
          onChange={setValues}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search services"
          count={`${shown.length} ${shown.length === 1 ? "service" : "services"}`}
        />
        <RecordTable<Service>
          size="middle"
          rowKey="id"
          pagination={false}
          dataSource={shown}
          columns={[
            { title: "Service", dataIndex: "name", render: (name: string, s) => <RowLink href={`#${s.id}`}>{name}</RowLink> },
            { title: "Owner", dataIndex: "owner", render: (o: string | null) => o ?? "None" },
            { title: "October (SGD)", dataIndex: "october", align: "right", render: (n: number) => n.toLocaleString("en") },
            { title: "September (SGD)", dataIndex: "september", align: "right", render: (n: number) => n.toLocaleString("en") },
          ]}
          phone={{ primary: "name", status: (s) => `SGD ${s.october.toLocaleString("en")}`, href: (s) => `#${s.id}` }}
        />
      </Flex>
    </Flex>
  );
}

const meta: Meta<typeof SummaryRow> = {
  title: "Components/SummaryRow",
  component: SummaryRow,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The totals above a table, over its TableBar: this period's total, the previous period's, the change as an amount and a percentage, and the record count, then the flags as chips with their counts. The app passes the numbers, the currency and the flags; amounts are formatted with Intl in ThemeProvider's language. The change is the theme's danger or success text with an arrow and a sign, never colour alone; `goodDirection` (default \"down\", a cost view) says which way is good. A flag chip is a toggle button (aria-pressed) that calls `onFlagChange`; the app tests its own records. Make the flags one TableBar multi-select filter whose options are the flags, so the chip and the filter are the same value. A flag with no records is disabled, its count still readable. The figures are text, never controls. Under 600px the figures sit two to a line and the chips scroll sideways at the tap target's height. In quark.css: `q-summary`.",
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof SummaryRow>;

/** Spend by service in SGD: costs rose, so the change is the danger text with an up arrow. Press a flag to filter. */
export const Spend: Story = { render: () => <SpendScreen /> };

/** A revenue view: goodDirection "up", so the rise is the success text. No flags. */
export const Revenue: Story = {
  render: () => (
    <div style={{ padding: "var(--q-space-4)" }}>
      <SummaryRow currency="SGD" currentLabel="Q3" previousLabel="Q2" total={182400} previous={164150} goodDirection="up" count={27} noun="invoices" />
    </div>
  ),
};

/** No change, and a previous total of 0 (no percentage). */
export const Flat: Story = {
  render: () => (
    <Flex vertical gap="var(--q-space-6)" style={{ padding: "var(--q-space-4)" }}>
      <SummaryRow currency="SGD" total={5200} previous={5200} count={12} noun="services" />
      <SummaryRow currency="SGD" total={5200} previous={0} count={12} noun="services" />
    </Flex>
  ),
};

/** Long totals: eight digits, a currency with no minor unit and one with three. On a phone a figure too long for half a
 * line takes a whole one; a number never breaks. */
export const LongAmounts: Story = {
  render: () => (
    <Flex vertical gap="var(--q-space-6)" style={{ padding: "var(--q-space-4)" }}>
      <SummaryRow currency="SGD" total={98765432.1} previous={87654321.09} count={1204} noun="services" />
      <SummaryRow currency="IDR" total={15000000000} previous={14250000000} count={88} noun="services" />
      <SummaryRow currency="KWD" total={1234567.891} previous={1334567.891} goodDirection="up" count={9} noun="contracts" />
    </Flex>
  ),
};

/** In Chinese: the labels and the count from the language, full-width brackets around the percentage, the app's noun. */
export const InChinese: Story = {
  render: () => (
    <ThemeProvider language={zh}>
      <div style={{ padding: "var(--q-space-4)" }}>
        <SummaryRow
          currency="SGD"
          total={48210}
          previous={43480}
          count={41}
          noun="项服务"
          flags={[
            { key: "unused", label: "未使用", count: 3, active: true },
            { key: "over", label: "超出预算", count: 5 },
            { key: "owner", label: "无负责人", count: 0 },
          ]}
        />
      </div>
    </ThemeProvider>
  ),
};
