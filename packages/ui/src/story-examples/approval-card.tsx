// ApprovalCard demonstrates useDoneButton and StatusPill for component stories and their tests.
import { Alert, Button, Card, Flex, Typography } from "antd";
import { useDoneButton } from "../done-button.js";
import { StatusPill } from "../status-pill.js";

export type Stage = "waiting" | "passkey" | "running" | "done" | "failed";

const STATUS: Record<Stage, { tone: "neutral" | "progress" | "success" | "danger" | "warning"; word: string }> = {
  waiting: { tone: "warning", word: "Waiting" },
  passkey: { tone: "warning", word: "Waiting" },
  running: { tone: "progress", word: "Approved" },
  done: { tone: "success", word: "Approved, done" },
  failed: { tone: "danger", word: "Failed" },
};

/** What the live region says at each stage, so a screen reader hears the progress the button shows. */
export const SPOKEN: Record<Stage, string> = {
  waiting: "",
  passkey: "Waiting for your passkey",
  running: "Approving",
  done: "Approved, done",
  failed: "Failed: GitHub refused the change.",
};

const visuallyHidden = { position: "absolute", width: 1, height: 1, margin: -1, padding: 0, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 } as const;

/**
 * One approval card: its status, then Deny and Approve. The Approve button carries the action's progress and its
 * result on the same element (useDoneButton), so it keeps focus; a polite live region says each stage.
 */
export function ApprovalCard({ stage, onApprove }: { stage: Stage; onApprove?: () => void }) {
  const busy = stage === "passkey" || stage === "running";
  const done = useDoneButton();
  return (
    <Card style={{ maxWidth: "var(--q-layout-column-width)" }}>
      <Flex vertical gap="var(--q-space-3)">
        <Flex justify="space-between" align="baseline" gap="var(--q-space-3)">
          <Typography.Text strong>Give fake-contractor write access to acme-agents</Typography.Text>
          <StatusPill tone={STATUS[stage].tone}>{STATUS[stage].word}</StatusPill>
        </Flex>
        {stage === "failed" ? <Alert type="error" showIcon message="GitHub refused the change: the account does not exist yet. Nothing was changed." /> : null}
        <Flex gap="var(--q-space-3)">
          <Button style={{ flex: 1 }} disabled={busy || stage === "done"}>
            Deny
          </Button>
          <Button
            style={{ flex: 1 }}
            {...(stage === "done"
              ? done
              : {
                  type: "primary" as const,
                  loading: busy,
                  "aria-busy": busy,
                  onClick: onApprove,
                  children: stage === "passkey" ? "Waiting for your passkey…" : stage === "running" ? "Approving…" : stage === "failed" ? "Try again" : "Approve",
                })}
          />
        </Flex>
        <span role="status" style={visuallyHidden}>
          {SPOKEN[stage]}
        </span>
      </Flex>
    </Card>
  );
}
