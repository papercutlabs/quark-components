// Rule ids identify configuration entries and written exceptions. Measurements use the same ids.
// This table owns each default severity; application configuration cannot change it.
// The source field identifies the public rule contract.
//
// Levels: "block" (a finding no exception covers fails the run) and "warn" (reported, never fails). A warn rule with
// blockMatch fails the run on an uncovered finding that contains that text, and warns on the rest. A rule with
// acrossRun is judged over every screen of the run (report.mjs), so a shard leaves it to the merge.

export const RULES = [
  { id: "field-16px", title: "Fields are 16px text on phones", source: "quark-check:field-16px", phoneOnly: true, level: "block" },
  { id: "page-width", title: "The page fits its width; nothing runs past the right edge", source: "quark-check:page-width", level: "block" },
  { id: "target-size", title: "Every target is at least 24 by 24 px, measured on the control's outer box", source: "quark-check:target-size", level: "block" },
  { id: "link-style", title: "A link is the link colour and underlined without hovering", source: "quark-check:link-style", level: "block" },
  { id: "helper-slot-action", title: "No action sits in a field's helper or error slot", source: "quark-check:helper-slot-action", level: "block" },
  { id: "field-prose", title: "A form field carries no sentence of prose under it; knowledge a user needs once goes in a tooltip on the label", source: "quark-check:field-prose", level: "block" },
  { id: "row-open-button", title: "No View, Open or Details button (or eye) on a row; a clickable row (pointer or click handler) has a real link in its first cell", source: "quark-check:row-open-button", level: "block" },
  { id: "one-line-rows", title: "Every table row is one line", source: "quark-check:one-line-rows", level: "warn" },
  { id: "numbers-right", title: "A cell holding a number is right-aligned", source: "quark-check:numbers-right", level: "block" },
  { id: "symbol-icons", title: "No symbol characters or emoji standing in for icons", source: "quark-check:symbol-icons", level: "block" },
  { id: "spacing-scale", title: "Gaps between siblings are on the spacing scale, and page sections never touch (no 0px gap under the page header)", source: "quark-check:spacing-scale", level: "block" },
  { id: "form-rhythm", title: "In one form column, the space from each field's last drawn line (its control, or its help, error or extra line) to the next field's label is the same: the gaps spread by at most 1px", source: "quark-check:form-rhythm", level: "block" },
  { id: "content-inset", title: "Content never touches the edge of a bordered, shadowed or filled container: it sits at least --q-space-2 (8px) inside; full-bleed bands and marked children may touch", source: "quark-check:content-inset", level: "block" },
  { id: "text-fit", title: "Every line of text is drawn whole: none cut off without an ellipsis, a choice's label (a segmented item, a tab, a radio button) never cut at all, none running out of its box where that damages what is drawn, no lines overlapping (in any language, Chinese and mixed lines included)", source: "quark-check:text-fit", level: "block" },
  { id: "covered", title: "No fixed or sticky element is drawn over content or within --q-space-2 (8px) of it on the side they face, at every scroll position; a see-through one is never drawn over text", source: "quark-check:covered", level: "block" },
  { id: "compound-parity", title: "The parts of a compound control, and buttons side by side in one group, share one size", source: "quark-check:compound-parity", level: "block" },
  { id: "cell-overlap", title: "Nothing drawn in a table cell reaches into the cell beside it: every text and control in a cell, as far as it is drawn, lies inside the cell", source: "quark-check:cell-overlap", level: "block" },
  { id: "focus-kept", title: "After a key press that follows a link, keyboard focus is on a visible element, not lost to the page body (a full page load starts focus at the top and is exempt)", source: "quark-check:focus-kept", level: "block" },
  { id: "focus-ring", title: "Every element a keyboard reaches shows a focus ring: an outline or box shadow that appears on it, or on a wrapper up to four levels up, when it takes focus", source: "quark-check:focus-ring", level: "warn" },
  { id: "inner-scroll", title: "A box that scrolls sideways inside itself is reported with the pixels it hides", source: "quark-check:inner-scroll", level: "warn" },
  { id: "axe", title: "axe-core finds no accessibility violation on the screen", source: "quark-check:axe", level: "warn" },
  // recorded design faults, reported for review. Every one warns; builder-words fails the run only on a word
  // from the app's own builderWords list (blockMatch), never on Quark's default list.
  { id: "builder-words", title: "Headings, labels, buttons, links, menu items, tabs, badges and the page title use no builders' word (Quark's default list warns; the app's own builderWords list blocks)", source: "quark-check:builder-words", level: "warn", blockMatch: "on this app's builderWords list" },
  { id: "blank-area", title: "No column of a row ends far above the tallest one, and at 1024px and wider the content uses the room beside the sidebar", source: "quark-check:blank-area", level: "warn" },
  { id: "theme-colours", title: "Every text colour and background colour is one of the theme's colours", source: "quark-check:theme-colours", level: "warn" },
  { id: "sibling-edges", title: "Bounded sibling boxes share their edges: one height side by side, one left and right edge stacked", source: "quark-check:sibling-edges", level: "warn" },
  { id: "title-size", title: "No text in the content is larger than body text, except the page header's title and an overlay's title", source: "quark-check:title-size", level: "warn" },
  { id: "one-period", title: "Across the run, the reporting period is set once, in the app frame, not by a date range on each screen", source: "quark-check:one-period", level: "warn", acrossRun: true },
  { id: "theme-fonts", title: "Every text is set in one of the theme's font families", source: "quark-check:theme-fonts", level: "warn" },
  { id: "dead-click", title: "Every scripted click changes something: the page, the address, a request, focus, the selection, a download or the clipboard", source: "quark-check:dead-click", level: "warn" },
  { id: "pointer-no-action", title: "Nothing shows the pointer without a link, a control or a click handler", source: "quark-check:pointer-no-action", level: "warn" },
  { id: "conclusion-words", title: "Drawn text states facts, not the app's guess (possible, likely, at risk, suspicious, unusual)", source: "quark-check:conclusion-words", level: "warn" },
  { id: "known-controls", title: "Across the run, every control that is not an Ant or Quark component appears on more than one screen", source: "quark-check:known-controls", level: "warn", acrossRun: true },
  { id: "sub-line", title: "No smaller, lighter line of explanation sits directly under a title", source: "quark-check:sub-line", level: "warn" },
  { id: "no-pills", title: "No filled, fully rounded label (a pill); Quark's bordered chips are filter controls, not pills", source: "quark-check:no-pills", level: "warn" },
  { id: "left-stripe", title: "No box carries a coloured stripe down its left edge (a focus ring, selection or control state is not one)", source: "quark-check:left-stripe", level: "warn" },
  { id: "code-text", title: "No code shows as text: placeholders in angle brackets or braces, snake_case names, undefined, NaN, null or [object Object]", source: "quark-check:code-text", level: "warn" },
  { id: "text-start", title: "In a row of equal boxes, the main text starts at one height in each", source: "quark-check:text-start", level: "warn" },
  { id: "one-value-cell", title: "A table cell holding a status holds nothing else", source: "quark-check:one-value-cell", level: "warn" },
  { id: "chart-side-figures", title: "No box beside a chart holds only a figure and its label", source: "quark-check:chart-side-figures", level: "warn" },
  { id: "danger-style", title: "A button or menu item that cancels, deletes, removes, revokes, ends or voids something has the danger style", source: "quark-check:danger-style", level: "warn" },
  { id: "caption-about-piece", title: "No caption describes the piece itself (interface mockup, illustrative, sample screen)", source: "quark-check:caption-about-piece", level: "warn" },
  { id: "box-overlap", title: "No two bounded boxes overlap, where covered, text-fit and cell-overlap have not already said so", source: "quark-check:box-overlap", level: "warn" },
  { id: "heavy-border", title: "No box sets itself apart with a heavy border: 3px or wider, or 2px or wider in a colour other than the theme's borders", source: "quark-check:heavy-border", level: "warn" },
];

export const RULE_IDS = RULES.map((r) => r.id);
export const LEVELS = ["block", "warn"];

/** Each rule's level, from this table only: { id: level }. */
export function resolveLevels() {
  return Object.fromEntries(RULES.map((r) => [r.id, r.level]));
}
