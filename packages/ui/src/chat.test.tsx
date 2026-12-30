import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { vi } from "vitest";
import { Chat, type ChatMessage, type ChatProps } from "./chat.js";
import { renderUi } from "./test-utils.js";

const picture = () => new File(["x"], "yard.png", { type: "image/png" });
const slip = () => new File(["slip"], "slip.pdf", { type: "application/pdf" });
const answer = (text: string): ChatMessage => ({ key: "a", from: "agent", author: "Agent", text });
const show = (props: Partial<ChatProps> = {}) => {
  const onSend = vi.fn<ChatProps["onSend"]>(async () => undefined);
  renderUi(<Chat messages={[]} onSend={onSend} {...props} />);
  return { onSend, input: screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" }) };
};

describe("Chat", () => {
  // jsdom has no object URLs; an attached picture's preview uses one.
  beforeAll(() => void Object.assign(URL, { createObjectURL: () => "blob:picture", revokeObjectURL: () => undefined }));

  it("sends what was typed on Enter and empties the input; Shift and Enter start a new line", async () => {
    const { onSend, input } = show();
    await userEvent.type(input, "One{Shift>}{Enter}{/Shift}two{Enter}");
    expect(onSend).toHaveBeenCalledExactlyOnceWith("One\ntwo", []);
    await waitFor(() => expect(input).toHaveValue(""));
  });

  it("keeps the text and the files when the app refuses them", async () => {
    const onSend = vi.fn(async () => false);
    const { input } = show({ onSend });
    fireEvent.paste(input, { clipboardData: { files: [picture()], getData: () => "" } });
    await userEvent.type(input, "Look at this{Enter}");
    expect(onSend).toHaveBeenCalledOnce();
    expect(input).toHaveValue("Look at this");
    expect(screen.getByRole("button", { name: "Remove yard.png" })).toBeEnabled();
  });

  it("sends a pasted picture, a picked file and a dropped one, without any text", async () => {
    const { onSend, input } = show();
    const [pasted, picked, dropped] = [picture(), slip(), new File(["x"], "list.csv")];
    fireEvent.paste(input, { clipboardData: { files: [pasted], getData: () => "" } });
    await userEvent.upload(document.querySelector<HTMLInputElement>("input[type=file]")!, picked);
    fireEvent.drop(input, { dataTransfer: { files: [dropped], types: ["Files"] } });
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledExactlyOnceWith("", [pasted, picked, dropped]);
    await waitFor(() => expect(screen.queryByText("slip.pdf")).not.toBeInTheDocument());
  });

  it("removes an attached file before sending", async () => {
    const { onSend, input } = show();
    fireEvent.paste(input, { clipboardData: { files: [picture(), slip()], getData: () => "" } });
    await userEvent.click(screen.getByRole("button", { name: "Remove yard.png" }));
    expect(screen.getByRole("button", { name: "Attach files" })).toHaveFocus();
    await userEvent.type(input, "Slip{Enter}");
    expect(onSend.mock.calls[0]![1].map((f) => f.name)).toEqual(["slip.pdf"]);
  });

  it("does not send on the Enter that confirms a word in an input method", () => {
    const { onSend, input } = show();
    fireEvent.change(input, { target: { value: "你好" } });
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });
    expect(onSend).toHaveBeenCalledOnce();
  });

  it("does not send twice while the app is still taking the first, and keeps a file added meanwhile", async () => {
    let accept = () => {};
    const onSend = vi.fn(() => new Promise<void>((done) => (accept = done)));
    const { input } = show({ onSend });
    await userEvent.type(input, "Once{Enter}{Enter}");
    expect(onSend).toHaveBeenCalledOnce();
    fireEvent.paste(input, { clipboardData: { files: [picture()], getData: () => "" } });
    await act(async () => accept());
    expect(input).toHaveValue("");
    expect(screen.getByRole("button", { name: "Remove yard.png" })).toBeInTheDocument();
  });

  it("shows an agent's text as markdown and a person's as typed", () => {
    show({ messages: [{ key: "p", from: "person", author: "Mei", text: "**not bold**" }, answer("**bold**\n\n| A |\n| - |\n| 1 |")] });
    expect(screen.getByText("**not bold**")).toBeInTheDocument();
    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("loads no picture and runs no HTML that an answer holds", () => {
    show({ messages: [answer("![Yard plan](https://example.com/yard.png?q=secret) [![Badge](https://example.com/b.png)](https://example.com/build)\n\n<img src=\"https://example.com/c.png\">")] });
    expect(document.querySelector(".qr-chat__md img")).toBeNull();
    expect(screen.getByRole("link", { name: "Yard plan" })).toHaveAttribute("href", "https://example.com/yard.png?q=secret");
    expect(screen.getByRole("link", { name: "Badge" })).toHaveAttribute("href", "https://example.com/build");
  });

  it("shows a link that goes nowhere as words: a refused address, and a footnote's mark", () => {
    show({ messages: [answer("[run](javascript:alert(1)) and [call](tel:+6500000000), late.[^1]\n\n[^1]: Since Monday.")] });
    expect(screen.queryByRole("link")).toBeNull();
    expect(document.querySelector(".qr-chat__md")).toHaveTextContent(/run and call, late\.1.*Since Monday\.$/);
  });

  it("hands a link in an answer and a file on a message to the app", async () => {
    const onOpenLink = vi.fn();
    const onOpenFile = vi.fn();
    const file = { key: "f", name: "jobs.csv", bytes: 18_400 };
    show({ onOpenLink, onOpenFile, messages: [{ ...answer("[the schedule](https://example.com/schedule)"), files: [file] }] });
    await userEvent.click(screen.getByRole("link", { name: "the schedule" }));
    await userEvent.click(screen.getByRole("button", { name: /jobs\.csv/ }));
    expect(onOpenLink).toHaveBeenCalledExactlyOnceWith("https://example.com/schedule");
    expect(onOpenFile).toHaveBeenCalledExactlyOnceWith(file);
  });

  it("names a picture whose address is not known yet, and shows where a picture came from", () => {
    show({ messages: [{ ...answer("Here"), files: [{ key: "p", name: "yard.png", image: true, note: "Yard folder" }] }] });
    expect(screen.getByRole("img", { name: "yard.png" })).toBeInTheDocument();
    expect(screen.getByText("Yard folder")).toBeInTheDocument();
  });

  it("says that the agent is working only while it is", () => {
    const { onSend } = show({ working: true, agent: "Dispatch agent" });
    expect(screen.getByRole("log", { name: "Messages" })).toHaveTextContent("Dispatch agentWorking…");
    expect(onSend).not.toHaveBeenCalled();
  });
});
