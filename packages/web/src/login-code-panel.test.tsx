import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { LoginCodePanel } from "./login-code-panel.js";
import { renderUi } from "./test-utils.js";

describe("LoginCodePanel manual path", () => {
  it("shows no hint by default and submits a six-digit code", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Bound() {
      const [code, setCode] = useState("");
      return <LoginCodePanel phone="+6591234567" code={code} onCodeChange={setCode} onSubmit={onSubmit} />;
    }
    renderUi(<Bound />);
    expect(screen.queryByTestId("manual-code-path")).toBeNull();
    await user.click(screen.getAllByRole("textbox")[0]!);
    await user.keyboard("246810");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith("246810");
    expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled();
  });

  it("shows the app's own hint when it passes one", () => {
    renderUi(<LoginCodePanel phone="+6591234567" code="" onCodeChange={() => undefined} manualHint="Call the front desk for a code." />);
    expect(screen.getByTestId("manual-code-path")).toHaveTextContent("Call the front desk for a code.");
  });

  it("does not auto-submit while busy", () => {
    const onSubmit = vi.fn();
    renderUi(
      <LoginCodePanel phone="+6591234567" code="246810" onCodeChange={() => undefined} onSubmit={onSubmit} busy />,
    );
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Log in/ })).toBeDisabled();
  });
});

describe("LoginCodePanel error", () => {
  it("shows the error through Alert's title, without Ant's deprecation warning for message", () => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const warn2 = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    renderUi(<LoginCodePanel phone="+447911123456" code="" onCodeChange={() => undefined} error="That code is not right." />);
    expect(screen.getByRole("alert")).toHaveTextContent("That code is not right.");
    const calls = [...warn.mock.calls, ...warn2.mock.calls].map((c) => c.join(" "));
    expect(calls.filter((c) => /deprecated/i.test(c))).toEqual([]);
  });
});

describe("LoginCodePanel code-sent line", () => {
  it("says where the code went by default", () => {
    renderUi(<LoginCodePanel phone="+447911123456" code="" onCodeChange={() => undefined} />);
    expect(screen.getByTestId("code-sent-line")).toHaveTextContent(/^If \+44 7911 123456 has an account, a 6-digit code is on its way\. Enter it below\.$/);
  });

  it("shows the app's own line when it passes a string", () => {
    renderUi(
      <LoginCodePanel
        phone="+447911123456"
        code=""
        onCodeChange={() => undefined}
        codeSentText="If this number is registered, a code is on its way."
      />,
    );
    expect(screen.getByTestId("code-sent-line")).toHaveTextContent(/^If this number is registered, a code is on its way\.$/);
    expect(screen.queryByText(/sent to/)).toBeNull();
  });

  it("passes the displayed number to a function and renders the node it returns", () => {
    const line = vi.fn((shown: string) => <strong>Code requested for {shown}</strong>);
    renderUi(<LoginCodePanel phone="+447911123456" code="" onCodeChange={() => undefined} codeSentText={line} />);
    expect(line).toHaveBeenCalledWith("+44 7911 123456");
    expect(screen.getByTestId("code-sent-line")).toHaveTextContent("Code requested for +44 7911 123456");
  });
});
