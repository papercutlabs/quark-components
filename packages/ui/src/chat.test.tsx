import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { vi } from "vitest";
import { Chat, type ChatHandle, type ChatMessage, type ChatProps } from "./chat.js";
import { ThemeProvider } from "./theme-provider.js";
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

  it("lets the app hold the words: a draft is there, each letter is told, and a send empties it unless it is refused", async () => {
    const onSend = vi.fn<ChatProps["onSend"]>().mockResolvedValueOnce(false).mockResolvedValue(undefined);
    const told: string[] = [];
    function App() {
      const [text, setText] = useState("Dra");
      return <Chat messages={[]} onSend={onSend} text={text} onTextChange={(next) => (told.push(next), setText(next))} />;
    }
    renderUi(<App />);
    const input = screen.getByRole("textbox", { name: "Message" });
    expect(input).toHaveValue("Dra");
    await userEvent.type(input, "ft{Enter}");
    expect(input).toHaveValue("Draft");
    await userEvent.type(input, "{Enter}");
    await waitFor(() => expect(input).toHaveValue(""));
    expect(onSend.mock.calls.map(([text]) => text)).toEqual(["Draft", "Draft"]);
    expect(told).toEqual(["Draf", "Draft", ""]);
  });

  it("lets the app hold the files: they are there when the conversation opens again, and a send leaves those added meanwhile", async () => {
    let sent = () => {};
    const onSend = vi.fn<ChatProps["onSend"]>(() => new Promise<void>((done) => (sent = done)));
    function App() {
      const [files, setFiles] = useState<File[]>([]);
      const [open, setOpen] = useState(true);
      return (
        <>
          <button onClick={() => setOpen(!open)}>Close or open</button>
          {open && <Chat messages={[]} onSend={onSend} files={files} onFilesChange={setFiles} />}
        </>
      );
    }
    renderUi(<App />);
    const box = () => screen.getByRole("textbox", { name: "Message" });
    const [yard, paper] = [picture(), slip()];
    act(() => {
      fireEvent.paste(box(), { clipboardData: { files: [yard], getData: () => "" } });
      fireEvent.drop(box(), { dataTransfer: { files: [paper], types: ["Files"] } });
    });
    await userEvent.click(screen.getByRole("button", { name: "Close or open" }));
    await userEvent.click(screen.getByRole("button", { name: "Close or open" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove yard.png" }));
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledExactlyOnceWith("", [paper]);
    fireEvent.drop(box(), { dataTransfer: { files: [new File(["x"], "later.csv")], types: ["Files"] } });
    await act(async () => sent());
    expect(screen.queryByText("slip.pdf")).toBeNull();
    expect(screen.getByText("later.csv")).toBeInTheDocument();
  });

  it("holds the application's own content: it can be sent without words, and Esc leaves the agent alone while it is there", async () => {
    const [onSend, onStop] = [vi.fn(async () => undefined), vi.fn()];
    const chat = createRef<ChatHandle>();
    function App() {
      const [quotes, setQuotes] = useState(["Both are waiting"]);
      const remove = () => (setQuotes([]), chat.current!.focus());
      return <Chat ref={chat} messages={[{ ...answer("What of these?"), from: "person", work: "Two jobs are open" }]} onSend={onSend} onStop={onStop} attached={quotes.map((q) => <button key={q} onClick={remove}>{q}</button>)} />;
    }
    renderUi(<App />);
    expect(screen.getByRole("log")).toHaveTextContent(/Two jobs are openWhat of these\?/);
    await userEvent.type(screen.getByRole("textbox", { name: "Message" }), "{Escape}{Enter}");
    expect(onStop).not.toHaveBeenCalled();
    expect(onSend).toHaveBeenCalledExactlyOnceWith("", []);
    await userEvent.click(screen.getByRole("button", { name: "Both are waiting" }));
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    await userEvent.keyboard("{Escape}");
    expect(onStop).toHaveBeenCalledOnce();
  });

  it("starts a new line on Enter where a finger is the pointer, and the button sends", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined }));
    try {
      const { onSend, input } = show();
      await userEvent.type(input, "One{Enter}two");
      expect(onSend).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole("button", { name: "Send" }));
      expect(onSend).toHaveBeenCalledExactlyOnceWith("One\ntwo", []);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("shows a message's time in the application's zone and language", () => {
    renderUi(
      <ThemeProvider messages={{ intl: "en-GB", timeZone: "Asia/Singapore" }}>
        <Chat messages={[{ ...answer("Here"), at: "2026-03-02T19:04:00Z" }]} onSend={async () => undefined} />
      </ThemeProvider>,
    );
    expect(screen.getByText("3 Mar, 03:04")).toBeInTheDocument();
  });

  it("does not draw a message again for a letter typed, also when the app holds the words, or for another message", async () => {
    const reads = { list: 0, message: 0 }; // the list reads who wrote each message, and a message its own text
    const old: ChatMessage[] = [{ key: "a", from: "agent", get author() { return reads.list++, "Agent"; }, get text() { return reads.message++, "Done"; } }];
    function App() {
      const [text, setText] = useState("");
      const [messages, setMessages] = useState(old);
      return <Chat messages={messages} onSend={async (sent) => setMessages([...old, { key: "b", from: "person", author: "Mei", text: sent }])} text={text} onTextChange={setText} onOpenFile={() => undefined} onOpenLink={() => undefined} onEarlier={async () => undefined} />;
    }
    renderUi(<App />);
    expect(Math.min(reads.list, reads.message)).toBeGreaterThan(0);
    Object.assign(reads, { list: 0, message: 0 });
    await userEvent.type(screen.getByRole("textbox", { name: "Message" }), "Hello");
    expect(reads).toEqual({ list: 0, message: 0 });
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByText("Hello", { selector: ".qr-chat__typed" })).toBeInTheDocument();
    expect(reads.message).toBe(0);
  });

  describe("with older messages to load", () => {
    // jsdom lays nothing out. The list is 400 tall, and each message 100.
    beforeEach(() => {
      vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(400);
      vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
        return Math.max(400, this.querySelectorAll(".qr-chat__typed").length * 100);
      });
    });
    afterEach(() => void vi.restoreAllMocks());
    const some = (from: number, to: number): ChatMessage[] => Array.from({ length: to - from }, (_, i) => ({ key: String(from + i), from: "person", author: "Mei", text: String(from + i) }));
    const scroll = (top: number) => {
      const box = document.querySelector(".qr-chat__scroll")!;
      box.scrollTop = top;
      fireEvent.scroll(box);
    };

    it("asks until more than a screen is above, then when somebody scrolls near the oldest", async () => {
      let start = 98;
      const load = vi.fn();
      function App() {
        const [messages, setMessages] = useState(some(98, 100));
        return <Chat messages={messages} onSend={async () => undefined} onEarlier={async () => (load(), (start -= 4), setMessages(some(start, 100)))} />;
      }
      renderUi(<App />);
      await waitFor(() => expect(screen.getByText("90")).toBeInTheDocument()); // 10 messages: 600 above
      await act(async () => {});
      expect(load).toHaveBeenCalledTimes(2);
      await act(async () => scroll(-100));
      expect(load).toHaveBeenCalledTimes(2);
      await act(async () => scroll(-300));
      expect(load).toHaveBeenCalledTimes(3);
    });

    it("asks once while a load is under way, and after one that brought nothing when somebody scrolls up, also where nothing can move", async () => {
      let settle = () => {};
      const onEarlier = vi.fn(() => new Promise<void>((done) => (settle = done)));
      show({ messages: some(0, 2), onEarlier });
      scroll(0);
      expect(onEarlier).toHaveBeenCalledOnce();
      await act(async () => settle());
      expect(onEarlier).toHaveBeenCalledOnce();
      fireEvent.wheel(screen.getByText("0"), { deltaY: -100 });
      expect(onEarlier).toHaveBeenCalledTimes(2);
    });

    it("does not ask for the same messages again between their arrival and their drawing", async () => {
      let arrive = () => {};
      const asked: number[] = [];
      function App() {
        const [start, setStart] = useState(90);
        const load = async () => {
          asked.push(start);
          await new Promise<void>((done) => (arrive = done));
          setStart(start - 10);
        };
        return <Chat messages={some(start, 100)} onSend={async () => undefined} onEarlier={load} />;
      }
      renderUi(<App />);
      scroll(-600);
      await act(async () => {
        arrive();
        for (let i = 0; i < 5; i++) await null; // the load has settled, and React draws when this ends
        scroll(-600);
      });
      expect(asked).toEqual([90]);
      await act(async () => scroll(-1600));
      expect(asked).toEqual([90, 80]);
    });

    it("tells the app when the newest message leaves the view and comes back, each once", () => {
      const onNewestInView = vi.fn();
      show({ messages: some(0, 50), onNewestInView });
      scroll(0);
      scroll(-300);
      scroll(-600);
      scroll(0);
      expect(onNewestInView.mock.calls).toEqual([[true], [false], [true]]);
    });

    it("comes back at the newest message after it was hidden there", () => {
      const resized: (() => void)[] = [];
      vi.stubGlobal("ResizeObserver", class { constructor(changed: () => void) { resized.push(changed); } observe() {} unobserve() {} disconnect() {} });
      try {
        const height = vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(400);
        const onNewestInView = vi.fn();
        show({ messages: some(0, 50), onNewestInView });
        const box = document.querySelector(".qr-chat__scroll")!;
        for (const [tall, left] of [[400, 0], [0, 0], [400, -4600]] as const) {
          height.mockReturnValue(tall);
          box.scrollTop = left; // the last is where Ant Design X leaves a list that is shown again
          act(() => resized.forEach((changed) => changed()));
        }
        expect(box.scrollTop).toBe(0);
        expect(onNewestInView.mock.calls).toEqual([[true], [false], [true]]);
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it("leaves the first messages to the app", () => {
      const onEarlier = vi.fn(async () => undefined);
      show({ onEarlier });
      fireEvent.wheel(screen.getByRole("log"));
      expect(onEarlier).not.toHaveBeenCalled();
    });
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

  it("keeps the focus in the input when a button under it is pressed", async () => {
    const { onSend, input } = show({ onStop: vi.fn() });
    await userEvent.type(input, "Hello");
    await userEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(input).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledOnce();
    expect(input).toHaveFocus();
  });

  it("shows a person's files above their words, as the input did, and an agent's below", () => {
    const files = [{ key: "p", name: "yard.png", image: true, src: "blob:yard" }, { key: "s", name: "slip.pdf" }];
    show({ messages: [{ ...answer("Question"), key: "q", from: "person", files }, { ...answer("Answer"), files }] });
    expect(screen.getByRole("log")).toHaveTextContent(/slip\.pdf.*Question.*Answer.*slip\.pdf/);
  });

  it("gives a person's small picture its own shape before it arrives, within limits", () => {
    const sizes = [[1600, 900], [400, 4000], [4000, 400], []];
    show({ messages: [{ ...answer("Here"), from: "person", files: sizes.map(([width, height], i) => ({ key: String(i), name: String(i), image: true, src: `blob:${i}`, width, height })) }] });
    expect(screen.getAllByRole("img").filter((i) => i.tagName === "IMG").map((i) => `${i.style.width} ${i.style.height}`)).toEqual(["171px 96px", "48px 96px", "288px 48px", "128px 96px"]);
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

  it("stops the agent from its button, and from Esc while the input is empty", async () => {
    const onStop = vi.fn();
    const { input } = show({ onStop });
    await userEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(input).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(onStop).toHaveBeenCalledTimes(2);
    await userEvent.type(input, "No, the other{Escape}");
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
