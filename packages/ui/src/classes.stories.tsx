// The stylesheet-only class layer (@pcl/quark-ui/quark.css), one story per component, in plain HTML with no
// React component in it. Each story's source is the markup a stylesheet-only app writes. The token toolbar
// themes these exactly as it themes the React stories, through the same --q- variables.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { markup } from "./class-markup.js";
import "./quark.css";
// The lightbox script a stylesheet-only page adds for q-image; it listens on the document, so the stories below use it.
import "./quark-image.js";

const meta: Meta = {
  title: "Components/Classes (HTML)",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "quark.css: Quark's look as `q-` classes for an app that cannot run React. Load a generated theme (`neutral.css` or the product's own) and then `quark.css`; write the markup shown under each story.",
      },
    },
  },
};
export default meta;

function html(...snippets: string[]): StoryObj {
  const code = snippets.join("\n");
  return {
    render: () => <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-start", maxWidth: 480 }} dangerouslySetInnerHTML={{ __html: code }} />,
    parameters: { docs: { source: { code, language: "html" } } },
  };
}

function column(...snippets: string[]): StoryObj {
  const code = snippets.join("\n");
  return {
    render: () => <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 480 }} dangerouslySetInnerHTML={{ __html: code }} />,
    parameters: { docs: { source: { code, language: "html" } } },
  };
}

/** `q-button`, the outlined secondary action, and its modifiers `--primary`, `--danger`, `--quiet` and `--xl` (one main action, full width at the tap target's height). Works on `<button>` and on `<a>`; `disabled` or `aria-disabled="true"` disables it. */
export const Button = html(markup.buttonDefault, markup.buttonPrimary, markup.buttonDanger, markup.buttonQuiet, markup.buttonDisabled, markup.buttonDisabledDefault, markup.buttonDisabledDanger, markup.buttonDisabledQuiet, markup.buttonXl);

/** An action in flight, then done: busy with a spinner and a verb, then done. The app's script ignores Enter and Space while `aria-busy` or `aria-disabled` is set. */
export const ActionInFlight = html(markup.buttonBusy, markup.buttonBusyWaiting, markup.buttonDone);

/** `q-card`: a surface with Ant's card padding, border and radius. */
export const Card = column(markup.card);

/** `q-pill`, a status in a word: neutral by default, or `--danger`, `--warning`, `--success`. */
export const StatusPill = html(markup.pillNeutral, markup.pillDanger, markup.pillWarning, markup.pillSuccess);

/** `q-field` holds `q-field__label`, a `q-input` (an `<input>` or `<textarea>`) and `q-field__help` or `q-field__error`. Mark an invalid field with `q-field--error` on the field or `aria-invalid="true"` on the input, and point `aria-describedby` at the help or error text. At phone width the text is at least 16px. */
export const Field = column(markup.fieldInput, markup.fieldError, markup.fieldDisabled);

/** `q-field` in a form: three fields, the middle one with a help line, at one rhythm (form-rhythm checks this story). */
export const FieldsInAForm = column(markup.fieldsInAForm);

/** `q-list` is a `<ul>` of `<li>`, each holding one `q-list__row` link: the whole row opens the record. `q-list__meta` is secondary text in the row. */
export const ListOfLinkedRows = column(markup.list);

/** `q-kv` is a `<dl>` of `<dt>` and `<dd>` pairs, with no wrapper around a pair. */
export const KeyValueList = column(markup.kv);

/** `q-code` is a `<pre>` (with `<code>` inside) that wraps long lines and scrolls after twenty. Its text must be escaped before it reaches the page; give it `tabindex="0"` so the keyboard can scroll it. */
export const CodeBlock = column(
  markup.code,
  `<pre class="q-code" tabindex="0"><code>${"curl -X POST https://example.invalid/api/v1/very/long/path/that/keeps/going?with=a&amp;query=string&amp;and=more ".repeat(3)}\n${Array.from({ length: 24 }, (_, i) => `line ${i + 1}`).join("\n")}</code></pre>`,
);

/** `q-banner`, a message across the content: neutral by default, or `--danger`, `--warning`, `--success`. Use `role="alert"` for a failure the user must see now and `role="status"` otherwise. */
export const Banner = column(markup.bannerNeutral, markup.bannerDanger, markup.bannerWarning, markup.bannerSuccess);

/** `q-segmented` is a radio group: each `q-segmented__item` is a `<label>` holding an `<input type="radio">` and a `<span>` with the words. It works without script and submits with a form. */
export const SegmentedControl = html(markup.segmented);

/** `q-button--link`: a link-style action, words alone in the primary, always underlined. Add `q-button--inline` beside a label or in a line of text, to drop the side padding. `q-button--icon` is an icon-only button, square at the control height; its words go in `aria-label`. */
export const LinkAndIconButtons = html(markup.linkAction, markup.linkInline, markup.linkDisabled, markup.buttonIcon);

/** `q-compact` joins a `q-input` and the `q-button` attached to it into one control; at phone width both parts are 16px. */
export const FieldWithAButton = column(markup.compact);

/** `q-status`: the status of one item, a dot and a word, as Ant's Badge draws it. The dot is a `q-status__dot`, neutral by default or `--progress`, `--success`, `--warning`, `--danger`. */
export const StatusWithDot = html(markup.statusDot, markup.statusDotTones);

/** `q-page-header`: `q-page-header__heading` holds the `<h1 class="q-page-header__title">` and its status; `q-page-header__actions` holds the page's own actions, which under 600px become a bar fixed at the bottom of the screen, its buttons sharing the width. */
export const PageHeader = column(markup.pageHeader);

/** `q-page-header__trail`, on a page three or more levels deep, in place of Back: a `<nav aria-label="Breadcrumb">` first in the header holding an `<ol class="q-page-header__trail-list">` of the levels above the page, each a `q-page-header__trail-step` with a `q-page-header__trail-link` in the link colour. Each step after the first starts with a muted `q-page-header__trail-separator` ("/", `aria-hidden`). The page itself is the title, not a step. Every link holds a `q-page-header__trail-chevron` (inline SVG, `aria-hidden`) and its words in `q-page-header__trail-label`: under 600px only the last step shows, its chevron before it, on one line cut with "…". */
export const PageHeaderTrail = column(markup.pageHeaderTrail);

/** `q-page`: the page stack. The page header and the page's sections sit one under another with the gap `--q-space-4` between them. No Quark class sets an outside margin, so the space under the page header comes from this gap, never from the header. */
export const PageStack = column(markup.page);

/** `q-status-header`: the screen's one main state, one full-width block in a deep colour with white text: `--progress`, `--success`, `--warning`, `--danger`, or neutral (the dark live-job band) by default. The word and an icon from the set (inline SVG) sit in `q-status-header__title`. */
export const StatusHeader = column(markup.statusHeader);

/** Clickable rows: each `<li class="q-list__item q-clickable">` holds a `q-row-link`, the record's real link, whose clickable area covers the row. The row's own controls take `q-row-control`, which keeps them working on their own; `q-row-chevron` shows under 600px. The row gets no click handler. In a `<table>`, put `q-clickable` on the `<tr>` and the `q-row-link` in its first cell. */
export const ClickableRows = column(markup.rows);

/** `q-summary`: the totals above a table (this period, the previous period, the change with its tone and arrow, the count) and the flags as `q-flag` toggle buttons (`aria-pressed`; disabled at 0). The app's script toggles a flag and filters its own records. */
export const SummaryRow = column(markup.summaryRow);

/** `q-table-bar`, under the page's own `q-page-header` in the page stack (`q-page`): one `q-table-bar__line` (a `q-table-bar__search` field, the filters as `q-chip`s, "Filter", Clear) and the `q-table-bar__count` line directly above the table. A chip's `q-chip__value` button opens the filter, its words in `q-chip__text`, cut with "…" when too long; a set chip adds `q-chip--set` and a `q-chip__remove` button. The popovers that set a filter are the app's own. */
export const TableBar = column(markup.tableBar);

/** `q-table-bar` on a phone: `q-table-bar__line--phone` keeps search and a "Filters (n)" button on one line that opens the app's own panel, then the set filters as chips in a `q-chips` row that scrolls sideways. Set `data-more` on the row while more chips are past its right edge (a scroll listener in the app's script), and it fades there. Each chip is capped with "…"; the app shows its full value on a tap, for example with a `popover` element the chip's button opens. */
export const TableBarPhone = column(markup.tableBarPhone);

/** `q-phone-list`: a table on a phone, one line per record. Each `<li>` holds one `q-phone-row` link to the record: the `q-phone-row__primary` field (the name, cut with "…"), the `q-phone-row__status` (a `q-status`, dot and word) and the `q-phone-row__chevron`. To switch at 600px without script, put the `<table>` and this list together in a `<div class="q-record-table">`: under 600px the table hides and the list shows. */
export const PhoneList = column(markup.phoneList);

/** `q-checks`: the device conditions an app needs, one line each. A healthy row is a `<div class="q-check">`; a row that needs action is a `<button class="q-check">` whose `aria-label` holds the label, the status and the reason, with a `q-check__chevron` and a muted `q-check__reason` saying what is wrong and what to do. While its fix runs, set `aria-disabled="true"` and `aria-busy="true"` (not `disabled`, so the row keeps keyboard focus), ignore its clicks, show "Checking", and drop the chevron and the reason from its `aria-label`. When a fixed row becomes a `<div>`, move focus to the next row that needs action, or to the list (`tabindex="-1"`). The label wraps rather than being cut. Put the list in a `q-card q-card--flush`, whose rows reach its edges; the list has no outer margin. */
export const SetupChecks = column(`<section class="q-card q-card--flush">${markup.setupChecks}</section>`);
/** `q-sidebar`: the app frame, always open. `q-sidebar__brand` holds the product's name as text; each `q-sidebar__group` has an optional `q-sidebar__heading` and a `q-sidebar__list` of links, each a `q-sidebar__item` with a `q-sidebar__icon` (inline SVG from the set) and a `q-sidebar__label`. The current page has `aria-current="page"`. A group's row carries `aria-expanded` and a `q-sidebar__chevron`; the server writes its `q-sidebar__children` (links of class `q-sidebar__child`) only while one of them is the current page. `q-sidebar__footer` holds Settings and Log out. */
export const Sidebar = html(markup.sidebar);

/** `q-image`: a link to the full picture holding the `<img>` with its `alt`, on a white plate so a transparent PNG or a screenshot reads on any background (`q-image--bare` takes the plate away; `q-image--fill`, for a screenshot, enlarges it in the lightbox to fill the window, up to twice its own pixel size). With `quark-image.js` on the page (`<script src="quark-image.js" defer></script>`, copied from the same version as quark.css), a click opens the picture in a lightbox over the whole window (`q-lightbox`, a `<dialog>`); Escape, the close button or a click on the backdrop closes it. Without the script the link opens the picture in the same tab. */
export const Image = html(markup.image, markup.imageBare, markup.imageFill);

/** `q-image-group`: its `q-image` links open as one set in the lightbox; the arrow keys and the side buttons move between them, with "2 / 3" under the picture. */
export const ImageGroup = html(markup.imageGroup);
