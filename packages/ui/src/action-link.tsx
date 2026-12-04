"use client";

import { Button, type ButtonProps } from "antd";

/**
 * Every link-style button (type "link", or variant "link") is underlined at rest. ThemeProvider applies this to
 * every Button; a product that themes Ant without ThemeProvider passes it to its own ConfigProvider as
 * `button={{ styles: linkButtonStyles }}`.
 */
export const linkButtonStyles: NonNullable<ButtonProps["styles"]> = ({ props }) =>
  props.type === "link" || props.variant === "link" ? { root: { textDecoration: "underline" } } : {};

export type ActionLinkProps = Omit<ButtonProps, "type" | "variant" | "icon" | "iconPlacement" | "iconPosition" | "styles"> & {
  /** In a line of text or beside a field's label: no side padding, so its words line up with the text around it. */
  inline?: boolean;
};

/**
 * A link-style action: words alone in the primary colour, underlined (ThemeProvider underlines every link
 * button). `inline` drops the side padding for an action that sits in a line of text or beside a label.
 * `danger` gives the danger colour. It is a button; for navigation pass `href` and it renders a link.
 */
export function ActionLink({ inline, className, ...props }: ActionLinkProps) {
  return <Button {...props} className={className ? `qr-action-link ${className}` : "qr-action-link"} type="link" styles={inline ? { root: { paddingInline: 0 } } : undefined} />;
}
