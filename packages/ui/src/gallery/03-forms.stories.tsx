// "Available/Forms": Ant Design 6's Form with Form.Item, validation and help, under Quark's theme.
// Invented examples from an approvals app. Docs and stories only: never part of a package archive.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Col, DatePicker, Flex, Form, Input, InputNumber, Row, Select } from "antd";
import { useEffect, type ReactNode } from "react";
import { PageHeader } from "../page-header.js";

const meta: Meta = { title: "Available/Forms", tags: ["!autodocs"], parameters: { layout: "fullscreen" } };
export default meta;
type Story = StoryObj;


const show = (s: Story) => (s.render as unknown as () => ReactNode)();

const AT = {
  phone: { viewport: { value: "phone390", isRotated: false } },
  desktop: { viewport: { value: "desktop1440", isRotated: false } },
} as const;

const SUPPLIERS = ["Brightwater Office Supplies", "Kestrel Computers", "Northgate Furniture", "Copperline Electrical"].map((c) => ({ value: c, label: c }));
const COST_CENTRES = ["Finance", "IT support", "Facilities", "People"].map((c) => ({ value: c, label: c }));

type Values = { supplier?: string; email?: string; reference?: string; quantity?: number; price?: number; costCentre?: string; needed?: unknown; reason?: string };


function RequestForm({ showErrors = false, disabled = false, saving = false }: { showErrors?: boolean; disabled?: boolean; saving?: boolean }) {
  const [form] = Form.useForm<Values>();
  useEffect(() => {
    if (showErrors) {
      form.setFieldsValue({ email: "orders@kestrel", quantity: 0 });
      form.validateFields().catch(() => undefined);
    }
  }, [form, showErrors]);
  return (
    <Form
      form={form}
      layout="vertical"
      disabled={disabled}
      requiredMark="optional"
      initialValues={
        showErrors
          ? { costCentre: "IT support" }
          : { supplier: "Kestrel Computers", email: "orders@kestrel.example", reference: "PO-88231", quantity: 2, price: 1180, costCentre: "IT support", reason: "Laptops for the two new starters in Finance." }
      }
      style={{ maxWidth: 640 }}
    >
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item label="Supplier" name="supplier" rules={[{ required: true, message: "Choose who you are buying from." }]}>
            <Select showSearch options={SUPPLIERS} placeholder="Choose a supplier" />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item label="Supplier's email" name="email" rules={[{ required: true, message: "Enter the supplier's email, so the order can reach them." }, { type: "email", message: "This is not a full email address." }]}>
            <Input inputMode="email" />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item label="Your reference" name="reference" required={false} tooltip="A purchase order number, if Finance gave you one.">
        <Input />
      </Form.Item>
      <Row gutter={16}>
        <Col xs={12} md={8}>
          <Form.Item label="Quantity" name="quantity" rules={[{ required: true, type: "number", min: 1, message: "At least 1." }]}>
            <InputNumber style={{ width: "100%" }} inputMode="numeric" />
          </Form.Item>
        </Col>
        <Col xs={12} md={8}>
          <Form.Item label="Unit price" name="price" rules={[{ required: true, message: "Enter a price." }]}>
            <InputNumber prefix="$" precision={2} style={{ width: "100%" }} />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item label="Cost centre" name="costCentre" rules={[{ required: true, message: "Choose the budget it comes from." }]}>
            <Select options={COST_CENTRES} />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item
        label="Needed by"
        name="needed"
        required={false}
        validateStatus={showErrors ? "warning" : undefined}
        help={showErrors ? "No date: Finance will treat it as not urgent." : undefined}
      >
        <DatePicker style={{ width: "100%" }} />
      </Form.Item>
      <Form.Item label="Why it is needed" name="reason" required={false}>
        <Input.TextArea rows={2} />
      </Form.Item>
      <Flex gap="var(--q-space-2)" wrap>
        <Button type="primary" htmlType="submit" loading={saving}>
          {saving ? "Submitting" : "Submit for approval"}
        </Button>
        <Button>Save draft</Button>
      </Flex>
    </Form>
  );
}


function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Flex vertical gap="var(--q-space-4)" style={{ padding: "var(--q-space-4)", background: "var(--q-color-surface)", minHeight: "100vh" }}>
      <PageHeader title={title} />
      {children}
    </Flex>
  );
}

export const Filled: Story = {
  name: "Form: filled, with a label tooltip, one field focused",
  globals: AT.desktop,
  render: () => (
    <Frame title="New purchase request">
      <RequestForm />
    </Frame>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByLabelText(/Your reference/));
  },
};

export const Errors: Story = { name: "Form: validation errors and a warning", globals: AT.desktop, render: () => <Frame title="New purchase request"><RequestForm showErrors /></Frame> };

const Disabled: Story = { name: "Form: disabled", render: () => <Frame title="Purchase request PR-2291 (approved)"><RequestForm disabled /></Frame> };

const Saving: Story = { name: "Form: saving", render: () => <Frame title="New purchase request"><RequestForm saving /></Frame> };

export const DisabledAndSaving: Story = {
  name: "Form: disabled and saving",
  render: () => (
    <Flex vertical gap="var(--q-space-5)">
      {show(Disabled)}
      {show(Saving)}
    </Flex>
  ),
};
