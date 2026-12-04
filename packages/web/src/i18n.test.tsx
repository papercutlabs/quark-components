import { ThemeProvider } from "@pcl/quark-ui";
import { zh } from "@pcl/quark-ui/zh";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { historySentence, type HistoryEntry } from "./history.js";
import { HistoryList } from "./history-list.js";
import { HistoryRecord } from "./history-record.js";
import { LoginCodePanel } from "./login-code-panel.js";
import { RoleGate } from "./role-gate.js";

const entry: HistoryEntry = {
  id: "1",
  at: "2026-10-12T06:30:00Z",
  actor: { name: "Sam", grant: "G-1" },
  recordKind: "job",
  recordKindLabel: "工作",
  recordId: "J1",
  recordLabel: "J1",
  action: "changed",
  actionLabel: "修改",
  reason: null,
  override: true,
  changes: [{ field: "site", label: "地点", before: "北场", after: "东场" }],
};

describe("quark-web in Chinese", () => {
  it("draws the change history in the language's words", () => {
    render(
      <ThemeProvider language={zh}>
        <HistoryList entries={[entry]} />
        <HistoryRecord entries={[entry]} recordKind="job" recordId="J1" />
      </ThemeProvider>,
    );
    for (const text of ["变更历史", "时间", "操作人", "变更前", "特批", "历史记录", "授权 G-1"]) expect(document.body.textContent).toContain(text);
    expect(screen.getByRole("textbox", { name: "搜索变更历史" })).toBeTruthy();
    expect(historySentence(entry, zh.messages.history)).toBe("Sam修改：地点从北场改为东场（特批）");
    expect(historySentence(entry)).toBe("Sam 修改: 地点 from 北场 to 东场 (override)");
    // .map passes an index as the second argument; it is not taken as words.
    expect([entry].map(historySentence)).toEqual([historySentence(entry)]);
  });

  it("draws the login code panel and the role gate in the language's words", () => {
    render(
      <ThemeProvider language={zh}>
        <LoginCodePanel phone="+6591234567" code="" onCodeChange={() => {}} onResend={() => {}} onUseDifferentNumber={() => {}} />
        <RoleGate allowed={false}>x</RoleGate>
      </ThemeProvider>,
    );
    // Ant spaces a two-character Chinese button label ("登 录"), as it does for every button.
    expect(screen.getByRole("button", { name: /^登\s?录$/ })).toBeTruthy();
    for (const text of ["如果 +65 9123 4567 已注册账户，6 位验证码正在发送，请在下方输入。", "使用其他号码", "重新发送验证码", "此操作需要可修改记录的角色。"]) expect(document.body.textContent).toContain(text);
  });
});
