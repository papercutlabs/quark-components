import type { Meta, StoryObj } from "@storybook/react-vite";
import { Alert, Button, Flex, Input, Tag, Typography } from "antd";
import { BrandMark, ThemeProvider, useTokens } from "./theme-provider.js";
import { cssVars } from "./tokens/build.js";

const meta: Meta<typeof ThemeProvider> = {
  title: "Components/ThemeProvider",
  component: ThemeProvider,
};
export default meta;
type Story = StoryObj<typeof ThemeProvider>;

function Sample() {
  return (
    <Flex vertical gap={12} style={{ maxWidth: 420 }}>
      <Typography.Title level={4} style={{ margin: 0 }}>
        Requests
      </Typography.Title>
      <Typography.Text type="secondary">Secondary text uses the muted neutral.</Typography.Text>
      <Input placeholder="Search requests" />
      <Flex gap={8}>
        <Button type="primary">Save</Button>
        <Button>Cancel</Button>
        <Button danger>Delete</Button>
      </Flex>
      <Flex gap={8}>
        <Tag>Category</Tag>
      </Flex>
      <Alert type="warning" showIcon message="This request has no address yet." />
    </Flex>
  );
}

/** Ant components themed by the tokens chosen in the toolbar. */
export const AntComponents: Story = { render: () => <Sample /> };

function Swatches() {
  const tokens = useTokens();
  const vars = cssVars(tokens);
  const colours = {
    ...tokens.base.neutral,
    primary: tokens.brand.primary.value,
    warning: tokens.base.status.warning.fg,
    danger: tokens.base.status.danger.fill,
    "danger text": vars["--q-danger-fg"]!,
    "danger tint": vars["--q-danger-bg"]!,
  };
  return (
    <Flex wrap gap={12}>
      {Object.entries(colours).map(([name, value]) => (
        <Flex key={name} vertical align="center" gap={4} style={{ width: 96 }}>
          <div style={{ width: 64, height: 40, borderRadius: 6, background: value, border: "1px solid var(--q-color-line)" }} />
          <Typography.Text>{name}</Typography.Text>
          <Typography.Text type="secondary">{value}</Typography.Text>
        </Flex>
      ))}
    </Flex>
  );
}

/** The colours of the token set chosen in the toolbar, read from the tokens. */
export const TokenColours: Story = { render: () => <Swatches /> };

function SystemTokens() {
  return (
    <div style={{ background: "var(--q-color-ground)", padding: "var(--q-space-4)" }}>
      <Flex vertical gap={16} style={{ maxWidth: "var(--q-layout-column-width)", marginInline: "auto" }}>
        <div style={{ background: "var(--q-color-surface)", boxShadow: "var(--q-shadow-raised)", borderRadius: "var(--q-radius-sheet)", padding: "var(--q-space-4)" }}>
          <Flex justify="space-between" align="center" gap={8}>
            <Typography.Text strong>Raised card, at most the column width</Typography.Text>
            <span style={{ background: "var(--q-danger-bg)", color: "var(--q-danger-fg)", borderRadius: 999, padding: "2px 10px", fontSize: "var(--q-size-caption)" }}>Overdue</span>
          </Flex>
          <Typography.Paragraph style={{ marginBlock: "var(--q-space-2)", color: "var(--q-danger-fg)", background: "var(--q-danger-bg)", padding: "var(--q-space-2)", borderRadius: "var(--q-radius-control)" }}>
            Payment failed
          </Typography.Paragraph>
          <Button danger style={{ minHeight: "var(--q-layout-tap-target)", minWidth: "var(--q-layout-tap-target)" }}>
            Cancel job
          </Button>
        </div>
      </Flex>
    </div>
  );
}

/** The system tokens of the set chosen in the toolbar: a danger pill and inline danger text on the danger tint, a raised card on the page ground, the single-column width and a control at the minimum tap target. */
export const SystemTokenExamples: Story = { render: () => <SystemTokens /> };

/** The neutral theme has no brand, so BrandMark renders nothing; switch the toolbar to the synthetic set to see a name. */
export const BrandMarkFromTokens: Story = { render: () => <BrandMark /> };

export const BrandMarkWithLogo: Story = {
  render: () => {
    const tokens = useTokens();
    return <BrandMark tokens={{ ...tokens, product: { name: "Example Harbour", logo: { src: "example-logo.svg", alt: "Example Harbour logo" } } }} />;
  },
};
