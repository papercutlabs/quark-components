"use client";

import { useQuarkMessages } from "@pcl/quark-ui";
import { Alert } from "antd";
import type { ReactNode } from "react";

export type RoleGateProps = {
  allowed: boolean;
  children: ReactNode;
  fallback?: ReactNode;
  /** Default: the language's roleGate message. */
  message?: string;
};

export function RoleGate({ allowed, children, fallback, message }: RoleGateProps) {
  const words = useQuarkMessages();
  if (allowed) return children;
  if (fallback !== undefined) return fallback;
  return <Alert type="info" showIcon role="status" message={message ?? words.roleGate} />;
}
