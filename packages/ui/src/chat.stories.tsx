import type { Meta, StoryObj } from "@storybook/react-vite";
import { CloseOutlined } from "@ant-design/icons";
import { Button, Flex } from "antd";
import { useLayoutEffect, useRef, useState } from "react";
import { Chat, type ChatHandle, type ChatMessage, type ChatProps } from "./chat.js";
import { ThemeProvider } from "./theme-provider.js";
import { zh } from "./zh.js";

const YARD =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#e6eaef"/><path d="M80 420h640v90H80z" fill="#8a94a1"/><path d="M160 300h180v120H160zM420 240h220v180H420z" fill="#4d5a6a"/></svg>',
  );

const MESSAGES: ChatMessage[] = [
  { key: "1", from: "person", author: "Mei Tan", at: "2026-03-02T09:04:00", text: "Which jobs are still open for Harbourline?\nI have the yard photo from this morning.", files: [{ key: "p", name: "yard.png", image: true, src: YARD }] },
  {
    key: "2",
    from: "agent",
    author: "Dispatch agent",
    at: "2026-03-02T09:05:00",
    text: [
      "**Two jobs** are open. Both are waiting for a driver.",
      "",
      "| Job | Site | Due |",
      "| --- | --- | --- |",
      "| J-1041 | North yard | 3 Mar, 08:00 |",
      "| J-1044 | East depot | 3 Mar, 14:00 |",
      "",
      "To close one:",
      "",
      "1. Assign a driver in [the schedule](https://example.com/schedule).",
      "2. Attach the signed slip.",
    ].join("\n"),
    files: [{ key: "f", name: "harbourline-open-jobs.csv", bytes: 18_400, note: "Schedule" }],
  },
  { key: "3", from: "person", author: "Mei Tan", at: "2026-03-02T09:07:00", text: "Thanks. Give J-1041 to Ravi.", files: [{ key: "s", name: "signed-slip-J-1041.pdf", bytes: 240_000 }] },
];

const meta: Meta<typeof Chat> = {
  title: "Components/Chat",
  component: Chat,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A person's conversation with an agent: their messages as bubbles, its answers as plain text, and an input that takes text, attached and dropped files, and pasted pictures. The words have the input's whole width, and the buttons stand in a row under them. A person's files stand above their words, a picture small, in its own shape when the app gives its `width` and `height`. Import it from `@pcl/quark-ui/chat`, and install `@ant-design/x`, `react-markdown` and `remark-gfm` beside it; no other part of Quark needs them. An agent's text is markdown, a person's shows as typed. It fills the place it is given, with the messages and the input at most `maxWidth` wide in its middle, and it fetches and keeps nothing: the app passes `messages` in, and gets the text and the files in `onSend`. Both stay in the input until `onSend` resolves, and stay after it when it resolves to `false`; the app then says why. Enter sends, and Shift and Enter start a new line; where a finger is the pointer, Enter starts a new line and the button sends. `![caption](key)` in an answer shows the picture among that message's own files that has that key, there. No other picture address is ever loaded: it shows as a link. An answer still being written is a message with its text so far. The app's own content goes above a message's text in its `work`, under it in its `controls`, in `empty` before the first message, and in `attached` in the input, such as words quoted from an answer. Give `onStop` while the agent can be stopped. `onNewestInView` says whether the newest message is in view, and `show` on the `ref` goes to a message or to the newest. Give `onEarlier` while there are older messages: it is called when less than a screen is left above, and what is being read stays where it is when they come in. To keep a draft, hold the words with `text` and `onTextChange` and the files with `files` and `onFilesChange`, and keep `messages` the same array while they change. Each conversation is a `Chat` with a `key` of its own, or a file attached in one shows in the next.",
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof Chat>;

/** The app's side: it keeps the messages, and the made-up agent answers after a moment. */
function Conversation({ start = MESSAGES, ...rest }: { start?: ChatMessage[] } & Partial<ChatProps>) {
  const [messages, setMessages] = useState(start);
  const [working, setWorking] = useState(false);
  return (
    <Flex vertical style={{ boxSizing: "border-box", height: "100vh", padding: 16 }}>
      <Chat
        messages={messages}
        working={working}
        agent="Dispatch agent"
        onOpenFile={() => undefined}
        onSend={async (text, files) => {
          const key = String(messages.length + 1);
          setMessages((now) => [
            ...now,
            { key, from: "person", author: "Mei Tan", at: Date.now(), text, files: files.map((f, i) => ({ key: String(i), name: f.name, bytes: f.size, image: f.type.startsWith("image/"), src: f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined })) },
          ]);
          setWorking(true);
          setTimeout(() => {
            setWorking(false);
            setMessages((now) => [...now, { key: `${key}a`, from: "agent", author: "Dispatch agent", at: Date.now(), text: "Done." }]);
          }, 1500);
        }}
        {...rest}
      />
    </Flex>
  );
}

export const Default: Story = { name: "A conversation, on its own", render: () => <Conversation /> };

export const Phone: Story = { name: "On a phone", globals: { viewport: { value: "phone390" } }, render: () => <Conversation /> };

export const Working: Story = { name: "The agent is working", render: () => <Conversation working start={MESSAGES.slice(2)} /> };

export const Running: Story = {
  name: "An answer being written, with the agent's steps and a question that waits",
  render: () => (
    <Conversation
      onStop={() => undefined}
      start={[
        { key: "1", from: "person", author: "Mei Tan", at: "2026-03-02T09:04:00", text: "Why did J-1041 miss its slot?" },
        {
          key: "2",
          from: "agent",
          author: "Dispatch agent",
          work: (
            <ol style={{ margin: 0, paddingInlineStart: 24 }}>
              <li>Read the job’s history: done</li>
              <li>Compare the lorry’s route: under way</li>
              <li>Check the yard’s opening hours</li>
            </ol>
          ),
          text: "The lorry left the depot at 07:10, forty minutes after its slot. The",
        },
        { key: "3", from: "person", author: "Ravi Kumar", at: "2026-03-02T09:05:00", text: "Was the gate open?", controls: "Waiting for the answer above" },
      ]}
    />
  ),
};

export const Pictures: Story = {
  name: "Pictures where the answer speaks of them",
  render: () => (
    <Conversation
      start={[
        {
          key: "1",
          from: "agent",
          author: "Dispatch agent",
          at: "2026-03-02T09:05:00",
          text: "The left bay is still full:\n\n![The left bay, from this morning's photo](bay)\n\nThe gate camera shows the same:\n\n![The gate at 08:00](gate)\n\nMove J-1044 to the right bay.",
          files: [
            { key: "bay", name: "bay.png", image: true, src: YARD, width: 400, height: 300, original: { key: "yard", name: "yard.png", image: true } },
            { key: "gate", name: "gate.png", image: true, failed: true },
            { key: "list", name: "bays.csv", bytes: 2_100 },
          ],
        },
      ]}
    />
  ),
};

/** A made-up screenshot of the size given. */
const shot = (width: number, height: number) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#e6eaef"/><rect width="100%" height="12%" fill="#4d5a6a"/><rect x="8%" y="24%" width="60%" height="8%" fill="#8a94a1"/><rect x="8%" y="40%" width="84%" height="44%" fill="#8a94a1"/></svg>`,
  );

export const Sent: Story = {
  name: "Pictures and files a person sent, above their words",
  render: () => (
    <Conversation
      onStop={() => undefined}
      start={[
        {
          key: "1",
          from: "person",
          author: "Mei Tan",
          at: "2026-03-02T09:04:00",
          text: "These are the screens from this morning. Why does the second one show no driver?",
          files: [
            { key: "a", name: "desk.png", image: true, src: shot(1600, 900), width: 1600, height: 900 },
            { key: "b", name: "phone.png", image: true, src: shot(390, 844), width: 390, height: 844 },
            { key: "c", name: "row.png", image: true, src: shot(1200, 160), width: 1200, height: 160 },
            { key: "d", name: "coming.png", image: true, width: 800, height: 600 },
            { key: "e", name: "jobs.csv", bytes: 2_100 },
          ],
        },
        { key: "2", from: "person", author: "Mei Tan", at: "2026-03-02T09:05:00", text: "", files: [{ key: "a", name: "yard.png", image: true, src: YARD, width: 800, height: 600 }] },
      ]}
    />
  ),
};

export const Empty: Story = {
  name: "Before the first message",
  render: () => <Conversation start={[]} placeholder="Ask about a job" empty={<Button>Check today’s jobs</Button>} />,
};

export const Controls: Story = {
  name: "The app's own controls under an answer",
  render: () => (
    <Conversation
      start={MESSAGES.map((m) =>
        m.from === "agent"
          ? {
              ...m,
              controls: (
                <Flex gap="small">
                  <Button>Helpful</Button>
                  <Button>Not helpful</Button>
                </Flex>
              ),
            }
          : m,
      )}
    />
  ),
};

export const PictureAddress: Story = {
  name: "A picture address in an answer is a link",
  render: () => <Conversation start={[{ key: "1", from: "agent", author: "Dispatch agent", at: "2026-03-02T09:05:00", text: "The plan of the yard:\n\n![Yard plan](https://example.com/yard.png)" }]} />,
};

export const Wide: Story = {
  name: "Wide code and tables scroll by themselves",
  globals: { viewport: { value: "phone390" } },
  render: () => (
    <Conversation
      start={[
        {
          key: "1",
          from: "agent",
          author: "Dispatch agent",
          at: "2026-03-02T09:05:00",
          text: "The last run:\n\n```\n2026-03-02 09:04:11 dispatch J-1041 north-yard assigned driver=ravi lorry=XD1234A\n2026-03-02 09:04:12 dispatch J-1044 east-depot waiting\n```\n\n| Job | Site | Customer | Driver | Lorry | Due |\n| --- | --- | --- | --- | --- | --- |\n| J-1041 | North yard | Harbourline Logistics | Ravi Kumar | XD1234A | 3 Mar, 08:00 |",
        },
      ]}
    />
  ),
};

const LINES = ["Is the north gate open?", "Yes, since **07:00**.", "And the lorry?", "It left the depot at 07:10."];
const day = (from: number, to: number): ChatMessage[] =>
  Array.from({ length: to - from }, (_, i) => from + i).map((n) => ({ key: `n${n}`, from: n % 2 ? "agent" : "person", author: n % 2 ? "Dispatch agent" : "Mei Tan", at: Date.parse("2026-03-02T09:00:00") + n * 60_000, text: LINES[n % 4]! }));

/** The app's side: it holds the words, which it could keep as a draft, and loads 20 older messages at a time. */
function LongConversation() {
  const [start, setStart] = useState(160);
  const [messages, setMessages] = useState(() => day(160, 200));
  const [text, setText] = useState("Thanks. Tell me when it");
  const load = async () => {
    await new Promise((done) => setTimeout(done, 300));
    setMessages((now) => [...day(start - 20, start), ...now]);
    setStart(start - 20);
  };
  return <Conversation messages={messages} text={text} onTextChange={setText} onEarlier={start > 0 ? load : undefined} onSend={async (sent) => setMessages((now) => [...now, { key: `s${now.length}`, from: "person", author: "Mei Tan", at: Date.now(), text: sent }])} />;
}

export const Long: Story = { name: "A long conversation: older messages come in as you scroll up, and the app holds a draft", render: () => <LongConversation /> };

/** The app's side: it opens where the messages nobody has read begin, and has a button of its own to the newest. */
function UnreadConversation() {
  const chat = useRef<ChatHandle>(null);
  const [messages, setMessages] = useState(() => day(160, 200));
  const [inView, setInView] = useState(true);
  useLayoutEffect(() => chat.current?.show("n180"), []);
  return (
    <Flex vertical gap={8} style={{ boxSizing: "border-box", height: "100vh", padding: 16 }}>
      <Flex justify="space-between" align="center" style={{ width: "100%", maxWidth: 720, marginInline: "auto" }}>
        {inView ? "Everything is read" : "New messages from 12:00"}
        <Button disabled={inView} onClick={() => chat.current?.show()}>
          Newest
        </Button>
      </Flex>
      <Chat
        ref={chat}
        style={{ flex: 1 }}
        messages={messages}
        onNewestInView={setInView}
        onSend={async (sent) => setMessages((now) => [...now, { key: `s${now.length}`, from: "person", author: "Mei Tan", at: Date.now(), text: sent }])}
      />
    </Flex>
  );
}

export const Unread: Story = { name: "Opened where the new messages begin", render: () => <UnreadConversation /> };

/** The app's side: words quoted from an answer stand in the input, go out with the message and show above its words. */
function QuotedConversation() {
  const chat = useRef<ChatHandle>(null);
  const [messages, setMessages] = useState(() => MESSAGES.slice(0, 2));
  const [quote, setQuote] = useState<string | undefined>("Both are waiting for a driver.");
  return (
    <Flex vertical style={{ boxSizing: "border-box", height: "100vh", padding: 16 }}>
      <Chat
        ref={chat}
        messages={messages}
        onStop={() => undefined}
        attached={
          quote && (
            <Flex align="center" justify="space-between" gap={8}>
              <q>{quote}</q>
              <Button
                type="text"
                icon={<CloseOutlined />}
                aria-label="Remove the quote"
                onClick={() => {
                  setQuote(undefined);
                  chat.current?.focus();
                }}
              />
            </Flex>
          )
        }
        onSend={async (text) => {
          setMessages((now) => [...now, { key: `q${now.length}`, from: "person", author: "Mei Tan", at: Date.now(), work: quote && <q>{quote}</q>, text }]);
          setQuote(undefined);
        }}
      />
    </Flex>
  );
}

export const Quoted: Story = { name: "Words quoted from an answer, in the input", render: () => <QuotedConversation /> };

export const Chinese: Story = {
  name: "In Chinese",
  render: () => (
    <ThemeProvider language={zh}>
      <Conversation
        agent="调度助手"
        working
        start={[
          { key: "1", from: "person", author: "陈美", at: "2026-03-02T09:04:00", text: "海港物流还有哪些未完成的工作？", files: [{ key: "s", name: "签收单.pdf", bytes: 240_000 }] },
          { key: "2", from: "agent", author: "调度助手", at: "2026-03-02T09:05:00", text: "还有**两项**，都在等司机。" },
        ]}
      />
    </ThemeProvider>
  ),
};
