import type { Meta, StoryObj } from "@storybook/react-vite";
import { Flex, Form, InputNumber, Select } from "antd";
import { useState } from "react";
import { PickOrAdd, type PickOrAddValue } from "./pick-or-add.js";
import { ThemeProvider } from "./theme-provider.js";
import { zh } from "./zh.js";

const LORRIES = [
  { value: "l1", label: "XD1234A" },
  { value: "l2", label: "XE5678B" },
  { value: "l3", label: "GBA 4021 K" },
];
const CUSTOMERS = [
  { value: "c1", label: "Harbourline Logistics" },
  { value: "c2", label: "Tan Haulage" },
];

const meta: Meta<typeof PickOrAdd> = {
  title: "Components/PickOrAdd",
  component: PickOrAdd,
  parameters: {
    docs: {
      description: {
        component:
          "Pick an entry from a list, or add a new one, in one field. Typing words that match no entry shows a last option, \"Add lorry “XD1234K”\"; choosing it keeps the field where it is, shows the new words in it with a \"New\" mark, calls `onCreate`, and shows the app's `newFields` directly under it. Words that equal an entry, in any case, show no add option. The value is `{ kind: \"existing\", value }` or `{ kind: \"new\", text }`. Ant's Select with search underneath, so the keyboard works as in any Select: type, the arrow keys, Enter, Escape. On a phone the options are as tall as the tap target.",
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof PickOrAdd>;

function LorryField({ initial = null }: { initial?: PickOrAddValue | null }) {
  const [lorry, setLorry] = useState<PickOrAddValue | null>(initial);
  return (
    <Form layout="vertical" style={{ maxWidth: "var(--q-layout-column-width)" }}>
      <Form.Item label="Lorry">
        <PickOrAdd
          aria-label="Lorry"
          placeholder="Plate"
          noun="lorry"
          options={LORRIES}
          value={lorry}
          onChange={setLorry}
          newFields={
            <>
              <Form.Item label="Empty weight" style={{ marginBottom: 0 }}>
                <InputNumber aria-label="Empty weight" suffix="kg" min={0} style={{ width: "100%" }} />
              </Form.Item>
              <Form.Item label="Lorry belongs to" style={{ marginBottom: 0 }}>
                <Select aria-label="Lorry belongs to" options={CUSTOMERS} defaultValue="c1" />
              </Form.Item>
            </>
          }
        />
      </Form.Item>
    </Form>
  );
}

/** Type a plate that is not in the list, such as XD1234K, and choose "Add lorry". */
export const Lorry: Story = { render: () => <LorryField /> };

/**
 * `enterRequiresExact`, for a weighbridge: typing XD1234 and pressing Enter does not choose XD1234A. Enter chooses
 * the plate equal to the words (ignoring case and spaces), or an option reached with the arrow keys.
 */
export const ExactEnter: Story = {
  render: () => {
    const [lorry, setLorry] = useState<PickOrAddValue | null>(null);
    return (
      <Form layout="vertical" style={{ maxWidth: "var(--q-layout-column-width)" }}>
        <Form.Item label="Lorry">
          <PickOrAdd
            aria-label="Lorry"
            placeholder="Plate"
            noun="lorry"
            enterRequiresExact
            options={[
              { value: "w1", label: "XD1234A" },
              { value: "w2", label: "XD1234B" },
              { value: "w3", label: "XD 1234" },
              { value: "w4", label: "XE5678B" },
            ]}
            value={lorry}
            onChange={setLorry}
          />
        </Form.Item>
      </Form>
    );
  },
};

/** A new lorry already chosen: the field shows its plate with the New mark, and the app's inputs sit under it. */
export const NewLorry: Story = { render: () => <LorryField initial={{ kind: "new", text: "XD1234K" }} /> };

/** An existing lorry chosen: no new-entry inputs. */
export const ExistingLorry: Story = { render: () => <LorryField initial={{ kind: "existing", value: "l2" }} /> };

/** The haulier field: pick a haulier or type a new one. No noun, so the add option reads "Add “…”". */
export const Haulier: Story = {
  render: () => {
    const [haulier, setHaulier] = useState<PickOrAddValue | null>(null);
    return (
      <Form layout="vertical" style={{ maxWidth: "var(--q-layout-column-width)" }}>
        <Form.Item label="Haulier">
          <PickOrAdd aria-label="Haulier" allowClear options={CUSTOMERS} value={haulier} onChange={setHaulier} />
        </Form.Item>
      </Form>
    );
  },
};

/** In Chinese: the add option reads "新增车辆“XD1234K”", and a new entry is marked 新增. */
export const InChinese: Story = {
  render: () => (
    <ThemeProvider language={zh}>
      <Flex vertical gap="var(--q-space-4)" style={{ maxWidth: "var(--q-layout-column-width)" }}>
        <Form layout="vertical">
          <Form.Item label="车辆 Lorry">
            <PickOrAdd
              aria-label="车辆"
              placeholder="车牌号"
              noun="车辆"
              options={LORRIES}
              value={{ kind: "new", text: "XD1234K" }}
              newFields={
                <Form.Item label="空车重量 Empty weight" style={{ marginBottom: 0 }}>
                  <InputNumber aria-label="空车重量" suffix="kg" min={0} style={{ width: "100%" }} />
                </Form.Item>
              }
            />
          </Form.Item>
          <Form.Item label="承运商">
            <PickOrAdd aria-label="承运商" options={CUSTOMERS} value={{ kind: "existing", value: "c2" }} />
          </Form.Item>
        </Form>
      </Flex>
    </ThemeProvider>
  ),
};
