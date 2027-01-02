"use client";

import { CloseOutlined, FileOutlined, PaperClipOutlined } from "@ant-design/icons";
import { Sender } from "@ant-design/x";
import { Button, Skeleton, Tooltip } from "antd";
import { Children, createContext, forwardRef, memo, useCallback, useContext, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentRef, type CSSProperties, type DragEvent, type ReactNode, type RefCallback } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Image, ImageGroup } from "./image.js";
import { useQuarkMessages } from "./language.js";
import { useMedia } from "./media.js";
import { useQuarkStyle } from "./styles.js";

/** A file on a message. */
export type ChatFile = {
  key: string;
  name: string;
  /** Its size in bytes, shown after the name. A picture's is not shown. */
  bytes?: number;
  /** A picture, shown as one. Its place is kept while `src` is not known yet, until `failed`. */
  image?: boolean;
  /** A picture's address. */
  src?: string;
  /** A few words about the file, such as where the agent read it. */
  note?: string;
  /** A picture's own size in pixels. It gives the picture's place its shape before it arrives. Without it a small one has a place of 4 to 3. */
  width?: number;
  height?: number;
  /** A picture that could not be loaded. Its place says so. */
  failed?: boolean;
  /** What a picture in an answer was made from, such as the whole screenshot. Its caption opens it through `onOpenFile`. */
  original?: ChatFile;
};

export type ChatMessage = {
  key: string;
  /** A person's text shows as typed. An agent's is markdown. */
  from: "person" | "agent";
  /** Who wrote it, as the reader knows them. */
  author: string;
  /** When it was sent: an ISO 8601 time, or milliseconds. */
  at?: string | number;
  /**
   * An answer still being written is its text so far. `![caption](key)` in an agent's text shows the picture among this
   * message's files that has that key there, and not again below. The key is plain letters, digits, "-" and "_".
   */
  text: string;
  files?: ChatFile[];
  /** The app's own content above a message's text, such as the steps an agent is taking, or words a person quoted. */
  work?: ReactNode;
  /** The app's own controls or words under a message. Quark draws none itself. */
  controls?: ReactNode;
};

export type ChatProps = {
  /**
   * The messages, oldest first. A message that changes is a new object in a new array: one changed in place is not drawn
   * again. Keep the others the same objects, and only the new one is drawn.
   */
  messages: ChatMessage[];
  /**
   * The agent has a message and has not answered yet: a last row says so. An app that shows the answer as it is written,
   * or its steps, passes that as a message and leaves this out.
   */
  working?: boolean;
  /** The agent's name on the working row, the same as on its messages. */
  agent?: string;
  /**
   * Sends the text and the files attached, dropped or pasted. Both stay in the input until this resolves, and stay
   * after it when it resolves to `false`: the app then says why. When it rejects they stay too, and the rejection is the
   * app's own unhandled error.
   */
  onSend: (text: string, files: File[]) => Promise<unknown>;
  /**
   * The words in the input, when the app holds them, such as to keep a draft. Without it Chat holds them. Keep `messages`
   * the same array while they change, and the list is not drawn again for each letter.
   */
  text?: string;
  /**
   * What the input now holds: after each change, and "" once a message is sent. That one can come after the person has
   * moved to another conversation, so keep the words by conversation: `setDrafts((now) => ({ ...now, [id]: next }))`.
   */
  onTextChange?: (text: string) => void;
  /** The files in the input, when the app holds them, as with `text`. Without it Chat holds them, and they go when it does. */
  files?: File[];
  /**
   * The files the input now holds: after each change, and those that were not in it once a message is sent. Keep them by
   * conversation, as with `onTextChange`.
   */
  onFilesChange?: (files: File[]) => void;
  /**
   * The app's own content in the input, right above the words, such as words quoted from an answer. Given only while there
   * is any: the input is then not empty, so it can be sent without words, and Esc leaves the agent alone. The app sends it
   * with the message in `onSend`, and takes it out.
   */
  attached?: ReactNode;
  /**
   * Loads older messages and puts them at the start of `messages`, by an ordinary state update before it settles. Given
   * only while there are any. Called when there are messages and less than a screen is left above, and not again until this
   * settles. What is being read stays where it is when they come in. After a load that brought nothing, scrolling up asks
   * again.
   */
  onEarlier?: () => Promise<unknown>;
  /**
   * Whether the newest message is in view: called once at the start, and each time it changes. While it is, one that
   * comes in is too. It does not know whether the window is in front.
   */
  onNewestInView?: (inView: boolean) => void;
  /** Opens a file on a message. Without it a file is not a control. A picture opens by itself. */
  onOpenFile?: (file: ChatFile) => void;
  /** Opens a link in an answer. Without it a link opens in a new tab. */
  onOpenLink?: (href: string) => void;
  /** Given while the agent can be stopped. Shows Stop beside Send, and Esc does the same while the input is empty. */
  onStop?: () => void;
  /** The app's own content while there are no messages. */
  empty?: ReactNode;
  placeholder?: string;
  /**
   * The greatest width of the messages and the input, in pixels, in the middle of the chat. The list itself is as wide as
   * the chat, so the wheel and the scroll bar work at its edge. Default 720.
   */
  maxWidth?: number;
  className?: string;
  style?: CSSProperties;
};

export type ChatHandle = {
  /**
   * Brings a message to the top of the view, or goes to the newest without a key. Called in a `useLayoutEffect` as the
   * conversation opens, it opens there.
   */
  show: (key?: string) => void;
  /** Puts the cursor in the input, such as after the app's own control there has gone. */
  focus: () => void;
};

// A person's messages are bubbles in the theme's `personMessage`, or a tint of its primary. The theme's own tint of a
// chosen item is held back until links read on it, which leaves none in some themes, and a person's message has no links.
// An agent's are plain text across the chat, because answers hold tables and long text.
//
// Where the chat is wider than its messages, both sides keep room for the scroll bar, so that the messages stand exactly
// over the input.
const CHAT_CSS = `
.qr-chat { --qr-chat-width: 720px; display: flex; flex-direction: column; gap: var(--q-space-3); box-sizing: border-box; height: 100%; min-height: 0; min-width: 0; font-family: var(--q-font); font-size: var(--q-size-body); line-height: var(--q-control-line-ratio); }
.qr-chat__list { flex: 1; min-height: 0; container-type: inline-size; }
.qr-chat__scroll { display: flex; flex-direction: column-reverse; max-height: 100%; overflow-y: auto; scrollbar-color: var(--q-color-muted) transparent; scrollbar-width: thin; }
.qr-chat__messages, .qr-chat__empty { box-sizing: border-box; width: 100%; max-width: calc(var(--qr-chat-width) + 2 * var(--q-control-space-xs)); margin-inline: auto; }
.qr-chat__messages { padding: 0 var(--q-control-space-xs) 10px; }
.qr-chat__message { display: grid; grid-template-columns: minmax(0, 1fr); padding-block: var(--q-control-space-md); color: color-mix(in srgb, var(--q-color-ink) 88%, transparent); }
.qr-chat__message--person { grid-template-columns: minmax(0, max-content); justify-content: end; padding-inline-start: 15%; }
.qr-chat__message > .qr-chat__by { margin-bottom: var(--q-space-1); }
.qr-chat__message--person > .qr-chat__by { justify-self: end; }
.qr-chat__message--person > .qr-chat__body { padding: var(--q-control-space-sm) var(--q-control-space-md); border-radius: calc(var(--q-radius-control) * 2); background: var(--q-color-person-message, color-mix(in srgb, var(--q-color-primary) 14%, var(--q-color-surface))); }
.qr-chat__controls { display: flex; margin-top: var(--q-control-space-md); }
.qr-chat__message--person > .qr-chat__controls { flex-direction: row-reverse; }
.qr-chat__by { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--q-space-2); color: var(--q-color-ink); }
.qr-chat__author { font-weight: var(--q-weight-strong); }
.qr-chat__at { color: var(--q-color-muted); font-size: var(--q-size-caption); }
.qr-chat__body { display: flex; flex-direction: column; gap: var(--q-space-3); min-width: 0; overflow-wrap: anywhere; }
.qr-chat__empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--q-space-3); height: 100%; overflow-y: auto; padding: var(--q-space-4); text-align: center; }
.qr-chat__typed { white-space: pre-wrap; }
.qr-chat__working { display: inline-flex; align-items: center; gap: var(--q-space-2); color: var(--q-color-muted); }
.qr-chat__files { display: flex; flex-wrap: wrap; gap: var(--q-space-2); margin: 0; padding: 0; list-style: none; }
.qr-chat__files > li { max-width: 100%; }
.qr-chat__files--small .qr-image { overflow: hidden; padding: 0; }
.qr-chat__files--small .ant-skeleton { margin: 1px; }
.qr-chat__file { display: inline-flex; align-items: center; gap: var(--q-space-2); box-sizing: border-box; max-width: 100%; min-height: var(--q-control-height); margin: 0; padding: var(--q-space-1) var(--q-control-space-sm); border: 1px solid var(--q-color-line); border-radius: var(--q-radius-control); background: var(--q-color-surface); color: var(--q-color-ink); font: inherit; text-align: start; }
button.qr-chat__file { cursor: pointer; }
button.qr-chat__file:hover { border-color: var(--q-control-border-hover); }
button.qr-chat__file:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: 1px; }
.qr-chat__words { min-width: 0; overflow-wrap: anywhere; }
.qr-chat__note { color: var(--q-color-muted); }
.qr-chat__note--picture { max-width: 216px; overflow-wrap: anywhere; }
.qr-chat__thumb { flex: none; width: var(--q-control-height); height: var(--q-control-height); border-radius: var(--q-control-radius-small); object-fit: cover; }
.qr-chat__attached, .qr-chat__own { padding: var(--q-space-3) var(--q-space-3) 0; }
.qr-chat__attached .qr-chat__file { padding-inline-end: var(--q-space-1); }
.qr-chat__attached .qr-chat__file:has(.qr-chat__thumb) { padding-inline-start: var(--q-space-2); }
.qr-chat__input { --qr-chat-input-size: var(--q-size-body); width: calc(100% - 2 * var(--q-control-space-xs)); max-width: var(--qr-chat-width); margin-inline: auto; border-radius: calc(var(--q-radius-control) * 2); }
.qr-chat__input:has(textarea:focus) { outline: 1px solid var(--q-color-primary); box-shadow: 0 0 0 3px var(--q-control-outline); }
.qr-chat__input--over { outline: 2px solid var(--q-color-primary); outline-offset: 1px; }
.qr-chat__pick { display: none; }
.qr-chat__md { min-width: 0; }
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
.qr-chat__figure { display: block; max-width: 100%; }
.qr-chat__figure .ant-image { max-width: 100%; }
.qr-chat__caption { display: block; margin-top: var(--q-space-1); color: var(--q-color-muted); }
.qr-chat__original { padding: 0; border: 0; background: none; color: var(--q-color-link, var(--q-color-primary)); font: inherit; text-align: start; text-decoration: underline; cursor: pointer; }
.qr-chat__original:hover { color: var(--q-control-link-hover); }
.qr-chat__original:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: 1px; }
.qr-chat__failed { color: var(--q-color-muted); }
.qr-chat__row { display: flex; align-items: center; gap: var(--q-space-2); }
.qr-chat__row > :first-child { margin-inline-end: auto; }
.qr-chat__wide { overflow-x: auto; }
.qr-chat__wide:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: 1px; }
.qr-chat__wide pre { width: fit-content; margin: 0; }
.qr-chat__wide table { width: max-content; border-collapse: collapse; }
.qr-chat__wide th, .qr-chat__wide td { padding: var(--q-space-1) var(--q-space-3) var(--q-space-1) 0; border-bottom: 1px solid var(--q-color-line); overflow-wrap: break-word; text-align: start; vertical-align: top; }
.qr-chat__wide td { max-width: calc(var(--q-layout-column-width) / 2); }
.qr-chat__wide th { font-weight: var(--q-weight-strong); }
.qr-chat__md blockquote { padding-inline-start: var(--q-space-6); color: var(--q-color-muted); }
.qr-chat__md hr { border: 0; border-top: 1px solid var(--q-color-line); }
@container (min-width: 760px) { .qr-chat__scroll { scrollbar-gutter: stable both-edges; } }
@media (max-width: 599px) { .qr-chat__file { min-height: var(--q-layout-tap-target); } .qr-chat__input { --qr-chat-input-size: max(16px, var(--q-size-body)); } }
`;

/** The width and height a picture under an answer is given, so that nothing moves when it arrives. */
const PICTURE = { width: 200, height: 150 };

/**
 * A person's own picture is small, because they know it and a click opens it. It fits 288 by 96 pixels in its own shape,
 * so several stand in a row, and no side is under 48, for a finger.
 */
function small({ width = 4, height = 3 }: ChatFile) {
  const scale = Math.min(288 / width, 96 / height);
  return { width: Math.max(48, Math.round(width * scale)), height: Math.max(48, Math.round(height * scale)) };
}

/** Inline, because Ant Design X's styles sit in a cascade layer over Quark's. */
const INPUT = {
  content: { paddingBlock: "var(--q-space-2) 0" },
  input: { fontSize: "var(--qr-chat-input-size)" },
  footer: { padding: "0 var(--q-space-2) var(--q-space-2)" },
};

const OpenLink = createContext<ChatProps["onOpenLink"]>(undefined);
const InsideLink = createContext(false);
const OwnFiles = createContext<{ files?: ChatFile[]; onOpen?: ChatProps["onOpenFile"] }>({});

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

/** The message's own picture that an answer's text shows, or undefined. */
const shown = (text: string, f: ChatFile) => f.image && new RegExp(`!\\[[^\\]]*\\]\\(${f.key.replace(/[^\w-]/g, "\\$&")}[\\s)]`).test(text);

/** A picture that has no address: not yet, or it could not be loaded. Its name shows beside a failed one. */
function NoPicture({ file, name = file.name, style }: { file: ChatFile; name?: string; style: CSSProperties }) {
  const words = useQuarkMessages().chat;
  if (file.failed) return <span className="qr-chat__failed">{words.failed}</span>;
  return (
    <span role="img" aria-label={name}>
      <Skeleton.Node active style={style} />
    </span>
  );
}

/** One of the message's own pictures, where the answer speaks of it, with its caption. */
function AnswerFigure({ file, caption }: { file: ChatFile; caption?: string }) {
  const { src, width, height, original, name } = file;
  const { onOpen } = useContext(OwnFiles);
  const { chat } = useQuarkMessages();
  const place: CSSProperties = width && height ? { width, maxWidth: "100%", height: "auto", aspectRatio: `${width} / ${height}` } : { maxWidth: "100%" };
  const words = caption || (original || file.failed ? name : undefined);
  return (
    <span className="qr-chat__figure">
      {src ? <Image src={src} alt={caption || name} fill style={place} /> : <NoPicture file={file} name={caption || name} style={width && height ? place : PICTURE} />}
      {words && (
        <span className="qr-chat__caption">
          {original && onOpen ? (
            <button type="button" className="qr-chat__original" aria-label={chat.original(words)} onClick={() => onOpen(original)}>
              {words}
            </button>
          ) : (
            words
          )}
        </span>
      )}
    </span>
  );
}

/**
 * A picture in an answer is one of the message's own files. Any other address is never loaded: the request alone would
 * carry whatever the address holds to the server it names. A whole web address shows as a link with its description, and
 * anything else as the description alone.
 */
function AnswerPicture({ src, alt }: { src?: string | Blob; alt?: string }) {
  const inside = useContext(InsideLink);
  const { files } = useContext(OwnFiles);
  const address = typeof src === "string" ? src : undefined;
  const own = files?.find((f) => f.image && f.key === address);
  if (own && !inside) return <AnswerFigure file={own} caption={alt} />;
  if (inside || !address || !/^https?:/i.test(address)) return <>{alt || address}</>;
  return <AnswerLink href={address}>{alt || address}</AnswerLink>;
}

type Node = { type: string; tagName?: string; children?: unknown[] };
const holdsPicture = (node: Node): boolean => node.tagName === "img" || !!node.children?.some((c) => holdsPicture(c as Node));

/** Content wider than the message scrolls by itself, and the keyboard can reach it to scroll it. */
const Wide = ({ children }: { children?: ReactNode }) => (
  <div className="qr-chat__wide" tabIndex={0}>
    {children}
  </div>
);

const ANSWER: Components = {
  a: ({ href, children, node }) => (node?.properties.dataFootnoteBackref === undefined ? <AnswerLink href={href}>{children}</AnswerLink> : null),
  img: ({ src, alt }) => <AnswerPicture src={src} alt={alt} />,
  // A picture is drawn with elements that a paragraph can't hold.
  p: ({ children, node }) => (node && holdsPicture(node) ? <div>{children}</div> : <p>{children}</p>),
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
const Answer = memo(function Answer({ text, files, onOpen }: { text: string; files?: ChatFile[]; onOpen?: ChatProps["onOpenFile"] }) {
  return (
    <OwnFiles.Provider value={{ files, onOpen }}>
      <div className="qr-chat__md">
        <Markdown remarkPlugins={PLUGINS} components={ANSWER}>
          {text}
        </Markdown>
      </div>
    </OwnFiles.Provider>
  );
});

function size(bytes: number, language: string) {
  const [value, unit] = bytes < 1000 ? [bytes, "byte"] : bytes < 1e6 ? [bytes / 1000, "kilobyte"] : [bytes / 1e6, "megabyte"];
  return new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay: "short", maximumFractionDigits: value < 10 && unit !== "byte" ? 1 : 0 }).format(value).replace(" ", "\u00a0");
}

/** Each made once: making one takes longer than all else about a message's time. Those of the device follow it to another time zone. */
const formats = new Map<string, Intl.DateTimeFormat>();
function format(language: string, options: Intl.DateTimeFormatOptions) {
  const key = JSON.stringify([language, options, options.timeZone ?? new Date().getTimezoneOffset()]);
  if (!formats.has(key)) formats.set(key, new Intl.DateTimeFormat(language, options));
  return formats.get(key)!;
}

function time(at: string | number, language: string, timeZone?: string) {
  const date = new Date(at);
  const day = format("en", { dateStyle: "short", timeZone });
  const today = day.format(date) === day.format(new Date());
  if (today) return format(language, { timeStyle: "short", timeZone }).format(date);
  const { hour12 } = format(language, { hour: "numeric" }).resolvedOptions(); // 09:04 as today's has it, but 9:04 AM
  return format(language, { day: "numeric", month: "short", hour: hour12 ? "numeric" : "2-digit", minute: "2-digit", timeZone }).format(date);
}

const By = memo(function By({ author, at }: { author: string; at?: string | number }) {
  const { intl, timeZone } = useQuarkMessages();
  return (
    <div className="qr-chat__by">
      <span className="qr-chat__author">{author}</span>
      {at !== undefined && (
        <time className="qr-chat__at" dateTime={new Date(at).toISOString()}>
          {time(at, intl, timeZone)}
        </time>
      )}
    </div>
  );
});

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

/** A name for each attached file while it stands in the input, because two can have the same name. */
const fileKeys = new WeakMap<File, number>();
let filesSeen = 0;
function fileKey(file: File) {
  if (!fileKeys.has(file)) fileKeys.set(file, filesSeen++);
  return fileKeys.get(file)!;
}

function Files({ files, person, onOpen }: { files: ChatFile[]; person?: boolean; onOpen: ChatProps["onOpenFile"] }) {
  const pictures = files.filter((f) => f.image);
  const others = files.filter((f) => !f.image);
  return (
    <>
      {pictures.length > 0 && (
        <ul className={person ? "qr-chat__files qr-chat__files--small" : "qr-chat__files"}>
          {pictures.map((f) => {
            const place = person ? small(f) : PICTURE;
            return (
              <li key={f.key}>
                {f.src ? <Image src={f.src} alt={f.name} fill {...place} style={{ objectFit: "contain" }} /> : <NoPicture file={f} style={place} />}
                {(f.failed || f.note) && <div className="qr-chat__note qr-chat__note--picture">{[f.failed && f.name, f.note].filter(Boolean).join(" · ")}</div>}
              </li>
            );
          })}
        </ul>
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

/** The app's handler under one identity, so that a new function on each letter typed draws nothing again. */
function useSteady<A extends unknown[], R>(handler: ((...args: A) => R) | undefined) {
  const now = useRef(handler);
  useLayoutEffect(() => void (now.current = handler));
  const steady = useCallback((...args: A) => now.current!(...args), []);
  return handler && steady;
}

/** What a message holds. */
function Body({ message: m, onOpenFile }: { message: ChatMessage; onOpenFile: ChatProps["onOpenFile"] }) {
  const agent = m.from === "agent";
  // A person's files stand above their words, as they did in the input. An agent's stand below, where its text does not show them.
  const rest = m.files?.filter((f) => !(agent && shown(m.text, f))) ?? [];
  const files = rest.length > 0 && <Files files={rest} person={!agent} onOpen={onOpenFile} />;
  const body = (
    <div className="qr-chat__body">
      {!agent && files}
      {m.work}
      {m.text && (agent ? <Answer text={m.text} files={m.files} onOpen={onOpenFile} /> : <div className="qr-chat__typed">{m.text}</div>)}
      {agent && files}
    </div>
  );
  return m.files?.some((f) => f.image) ? <ImageGroup>{body}</ImageGroup> : body; // one lightbox for a message's pictures
}

const top = (e: Element) => e.getBoundingClientRect().top;

/**
 * What is being read stays where it is, whatever grows above or below it: older messages, a picture that arrives late, a
 * new answer. At the newest message nothing is held, so the next one comes into view, and `onNewest` hears whether it is.
 */
function useHeldPlace(onNewest: ChatProps["onNewestInView"]) {
  const list = useRef<HTMLDivElement>(null);
  const held = useRef<{ message: Element; top: number }>(undefined);
  const newest = useRef<boolean>(undefined);
  const observer = useRef<ResizeObserver>(undefined);
  const tell = useSteady((box: Element) => {
    const now = box.clientHeight > 0 && box.scrollTop > -10; // the empty pixels under the newest message
    if (now === newest.current) return;
    newest.current = now;
    onNewest?.(now);
  })!;
  const hold = useCallback(() => {
    const box = list.current!;
    held.current = undefined;
    tell(box);
    if (box.scrollTop > -10) return;
    const messages = box.firstElementChild!.children;
    const start = top(box);
    // The first message that begins in view, or the one that fills the view.
    let [from, to] = [0, messages.length];
    while (from < to) {
      const mid = (from + to) >> 1;
      if (top(messages[mid]!) < start) from = mid + 1;
      else to = mid;
    }
    const next = messages[from];
    const message = next && top(next) < start + box.clientHeight ? next : messages[from - 1];
    if (message) held.current = { message, top: top(message) - start };
  }, [tell]);
  const attach = useCallback(
    (box: HTMLDivElement | null) => {
      observer.current?.disconnect();
      list.current = box;
      if (!box) return;
      observer.current = new ResizeObserver(() => {
        const place = held.current;
        if (box.clientHeight > 0 && place?.message.isConnected) {
          const moved = top(place.message) - top(box) - place.top;
          if (Math.abs(moved) >= 1) box.scrollTop += moved;
        }
        tell(box);
      });
      observer.current.observe(box.firstElementChild!);
    },
    [tell],
  );
  return { list, attach, hold };
}

/** One message. Drawn again only when it is a new object, so in a long conversation one that comes in draws itself alone. */
const Message = memo(function Message({ message: m, onOpenFile }: { message: ChatMessage; onOpenFile: ChatProps["onOpenFile"] }) {
  return (
    <div className={m.from === "agent" ? "qr-chat__message" : "qr-chat__message qr-chat__message--person"}>
      <By author={m.author} at={m.at} />
      <Body message={m} onOpenFile={onOpenFile} />
      {m.controls && <div className="qr-chat__controls">{m.controls}</div>}
    </div>
  );
});

/**
 * The messages. Apart from the input, and drawn again only when they change, not on every letter typed. Not Ant Design X's
 * list, which draws every message again for each one that comes in.
 */
const Messages = memo(function Messages({ box, messages, working, agent, onOpenFile, onScroll }: Pick<ChatProps, "messages" | "working" | "agent" | "onOpenFile"> & { box: RefCallback<HTMLDivElement>; onScroll: () => void }) {
  const words = useQuarkMessages().chat;
  return (
    <div ref={box} className="qr-chat__scroll" onScroll={onScroll}>
      <div className="qr-chat__messages">
        {messages.map((m) => (
          <Message key={m.key} message={m} onOpenFile={onOpenFile} />
        ))}
        {working && (
          <div className="qr-chat__message">
            <By author={agent ?? words.agent} />
            <span className="qr-chat__working">
              <span className="qr-spinner" aria-hidden />
              {words.working}
            </span>
          </div>
        )}
      </div>
    </div>
  );
});

/**
 * A person's conversation with an agent: their messages as bubbles, its answers as plain text, and an input that takes
 * text, files and pasted pictures. It fills the height it is given. It fetches and keeps nothing: the app passes the messages in and gets the
 * text and the files back.
 */
export const Chat = forwardRef<ChatHandle, ChatProps>(function Chat({ messages, working = false, agent, onSend, text: held, onTextChange, files: heldFiles, onFilesChange, attached: own, onEarlier, onNewestInView, onOpenFile, onOpenLink, onStop, empty, placeholder, maxWidth, className, style }, ref) {
  useQuarkStyle("chat", CHAT_CSS);
  const words = useQuarkMessages().chat;
  const [typed, setTyped] = useState("");
  const text = held ?? typed;
  const setText = (next: string) => {
    if (held === undefined) setTyped(next);
    onTextChange?.(next);
  };
  const [ownFiles, setOwnFiles] = useState<File[]>([]);
  const attached = heldFiles ?? ownFiles;
  const latest = useRef(attached); // also right between a change and the drawing of it, and when a send ends
  useLayoutEffect(() => void (latest.current = attached));
  const setAttached = (next: File[]) => {
    latest.current = next;
    if (heldFiles === undefined) setOwnFiles(next);
    onFilesChange?.(next);
  };
  const touch = useMedia("(pointer: coarse)");
  const [sending, setSending] = useState(false);
  const [over, setOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const attachButton = useRef<HTMLButtonElement>(null);
  const { list, attach: box, hold } = useHeldPlace(onNewestInView);
  const input = useRef<ComponentRef<typeof Sender>>(null);
  const openFile = useSteady(onOpenFile);
  const openLink = useSteady(onOpenLink);

  // The list is drawn from its end: its scrollTop is 0 at the newest message, and below 0 further up.
  const show = useSteady((key?: string) => {
    const at = list.current;
    const message = key !== undefined && at?.firstElementChild!.children[messages.findIndex((m) => m.key === key)];
    if (!at || message === undefined) return;
    at.scrollTop = message ? at.scrollTop + top(message) - top(at) : 0;
    hold(); // at once, so that what loads meanwhile does not move it
  })!;
  useImperativeHandle(ref, () => ({ show, focus: () => input.current?.focus() }), [show]);
  const first = messages[0]?.key;
  // Loads asked for, and loads settled. The second is state, so it is counted once the messages that came are drawn:
  // until then the app's handler is still the one that loads the same ones.
  const asks = useRef<{ made: number; done: number; above?: string }>({ made: 0, done: 0 });
  const [settled, setSettled] = useState(0);
  const earlier = useSteady(async () => {
    const at = list.current;
    if (!onEarlier || first === undefined || asks.current.made > asks.current.done || !at || at.scrollHeight - at.clientHeight + at.scrollTop >= at.clientHeight) return;
    asks.current.made++;
    asks.current.above = first;
    try {
      await onEarlier();
    } finally {
      setSettled((now) => now + 1);
    }
  })!;
  useLayoutEffect(() => void (asks.current.done = settled), [settled]);
  const onScroll = useSteady(() => {
    hold();
    void earlier();
  })!;
  const hasEarlier = !!onEarlier;
  useEffect(() => {
    // What came in may not fill a screen. After a load that brought nothing, the person asks again by scrolling.
    if (asks.current.above !== first) void earlier();
  }, [earlier, first, hasEarlier, settled]);

  const attach = (files: Iterable<File>) => setAttached([...latest.current, ...files]);
  const holdsOwn = Children.toArray(own).length > 0; // not null, false or an empty list
  const nothing = !text.trim() && attached.length === 0 && !holdsOwn;
  const send = async () => {
    if (nothing || sending) return;
    setSending(true);
    try {
      if ((await onSend(text, attached)) === false) return;
      setText("");
      // A file added while this was being sent was not in it, so it stays.
      setAttached(latest.current.filter((file) => !attached.includes(file)));
      // Someone reading further up sees what they just sent. An answer that arrives by itself moves nothing.
      show();
    } finally {
      setSending(false);
    }
  };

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
    <OpenLink.Provider value={openLink}>
      <div className={["qr-chat", className].filter(Boolean).join(" ")} style={maxWidth === undefined ? style : ({ "--qr-chat-width": `${maxWidth}px`, ...style } as CSSProperties)} {...drop}>
        <div
          className="qr-chat__list"
          // At the very top, or in a list shorter than its place, scrolling up moves nothing, so there is no scroll event.
          onWheel={earlier}
          onTouchMove={earlier}
          onKeyDown={earlier}
          role="log"
          aria-label={words.messages}
          aria-busy={onStop ? true : undefined}
        >
          {messages.length === 0 && !working && empty ? <div className="qr-chat__empty">{empty}</div> : <Messages box={box} messages={messages} working={working} agent={agent} onOpenFile={openFile} onScroll={onScroll} />}
        </div>
        <div className={over ? "qr-chat__input qr-chat__input--over" : "qr-chat__input"}>
          <Sender
            ref={input}
            value={text}
            onChange={setText}
            onSubmit={() => void send()}
            onPasteFile={attach}
            // In Safari the Enter that confirms a word in a Chinese or Japanese input method arrives after the word is
            // finished, with this code. It is not an Enter that sends.
            onKeyDown={(e) => {
              if (e.keyCode === 229) return false;
              // Over words that are half written, Esc seldom means the agent, and an answer stopped by mistake is lost.
              if (e.key === "Escape" && onStop && nothing) {
                e.preventDefault();
                onStop();
              }
            }}
            // A phone's keyboard has no Shift and Enter, so there Enter starts a new line, and the button sends.
            submitType={touch ? "shiftEnter" : "enter"}
            readOnly={sending}
            styles={INPUT}
            placeholder={placeholder ?? words.message}
            aria-label={placeholder ?? words.message}
            header={
              <>
                {attached.length > 0 && (
                  <ul className="qr-chat__files qr-chat__attached">
                    {attached.map((file) => (
                      <li key={fileKey(file)}>
                        <span className="qr-chat__file">
                          <FileWords name={file.name} bytes={file.size} mark={file.type.startsWith("image/") ? <Thumb file={file} /> : undefined} />
                          <Button
                            type="text"
                            icon={<CloseOutlined />}
                            aria-label={words.remove(file.name)}
                            disabled={sending}
                            onClick={() => {
                              setAttached(latest.current.filter((f) => f !== file));
                              attachButton.current?.focus(); // this button goes away, and the keyboard's place would go with it
                            }}
                          />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {holdsOwn && <div className="qr-chat__own">{own}</div>}
              </>
            }
            suffix={false}
            // Under the words, which have the whole width this way. A press here leaves the focus in the input, so a phone's
            // keyboard stays. Ant's own send button: its state is what lets Enter send.
            footer={(_, { components: { SendButton } }) => (
              <div className="qr-chat__row" onMouseDown={(e) => e.preventDefault()}>
                <Tooltip title={words.attach}>
                  <Button ref={attachButton} type="text" icon={<PaperClipOutlined />} aria-label={words.attach} disabled={sending} onClick={() => picker.current?.click()} />
                </Tooltip>
                {onStop && (
                  <Button
                    onClick={() => {
                      onStop();
                      input.current?.focus(); // this button goes away, and the keyboard's place would go with it
                    }}
                  >
                    {words.stop}
                  </Button>
                )}
                <Tooltip title={words.send}>
                  <SendButton shape="default" aria-label={words.send} loading={sending} disabled={nothing} />
                </Tooltip>
              </div>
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
});
