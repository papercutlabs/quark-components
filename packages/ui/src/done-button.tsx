"use client";

import { CheckOutlined } from "@ant-design/icons";
import type { ButtonProps } from "antd";
import type { KeyboardEvent, MouseEvent } from "react";
import { useQuarkMessages } from "./language.js";
import { useComponentStyles } from "./styles.js";

/** The props that turn an Ant Button into its done state; useDoneButton returns them. */
export type DoneButtonProps = Required<Pick<ButtonProps, "type" | "className" | "icon" | "children" | "onClick" | "onKeyDown" | "onKeyUp">> & {
  "aria-disabled": "true";
};

/** Enter and Space activate a button; on a done button they do nothing. */
const stopActivation = (e: KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") e.preventDefault();
};

/**
 * The done state of the button that started an action, for when it stays where it
 * is until the view moves on: props to spread on that same Ant Button, so it is the same element and keeps keyboard
 * focus: `<Button {...(done ? doneProps : { type: "primary", loading: busy, "aria-busy": busy, onClick })} />`.
 * The success colour (class `qr-button--done`), a check (hidden from screen readers), the word, aria-disabled, and
 * no effect from a click, Enter or Space. `word` is "Done" or the action's past tense, such as "Approved"; default:
 * the language's "Done". Combine an own className with `doneProps.className`. Call it on every render, as any hook.
 * In quark.css: `q-button q-button--done`.
 */
export function useDoneButton(word?: ButtonProps["children"]): DoneButtonProps {
  useComponentStyles();
  const words = useQuarkMessages();
  return {
    type: "primary",
    className: "qr-button--done",
    icon: <CheckOutlined aria-hidden="true" />,
    children: word ?? words.done,
    "aria-disabled": "true",
    onClick: (e: MouseEvent) => e.preventDefault(),
    onKeyDown: stopActivation,
    onKeyUp: stopActivation,
  };
}
