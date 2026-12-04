"use client";

import { CodeInput, useQuarkMessages } from "@pcl/quark-ui";
import { formatPhone } from "@pcl/quark-ui/phone";
import { Alert, Button, Flex, Typography } from "antd";
import type { ReactNode } from "react";

export type LoginCodePanelProps = {
  phone: string;
  code: string;
  onCodeChange: (value: string) => void;
  onSubmit?: (code: string) => void;
  onUseDifferentNumber?: () => void;
  onResend?: () => void;
  resendInSeconds?: number;
  busy?: boolean;
  error?: string | null;
  length?: number;
  /** A hint for when the SMS does not arrive, such as where to get an issued code. No default: shown only when the app passes one. */
  manualHint?: string;
  /**
 * The line shown above the code box while the person waits for the code. A string, or a function
 * of the number as displayed (formatted, such as "+44 7911 123456") returning a node. Default:
 * the language's "If <number> has an account, a 6-digit code is on its way. Enter it below." (the digit count
 * follows `length`), which reads the same whether or not the number is registered, as quark-auth answers every
 * number alike. An app can pass its own wording.
 */
  codeSentText?: string | ((phone: string) => ReactNode);
};

export function LoginCodePanel({
  phone,
  code,
  onCodeChange,
  onSubmit,
  onUseDifferentNumber,
  onResend,
  resendInSeconds = 0,
  busy,
  error,
  length = 6,
  manualHint,
  codeSentText,
}: LoginCodePanelProps) {
  const words = useQuarkMessages().login;
  const ready = code.length === length;
  const shown = formatPhone(phone);
  const sentLine =
    codeSentText === undefined
      ? words.codeSent(length, shown)
      : typeof codeSentText === "function"
        ? codeSentText(shown)
        : codeSentText;
  return (
    <Flex vertical gap={16}>
      {error ? <Alert type="error" showIcon title={error} /> : null}
      <Typography.Paragraph type="secondary" data-testid="code-sent-line" style={{ marginBottom: 0 }}>
        {sentLine}
      </Typography.Paragraph>
      {manualHint ? (
        <Typography.Paragraph type="secondary" data-testid="manual-code-path" style={{ marginBottom: 0 }}>
          {manualHint}
        </Typography.Paragraph>
      ) : null}
      <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <Typography.Text>{words.code}</Typography.Text>
        <CodeInput
          value={code}
          length={length}
          disabled={busy}
          autoFocus
          onChange={(v) => {
            onCodeChange(v);
            if (v.length === length && !busy) onSubmit?.(v);
          }}
        />
      </label>
      <Button
        type="primary"
        block
        size="large"
        loading={busy}
        disabled={!ready || busy}
        onClick={() => {
          if (!busy && ready) onSubmit?.(code);
        }}
      >
        {words.logIn}
      </Button>
      {/* Wraps onto two lines on a narrow phone, with a gap, instead of the two links touching. */}
      <Flex justify="space-between" wrap gap="small" className="login-code-links">
        {onUseDifferentNumber ? (
          <Button type="link" style={{ paddingInline: 0 }} onClick={onUseDifferentNumber}>
            {words.differentNumber}
          </Button>
        ) : (
          <span />
        )}
        {onResend ? (
          <Button type="link" style={{ paddingInline: 0 }} disabled={resendInSeconds > 0 || busy} onClick={onResend}>
            {resendInSeconds > 0 ? words.newCodeIn(resendInSeconds) : words.sendNewCode}
          </Button>
        ) : null}
      </Flex>
    </Flex>
  );
}
