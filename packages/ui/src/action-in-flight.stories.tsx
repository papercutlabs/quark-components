import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Flex } from "antd";
import { useEffect, useState } from "react";
import { useDoneButton } from "./done-button.js";
import { ApprovalCard, type Stage } from "./story-examples/approval-card.js";
import { ThemeProvider } from "./theme-provider.js";
import { zh } from "./zh.js";

/** An Ant Button in its done state, from useDoneButton. */
function Done({ word }: { word?: string }) {
  return <Button {...useDoneButton(word)} />;
}

const meta: Meta = {
  title: "Components/Action in flight",
  parameters: {
    docs: {
      description: {
        component:
          "an action's progress and result show on the control that started it. While it runs, that button is Ant's Button with `loading` and `aria-busy` (under ThemeProvider it draws Quark's ring and keeps its full look; it keeps focus and Ant ignores clicks), its words the verb in the -ing form with an ellipsis (\"Approving…\"), or what the person must do (\"Waiting for your passkey…\"). Other controls that would conflict are disabled. When it finishes, the same Button takes `useDoneButton()`'s props, so it stays the same element and keeps focus: the success colour, a check and \"Done\" or the action's past tense, aria-disabled, a click, Enter or Space doing nothing. A polite live region (`role=\"status\"`) says each stage for a screen reader. The item's status follows. A failure is a danger Alert with the reason, beside the controls. In quark.css: `q-button` with `aria-busy=\"true\"`, `aria-disabled=\"true\"` and a `q-spinner`, and `q-button--done`.",
      },
    },
  },
};
export default meta;
type Story = StoryObj;

/** Press Approve: the button waits for the passkey, then approves, then is Done; the status follows; Deny is held. */
export const Approve: Story = {
  render: () => {
    const [stage, setStage] = useState<Stage>("waiting");
    useEffect(() => {
      if (stage === "passkey") {
        const t = setTimeout(() => setStage("running"), 1200);
        return () => clearTimeout(t);
      }
      if (stage === "running") {
        const t = setTimeout(() => setStage("done"), 1200);
        return () => clearTimeout(t);
      }
    }, [stage]);
    return <ApprovalCard stage={stage} onApprove={() => setStage("passkey")} />;
  },
};

/** Each stage held still: waiting for the passkey, approving, done, and failed. */
export const Stages: Story = {
  render: () => (
    <Flex vertical gap="var(--q-space-4)">
      <ApprovalCard stage="passkey" />
      <ApprovalCard stage="running" />
      <ApprovalCard stage="done" />
      <ApprovalCard stage="failed" />
    </Flex>
  ),
};

/** The busy and done buttons on their own, as React: Ant's Button with loading and aria-busy, and with useDoneButton's props. */
export const Buttons: Story = {
  render: () => (
    <Flex wrap gap="var(--q-space-3)">
      <Button type="primary" loading aria-busy>
        Saving…
      </Button>
      <Button loading aria-busy>
        Saving…
      </Button>
      <Done />
      <Done word="Approved" />
    </Flex>
  ),
};

/** In Chinese: "审批中…" while busy, then the done word "已完成" from the language. */
export const InChinese: Story = {
  render: () => (
    <ThemeProvider language={zh}>
      <Flex wrap gap="var(--q-space-3)">
        <Button type="primary" loading aria-busy>
          审批中…
        </Button>
        <Button type="primary" loading aria-busy>
          等待您的通行密钥…
        </Button>
        <Done />
      </Flex>
    </ThemeProvider>
  ),
};
