"use client";

import { InfoCircleOutlined } from "@ant-design/icons";
import { Button, Popover, type PopoverProps } from "antd";
import type { ReactNode } from "react";
import { useMedia } from "./media.js";

export type InfoButtonProps = {
  /** The button's accessible name, naming what it explains, e.g. "About auto-start". */
  label: string;
  /** The explanation: the sentence that does not belong in a label. */
  children: ReactNode;
  placement?: PopoverProps["placement"];
};

/**
 * An explanation: an icon-only info button beside the element it
 * explains. With a mouse it opens on hover and on keyboard focus; on a touch screen, where there is no
 * hover, a tap opens it and a tap outside closes it.
 */
export function InfoButton({ label, children, placement = "top" }: InfoButtonProps) {
  const canHover = useMedia("(hover: hover) and (pointer: fine)");
  return (
    <Popover content={<div style={{ maxWidth: "min(280px, 80vw)" }}>{children}</div>} trigger={canHover ? ["hover", "focus"] : ["click"]} placement={placement}>
      <Button type="text" icon={<InfoCircleOutlined />} aria-label={label} className="qr-info-button" />
    </Popover>
  );
}
