import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Flex } from "antd";
import { useState } from "react";
import { Chat, type ChatMessage, type ChatProps } from "./chat.js";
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
          "A person's conversation with an agent: the messages as bubbles, and an input that takes text, attached and dropped files, and pasted pictures. Import it from `@pcl/quark-ui/chat`, and install `@ant-design/x`, `react-markdown` and `remark-gfm` beside it; no other part of Quark needs them. An agent's text is markdown, a person's shows as typed. It fills the height it is given, and it fetches and keeps nothing: the app passes `messages` in, and gets the text and the files in `onSend`. Both stay in the input until `onSend` resolves, and stay after it when it resolves to `false` or rejects; the app then says why. Enter sends, and Shift and Enter start a new line. A picture address inside an answer is never loaded: it shows as a link, and a picture the agent means to show is a file on its message. The app's own controls for an answer go in that message's `controls`.",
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
    <Flex vertical style={{ boxSizing: "border-box", height: "100vh", maxWidth: 720, marginInline: "auto", padding: 16 }}>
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

export const Empty: Story = { name: "Before the first message", render: () => <Conversation start={[]} placeholder="Ask about a job" /> };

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
