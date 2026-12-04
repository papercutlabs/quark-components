// "Available/Inputs": Ant Design 6's input components as a PcL app uses them, under Quark's theme.
// Invented examples from a service desk, an approvals app and a general operations app. Docs and stories
// only: never part of a package archive.
import { InboxOutlined, SearchOutlined } from "@ant-design/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AutoComplete,
  Button,
  Cascader,
  Checkbox,
  DatePicker,
  Flex,
  Form,
  Input,
  InputNumber,
  Radio,
  Segmented,
  Select,
  Switch,
  TimePicker,
  Typography,
  Upload,
  type UploadFile,
} from "antd";
import type { ReactNode } from "react";

const meta: Meta = { title: "Available/Inputs", tags: ["!autodocs"], parameters: { layout: "fullscreen" } };
export default meta;
type Story = StoryObj;


const show = (s: Story) => (s.render as unknown as () => ReactNode)();

const AT = {
  phone: { viewport: { value: "phone390", isRotated: false } },
  desktop: { viewport: { value: "desktop1440", isRotated: false } },
} as const;


function Page({ children }: { children: ReactNode }) {
  return (
    <Flex data-gallery-sheet vertical gap="var(--q-space-5)" style={{ padding: "var(--q-space-4)" }}>
      {children}
    </Flex>
  );
}


function State({ label, children, width = 240 }: { label: string; children: ReactNode; width?: number | string }) {
  return (
    <Flex vertical gap="var(--q-space-2)" style={{ width, maxWidth: "100%" }}>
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

const CUSTOMERS = ["Brightwater Bakery", "Kestrel Joinery", "Northgate Dental", "Alder and Finch Florists", "Copperline Electrical", "Bramble Lane Cafe"];
const CUSTOMER_OPTIONS = CUSTOMERS.map((c) => ({ value: c, label: c }));
const TEAMS = ["Finance", "IT support", "Facilities", "People", "Sales", "Operations"].map((t) => ({ value: t, label: t }));
const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];
const ROOMS = ["Room 2.1", "Room 2.4", "Room 3.2", "The large meeting room"].map((r) => ({ value: r, label: r }));

const Inputs: Story = {
  name: "Input: states",
  render: () => (
    <Sheet>
      <State label="Empty, with placeholder (focused)">
        <Input placeholder="What do you need?" aria-label="Request title" />
      </State>
      <State label="Filled">
        <Input defaultValue="Laptop for a new starter" aria-label="Request title" />
      </State>
      <State label="Search">
        <Input prefix={<SearchOutlined />} placeholder="Search tickets" allowClear aria-label="Search tickets" />
      </State>
      <State label="Password">
        <Input.Password defaultValue="not-a-real-password" aria-label="Password" />
      </State>
      <State label="Disabled">
        <Input disabled defaultValue="Account 40021" aria-label="Account" />
      </State>
      <State label="Error: not a full email address">
        <Input status="error" defaultValue="hannah@brightwater" aria-label="Email" />
      </State>
      <State label="Warning: another contact has this number">
        <Input status="warning" defaultValue="01632 960 000" aria-label="Phone" />
      </State>
      <State label="With a count">
        <Input showCount maxLength={40} defaultValue="Printer on floor 3 jams" aria-label="Ticket title" />
      </State>
    </Sheet>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByPlaceholderText("What do you need?"));
  },
};

const TextAreas: Story = {
  name: "TextArea: states",
  render: () => (
    <Sheet>
      <State label="Empty" width={320}>
        <Input.TextArea placeholder="What happened, and when?" rows={3} aria-label="Describe the problem" />
      </State>
      <State label="Filled, grows with text" width={320}>
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} defaultValue={"It started after Monday's update.\nEvery printer on floor 3 does it."} aria-label="Describe the problem" />
      </State>
      <State label="Disabled" width={320}>
        <Input.TextArea disabled rows={2} defaultValue="Approved by Sam Lee on 3 October." aria-label="History" />
      </State>
      <State label="Error: over 60 characters" width={320}>
        <Input.TextArea status="error" showCount maxLength={60} rows={2} defaultValue="For the new starter in Finance, who joins on 20 October and has no laptop yet." aria-label="Reason" />
      </State>
    </Sheet>
  ),
};

const InputNumbers: Story = {
  name: "InputNumber: states",
  render: () => (
    <Sheet>
      <State label="Quantity" width={160}>
        <InputNumber min={1} max={500} defaultValue={12} aria-label="Quantity" style={{ width: "100%" }} />
      </State>
      <State label="Money, with prefix" width={160}>
        <InputNumber prefix="$" precision={2} defaultValue={248.5} aria-label="Unit price" style={{ width: "100%" }} />
      </State>
      <State label="Empty" width={160}>
        <InputNumber placeholder="Hours spent" aria-label="Hours spent" style={{ width: "100%" }} />
      </State>
      <State label="Disabled" width={160}>
        <InputNumber disabled defaultValue={20} aria-label="Tax rate" style={{ width: "100%" }} />
      </State>
      <State label="Error: less than 1" width={160}>
        <InputNumber status="error" defaultValue={-3} aria-label="Quantity" style={{ width: "100%" }} />
      </State>
    </Sheet>
  ),
};

export const Selects: Story = {
  name: "Select: states",
  render: () => (
    <Page>
      <Sheet minHeight={360}>
        <State label="Empty">
          <Select placeholder="Priority" options={PRIORITIES} style={{ width: "100%" }} aria-label="Priority" />
        </State>
        <State label="Filled">
          <Select defaultValue="normal" options={PRIORITIES} style={{ width: "100%" }} aria-label="Priority" />
        </State>
        <State label="Several, with search">
          <Select mode="multiple" showSearch defaultValue={["Finance", "IT support"]} options={TEAMS} style={{ width: "100%" }} aria-label="Teams" />
        </State>
        <State label="Loading">
          <Select loading placeholder="Loading teams" options={[]} style={{ width: "100%" }} aria-label="Team" />
        </State>
        <State label="Disabled">
          <Select disabled defaultValue="high" options={PRIORITIES} style={{ width: "100%" }} aria-label="Priority" />
        </State>
        <State label="Error: no team chosen">
          <Select status="error" placeholder="Choose a team" options={TEAMS} style={{ width: "100%" }} aria-label="Team" />
        </State>
        <State label="Open, nothing found">
          <Select open showSearch searchValue="zzz" options={TEAMS} style={{ width: "100%" }} aria-label="Team" getPopupContainer={(n) => n.parentElement ?? document.body} />
        </State>
        <State label="Open">
          <Select open defaultValue="normal" options={PRIORITIES} style={{ width: "100%" }} aria-label="Priority" getPopupContainer={(n) => n.parentElement ?? document.body} />
        </State>
      </Sheet>
    </Page>
  ),
};

const AutoCompletes: Story = {
  name: "AutoComplete: states",
  render: () => (
    <Sheet minHeight={300}>
      <State label="Empty">
        <AutoComplete options={CUSTOMER_OPTIONS} placeholder="Customer name" style={{ width: "100%" }} aria-label="Customer name" />
      </State>
      <State label="Disabled">
        <AutoComplete disabled defaultValue="Kestrel Joinery" options={CUSTOMER_OPTIONS} style={{ width: "100%" }} aria-label="Customer name" />
      </State>
      <State label="Error: left empty">
        <AutoComplete status="error" placeholder="Customer name" options={CUSTOMER_OPTIONS} style={{ width: "100%" }} aria-label="Customer name" />
      </State>
      <State label="Open, suggesting">
        <AutoComplete
          open
          defaultValue="Br"
          options={CUSTOMER_OPTIONS.filter((o) => o.value.includes("Br"))}
          style={{ width: "100%" }}
          aria-label="Customer name"
          getPopupContainer={(n) => n.parentElement ?? document.body}
        />
      </State>
    </Sheet>
  ),
};

const PLACES = [
  {
    value: "head",
    label: "Head office",
    children: [
      { value: "f2", label: "Floor 2" },
      { value: "f3", label: "Floor 3" },
    ],
  },
  {
    value: "branches",
    label: "Branches",
    children: [
      { value: "leeds", label: "Leeds" },
      { value: "bristol", label: "Bristol" },
    ],
  },
];

const Cascaders: Story = {
  name: "Cascader: states",
  render: () => (
    <Sheet minHeight={280}>
      <State label="Empty">
        <Cascader options={PLACES} placeholder="Building and floor" style={{ width: "100%" }} aria-label="Where" />
      </State>
      <State label="Filled">
        <Cascader options={PLACES} defaultValue={["head", "f3"]} style={{ width: "100%" }} aria-label="Where" />
      </State>
      <State label="Disabled">
        <Cascader options={PLACES} disabled defaultValue={["branches", "leeds"]} style={{ width: "100%" }} aria-label="Where" />
      </State>
      <State label="Error: left empty">
        <Cascader options={PLACES} status="error" placeholder="Building and floor" style={{ width: "100%" }} aria-label="Where" />
      </State>
      <State label="Open" width={320}>
        <Cascader options={PLACES} open defaultValue={["head", "f2"]} style={{ width: 240 }} aria-label="Where" getPopupContainer={(n) => n.parentElement ?? document.body} />
      </State>
    </Sheet>
  ),
};

const Choices: Story = {
  name: "Checkbox, Radio and Switch: states",
  render: () => (
    <Sheet>
      <State label="Checkbox">
        <Flex vertical gap="var(--q-space-2)">
          <Checkbox>Email me a copy</Checkbox>
          <Checkbox defaultChecked>Attach the receipt</Checkbox>
          <Checkbox indeterminate>Some lines selected</Checkbox>
          <Checkbox disabled>Locked by Finance</Checkbox>
          <Checkbox disabled defaultChecked>
            Paid in full
          </Checkbox>
        </Flex>
      </State>
      <State label="Radio group">
        <Radio.Group
          defaultValue="email"
          options={[
            { value: "email", label: "Email" },
            { value: "call", label: "Phone call" },
            { value: "text", label: "Text message" },
            { value: "post", label: "Post (not set up)", disabled: true },
          ]}
          style={{ display: "flex", flexDirection: "column", gap: "var(--q-space-2)" }}
        />
      </State>
      <State label="Radio buttons">
        <Radio.Group defaultValue="week" optionType="button" options={["Day", "Week", "Month"].map((l) => ({ value: l.toLowerCase(), label: l }))} />
      </State>
      <State label="Switch">
        <Flex vertical gap="var(--q-space-3)">
          <Flex gap="var(--q-space-2)" align="center">
            <Switch defaultChecked aria-label="Email me about new tickets" /> Email me about new tickets
          </Flex>
          <Flex gap="var(--q-space-2)" align="center">
            <Switch aria-label="Accept card payments" /> Accept card payments
          </Flex>
          <Flex gap="var(--q-space-2)" align="center">
            <Switch loading defaultChecked aria-label="Add bookings to my calendar" /> Add bookings to my calendar (saving)
          </Flex>
          <Flex gap="var(--q-space-2)" align="center">
            <Switch disabled aria-label="Two-step sign-in" /> Two-step sign-in (set by your admin)
          </Flex>
        </Flex>
      </State>
    </Sheet>
  ),
};

const Segments: Story = {
  name: "Segmented: states",
  render: () => (
    <Sheet>
      <State label="Default" width="auto">
        <Segmented options={["Open", "Waiting", "Resolved"]} defaultValue="Open" />
      </State>
      <State label="One option disabled" width="auto">
        <Segmented options={["List", "Board", { label: "Calendar", value: "Calendar", disabled: true }]} defaultValue="List" />
      </State>
      <State label="Disabled" width="auto">
        <Segmented disabled options={["Open", "Waiting", "Resolved"]} defaultValue="Waiting" />
      </State>
      <State label="Full width (phone)" width={340}>
        <Segmented block options={["Today", "This week", "All"]} defaultValue="Today" />
      </State>
    </Sheet>
  ),
};

const Dates: Story = {
  name: "DatePicker, RangePicker and TimePicker: states",
  render: () => (
    <Sheet>
      <State label="DatePicker, empty">
        <DatePicker placeholder="Needed by" style={{ width: "100%" }} aria-label="Needed by" />
      </State>
      <State label="DatePicker, disabled">
        <DatePicker disabled placeholder="Needed by" style={{ width: "100%" }} aria-label="Needed by" />
      </State>
      <State label="DatePicker, error: in the past">
        <DatePicker status="error" placeholder="Needed by" style={{ width: "100%" }} aria-label="Needed by" />
      </State>
      <State label="RangePicker, empty" width={300}>
        <DatePicker.RangePicker placeholder={["From", "To"]} style={{ width: "100%" }} />
      </State>
      <State label="TimePicker, empty" width={160}>
        <TimePicker format="HH:mm" placeholder="Starts at" style={{ width: "100%" }} aria-label="Starts at" />
      </State>
      <State label="TimePicker, disabled" width={160}>
        <TimePicker disabled format="HH:mm" placeholder="Starts at" style={{ width: "100%" }} aria-label="Starts at" />
      </State>
    </Sheet>
  ),
};

const DatesFilled: Story = {
  name: "DatePicker, RangePicker and TimePicker: filled",
  // The values are typed in, as a person would, so the gallery needs no date library of its own. The panels
  // are held shut so the typing never opens a calendar over the page.
  render: () => (
    <Sheet>
      <State label="DatePicker">
        <DatePicker open={false} format="YYYY-MM-DD" style={{ width: "100%" }} aria-label="Needed by" />
      </State>
      <State label="RangePicker" width={300}>
        <DatePicker.RangePicker open={false} format="YYYY-MM-DD" style={{ width: "100%" }} />
      </State>
      <State label="TimePicker" width={160}>
        <TimePicker open={false} format="HH:mm" style={{ width: "100%" }} aria-label="Starts at" />
      </State>
    </Sheet>
  ),
  play: async ({ canvasElement, userEvent }) => {
    const inputs = [...canvasElement.querySelectorAll("input")];
    const values = ["2026-10-14", "2026-10-01", "2026-10-31", "09:30"];
    for (const [i, value] of values.entries()) {
      await userEvent.click(inputs[i]!);
      await userEvent.keyboard(`${value}{Enter}`);
    }
    await userEvent.click(canvasElement.querySelector("[data-gallery-sheet]") ?? document.body);
  },
};

const FILES: UploadFile[] = [
  { uid: "1", name: "taxi-receipt-12-oct.pdf", status: "done" },
  { uid: "2", name: "screenshot-print-error.png", status: "uploading", percent: 46 },
  { uid: "3", name: "supplier-quote.pdf", status: "error", response: "Over the 10 MB limit. Save it smaller, or send it in parts." },
];

export const Uploads: Story = {
  name: "Upload: states",
  render: () => (
    <Page>
      <Sheet>
        <State label="Button, with files" width={320}>
          <Upload defaultFileList={FILES} beforeUpload={() => false}>
            <Button>Attach file</Button>
          </Upload>
        </State>
        <State label="Drop area" width={320}>
          <Upload.Dragger beforeUpload={() => false}>
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">Drop receipts here, or choose a file</p>
            <p className="ant-upload-hint">PDF or photo, up to 10 MB</p>
          </Upload.Dragger>
        </State>
        <State label="Disabled" width={320}>
          <Upload disabled>
            <Button disabled>
              Attach file
            </Button>
          </Upload>
        </State>
      </Sheet>
    </Page>
  ),
};

export const FieldsOnPhone: Story = {
  name: "Phone 390: fields in one column",
  globals: AT.phone,
  render: () => (
    <div style={{ padding: "var(--q-space-4)", background: "var(--q-color-surface)", minHeight: "100vh" }}>
      <Form layout="vertical">
        <Form.Item label="Room">
          <Select showSearch placeholder="Choose a room" options={ROOMS} />
        </Form.Item>
        <Form.Item label="People">
          <InputNumber min={1} defaultValue={6} inputMode="numeric" style={{ width: "100%" }} />
        </Form.Item>
        <Form.Item label="Date">
          <DatePicker style={{ width: "100%" }} inputReadOnly />
        </Form.Item>
        <Form.Item label="Time">
          <Radio.Group optionType="button" defaultValue="morning" options={[{ value: "morning", label: "Morning" }, { value: "afternoon", label: "Afternoon" }, { value: "all-day", label: "All day" }]} />
        </Form.Item>
        <Form.Item label="Anything the room needs">
          <Input.TextArea rows={3} placeholder="A screen, a phone for a call" />
        </Form.Item>
        <Form.Item>
          <Checkbox defaultChecked>Remind me the day before</Checkbox>
        </Form.Item>
      </Form>
    </div>
  ),
};

export const TextFields: Story = {
  name: "Input, TextArea and InputNumber: states",
  render: () => (
    <Page>
      {show(Inputs)}
      {show(TextAreas)}
      {show(InputNumbers)}
    </Page>
  ),
  play: Inputs.play,
};

export const SuggestAndCascade: Story = {
  name: "AutoComplete and Cascader: states",
  render: () => (
    <Page>
      {show(AutoCompletes)}
      {show(Cascaders)}
    </Page>
  ),
};

export const ChoicesAndSegments: Story = {
  name: "Checkbox, Radio, Switch and Segmented: states",
  render: () => (
    <Page>
      {show(Choices)}
      {show(Segments)}
    </Page>
  ),
};

export const AllDates: Story = {
  name: "DatePicker, RangePicker and TimePicker: filled and states",
  // The filled pickers come first: their play types into the first four inputs.
  render: () => (
    <Page>
      {show(DatesFilled)}
      {show(Dates)}
    </Page>
  ),
  play: DatesFilled.play,
};
