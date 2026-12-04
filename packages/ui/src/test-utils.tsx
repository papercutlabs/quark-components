import { render, type RenderOptions } from "@testing-library/react";
import { ConfigProvider } from "antd";
import type { ReactElement, ReactNode } from "react";

export function renderUi(ui: ReactElement, options?: Omit<RenderOptions, "wrapper">) {
  return render(ui, {
    wrapper: ({ children }: { children: ReactNode }) => <ConfigProvider>{children}</ConfigProvider>,
    ...options,
  });
}
