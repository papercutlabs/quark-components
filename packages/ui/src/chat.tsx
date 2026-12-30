"use client";

import { CloseOutlined, FileOutlined, PaperClipOutlined } from "@ant-design/icons";
import { Bubble, Sender, type BubbleItemType } from "@ant-design/x";
import { Button, Skeleton, Tooltip } from "antd";
import { createContext, memo, useContext, useEffect, useRef, useState, type ComponentRef, type CSSProperties, type DragEvent, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Image, ImageGroup } from "./image.js";
import { useQuarkMessages } from "./language.js";
import { useQuarkStyle } from "./styles.js";

/** A file on a message. */
export type ChatFile = {
  key: string;
  name: string;
  /** Its size in bytes, shown after the name. A picture's is not shown. */
  bytes?: number;
  /** A picture, shown as one. Its place is kept while `src` is not known yet. */
  image?: boolean;
  /** A picture's address. */
  src?: string;
  /** A few words about the file, such as where the agent read it. */
  note?: string;
};

export type ChatMessage = {
  key: string;
  /** A person's text shows as typed. An agent's is markdown. */
  from: "person" | "agent";
  /** Who wrote it, as the reader knows them. */
  author: string;
  /** When it was sent: an ISO 8601 time, or milliseconds. */
  at?: string | number;
  text: string;
  files?: ChatFile[];
  /** The app's own controls under an agent's message. Quark draws none itself. */
  controls?: ReactNode;
};

export type ChatProps = {
  /** The messages, oldest first. */
  messages: ChatMessage[];
  /** The agent has a message and has not answered yet. */
  working?: boolean;
  /** The agent's name on the working row, the same as on its messages. */
  agent?: string;
  /**
   * Sends the text and the files attached, dropped or pasted. Both stay in the input until this resolves, and stay
   * after it when it resolves to `false`: the app then says why. When it rejects they stay too, and the rejection is the
   * app's own unhandled error.
   */
  onSend: (text: string, files: File[]) => Promise<unknown>;
  /** Opens a file on a message. Without it a file is not a control. A picture opens by itself. */
  onOpenFile?: (file: ChatFile) => void;
  /** Opens a link in an answer. Without it a link opens in a new tab. */
  onOpenLink?: (href: string) => void;
  placeholder?: string;
  className?: string;
  style?: CSSProperties;
};

const CHAT_CSS = `
.qr-chat { display: flex; flex-direction: column; gap: var(--q-space-3); box-sizing: border-box; height: 100%; min-height: 0; min-width: 0; font-family: var(--q-font); font-size: var(--q-size-body); line-height: var(--q-control-line-ratio); }
.qr-chat__list { flex: 1; min-height: 0; }
.qr-chat__list > * { height: 100%; }
.qr-chat__by { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--q-space-2); color: var(--q-color-ink); }
.qr-chat__author { font-weight: var(--q-weight-strong); }
.qr-chat__at { color: var(--q-color-muted); font-size: var(--q-size-caption); }
.qr-chat__body { display: flex; flex-direction: column; gap: var(--q-space-3); min-width: 0; }
.qr-chat__typed { white-space: pre-wrap; overflow-wrap: anywhere; }
.qr-chat__working { display: inline-flex; align-items: center; gap: var(--q-space-2); color: var(--q-color-muted); }
.qr-chat__files { display: flex; flex-wrap: wrap; gap: var(--q-space-2); margin: 0; padding: 0; list-style: none; }
.qr-chat__files > li { max-width: 100%; }
.qr-chat__file { display: inline-flex; align-items: center; gap: var(--q-space-2); box-sizing: border-box; max-width: 100%; min-height: var(--q-control-height); margin: 0; padding: var(--q-space-1) var(--q-control-space-sm); border: 1px solid var(--q-color-line); border-radius: var(--q-radius-control); background: var(--q-color-surface); color: var(--q-color-ink); font: inherit; text-align: start; }
button.qr-chat__file { cursor: pointer; }
button.qr-chat__file:hover { border-color: var(--q-control-border-hover); }
button.qr-chat__file:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: 1px; }
.qr-chat__words { min-width: 0; overflow-wrap: anywhere; }
.qr-chat__note { color: var(--q-color-muted); }
.qr-chat__note--picture { max-width: 216px; overflow-wrap: anywhere; }
.qr-chat__thumb { flex: none; width: var(--q-control-height); height: var(--q-control-height); border-radius: var(--q-control-radius-small); object-fit: cover; }
.qr-chat__attached { padding: var(--q-space-3) var(--q-space-3) 0; }
.qr-chat__attached .qr-chat__file { padding-inline-end: var(--q-space-1); }
.qr-chat__attached .qr-chat__file:has(.qr-chat__thumb) { padding-inline-start: var(--q-space-2); }
.qr-chat__input { --qr-chat-input-size: var(--q-size-body); margin-inline: var(--q-control-space-xs); border-radius: calc(var(--q-radius-control) * 2); }
.qr-chat__input:has(textarea:focus) { outline: 1px solid var(--q-color-primary); box-shadow: 0 0 0 3px var(--q-control-outline); }
.qr-chat__input--over { outline: 2px solid var(--q-color-primary); outline-offset: 1px; }
.qr-chat__pick { display: none; }
.qr-chat__md { min-width: 0; overflow-wrap: anywhere; }
.qr-chat__md > * { margin: 0 0 var(--q-space-3); }
.qr-chat__md > :last-child { margin-bottom: 0; }
.qr-chat__md h2, .qr-chat__md h3, .qr-chat__md h4 { font-size: var(--q-size-body); font-weight: var(--q-weight-strong); line-height: inherit; }
.qr-chat__md ul, .qr-chat__md ol { padding-inline-start: var(--q-space-6); }
.qr-chat__md li > ul, .qr-chat__md li > ol, .qr-chat__md li > p { margin: 0; }
.qr-chat__md li + li, .qr-chat__md li > ul, .qr-chat__md li > ol { margin-top: var(--q-space-1); }
.qr-chat__md a { color: var(--q-color-link, var(--q-color-primary)); text-decoration: underline; }
.qr-chat__md a:hover { color: var(--q-control-link-hover); }
.qr-chat__md a:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: 1px; }
.qr-chat__md code { font-family: var(--q-font-mono); font-size: 0.93em; }
.qr-chat__wide { overflow-x: auto; }
.qr-chat__wide:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: 1px; }
.qr-chat__wide pre { width: fit-content; margin: 0; }
.qr-chat__wide table { width: max-content; border-collapse: collapse; }
.qr-chat__wide th, .qr-chat__wide td { padding: var(--q-space-1) var(--q-space-3) var(--q-space-1) 0; border-bottom: 1px solid var(--q-color-line); overflow-wrap: break-word; text-align: start; vertical-align: top; word-break: normal; }
.qr-chat__wide td { max-width: calc(var(--q-layout-column-width) / 2); }
.qr-chat__wide th { font-weight: var(--q-weight-strong); }
.qr-chat__md blockquote { padding-inline-start: var(--q-space-6); color: var(--q-color-muted); }
.qr-chat__md hr { border: 0; border-top: 1px solid var(--q-color-line); }
@media (max-width: 599px) { .qr-chat__file { min-height: var(--q-layout-tap-target); } .qr-chat__input { --qr-chat-input-size: max(16px, var(--q-size-body)); } }
`;

/**
 * A person's messages carry a tint of the application's colour, so the two sides differ. The theme's own tint of a chosen
 * item is held back until links read on it, which leaves none in some themes, and a person's message has no links.
 * Inline for the same reason as the input's size.
 */
const PERSON = { content: { background: "color-mix(in srgb, var(--q-color-primary) 14%, var(--q-color-surface))" } };

/** The width and height a picture on a message is given, so that nothing moves when it arrives. */
const PICTURE = { width: 200, height: 150 };

const OpenLink = createContext<ChatProps["onOpenLink"]>(undefined);
const InsideLink = createContext(false);

function AnswerLink({ href, children }: { href?: string; children?: ReactNode }) {
  const open = useContext(OpenLink);
  // An address the markdown parser refused, such as a script's, arrives empty. One that starts with "#" is a footnote's
  // place on the page, which every message would share. Neither goes anywhere, so the words stay words.
  if (!href || href.startsWith("#")) return <>{children}</>;
  return (
    <InsideLink.Provider value>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={
          open &&
          ((e) => {
            e.preventDefault();
            open(href);
          })
        }
      >
        {children}
      </a>
    </InsideLink.Provider>
  );
}

/**
 * A picture address inside an answer is never loaded: the request alone would carry whatever the address holds to the
 * server it names. It shows as a link with its description. A picture the agent means to show is a file on the message.
 */
function AnswerPicture({ src, alt }: { src?: string | Blob; alt?: string }) {
  const inside = useContext(InsideLink);
  const address = typeof src === "string" ? src : undefined;
  const words = alt || address;
  if (inside || !address) return <>{words}</>;
  return <AnswerLink href={address}>{words}</AnswerLink>;
}

/** Content wider than the message scrolls by itself, and the keyboard can reach it to scroll it. */
const Wide = ({ children }: { children?: ReactNode }) => (
  <div className="qr-chat__wide" tabIndex={0}>
    {children}
  </div>
);

const ANSWER: Components = {
  a: ({ href, children, node }) => (node?.properties.dataFootnoteBackref === undefined ? <AnswerLink href={href}>{children}</AnswerLink> : null),
  img: ({ src, alt }) => <AnswerPicture src={src} alt={alt} />,
  h1: ({ children }) => <h2>{children}</h2>,
  h2: ({ children }) => <h2>{children}</h2>,
  h5: ({ children }) => <h4>{children}</h4>,
  h6: ({ children }) => <h4>{children}</h4>,
  pre: ({ children }) => (
    <Wide>
      <pre>{children}</pre>
    </Wide>
  ),
  table: ({ children }) => (
    <Wide>
      <table>{children}</table>
    </Wide>
  ),
};
const PLUGINS = [remarkGfm];

/** An agent's text. Parsed again only when it changes, not on every key pressed in the input. */
const Answer = memo(function Answer({ text }: { text: string }) {
  return (
    <div className="qr-chat__md">
      <Markdown remarkPlugins={PLUGINS} components={ANSWER}>
        {text}
      </Markdown>
    </div>
  );
});

function size(bytes: number, language: string) {
  const [value, unit] = bytes < 1000 ? [bytes, "byte"] : bytes < 1e6 ? [bytes / 1000, "kilobyte"] : [bytes / 1e6, "megabyte"];
  return new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay: "short", maximumFractionDigits: value < 10 && unit !== "byte" ? 1 : 0 }).format(value).replace(" ", "\u00a0");
}

function time(at: string | number, language: string) {
  const date = new Date(at);
  const today = date.toDateString() === new Date().toDateString();
  return new Intl.DateTimeFormat(language, today ? { timeStyle: "short" } : { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(date);
}

function By({ author, at }: { author: string; at?: string | number }) {
  const { intl } = useQuarkMessages();
  return (
    <div className="qr-chat__by">
      <span className="qr-chat__author">{author}</span>
      {at !== undefined && (
        <time className="qr-chat__at" dateTime={new Date(at).toISOString()}>
          {time(at, intl)}
        </time>
      )}
    </div>
  );
}

function FileWords({ name, bytes, note, mark = <FileOutlined aria-hidden /> }: Pick<ChatFile, "name" | "bytes" | "note"> & { mark?: ReactNode }) {
  const { intl } = useQuarkMessages();
  const more = [bytes === undefined ? null : size(bytes, intl), note].filter(Boolean).join(" · ");
  return (
    <>
      {mark}
      <span className="qr-chat__words">
        <span className="qr-chat__name">{name}</span>
        {more && <> <span className="qr-chat__note">{more}</span></>}
      </span>
    </>
  );
}

/** An attached picture, small: a pasted one is called "image.png", which does not say which picture it is. */
function Thumb({ file }: { file: File }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    const address = URL.createObjectURL(file);
    setSrc(address);
    return () => URL.revokeObjectURL(address);
  }, [file]);
  return src ? <img className="qr-chat__thumb" src={src} alt="" /> : <span className="qr-chat__thumb" />;
}

function Files({ files, onOpen }: { files: ChatFile[]; onOpen: ChatProps["onOpenFile"] }) {
  const pictures = files.filter((f) => f.image);
  const others = files.filter((f) => !f.image);
  return (
    <>
      {pictures.length > 0 && (
        <ImageGroup>
          <ul className="qr-chat__files">
            {pictures.map((f) => (
              <li key={f.key}>
                {f.src ? (
                  <Image src={f.src} alt={f.name} fill {...PICTURE} style={{ objectFit: "contain" }} />
                ) : (
                  <span role="img" aria-label={f.name}>
                    <Skeleton.Node active style={PICTURE} />
                  </span>
                )}
                {f.note && <div className="qr-chat__note qr-chat__note--picture">{f.note}</div>}
              </li>
            ))}
          </ul>
        </ImageGroup>
      )}
      {others.length > 0 && (
        <ul className="qr-chat__files">
          {others.map((f) => (
            <li key={f.key}>
              {onOpen ? (
                <button type="button" className="qr-chat__file" onClick={() => onOpen(f)}>
                  <FileWords name={f.name} bytes={f.bytes} note={f.note} />
                </button>
              ) : (
                <span className="qr-chat__file">
                  <FileWords name={f.name} bytes={f.bytes} note={f.note} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * A person's conversation with an agent: the messages as bubbles, and an input that takes text, files and pasted
 * pictures. It fills the height it is given. It fetches and keeps nothing: the app passes the messages in and gets the
 * text and the files back.
 */
export function Chat({ messages, working = false, agent, onSend, onOpenFile, onOpenLink, placeholder, className, style }: ChatProps) {
  useQuarkStyle("chat", CHAT_CSS);
  const words = useQuarkMessages().chat;
  const [text, setText] = useState("");
  const [attached, setAttached] = useState<{ key: number; file: File }[]>([]);
  const [sending, setSending] = useState(false);
  const [over, setOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const attachButton = useRef<HTMLButtonElement>(null);
  const list = useRef<ComponentRef<typeof Bubble.List>>(null);
  const nextKey = useRef(0);

  const attach = (files: Iterable<File>) => {
    const more = Array.from(files, (file) => ({ key: nextKey.current++, file }));
    setAttached((now) => [...now, ...more]);
  };
  const empty = !text.trim() && attached.length === 0;
  const send = async () => {
    if (empty || sending) return;
    setSending(true);
    try {
      if ((await onSend(text, attached.map((a) => a.file))) === false) return;
      setText("");
      // A file added while this was being sent was not in it, so it stays.
      setAttached((now) => now.filter((a) => !attached.includes(a)));
      // Someone reading further up sees what they just sent. An answer that arrives by itself moves nothing.
      // The list is drawn from its end, so 0 is the newest message.
      if (list.current) list.current.scrollBoxNativeElement.scrollTop = 0;
    } finally {
      setSending(false);
    }
  };

  const items: BubbleItemType[] = messages.map((m) => {
    const files = m.files?.length ? <Files files={m.files} onOpen={onOpenFile} /> : null;
    return {
      key: m.key,
      role: m.from,
      placement: m.from === "person" ? "end" : "start",
      styles: m.from === "person" ? PERSON : undefined,
      header: <By author={m.author} at={m.at} />,
      content: (
        <div className="qr-chat__body">
          {m.from === "person" ? (
            m.text && <div className="qr-chat__typed">{m.text}</div>
          ) : (
            <Answer text={m.text} />
          )}
          {files}
        </div>
      ),
      footer: m.from === "agent" ? m.controls : undefined,
    };
  });
  if (working)
    items.push({
      key: "qr-chat-working",
      role: "agent",
      placement: "start",
      header: <By author={agent ?? words.agent} />,
      content: (
        <span className="qr-chat__working">
          <span className="qr-spinner" aria-hidden />
          {words.working}
        </span>
      ),
    });

  const drop = {
    onDragOver: (e: DragEvent) => {
      if (!e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: DragEvent) => {
      if (!e.dataTransfer.files.length) return;
      e.preventDefault();
      setOver(false);
      attach(e.dataTransfer.files);
    },
  };

  return (
    <OpenLink.Provider value={onOpenLink}>
      <div className={["qr-chat", className].filter(Boolean).join(" ")} style={style} {...drop}>
        <div className="qr-chat__list" role="log" aria-label={words.messages}>
          <Bubble.List ref={list} items={items} />
        </div>
        <div className={over ? "qr-chat__input qr-chat__input--over" : "qr-chat__input"}>
          <Sender
            value={text}
            onChange={setText}
            onSubmit={() => void send()}
            onPasteFile={attach}
            // In Safari the Enter that confirms a word in a Chinese or Japanese input method arrives after the word is
            // finished, with this code. It is not an Enter that sends.
            onKeyDown={(e) => (e.keyCode === 229 ? false : undefined)}
            readOnly={sending}
            styles={{ input: { fontSize: "var(--qr-chat-input-size)" } }} // inline, because Ant Design X's styles sit in a cascade layer over Quark's
            placeholder={placeholder ?? words.message}
            aria-label={placeholder ?? words.message}
            header={
              attached.length > 0 && (
                <ul className="qr-chat__files qr-chat__attached">
                  {attached.map(({ key, file }) => (
                    <li key={key}>
                      <span className="qr-chat__file">
                        <FileWords name={file.name} bytes={file.size} mark={file.type.startsWith("image/") ? <Thumb file={file} /> : undefined} />
                        <Button
                          type="text"
                          icon={<CloseOutlined />}
                          aria-label={words.remove(file.name)}
                          disabled={sending}
                          onClick={() => {
                          setAttached((now) => now.filter((a) => a.key !== key));
                          attachButton.current?.focus(); // this button goes away, and the keyboard's place would go with it
                        }}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              )
            }
            prefix={
              <Tooltip title={words.attach}>
                <Button ref={attachButton} type="text" icon={<PaperClipOutlined />} aria-label={words.attach} disabled={sending} onClick={() => picker.current?.click()} />
              </Tooltip>
            }
            // Ant's own send button: its state is what lets Enter send.
            suffix={(_, { components: { SendButton } }) => (
              <Tooltip title={words.send}>
                <SendButton shape="default" aria-label={words.send} loading={sending} disabled={empty} />
              </Tooltip>
            )}
          />
          <input
            ref={picker}
            type="file"
            multiple
            className="qr-chat__pick"
            aria-label={words.attach}
            onChange={(e) => {
              attach(e.target.files ?? []);
              e.target.value = "";
            }}
          />
        </div>
      </div>
    </OpenLink.Provider>
  );
}
