import type { Meta, StoryObj } from "@storybook/react-vite";
import { Typography } from "antd";
import { HistoryList } from "./history-list.js";
import type { HistoryEntry } from "./history.js";

const ENTRIES: HistoryEntry[] = [
  {
    id: "1",
    at: "2026-10-08T10:00:00.000Z",
    actor: { name: "Amina Rahman", accountId: 4, grant: "desk-writer" },
    recordKind: "person",
    recordKindLabel: "Person",
    recordId: "p2",
    recordLabel: "Jo Tan",
    action: "add",
    actionLabel: "Added",
    reason: null,
    changes: [
      { field: "name", label: "Name", before: null, after: "Jo Tan" },
      { field: "phone", label: "Phone", before: null, after: "+65 9123 4567" },
      { field: "role", label: "Role", before: null, after: "Driver" },
    ],
  },
  {
    id: "2",
    at: "2026-10-07T08:00:00.000Z",
    actor: { name: "Amina Rahman", accountId: 4 },
    recordKind: "person",
    recordKindLabel: "Person",
    recordId: "p1",
    recordLabel: "Sam Lee",
    action: "edit",
    actionLabel: "Changed",
    reason: "Spelling of the family name",
    changes: [{ field: "name", label: "Name", before: "Sam Li", after: "Sam Lee" }],
  },
  {
    id: "3",
    at: "2026-10-07T09:00:00.000Z",
    actor: "Office",
    recordKind: "request",
    recordKindLabel: "Request",
    recordId: "r9",
    recordLabel: "Request 9, North yard skip exchange",
    action: "correct",
    actionLabel: "Corrected",
    reason: "Wrong equipment",
    override: true,
    changes: [
      { field: "equipment", label: "Equipment", before: "6 yard skip", after: "8 yard skip" },
      { field: "site", label: "Site", before: "North yard", after: "North depot" },
    ],
  },
];

const meta: Meta<typeof HistoryList> = {
  title: "Components/HistoryList",
  component: HistoryList,
  args: { entries: ENTRIES },
};
export default meta;
type Story = StoryObj<typeof HistoryList>;

/**
 * The default: When, Who, Record, Change, Reason, Before, After. Every cell is one line and ends in an ellipsis
 * when it does not fit; the row opens the whole entry in a drawer. The Who filter shows, as two people made changes.
 */
export const Default: Story = {};

/**
 * An audit: long values, three people, one of them twice. Choose a person under Who, then open a row to read
 * the whole change.
 */
export const Audit: Story = {
  name: "Audit: open an entry in full, filter by person",
  args: {
    entries: [
      ...ENTRIES,
      {
        id: "4",
        at: "2026-10-09T14:05:00.000Z",
        actor: { name: "Andrew Ong", accountId: 12, grant: "ops-lead" },
        recordKind: "request",
        recordKindLabel: "Request",
        recordId: "r44",
        recordLabel: "Request 44, Tuas South Avenue 2 container exchange for the harbour works department",
        action: "correct",
        actionLabel: "Corrected",
        reason: "Customer called to say the container was booked for the wrong yard on Monday morning",
        override: true,
        changes: [
          { field: "site", label: "Site", before: "North yard, gate 3 beside the weighbridge", after: "Tuas South depot, gate 1" },
          { field: "equipment", label: "Equipment", before: "6 yard skip with a drop door", after: "8 yard skip" },
          { field: "notes", label: "Notes", before: null, after: "Call the site office half an hour before arrival" },
        ],
      },
    ],
  },
};

/** The consumer chooses the columns and their order, and draws a cell its own way. */
export const ChosenColumns: Story = {
  name: "Chosen columns and a custom cell",
  args: {
    columns: [
      "when",
      "record",
      { key: "change", title: "What happened", render: (entry) => <Typography.Text strong>{entry.actionLabel ?? entry.action}</Typography.Text> },
      "before",
      "after",
    ],
  },
};

export const Empty: Story = { args: { entries: [] } };

const VEHICLES: Record<string, string> = { V3: "SBA 1234 X", V7: "SGQ 9 Z" };
const CUSTOMERS: Record<string, string> = { C12: "Harbour works department" };

/**
 * The app passes its own field labels and value formats, keyed by field name: raw names such as
 * customer_id get the app's label, and ids show as what people know them by (a plate, a customer name).
 * A format returns a string, so the cell stays one line; the row's drawer shows the full text.
 */
export const FieldLabelsAndFormats: Story = {
  name: "Field labels and value formats from the app",
  args: {
    entries: [
      {
        id: "f1",
        at: "2026-10-09T09:30:00.000Z",
        actor: "Office",
        recordKind: "person",
        recordKindLabel: "Person",
        recordId: "p2",
        recordLabel: "Jo Tan",
        action: "edit",
        actionLabel: "Changed",
        reason: "New vehicle assigned",
        changes: [
          { field: "usual_vehicle_id", label: "usual_vehicle_id", before: "V3", after: "V7" },
          { field: "customer_id", label: "customer_id", before: null, after: "C12" },
        ],
      },
      {
        id: "f2",
        at: "2026-10-09T08:00:00.000Z",
        actor: "Office",
        recordKind: "request",
        recordKindLabel: "Request",
        recordId: "r9",
        recordLabel: "Request 9",
        action: "reject",
        actionLabel: "Rejected",
        reason: null,
        changes: [
          { field: "rejected", label: "rejected", before: "false", after: "true" },
          { field: "reject_reason", label: "reject_reason", before: null, after: "Outside the service area" },
        ],
      },
    ],
    fields: {
      usual_vehicle_id: { label: "Usual vehicle", format: (id) => VEHICLES[id] ?? id },
      customer_id: { label: "Customer", format: (id) => CUSTOMERS[id] ?? id },
      rejected: { label: "Rejected", format: (value) => (value === "true" ? "Yes" : "No") },
      reject_reason: { label: "Why rejected" },
    },
  },
};
