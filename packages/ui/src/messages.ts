// Every word Quark's own components show, in one object per language. It imports no React and no Ant
// Design, so the phone helper and quark-web's history helpers can use it on a server.
//
// A product passes a language to ThemeProvider (`language={zh}`, from "@pcl/quark-ui/zh"), and may override
// any message with `messages`. A component's own prop (such as PageHeader's back.label) still wins over both.
// The words of the app's own data (labels, statuses, kinds) are the app's, and never pass through here.

/** The keys of the built-in date presets (TableBar's DATE_PRESETS and FORWARD_DATE_PRESETS). */
export type DatePresetKey = "today" | "yesterday" | "last-7-days" | "this-month" | "last-month" | "tomorrow" | "next-7-days";

export type QuarkMessages = {
  /** The language for Intl formatting and names (dates, country names), as a BCP 47 tag such as "en" or "zh-CN". */
  intl: string;
  /** The zone every time is shown in, as an IANA name such as "Asia/Singapore". Without it, the device's own. */
  timeZone?: string;
  /** What an empty Select, Cascader, TreeSelect or Mentions list shows. */
  emptyOptions: string;
  /** BrandMark's logo text when the tokens give the logo no alt and the product no name. */
  logo: string;
  /** PageHeader's Back control. */
  back: string;
  /** PageHeader's ⋯ menu. */
  moreActions: string;
  /** CodeInput's accessible name. */
  codeInput: string;
  /** Sidebar's accessible name. */
  sidebar: string;
  /** Sidebar's last tab on a phone, and the title of the sheet it opens with the rest of the items. */
  more: string;
  /** PageHeader's trail: the accessible name of its nav. */
  breadcrumb: string;
  /** useDoneButton's word when the app passes none: an action finished, the button still in its place. */
  done: string;
  settings: {
    title: string;
    account: string;
    device: string;
    app: string;
    version: string;
    logOut: string;
    update: string;
    /** The label of the row that shows a newer version when one exists, such as "Available". */
    available: string;
  };
  setupChecks: {
    ready: string;
    notReady: string;
    checking: string;
    unknown: string;
    /** A row's accessible name: its label and status, then the reason when there is one. */
    aria: (label: string, status: string, reason?: string) => string;
  };
  tableBar: {
    search: string;
    filter: string;
    filters: string;
    /** The phone's Filters button with set filters, such as "Filters (2)". */
    filtersCount: (count: number) => string;
    /** A toggle filter with its count, such as "Waiting on you (20)". */
    toggle: (label: string, count: number) => string;
    clear: string;
    apply: string;
    custom: string;
    from: string;
    to: string;
    /** A custom range with a start only, such as "From 2026-10-01". */
    fromDate: (date: string) => string;
    /** A custom range with an end only, such as "Until 2026-10-31". */
    untilDate: (date: string) => string;
    /** A set chip's words: the filter's name and its value, such as "Customer: Harbourline". */
    chip: (filter: string, value: string) => string;
    /** A set chip's remove button, such as "Remove Customer". */
    remove: (filter: string) => string;
    presets: Record<DatePresetKey, string>;
  };
  managedList: {
    list: string;
    /** The create button and dialog title, from the kind's itemName, such as "New place". */
    newItem: (itemName: string) => string;
    showRetired: (count: number) => string;
    /** The empty list, from the kind's label, such as "No places yet". */
    empty: (kindLabel: string) => string;
    retired: string;
    actionsFor: (label: string) => string;
    history: string;
    restore: string;
    rename: string;
    retire: string;
    undo: string;
    add: string;
    save: string;
    name: string;
    enterName: string;
    loading: string;
    restoredDone: (label: string) => string;
    retiredDone: (label: string) => string;
    addedDone: (label: string) => string;
    renamedDone: (label: string) => string;
    renameTitle: (label: string) => string;
    historyTitle: (label: string) => string;
    /** One change in the history drawer, such as "Retired". Who made it and when show as their own values beside it. */
    created: string;
    retiredChange: string;
    restoredChange: string;
    renamedChange: (from: string, to: string) => string;
  };
  phone: {
    country: string;
    /** The number's noun: "mobile number" when an SMS goes to it, otherwise "phone number". */
    mobileNumber: string;
    phoneNumber: string;
    enter: (noun: string) => string;
    onlyDigits: string;
    noSuchCountryCode: string;
    notANumber: string;
    tooShort: (where: string) => string;
    tooLong: (where: string) => string;
    wrongLength: (where: string) => string;
    /** Where a number belongs when its country is not known, such as "country code +65". */
    countryCode: (code: string) => string;
    singaporeDigits: string;
    checkDigits: (country: string) => string;
  };
  login: {
    codeSent: (digits: number, phone: string) => string;
    code: string;
    logIn: string;
    differentNumber: string;
    newCodeIn: (seconds: number) => string;
    sendNewCode: string;
  };
  roleGate: string;
  summaryRow: {
    /** The row's accessible name. */
    summary: string;
    /** The first figure's label when the app passes none: this period's total. */
    current: string;
    /** The second figure's label when the app passes none: the previous period's total. */
    previous: string;
    change: string;
    /** The change's percentage, after its amount, in brackets: "(+11.2%)". Absent when the previous total is 0. */
    percent: (percent: string) => string;
    /** The arrow's name for a screen reader, from its direction and whether that is good: "Up, unfavourable". */
    arrow: (up: boolean, favourable: boolean) => string;
    /** A figure that cannot be shown, such as a total that is not a number. */
    missing: string;
    noChange: string;
    count: string;
    /** The record count with the app's noun, such as "41 services". */
    records: (count: string, noun: string) => string;
    /** The flag chips' accessible group name. */
    flags: string;
  };
  repeatableRows: {
    /** The visible action under the last row that adds one empty row. */
    addAnother: string;
    /** A row's remove button's tooltip. */
    remove: string;
    /** A row's remove button's accessible name, from the row's noun and its position: "Remove recipient 2". */
    removeRow: (itemName: string, position: number) => string;
    /** The Undo offer after a remove, from the removed row's words: "Removed “ops@example.com”". */
    removed: (label: string) => string;
    undo: string;
    /** The Undo button's accessible name in the message after a remove: "Undo removing “ops@example.com”". */
    undoRemoving: (label: string) => string;
    /** Why an Undo did not happen: the list already holds the most rows and none is empty. */
    full: (max: number) => string;
  };
  pickOrAdd: {
    /** PickOrAdd's last option for words that match no entry, from the typed text and the entry's noun: "Add lorry “XD1234K”". */
    add: (text: string, noun?: string) => string;
    /** The mark beside a new entry's words in the field. */
    isNew: string;
  };
  /** Chat, from "@pcl/quark-ui/chat". */
  chat: {
    /** The accessible name of the list of messages. */
    messages: string;
    /** The agent's name on the row that says it is working, when the app passes none. */
    agent: string;
    /** What the row says while the agent has a message and has not answered. */
    working: string;
    /** The input's accessible name, and its placeholder when the app passes none. */
    message: string;
    /** The button that picks files. */
    attach: string;
    send: string;
    /** The button that stops the agent. */
    stop: string;
    /** What a screen reader says for a caption that opens the picture's original. It holds the caption's words. */
    original: (caption: string) => string;
    /** In the place of a picture that could not be loaded. */
    failed: string;
    /** An attached file's remove button, such as "Remove list.pdf". */
    remove: (name: string) => string;
  };
  history: {
    title: string;
    recordTitle: string;
    columns: { when: string; who: string; grant: string; kind: string; record: string; change: string; reason: string; before: string; after: string };
    kindFilter: string;
    everything: string;
    /** The Who filter's label, and its first option, every person. */
    actorFilter: string;
    everyone: string;
    /** The heading over an opened entry's changed fields. */
    changes: string;
    overrideFilter: string;
    allChanges: string;
    overridesOnly: string;
    searchPlaceholder: string;
    searchLabel: string;
    empty: string;
    override: string;
    /** dayjs format for a change's time. */
    dateFormat: string;
    grant: (grant: string) => string;
    reason: (reason: string) => string;
    /**
 * historySentence: who did it, the action's word, each field's change (set or changed, below) and the reason, as
 * "Sam changed: Site from North yard to North depot, Name Sam Lee: wrong site".
 */
    sentence: (who: string, verb: string, changes: string[], reason: string | null) => string;
    /** A value that is not there, in a sentence. */
    none: string;
    /** A field set where it had no value, in historySentence: "Site North yard". */
    set: (label: string, value: string) => string;
    /** A field changed, in historySentence: "Site from North yard to North depot". */
    changed: (label: string, from: string, to: string) => string;
    /** The mark after an override's sentence, " (override)". */
    overrideSentence: string;
  };
};

type Override<T> = { [K in keyof T]?: T[K] extends string | ((...args: never[]) => unknown) ? T[K] : Override<T[K]> };

/** Any part of QuarkMessages: what a product overrides. Groups are merged key by key, at every depth. */
export type QuarkMessagesOverride = Override<QuarkMessages>;

export const enMessages: QuarkMessages = {
  intl: "en",
  emptyOptions: "No options",
  logo: "Logo",
  back: "Back",
  moreActions: "More actions",
  codeInput: "One-time code",
  sidebar: "Main",
  more: "More",
  breadcrumb: "Breadcrumb",
  done: "Done",
  settings: {
    title: "Settings",
    account: "Account",
    device: "Device",
    app: "App",
    version: "Version",
    logOut: "Log out",
    update: "Update",
    available: "Available",
  },
  setupChecks: {
    ready: "Ready",
    notReady: "Not ready",
    checking: "Checking",
    unknown: "Unknown",
    aria: (label, status, reason) => [`${label}: ${status}.`, reason].filter(Boolean).join(" "),
  },
  tableBar: {
    search: "Search",
    filter: "Filter",
    filters: "Filters",
    filtersCount: (count) => `Filters (${count})`,
    toggle: (label, count) => `${label} (${count})`,
    clear: "Clear",
    apply: "Apply",
    custom: "Custom",
    from: "From",
    to: "To",
    fromDate: (date) => `From ${date}`,
    untilDate: (date) => `Until ${date}`,
    chip: (filter, value) => `${filter}: ${value}`,
    remove: (filter) => `Remove ${filter}`,
    presets: {
      today: "Today",
      yesterday: "Yesterday",
      "last-7-days": "Last 7 days",
      "this-month": "This month",
      "last-month": "Last month",
      tomorrow: "Tomorrow",
      "next-7-days": "Next 7 days",
    },
  },
  managedList: {
    list: "List",
    newItem: (itemName) => `New ${itemName}`,
    showRetired: (count) => `Show retired (${count})`,
    empty: (kindLabel) => `No ${kindLabel.toLowerCase()} yet`,
    retired: "Retired",
    actionsFor: (label) => `Actions for ${label}`,
    history: "History",
    restore: "Restore",
    rename: "Rename",
    retire: "Retire",
    undo: "Undo",
    add: "Add",
    save: "Save",
    name: "Name",
    enterName: "Enter a name",
    loading: "Loading",
    restoredDone: (label) => `Restored ${label}`,
    retiredDone: (label) => `Retired ${label}`,
    addedDone: (label) => `Added ${label}`,
    renamedDone: (label) => `Renamed to ${label}`,
    renameTitle: (label) => `Rename ${label}`,
    historyTitle: (label) => `History · ${label}`,
    created: "Created",
    retiredChange: "Retired",
    restoredChange: "Restored",
    renamedChange: (from, to) => `Renamed from ${from} to ${to}`,
  },
  phone: {
    country: "Country",
    mobileNumber: "mobile number",
    phoneNumber: "phone number",
    enter: (noun) => `Enter a ${noun}.`,
    onlyDigits: "A phone number has only digits.",
    noSuchCountryCode: "No country has this country code. Check the digits after the +.",
    notANumber: "This is not a phone number. Enter it as digits, with a country code if needed.",
    tooShort: (where) => `This number is too short for ${where}.`,
    tooLong: (where) => `This number is too long for ${where}.`,
    wrongLength: (where) => `This number has the wrong number of digits for ${where}.`,
    countryCode: (code) => `country code +${code}`,
    singaporeDigits: " A Singapore number has 8 digits.",
    checkDigits: (country) => ` Check the number of digits for ${country}.`,
  },
  login: {
    codeSent: (digits, phone) => `If ${phone} has an account, a ${digits}-digit code is on its way. Enter it below.`,
    code: "Code",
    logIn: "Log in",
    differentNumber: "Use a different number",
    newCodeIn: (seconds) => `New code in ${seconds} s`,
    sendNewCode: "Send a new code",
  },
  repeatableRows: {
    addAnother: "Add another",
    remove: "Remove",
    removeRow: (itemName, position) => `Remove ${itemName} ${position}`,
    removed: (label) => `Removed “${label}”`,
    undo: "Undo",
    undoRemoving: (label) => `Undo removing “${label}”`,
    full: (max) => `The list holds at most ${max}. Remove a row first.`,
  },
  pickOrAdd: {
    add: (text, noun) => (noun ? `Add ${noun} “${text}”` : `Add “${text}”`),
    isNew: "New",
  },
  summaryRow: {
    summary: "Summary",
    current: "This period",
    previous: "Previous period",
    change: "Change",
    percent: (percent) => `(${percent})`,
    arrow: (up, favourable) => `${up ? "Up" : "Down"}, ${favourable ? "favourable" : "unfavourable"}`,
    missing: "—",
    noChange: "No change",
    count: "Count",
    records: (count, noun) => `${count} ${noun}`,
    flags: "Flags",
  },
  roleGate: "This action needs a role that may change records. You can still read what is here.",
  chat: {
    messages: "Messages",
    agent: "Agent",
    working: "Working…",
    message: "Message",
    attach: "Attach files",
    send: "Send",
    stop: "Stop",
    original: (caption) => `Open the original: ${caption}`,
    failed: "This picture could not be loaded",
    remove: (name) => `Remove ${name}`,
  },
  history: {
    title: "Change history",
    recordTitle: "History",
    columns: { when: "When", who: "Who", grant: "Grant", kind: "Type", record: "Record", change: "Change", reason: "Reason", before: "Before", after: "After" },
    kindFilter: "Kind of record",
    everything: "Everything",
    actorFilter: "Person filter",
    everyone: "Everyone",
    changes: "Changes",
    overrideFilter: "Override filter",
    allChanges: "All changes",
    overridesOnly: "Overrides only",
    searchPlaceholder: "Search by record or person",
    searchLabel: "Search the change history",
    empty: "No changes recorded yet.",
    override: "Override",
    dateFormat: "D MMM YYYY HH:mm",
    grant: (grant) => `Grant ${grant}`,
    reason: (reason) => `Reason: ${reason}`,
    sentence: (who, verb, changes, reason) => `${who} ${verb}${changes.length ? `: ${changes.join(", ")}` : ""}${reason ? `: ${reason}` : ""}`,
    none: "none",
    set: (label, value) => `${label} ${value}`,
    changed: (label, from, to) => `${label} from ${from} to ${to}`,
    overrideSentence: " (override)",
  },
};

const isGroup = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

function merge(base: Record<string, unknown>, override: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue;
    const own = base[key];
    out[key] = isGroup(own) && isGroup(value) ? merge(own, value) : value;
  }
  return out;
}

/** Messages with a product's overrides merged over them, key by key at every depth. */
export function mergeMessages(base: QuarkMessages, override?: QuarkMessagesOverride): QuarkMessages {
  return override ? (merge(base as unknown as Record<string, unknown>, override as Record<string, unknown>) as unknown as QuarkMessages) : base;
}
