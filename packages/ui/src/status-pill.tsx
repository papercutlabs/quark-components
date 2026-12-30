"use client";

import { Badge } from "antd";
import type { ReactNode } from "react";
import { useTokens } from "./theme-provider.js";
import { statusTone, type StatusTone } from "./tokens/status.js";

export type StatusPillProps = {
  /** What the status means; the dot takes the tone's token colour (statusTone). Default: neutral. */
  tone?: StatusTone;
  /** The status in one to three words. */
  children: ReactNode;
};

/** Ant Badge with a dot coloured by statusTone and children as its text, the two always on one line. */
export function StatusPill({ tone = "neutral", children }: StatusPillProps) {
  const tokens = useTokens();
  return <Badge className="qr-status-pill" color={statusTone(tokens, tone)} text={children} style={{ whiteSpace: "nowrap" }} />;
}
