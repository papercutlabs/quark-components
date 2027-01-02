import { render, screen } from "@testing-library/react";
import { Pagination, Select, type ConfigProviderProps } from "antd";
import antEnGB from "antd/locale/en_GB.js";
import { describe, expect, it } from "vitest";
import { CodeInput } from "./code-input.js";
import { en, useQuarkMessages } from "./language.js";
import { enMessages, mergeMessages, type QuarkMessages } from "./messages.js";
import { PageHeader } from "./page-header.js";
import { checkPhone, countryName } from "./phone.js";
import { PhoneInput } from "./phone-input.js";
import { SettingsShell } from "./settings.js";
import { SetupChecks } from "./setup-checks.js";
import { Sidebar } from "./sidebar.js";
import { DATE_PRESETS, filterValueText, TableBar } from "./table-bar.js";
import { ThemeProvider } from "./theme-provider.js";
import { zh, zhMessages } from "./zh.js";

/** Every key path of a messages object, with the kind of value at it: a string, a function or a group. */
function shape(value: unknown, path = ""): string[] {
  if (typeof value === "function") return [`${path}:function`];
  if (typeof value === "string") return [`${path}:string`];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k));
}

describe("languages", () => {
  it("gives Chinese every message English has, of the same kind, and nothing left in English", () => {
    expect(shape(zhMessages)).toEqual(shape(enMessages));
    const strings = (m: QuarkMessages) =>
      shape(m)
        .filter((p) => p.endsWith(":string"))
        .map((p) => p.split(":")[0]!.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], m) as string);
    const english = new Set(strings(enMessages));
    // Words that are the same in both languages are allowed only where they are not words (dates are formats; a dash
    // for a missing figure has no letters).
    expect(strings(zhMessages).filter((s) => english.has(s) && s !== "en" && /\p{L}/u.test(s))).toEqual([]);
  });

  it("merges an override key by key, at every depth, and leaves the rest", () => {
    const merged = mergeMessages(enMessages, { back: "Jobs", tableBar: { presets: { today: "Now" } } });
    expect(merged.back).toBe("Jobs");
    expect(merged.tableBar.presets.today).toBe("Now");
    expect(merged.tableBar.presets.yesterday).toBe("Yesterday");
    expect(merged.tableBar.clear).toBe("Clear");
    expect(mergeMessages(enMessages)).toBe(enMessages);
  });

  it("keeps the words the same object while they say the same, also where the app writes them in place", () => {
    const seen: QuarkMessages[] = [];
    const Reads = () => (seen.push(useQuarkMessages()), null);
    const App = ({ zone }: { zone: string }) => (
      <ThemeProvider messages={{ timeZone: zone, tableBar: { presets: { today: "Now" } } }}>
        <Reads />
      </ThemeProvider>
    );
    const { rerender } = render(<App zone="Asia/Singapore" />);
    rerender(<App zone="Asia/Singapore" />);
    expect(new Set(seen).size).toBe(1);
    rerender(<App zone="Europe/London" />);
    expect(seen.at(-1)!.timeZone).toBe("Europe/London");
  });

  it("is English with no language, and English outside a ThemeProvider", () => {
    let seen: QuarkMessages | null = null;
    const Probe = () => ((seen = useQuarkMessages()), null);
    render(<Probe />);
    expect(seen).toBe(enMessages);
    expect(en.antLocale).toBeUndefined();
  });

  it("turns Quark's words and Ant's together with language={zh}", () => {
    render(
      <ThemeProvider language={zh}>
        <PageHeader title="工作" back={{ href: "/" }} more={[{ key: "a", label: "A" }]} />
        <CodeInput />
        <Sidebar sections={[]} />
        <Pagination total={100} showSizeChanger />
        <Select open options={[]} getPopupContainer={(node) => node.parentElement ?? document.body} />
      </ThemeProvider>,
    );
    expect(screen.getByRole("link", { name: "返回" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "更多操作" })).toBeTruthy();
    expect(screen.getByLabelText("验证码")).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "主导航" })).toBeTruthy();
    // Ant's own words come from its zh_CN locale.
    expect(document.body.textContent).toContain("条/页");
    expect(document.querySelector(".ant-select-item-empty")?.textContent).toBe("暂无选项");
  });

  it("names PageHeader's trail in the language", () => {
    render(
      <ThemeProvider language={zh}>
        <PageHeader title="T-5521" trail={[{ label: "客户", href: "/customers" }, { label: "红隼木工", href: "/customers/kestrel" }]} />
      </ThemeProvider>,
    );
    expect(screen.getByRole("navigation", { name: "面包屑导航" })).toBeTruthy();
    expect(enMessages.breadcrumb).toBe("Breadcrumb");
  });

  it("lets messages override the language, and a component's own prop override both", () => {
    render(
      <ThemeProvider language={zh} messages={{ back: "回到工作" }}>
        <PageHeader title="A" back={{ href: "/" }} />
        <PageHeader title="B" back={{ href: "/", label: "回到列表" }} />
      </ThemeProvider>,
    );
    expect(screen.getByRole("link", { name: "回到工作" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "回到列表" })).toBeTruthy();
  });

  it("keeps an explicit Ant locale over the language's", () => {
    render(
      <ThemeProvider language={zh} locale={((antEnGB as unknown as { default?: unknown }).default ?? antEnGB) as ConfigProviderProps["locale"]}>
        <Pagination total={100} showSizeChanger />
      </ThemeProvider>,
    );
    expect(document.body.textContent).toContain("/ page");
    expect(document.body.textContent).not.toContain("条/页");
  });

  it("draws Settings, setup checks and the table bar in Chinese", () => {
    render(
      <ThemeProvider language={zh}>
        <SettingsShell account={{ name: "Sam", signedInAs: "+65 9123 4567", onLogOut: () => {} }} app={{ version: "1.0", update: { version: "1.1", onUpdate: () => {} } }} />
        <SetupChecks checks={[{ key: "gps", label: "定位", state: "ok" }, { key: "bat", label: "电池", state: "action" }]} />
        <TableBar filters={[{ id: "date", label: "日期", kind: "date-range", promoted: true }]} values={{ date: { preset: "last-7-days" } }} onChange={() => {}} search="" onSearchChange={() => {}} count="12 单" />
      </ThemeProvider>,
    );
    expect(document.body.textContent).not.toContain("1.0 · ");
    for (const text of ["设置", "账户", "应用", "退出登录", "1.0", "可更新至", "1.1", "就绪", "未就绪", "日期：最近7天", "清除"]) expect(document.body.textContent).toContain(text);
    expect(screen.getByRole("textbox", { name: "搜索" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "移除日期" })).toBeTruthy();
  });

  it("names a setup check row in the language's punctuation", () => {
    render(
      <ThemeProvider language={zh}>
        <SetupChecks checks={[{ key: "bat", label: "电池", state: "action", reason: "请关闭电池优化。", onFix: () => {} }]} />
      </ThemeProvider>,
    );
    expect(screen.getByRole("button", { name: "电池：未就绪。请关闭电池优化。" })).toBeTruthy();
  });

  it("continues the outer language in a nested ThemeProvider without one, and takes its own when given", () => {
    let inner: QuarkMessages | null = null;
    let own: QuarkMessages | null = null;
    const Inner = () => ((inner = useQuarkMessages()), null);
    const Own = () => ((own = useQuarkMessages()), null);
    render(
      <ThemeProvider language={zh} messages={{ back: "回到工作" }}>
        <ThemeProvider>
          <Inner />
          <Pagination total={100} showSizeChanger />
        </ThemeProvider>
        <ThemeProvider language={en}>
          <Own />
        </ThemeProvider>
      </ThemeProvider>,
    );
    expect(inner!.back).toBe("回到工作");
    expect(inner!.emptyOptions).toBe("暂无选项");
    expect(document.body.textContent).toContain("条/页");
    expect(own!.back).toBe("Back");
  });

  it("keeps an app's own preset labels, and translates Quark's", () => {
    const own = { id: "d", label: "D", kind: "date-range" as const, presets: [{ value: "shift", label: "本班次" }] };
    expect(filterValueText(own, { preset: "shift" }, zhMessages.tableBar)).toBe("本班次");
    expect(filterValueText({ id: "d", label: "D", kind: "date-range", presets: DATE_PRESETS }, { preset: "today" }, zhMessages.tableBar)).toBe("今天");
    expect(filterValueText({ id: "d", label: "D", kind: "date-range" }, { preset: "custom", from: "2026-10-01" }, zhMessages.tableBar)).toBe("2026-10-01 起");
    expect(filterValueText({ id: "d", label: "D", kind: "date-range" }, { preset: "today" })).toBe("Today");
  });

  it("names countries and phone problems in Chinese", () => {
    expect(countryName("SG", "zh-CN")).toBe("新加坡");
    expect(countryName("SG")).toBe("Singapore");
    expect((["SG", "MY"] as const).map(countryName)).toEqual(["Singapore", "Malaysia"]);
    const date = { id: "d", label: "D", kind: "date-range" as const };
    expect([{ preset: "today" }].map((v, i) => filterValueText(date, v, i))).toEqual(["Today"]);
    const check = checkPhone("9123", "SG", { purpose: "sms", messages: zhMessages });
    expect(check.ok ? "" : check.problem).toBe("该号码太短，不符合新加坡的号码长度。新加坡号码为 8 位数字。");
    const blank = checkPhone("", "SG", { purpose: "sms", messages: zhMessages });
    expect(blank.ok ? "" : blank.problem).toBe("请输入手机号码。");
    expect(checkPhone("", "SG").ok ? "" : (checkPhone("", "SG") as { problem: string }).problem).toBe("Enter a phone number.");
  });

  it("labels PhoneInput's country picker in the language", () => {
    render(
      <ThemeProvider language={zh}>
        <PhoneInput defaultCountry="SG" />
      </ThemeProvider>,
    );
    expect(screen.getByRole("combobox", { name: "国家/地区" })).toBeTruthy();
  });
});
