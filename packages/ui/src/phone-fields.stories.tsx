// The page the probe  measures at 390px and 1440px: every kind of
// field, so that at phone width each is at least 16px (iOS Safari zooms on smaller) and on a wide screen
// each keeps Ant's size from the tokens. Docs only.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DatePicker, Flex, Input, InputNumber, Select, theme } from "antd";
import { CodeInput } from "./code-input.js";
import { PhoneInput } from "./phone-input.js";

const meta: Meta = { title: "Checks/Phone fields", tags: ["!autodocs"] };
export default meta;

function Fields() {
  const { token } = theme.useToken();
  return (
    <Flex vertical gap={12} style={{ maxWidth: 360 }} className="probe-fields" data-font-size={token.fontSize} data-font-size-lg={token.fontSizeLG}>
      <div data-size="middle">
        <Input aria-label="Name" placeholder="Name" />
      </div>
      <div data-size="middle">
        <Input.Password aria-label="Password" placeholder="Password" />
      </div>
      <div data-size="middle">
        <Input.TextArea aria-label="Notes" placeholder="Notes" />
      </div>
      <div data-size="middle">
        <InputNumber aria-label="Quantity" placeholder="Quantity" />
      </div>
      <div data-size="middle">
        <DatePicker aria-label="Due" />
      </div>
      <div data-size="middle">
        <Select showSearch aria-label="Kind" placeholder="Kind" style={{ width: 200 }} options={[{ value: "a", label: "Repair" }]} />
      </div>
      <div data-size="middle">
        <PhoneInput defaultCountry="GB" placeholder="Mobile" />
      </div>
      <div data-size="code">
        <CodeInput />
      </div>
    </Flex>
  );
}

/** On a phone a range shows one month, a time stands under its calendar, and all of either is on the screen. */
export const Dates: StoryObj = {
  render: () => (
    <Flex vertical gap={12} style={{ maxWidth: 360 }}>
      <DatePicker aria-label="Due" />
      <DatePicker.RangePicker id={{ start: "covers-from", end: "covers-to" }} aria-label="Covers" />
      <DatePicker showTime id="starts" aria-label="Starts" />
    </Flex>
  ),
};

export const Fields390And1440: StoryObj = { name: "Fields", render: () => <Fields /> };
