"use client";

import { Input } from "antd";
import { useQuarkMessages } from "./language.js";
import { useQuarkStyle } from "./styles.js";

export const CODE_INPUT_ATTRS = {
  autoComplete: "one-time-code",
  inputMode: "numeric",
  pattern: "[0-9]*",
  autoCapitalize: "off",
  autoCorrect: "off",
  spellCheck: false,
} as const;

export type CodeInputProps = {
  value?: string;
  onChange?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  id?: string;
  /** The accessible name. Default: the language's "One-time code". */
  "aria-label"?: string;
};

// The boxes span the field's full width, the same as a full-width button below them: equal boxes, each a
// tap target tall, with the scale's gap, narrowed on a small phone so the boxes keep their width. The digit
// is the type scale's display size, never under 16px (iOS Safari zooms a smaller field on focus).
// Ant draws a box as span.ant-otp-input-wrapper > input.ant-otp-input.
export const CODE_INPUT_CSS = `
.qr-code-input.ant-otp { display: flex; width: 100%; column-gap: clamp(var(--q-space-1), 2vw, var(--q-space-2)); }
.qr-code-input .ant-otp-input-wrapper { flex: 1 1 0; min-width: 0; }
.qr-code-input .ant-otp-input { width: 100%; height: var(--q-layout-tap-target); padding-inline: 0;
  font-size: max(16px, var(--q-size-display)); }
`;

// Keeps digits only. Ant marks an empty box with a space; dropping it closes the gap, which suits a code typed in order.
const digitsOnly = (text: string) => text.replace(/\D/g, "");

/**
 * A one-time code, on Ant's Input.OTP: one box per digit, a pasted or autofilled code fills every box.
 * Only digits are kept. The phone offers its numeric keyboard and the SMS code (autocomplete one-time-code).
 * onChange reports the digits typed so far on every change, not only when the code is complete.
 * The boxes span the field's full width, each a tap target tall, with the digit at the display size.
 * It carries data-quark-secret, so Quark's event recording never sends the code.
 */
export function CodeInput({ value, onChange, length = 6, disabled, autoFocus, id, "aria-label": ariaLabel }: CodeInputProps) {
  useQuarkStyle("code-input", CODE_INPUT_CSS);
  const words = useQuarkMessages();
  return (
    <Input.OTP
      id={id}
      className="qr-code-input"
      // The code is a secret: Quark's event recording sends only its length (observe.tsx).
      data-quark-secret=""
      aria-label={ariaLabel ?? words.codeInput}
      size="large"
      length={length}
      value={value}
      disabled={disabled}
      autoFocus={autoFocus}
      autoComplete={CODE_INPUT_ATTRS.autoComplete}
      inputMode={CODE_INPUT_ATTRS.inputMode}
      formatter={digitsOnly}
      onInput={(cells) => onChange?.(cells.join("").replace(/\D/g, "").slice(0, length))}
      // A pasted code like "246 810" or "24-68-10" is cleaned before it is split into boxes. Ant would
      // cut the raw text at the code length first and lose the last digits. Needs a controlled value.
      onPaste={(event) => {
        if (value === undefined) return;
        const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
        if (!digits) return;
        event.preventDefault();
        onChange?.(digits);
      }}
    />
  );
}
