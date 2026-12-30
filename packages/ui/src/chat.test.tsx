import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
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

  it("shows a message's own picture where the answer names it, once, and its caption opens the original", async () => {
    const original = { key: "whole", name: "whole.png", image: true };
    const onOpenFile = vi.fn();
    show({
      onOpenFile,
      messages: [{ ...answer("Before\n\n![The left bay](bay)\n\nAfter"), files: [{ key: "bay", name: "bay.png", image: true, src: "blob:bay", original }, { key: "other", name: "other.png", image: true, src: "blob:other" }] }],
    });
    expect(within(screen.getByRole("log")).getAllByRole("img").map((i) => i.getAttribute("alt"))).toEqual(["The left bay", "other.png"]);
    expect(document.querySelector(".qr-chat__md")).toContainElement(screen.getByRole("img", { name: "The left bay" }));
    await userEvent.click(screen.getByRole("button", { name: "Open the original: The left bay" }));
    expect(onOpenFile).toHaveBeenCalledExactlyOnceWith(original);
  });

  it("says which picture could not be loaded, and shows a key that names no file as its caption alone", () => {
    show({ messages: [{ ...answer("![The gate](gate) and ![The roof](P9)"), files: [{ key: "gate", name: "gate.png", image: true, failed: true }] }] });
    expect(document.querySelector(".qr-chat__md")).toHaveTextContent(/^This picture could not be loadedThe gate and The roof$/);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("stops the agent from its button and from Esc in the input, and only while it can be stopped", async () => {
    const onStop = vi.fn();
    const { input } = show({ onStop });
    await userEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(input).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(onStop).toHaveBeenCalledTimes(2);
  });

  it("shows the app's own content above an answer, under a message, and before the first message", () => {
    const { unmount } = renderUi(<Chat messages={[{ ...answer(""), work: "Reading" }, { key: "q", from: "person", author: "Sam", text: "And this?", controls: "Waiting" }]} onSend={async () => undefined} />);
    expect(screen.getByRole("log")).toHaveTextContent(/^AgentReadingSamAnd this\?Waiting$/);
    unmount();
    show({ empty: "Ask about a job" });
    expect(screen.getByRole("log")).toHaveTextContent(/^Ask about a job$/);
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });

  it("says that the agent is working only while it is", () => {
    const { onSend } = show({ working: true, agent: "Dispatch agent" });
    expect(screen.getByRole("log", { name: "Messages" })).toHaveTextContent("Dispatch agentWorking…");
    expect(onSend).not.toHaveBeenCalled();
  });
});
