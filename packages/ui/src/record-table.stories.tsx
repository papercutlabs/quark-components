import type { Meta, StoryObj } from "@storybook/react-vite";
import { Flex } from "antd";
import { PageHeader } from "./page-header.js";
import { RecordTable } from "./record-table.js";
import { RowLink } from "./rows.js";
import { StatusPill } from "./status-pill.js";
import type { StatusTone } from "./tokens/status.js";

// Invented example data: neutral names and vehicles, no client's.
type Person = { id: string; name: string; role: string; phone: string | null; status: { word: string; tone: StatusTone } };
const SIGNED_IN = { word: "Logged in", tone: "success" as const };
const NEVER = { word: "Never logged in", tone: "warning" as const };
const NO_NUMBER = { word: "No number yet", tone: "warning" as const };
const PEOPLE: Person[] = [
  { id: "p1", name: "Alex Morgan", role: "Driver", phone: "+44 7700 900101", status: NEVER },
  { id: "p2", name: "Bea Lindqvist", role: "Driver", phone: null, status: NO_NUMBER },
  { id: "p3", name: "Carlos Mendes", role: "Office", phone: "+44 7700 900102", status: SIGNED_IN },
  { id: "p4", name: "Dana Whitfield", role: "Office", phone: "+44 7700 900103", status: NEVER },
  { id: "p5", name: "Emeka Obi", role: "Driver", phone: null, status: NO_NUMBER },
  { id: "p6", name: "Fatima Haddad", role: "Driver", phone: "+44 7700 900104", status: SIGNED_IN },
  { id: "p7", name: "Georgina Featherstonehaugh-Smythe", role: "Weighbridge", phone: "+44 7700 900105", status: SIGNED_IN },
  { id: "p8", name: "Henrik Dahl", role: "Driver", phone: null, status: NO_NUMBER },
];

type Lorry = { id: string; plate: string; model: string; driver: string | null; status: { word: string; tone: StatusTone } };
const LORRIES: Lorry[] = [
  { id: "l1", plate: "TR 4821", model: "Tipper, 8 wheels", driver: "Alex Morgan", status: { word: "On the road", tone: "progress" } },
  { id: "l2", plate: "TR 5530", model: "Tipper, 6 wheels", driver: null, status: { word: "At the yard", tone: "neutral" } },
  { id: "l3", plate: "TR 6112", model: "Mixer", driver: "Emeka Obi", status: { word: "On the road", tone: "progress" } },
  { id: "l4", plate: "TR 7004", model: "Flatbed", driver: null, status: { word: "In the workshop", tone: "warning" } },
  { id: "l5", plate: "TR 7090", model: "Tipper, 8 wheels", driver: "Fatima Haddad", status: { word: "On the road", tone: "progress" } },
  { id: "l6", plate: "TR 8243", model: "Mixer", driver: null, status: { word: "Off the road", tone: "danger" } },
];

const meta: Meta = {
  title: "Components/RecordTable",
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A table of records. From 600px it is Ant's Table with every Table prop and clickable rows. Under 600px each record is one line : the primary field on the left, the status as a dot and a word on the right, and a chevron; the whole row opens the record. `phone.primary` and `phone.status` choose the fields, `phone.href` the address. In quark.css: `q-phone-list`, `q-phone-row`, and `q-record-table` to switch without script.",
      },
    },
  },
};
export default meta;
type Story = StoryObj;

function PeoplePage() {
  return (
    <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)" }}>
      <PageHeader title="People" />
      <RecordTable<Person>
        rowKey="id"
        size="middle"
        pagination={false}
        dataSource={PEOPLE}
        columns={[
          { title: "Name", dataIndex: "name", ellipsis: true, render: (name: string, p) => <RowLink href={`#${p.id}`}>{name}</RowLink> },
          { title: "Role", dataIndex: "role" },
          { title: "Phone", dataIndex: "phone", render: (phone: string | null) => phone ?? "—" },
          { title: "Status", dataIndex: "status", render: (s: Person["status"]) => <StatusPill tone={s.tone}>{s.word}</StatusPill> },
        ]}
        phone={{ primary: "name", status: (p) => <StatusPill tone={p.status.tone}>{p.status.word}</StatusPill>, href: (p) => `#${p.id}` }}
      />
    </Flex>
  );
}

function LorriesPage() {
  return (
    <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)" }}>
      <PageHeader title="Lorries" />
      <RecordTable<Lorry>
        rowKey="id"
        size="middle"
        pagination={false}
        dataSource={LORRIES}
        columns={[
          { title: "Plate", dataIndex: "plate", render: (plate: string, l) => <RowLink href={`#${l.id}`}>{plate}</RowLink> },
          { title: "Lorry", dataIndex: "model", ellipsis: true },
          { title: "Driver", dataIndex: "driver", render: (d: string | null) => d ?? "—" },
          { title: "Status", dataIndex: "status", render: (s: Lorry["status"]) => <StatusPill tone={s.tone}>{s.word}</StatusPill> },
        ]}
        phone={{ primary: "plate", status: (l) => <StatusPill tone={l.status.tone}>{l.status.word}</StatusPill>, href: (l) => `#${l.id}` }}
      />
    </Flex>
  );
}

/** People at 390: one line per person, the name, whether they have logged in, and a chevron. A long name ends in "…". */
export const PeoplePhone: Story = { name: "People at 390", globals: { viewport: { value: "phone390", isRotated: false } }, render: () => <PeoplePage /> };

/** Lorries at 390: one line per lorry, its plate and where it is. */
export const LorriesPhone: Story = { name: "Lorries at 390", globals: { viewport: { value: "phone390", isRotated: false } }, render: () => <LorriesPage /> };

/** People at 1440: the desktop table, unchanged. */
export const PeopleDesktop: Story = { name: "People at 1440", globals: { viewport: { value: "desktop1440", isRotated: false } }, render: () => <PeoplePage /> };

function PeopleState({ loading }: { loading: boolean }) {
  return (
    <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)" }}>
      <PageHeader title="People" />
      <RecordTable<Person>
        rowKey="id"
        loading={loading}
        dataSource={[]}
        locale={{ emptyText: "No people yet" }}
        columns={[{ title: "Name", dataIndex: "name" }]}
        phone={{ primary: "name", status: (p) => <StatusPill tone={p.status.tone}>{p.status.word}</StatusPill>, href: (p) => `#${p.id}` }}
      />
    </Flex>
  );
}

/** People at 390 while the list loads: the spinner over a row's height, not the empty text. */
export const LoadingPhone: Story = { name: "Loading at 390", globals: { viewport: { value: "phone390", isRotated: false } }, render: () => <PeopleState loading /> };

/** People at 390 with nobody in the list: the table's empty text. */
export const EmptyPhone: Story = { name: "Empty at 390", globals: { viewport: { value: "phone390", isRotated: false } }, render: () => <PeopleState loading={false} /> };
