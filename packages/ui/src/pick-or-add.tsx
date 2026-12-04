"use client";

import { Select, type SelectProps } from "antd";
import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useQuarkMessages } from "./language.js";
import { useComponentStyles } from "./styles.js";

/** One entry of the list: its id and the words a person searches and sees, such as a lorry's plate. */
export type PickOrAddOption = { value: string; label: string };

/** The field's value: an entry of the list by its id, or a new one by the words the person typed. */
export type PickOrAddValue = { kind: "existing"; value: string } | { kind: "new"; text: string };

export type PickOrAddProps = Omit<
  SelectProps,
  "value" | "defaultValue" | "onChange" | "options" | "mode" | "labelInValue" | "showSearch" | "searchValue" | "onSearch" | "filterOption" | "children" | "classNames" | "fieldNames" | "labelRender" | "onSelect" | "optionRender"
> & {
  options: PickOrAddOption[];
  value?: PickOrAddValue | null;
  /** Called with an entry of the list, a new entry, or null when cleared. */
  onChange?: (value: PickOrAddValue | null) => void;
  /** Called with the trimmed text when the person chooses the add option, after onChange. */
  onCreate?: (text: string) => void;
  /** What one entry is, for the add option's words, such as "lorry": "Add lorry “XD1234K”". */
  noun?: string;
  /** The add option's words for the typed text. Default: the language's (messages.pickOrAdd.add). */
  addLabel?: (text: string) => string;
  /** The app's inputs for a new entry, shown directly under the field while the value is a new one. */
  newFields?: ReactNode | ((text: string) => ReactNode);
  /**
 * Enter chooses only what the person meant (default false: Ant's Select as in 0.1.26, where Enter chooses the
 * active option, the first match). With it on, Enter chooses an option the person moved to with the arrow keys,
 * if that option is still the active one: typing, a change to the list and a mouse hover all cancel the move, and
 * an arrow key that only opens the list is not a move.
 * Without such a move, and with words typed, Enter chooses the one entry whose label equals the words ignoring
 * case and every space ("xd 1234" is "XD1234"); when several do, the one equal to them ignoring only case and the
 * outer spaces, and if that is not exactly one, none. Otherwise Enter does nothing and the list stays as it was;
 * with no words typed, too. An entry equal to the words ignoring case and spaces is always listed, and shows no
 * add option beside it. A click chooses as usual. Keys pressed while an input method is composing are ignored.
 */
  enterRequiresExact?: boolean;
};

const ADD = "\u0000quark-pick-or-add:add";
const NEW = "\u0000quark-pick-or-add:new";

const norm = (s: string) => s.trim().toLocaleLowerCase();
/** The words with case and every space ignored, for enterRequiresExact: "xd 1234" is "XD1234". */
const squash = (s: string) => s.replace(/\s+/g, "").toLocaleLowerCase();

/**
 * enterRequiresExact's exact entry for the words: the one entry equal to them ignoring case and every space; when
 * several are, the one equal ignoring only case and the outer spaces; otherwise none. `candidates` is every entry
 * equal ignoring case and every space, which is listed and hides the add option even when it is ambiguous.
 */
function exactEntry(options: PickOrAddOption[], typed: string): { entry?: PickOrAddOption; candidates: PickOrAddOption[] } {
  if (!typed) return { candidates: [] };
  const candidates = options.filter((o) => squash(o.label) === squash(typed));
  if (candidates.length <= 1) return { entry: candidates[0], candidates };
  const strict = candidates.filter((o) => norm(o.label) === norm(typed));
  return { entry: strict.length === 1 ? strict[0] : undefined, candidates };
}

const composing = (e: KeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229;

/**
 * A searchable field over a list that also takes a new entry: typing words that match no entry shows a last
 * option, "Add lorry “XD1234K”", and choosing it keeps the field in place, shows the new words in it and
 * renders the app's `newFields` under it. Ant's Select with search: type, the arrow keys to move, Enter to
 * choose. Escape, Tab and a click away drop the typed words and choose nothing (Ant's Select would choose the
 * active option on Tab).
 */
export function PickOrAdd({ options, value, onChange, onCreate, noun, addLabel, newFields, enterRequiresExact = false, className, style, open: openProp, defaultOpen, onOpenChange, onDropdownVisibleChange, onActive, ...select }: PickOrAddProps) {
  useComponentStyles();
  const words = useQuarkMessages();
  const [search, setSearchState] = useState("");
  // enterRequiresExact holds the list's open state, to close it after choosing the exact entry itself. Without the
  // option the app's open props go to Select untouched.
  const [openState, setOpenState] = useState(defaultOpen ?? false);
  const notifyOpen = onOpenChange ?? onDropdownVisibleChange;
  const openProps = enterRequiresExact
    ? {
        open: openProp ?? openState,
        onOpenChange: (next: boolean) => {
          setOpenState(next);
          notifyOpen?.(next);
        },
      }
    : { open: openProp, defaultOpen, onOpenChange, onDropdownVisibleChange };
  // enterRequiresExact: an arrow key marks the next active option Select reports (onActive, a moment later) as the
  // person's move; movedTo keeps it with its place in the list. Any other change of the active option (the words or
  // the list's length changing, a hover) reports with no mark and cancels the move; a list changed in place leaves
  // another option at that place, which Enter checks.
  const pending = useRef(false);
  const movedTo = useRef<{ value: string; index: number } | null>(null);
  const setSearch = (next: string) => {
    movedTo.current = null;
    setSearchState(next);
  };
  const typed = search.trim();
  const { entry: exactOption, candidates } = enterRequiresExact ? exactEntry(options, typed) : { entry: undefined, candidates: [] };
  const matches = useMemo(() => {
    const q = norm(search);
    // With enterRequiresExact an entry equal to the words ignoring spaces is listed too, so what Enter would
    // choose is in sight.
    return q ? options.filter((o) => norm(o.label).includes(q) || candidates.includes(o)) : options;
  }, [options, search, candidates.map((o) => o.value).join("\u0000")]);
  // Words equal to an entry, or to the new entry already chosen, are not added again.
  const exact = typed !== "" && (options.some((o) => norm(o.label) === norm(typed)) || (value?.kind === "new" && norm(value.text) === norm(typed)));
  const shown: { value: string; label: ReactNode; className?: string }[] = [...matches];
  if (typed && !exact && candidates.length === 0) shown.push({ value: ADD, label: addLabel ? addLabel(typed) : words.pickOrAdd.add(typed, noun), className: "qr-pick-or-add__add" });

  const isNew = value?.kind === "new";
  const selected = !value
    ? undefined
    : value.kind === "new"
      ? {
          value: NEW,
          label: (
            <span className="qr-pick-or-add__value">
              <span className="qr-pick-or-add__text">{value.text}</span>
              <span className="qr-pick-or-add__badge">{words.pickOrAdd.isNew}</span>
            </span>
          ),
        }
      : { value: value.value, label: options.find((o) => o.value === value.value)?.label ?? value.value };

  const fields = isNew && newFields ? (typeof newFields === "function" ? newFields(value.text) : newFields) : null;

  return (
    <div
      className={["qr-pick-or-add", className].filter(Boolean).join(" ")}
      style={style}
      onKeyDownCapture={(e) => {
        const target = e.target as HTMLElement;
        if (!target.closest(".ant-select") || target.closest(".qr-pick-or-add__fields")) return;
        if (composing(e)) return;
        // Tab leaves the field without choosing: stop Select's handler, which would choose the active option,
        // and let the browser move focus on. Not for Tab inside the app's newFields.
        if (e.key === "Tab") {
          e.stopPropagation();
          setSearch("");
          return;
        }
        if (!enterRequiresExact) return;
        // Select moves its active option on the arrow keys, and on Ctrl+N and Ctrl+P on a Mac. A key that only
        // opens the list is not a move: the first option it shows active was not chosen.
        if (e.key === "ArrowDown" || e.key === "ArrowUp" || (e.ctrlKey && (e.key === "n" || e.key === "p"))) {
          pending.current = openProps.open === true;
          return;
        }
        if (e.key !== "Enter") return;
        const move = movedTo.current;
        // Select chooses its active option: let it only when that is the option the person moved to.
        if (move && shown[move.index]?.value === move.value) return;
        e.stopPropagation();
        e.preventDefault();
        if (!exactOption) return;
        setSearch("");
        openProps.onOpenChange?.(false);
        onChange?.({ kind: "existing", value: exactOption.value });
      }}
    >
      <Select
        {...select}
        classNames={{ popup: { root: "qr-pick-or-add__popup" } }}
        style={{ width: "100%" }}
        labelInValue
        {...openProps}
        onActive={(reported) => {
          // Select reports the active option's value after the key or hover that moved it, once per change.
          if (enterRequiresExact) {
            const active = (reported as unknown as string | null | undefined) ?? null;
            movedTo.current = pending.current && active !== null ? { value: active, index: shown.findIndex((o) => o.value === active) } : null;
            pending.current = false;
          }
          onActive?.(reported);
        }}
        value={selected}
        options={shown}
        showSearch={{ searchValue: search, onSearch: setSearch, filterOption: false, autoClearSearchValue: true }}
        onChange={(next: { value: string } | undefined) => {
          setSearch("");
          if (!next) return onChange?.(null);
          if (next.value === ADD) {
            onChange?.({ kind: "new", text: typed });
            onCreate?.(typed);
            return;
          }
          onChange?.({ kind: "existing", value: next.value });
        }}
      />
      {fields ? <div className="qr-pick-or-add__fields">{fields}</div> : null}
    </div>
  );
}
