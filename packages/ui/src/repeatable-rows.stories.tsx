import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Card, Flex, Form, Input, Radio, Select, Typography } from "antd";
import { useRef, useState } from "react";
import { filledRows, RepeatableRows, type RepeatableRowsHandle } from "./repeatable-rows.js";

const meta: Meta<typeof RepeatableRows> = {
  title: "Components/RepeatableRows",
  component: RepeatableRows,
  parameters: {
    docs: {
      description: {
        component:
          "A field that holds a list, as a column of rows: each row one ordinary field, or a few fields where a job needs several. \"Add another\" under the last row adds one empty row and moves focus into it; at `max` rows it is disabled. Each row's remove button acts at once and offers Undo, which puts the row back where it was. Each row's errors show on that row, and Enter in a row's field does not submit the form around it. Ant's Form.List holds the rows: inside an Ant Form give `name`; outside one give `value` and `onChange`, and `ref` for `validate()`. Save drops empty rows (`filledRows`). The names and addresses here are made up.",
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof RepeatableRows>;

const emailRule = { type: "email" as const, message: "Enter an email address, such as accounts@example.com." };

type Place = { id: string; name: string; frequency: "daily" | "weekly" | "off"; emails: string[] };

/**
 * A customer's record, as an operations app shows it in a drawer: the customer's own fields in its Form, and each place's report
 * emails outside that Form, as `value` and `onChange`. Save checks every row and shows the value it would save.
 */
function CustomerRecord({ emails }: { emails: string[] }) {
  const [form] = Form.useForm();
  const rows = useRef<RepeatableRowsHandle<string>>(null);
  const [place, setPlace] = useState<Place>({ id: "p1", name: "North depot", frequency: "daily", emails });
  const [saved, setSaved] = useState<string | null>(null);
  const [saves, setSaves] = useState(0);
  const save = async (values: { name: string }) => {
    let addresses: string[];
    try {
      addresses = await rows.current!.validate();
    } catch {
      return;
    }
    setSaves((n) => n + 1);
    setSaved(JSON.stringify({ name: values.name, places: [{ place: place.id, frequency: place.frequency, emails: addresses }] }, null, 2));
  };
  return (
    <section aria-label="Customer" style={{ maxWidth: 760, padding: "var(--q-space-6)", background: "var(--q-color-surface)", border: "1px solid var(--q-color-line)", borderRadius: "var(--q-radius-control)" }}>
      <Typography.Title level={4} style={{ marginTop: 0, marginBottom: "var(--q-space-3)" }}>
        Harbourline Logistics
      </Typography.Title>
      <Form form={form} layout="vertical" initialValues={{ name: "Harbourline Logistics" }} onFinish={save}>
        <Form.Item name="name" label="Name">
          <Input />
        </Form.Item>
        <Card size="small" title="Places delivered to">
          <Flex wrap gap="var(--q-space-4)">
            <Flex vertical gap="var(--q-space-1)" style={{ flex: "1 1 160px", minWidth: 0 }}>
              <Typography.Text type="secondary">Place</Typography.Text>
              <span>{place.name}</span>
            </Flex>
            <Flex vertical gap="var(--q-space-2)" data-testid="recipients" style={{ flex: "2 1 280px", minWidth: 0 }}>
              <Typography.Text type="secondary">Report emails</Typography.Text>
              <Radio.Group
                optionType="button"
                buttonStyle="solid"
                size="small"
                value={place.frequency}
                onChange={(e) => setPlace((p) => ({ ...p, frequency: e.target.value }))}
                options={[
                  { value: "daily", label: "Daily" },
                  { value: "weekly", label: "Weekly" },
                  { value: "off", label: "Off" },
                ]}
                aria-label={`Report emails, ${place.name}`}
              />
              <RepeatableRows<string>
                ref={rows}
                value={place.emails}
                onChange={(next) => setPlace((p) => ({ ...p, emails: next }))}
                emptyRow=""
                max={10}
                itemName="recipient"
                renderRow={(field, index) => (
                  <Form.Item name={field.name} rules={[emailRule]}>
                    <Input type="email" placeholder="accounts@example.com" aria-label={`Recipient ${index + 1}, ${place.name}`} />
                  </Form.Item>
                )}
              />
            </Flex>
          </Flex>
        </Card>
        <Flex justify="flex-end" style={{ marginTop: "var(--q-space-4)" }}>
          <Button type="primary" htmlType="submit">
            Save
          </Button>
        </Flex>
      </Form>
      <output aria-label="Save calls" data-testid="save-calls" hidden>
        {saves}
      </output>
      {saved ? (
        <Card size="small" title="Saved value" style={{ marginTop: "var(--q-space-4)" }}>
          <pre data-testid="saved" style={{ margin: 0 }}>
            {saved}
          </pre>
        </Card>
      ) : null}
    </section>
  );
}

/** Report recipients: one email per row, at most 10, outside the customer's Form. */
export const ReportRecipients: Story = {
  name: "Report recipients",
  render: () => <CustomerRecord emails={["accounts@example.com", "ops@example.com"]} />,
};

/** The same at the limit of 10: Add another is disabled. */
export const ReportRecipientsAtLimit: Story = {
  name: "Report recipients at the limit",
  render: () => <CustomerRecord emails={Array.from({ length: 10 }, (_, i) => `site${i + 1}@example.com`)} />,
};

type Contact = { name: string; email: string; role: string };

/** A demonstration of a row of several fields, inside an Ant Form through `name`. */
export const SeveralFieldsPerRow: Story = {
  name: "Several fields per row (demonstration)",
  render: () => {
    const [saved, setSaved] = useState<string | null>(null);
    return (
      <Form
        layout="vertical"
        style={{ maxWidth: 720 }}
        initialValues={{
          contacts: [
            { name: "Amina Tan", email: "amina@example.com", role: "accounts" },
            { name: "Wei Lim", email: "wei@example.com", role: "operations" },
          ],
        }}
        onFinish={(v: { contacts: Contact[] }) => setSaved(JSON.stringify(filledRows(v.contacts), null, 2))}
      >
        <Typography.Paragraph type="secondary" style={{ marginBottom: "var(--q-space-4)" }}>Demonstration: a row of several fields. No product uses this yet.</Typography.Paragraph>
        <Form.Item label="Contacts" style={{ marginBottom: "var(--q-space-4)" }}>
          <RepeatableRows<Contact>
            name="contacts"
            emptyRow={{ name: "", email: "", role: "" }}
            max={10}
            itemName="contact"
            renderRow={(field, index) => (
              <>
                <Form.Item name={[field.name, "name"]} label="Name">
                  <Input aria-label={`Name, contact ${index + 1}`} />
                </Form.Item>
                <Form.Item name={[field.name, "email"]} label="Email" rules={[emailRule]}>
                  <Input type="email" aria-label={`Email, contact ${index + 1}`} />
                </Form.Item>
                <Form.Item name={[field.name, "role"]} label="Role">
                  <Select
                    aria-label={`Role, contact ${index + 1}`}
                    options={[
                      { value: "accounts", label: "Accounts" },
                      { value: "operations", label: "Operations" },
                      { value: "site", label: "Site" },
                    ]}
                  />
                </Form.Item>
              </>
            )}
          />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          Save
        </Button>
        {saved ? (
          <pre data-testid="saved" style={{ marginTop: "var(--q-space-4)" }}>
            {saved}
          </pre>
        ) : null}
      </Form>
    );
  },
};
