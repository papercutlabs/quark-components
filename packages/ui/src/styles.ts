"use client";

// The few rules Quark's React components need that an inline style cannot write: pseudo-elements, hover,
// focus and a width query. Their colours and sizes are --q- variables, so the rules follow the tokens as
// the components do; quark.css holds the same row rules for stylesheet-only apps, and a unit test keeps
// the two the same. The sidebar's rules are quark.css's sidebar rules, word for word, under the qr- prefix.
import { useInsertionEffect } from "react";
import { inQuarkLayer } from "./layers.js";

/**
 * An action in flight and done. ThemeProvider writes BUSY_CSS: the ring Ant's
 * Button draws when `loading`, the same as quark.css's q-spinner. DONE_CSS is useDoneButton's: the success colour on
 * Ant's Button, the same as quark.css's q-button--done. A unit test keeps each the same as its quark.css twin.
 */
export const BUSY_CSS = `
.qr-spinner { display: inline-block; flex: none; box-sizing: border-box; width: 1em; height: 1em; border: 2px solid color-mix(in srgb, currentColor 30%, transparent); border-top-color: currentColor; border-radius: 50%; animation: qr-spin 0.8s linear infinite; }
@keyframes qr-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .qr-spinner { animation-duration: 2.4s; } }
`;
export const DONE_CSS = `
.qr-button--done, .qr-button--done:hover, .qr-button--done:active { border-color: transparent; background: var(--q-block-success); box-shadow: none; color: var(--q-on-block); cursor: default; }
.qr-button--done[aria-disabled="true"] { pointer-events: none; }
`;

/**
 * The summary row's rules (SummaryRow): the figures, the change's tone and the flag chips. quark.css writes the same
 * rules with q- classes (section 22), and a unit test keeps the two the same.
 */
export const SUMMARY_ROW_CSS = `
.qr-summary { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--q-space-3) var(--q-space-6); font-family: var(--q-font); }
.qr-summary__figures { display: flex; flex-wrap: wrap; gap: var(--q-space-3) var(--q-space-6); margin: 0; }
.qr-summary__figure { display: flex; flex-direction: column; gap: var(--q-space-1); }
.qr-summary__label { margin: 0; color: var(--q-color-muted); font-size: var(--q-size-caption); line-height: var(--q-control-line-ratio); }
.qr-summary__value { display: flex; flex-wrap: wrap; align-items: center; gap: var(--q-space-1); margin: 0; color: var(--q-color-ink); font-size: var(--q-size-headline); font-weight: var(--q-weight-strong); font-variant-numeric: tabular-nums; line-height: var(--q-control-line-ratio); }
.qr-summary__arrow { display: inline-flex; }
.qr-summary__number { display: inline-flex; align-items: center; gap: var(--q-space-1); white-space: nowrap; }
.qr-summary__percent { white-space: nowrap; }
.qr-summary__change--good { color: var(--q-success-fg); }
.qr-summary__change--bad { color: var(--q-danger-fg); }
.qr-summary__flags { display: flex; flex-wrap: wrap; gap: var(--q-space-2); }
.qr-summary__flags[data-more] { mask-image: linear-gradient(to right, var(--q-color-ink) calc(100% - var(--q-space-6)), transparent); }
.qr-flag { position: relative; display: inline-flex; flex: none; align-items: center; gap: var(--q-space-2); box-sizing: border-box; height: var(--q-control-height); margin: 0; padding: 0 var(--q-control-space-sm); border: 1px solid var(--q-color-line); border-radius: var(--q-radius-control); background: var(--q-color-surface); color: color-mix(in srgb, var(--q-color-ink) 88%, transparent); font-family: var(--q-font); font-size: var(--q-size-body); line-height: var(--q-control-line-height); white-space: nowrap; cursor: pointer; }
.qr-flag:hover { background: color-mix(in srgb, var(--q-color-ink) 6%, var(--q-color-surface)); }
.qr-flag:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: 1px; }
.qr-flag[aria-pressed="true"] { border-color: var(--q-color-primary); background: var(--q-control-item-active); color: var(--q-color-primary); }
.qr-flag__count { font-variant-numeric: tabular-nums; font-weight: var(--q-weight-strong); }
.qr-flag:disabled { border-color: var(--q-color-line-disabled); background: var(--q-color-surface); color: var(--q-color-muted); cursor: not-allowed; }
@media (max-width: 599px) { .qr-summary { flex-direction: column; flex-wrap: nowrap; align-items: stretch; } .qr-summary__figure { flex: 1 0 calc(50% - var(--q-space-6)); } .qr-summary__value { font-size: var(--q-size-lead); } .qr-summary__flags { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; } .qr-flag { height: var(--q-layout-tap-target); } }
`;

/**
 * RepeatableRows' rules: a column of rows, each row its fields and its remove button. A row with several fields lays
 * them side by side; only the first row shows their labels, as column heads, and its remove button drops to line up
 * with the fields. Under 600px a row's fields stack and every row shows its labels. The status line, which announces
 * a removal, is hidden from sight. The space under each row's field is that field's own bottom margin, one step
 * (--q-space-2), not a gap between rows, so a field's last line is always followed by its bottom margin, as down any
 * form column (quark-check's form-rhythm); the last row's margin is the space above Add another.
 */
export const REPEATABLE_ROWS_CSS = `
.qr-rows { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; }
.qr-rows__list { display: flex; flex-direction: column; align-self: stretch; min-width: 0; }
.qr-rows__row { display: flex; align-items: flex-start; gap: var(--q-space-2); min-width: 0; }
.qr-rows__fields { display: flex; flex: 1 1 auto; align-items: flex-start; gap: var(--q-space-2); min-width: 0; }
.qr-rows__fields > * { flex: 1 1 0; min-width: 0; margin-bottom: var(--q-space-2); }
.qr-rows__remove { flex: none; }
.qr-rows__status { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.qr-rows__row:not(:first-child) .qr-rows__fields .ant-form-item-label { display: none; }
.qr-rows__row:first-child:has(.ant-form-item-label) .qr-rows__remove { margin-top: calc(var(--q-control-line-height) + var(--q-space-2)); }
@media (max-width: 599px) { .qr-rows__fields { flex-direction: column; align-items: stretch; row-gap: 0; } .qr-rows__row:not(:first-child) .qr-rows__fields .ant-form-item-label { display: block; } .qr-rows__row:has(.ant-form-item-label) .qr-rows__remove { margin-top: calc(var(--q-control-line-height) + var(--q-space-2)); } }
`;

/**
 * PickOrAdd's rules: the field and the app's new-entry inputs stacked under it, the new entry's mark, and on a
 * phone list options as tall as the tap target.
 */
export const PICK_OR_ADD_CSS = `
.qr-pick-or-add { display: flex; flex-direction: column; gap: var(--q-space-3); min-width: 0; }
.qr-pick-or-add__fields { display: flex; flex-direction: column; gap: var(--q-space-3); padding-inline-start: var(--q-space-3); border-inline-start: 2px solid var(--q-color-line); }
.qr-pick-or-add__value { display: inline-flex; align-items: baseline; gap: var(--q-space-2); max-width: 100%; min-width: 0; }
.qr-pick-or-add__text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qr-pick-or-add__badge { flex: none; color: var(--q-color-muted); font-size: var(--q-size-caption); }
.qr-pick-or-add__add { color: var(--q-color-primary); }
@media (max-width: 599px) { .qr-pick-or-add__popup .ant-select-item { align-items: center; min-height: var(--q-layout-tap-target); } }
`;

/**
 * The table bar's rules (TableBar): the filter line, the chips, the sideways chip row with its fade, and
 * the count line. quark.css writes the same rules with q- classes, and a unit test keeps the two the same.
 */
export const TABLE_BAR_CSS = `
.qr-table-bar { display: flex; flex-direction: column; gap: var(--q-space-3); font-family: var(--q-font); }
.qr-table-bar__line { display: flex; flex-wrap: wrap; align-items: center; gap: var(--q-space-2); }
.qr-table-bar__line--phone { flex-wrap: nowrap; }
.qr-table-bar__search { width: calc(var(--q-space-6) * 8); max-width: 100%; }
.qr-chip { display: inline-flex; flex: none; align-items: stretch; box-sizing: border-box; max-width: 100%; height: var(--q-control-height); overflow: hidden; border: 1px solid var(--q-color-line); border-radius: var(--q-radius-control); background: var(--q-color-surface); color: color-mix(in srgb, var(--q-color-ink) 88%, transparent); font-family: var(--q-font); font-size: var(--q-size-body); line-height: var(--q-control-line-height); }
.qr-chip--set { border-color: var(--q-color-primary); background: var(--q-control-item-active); color: var(--q-color-primary); }
.qr-chip__value, .qr-chip__remove { display: inline-flex; align-items: center; margin: 0; border: 0; border-radius: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }
.qr-chip__value { gap: var(--q-space-1); min-width: 0; max-width: calc(var(--q-space-6) * 10); padding: 0 var(--q-control-space-sm); }
.qr-chip__remove { flex: none; justify-content: center; width: calc(var(--q-control-height) - 2px); padding: 0; }
.qr-chip__value:hover, .qr-chip__remove:hover { background: color-mix(in srgb, var(--q-color-ink) 6%, transparent); }
.qr-chip--set .qr-chip__value:hover, .qr-chip--set .qr-chip__remove:hover { background: var(--q-color-surface); }
.qr-chip__value:focus-visible, .qr-chip__remove:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: -2px; }
.qr-chip__text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qr-chip--toggle { position: relative; align-items: center; overflow: visible; margin: 0; padding: 0 var(--q-control-space-sm); cursor: pointer; }
.qr-chip--toggle:hover:enabled { background: color-mix(in srgb, var(--q-color-ink) 6%, transparent); }
.qr-chip--toggle.qr-chip--set:hover:enabled { background: var(--q-color-surface); }
.qr-chip--toggle:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: -2px; }
.qr-chip--toggle:disabled { border-color: var(--q-color-line-disabled); color: var(--q-color-muted); cursor: not-allowed; }
.qr-chips { display: flex; gap: var(--q-space-2); overflow-x: auto; scrollbar-width: none; }
.qr-chips[data-more] { mask-image: linear-gradient(to right, var(--q-color-ink) calc(100% - var(--q-space-6)), transparent); }
@media (max-width: 599px) { .qr-chip__value { max-width: calc(var(--q-space-6) * 6); } .qr-table-bar__search { flex: 1 1 auto; width: auto; min-width: 0; } .qr-chips { margin-block: calc((var(--q-control-height) - var(--q-layout-tap-target)) / 2); padding-block: calc((var(--q-layout-tap-target) - var(--q-control-height)) / 2); } .qr-chip--toggle::after { content: ""; position: absolute; inset: calc((var(--q-control-height) - var(--q-layout-tap-target)) / 2 - 1px) 0; } }
.qr-table-bar__count { display: flex; flex-wrap: wrap; column-gap: var(--q-space-4); margin: 0; color: color-mix(in srgb, var(--q-color-ink) 88%, transparent); font-size: var(--q-size-body); line-height: var(--q-control-line-height); }
.qr-table-bar__number { font-weight: var(--q-weight-strong); }
.qr-table-bar__total { color: var(--q-color-muted); }
`;

/**
 * A table's phone form (RecordTable under 600px): one line per record, the whole row one link, the primary
 * field on the left, the status on the right and a chevron, in Quark's own list markup. quark.css writes the
 * same rules with q- classes.
 */
export const PHONE_LIST_CSS = `
.qr-phone-list { margin: 0; padding: 0; list-style: none; }
.qr-phone-list > li:not(:last-child) { border-bottom: 1px solid var(--q-color-split); }
.qr-phone-row { display: flex; align-items: center; gap: var(--q-space-2); box-sizing: border-box; min-height: var(--q-layout-tap-target); padding: 0 var(--q-space-1); padding-inline-start: calc(var(--q-space-1) + var(--q-space-4) * var(--q-depth, 0)); color: color-mix(in srgb, var(--q-color-ink) 88%, transparent); font-family: var(--q-font); font-size: var(--q-size-body); line-height: var(--q-control-line-height); text-decoration: none; }
.qr-phone-row:any-link:hover { background: var(--q-color-ground); color: color-mix(in srgb, var(--q-color-ink) 88%, transparent); }
.qr-phone-row:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: -2px; }
.qr-phone-row__primary { flex: 1 1 auto; min-width: 0; overflow: hidden; color: var(--q-color-ink); font-weight: var(--q-weight-strong); text-overflow: ellipsis; white-space: nowrap; }
.qr-phone-row__status { flex: none; white-space: nowrap; }
.qr-phone-row__chevron { display: inline-flex; flex: none; color: var(--q-color-muted); }
.qr-phone-row--plain { align-items: flex-start; padding-block: var(--q-space-3); }
.qr-phone-row--plain > .qr-phone-row__primary { overflow: visible; overflow-wrap: anywhere; white-space: normal; }
.qr-phone-row__detail { color: var(--q-color-muted); font-weight: var(--q-weight-regular); }
`;

/**
 * The setup checks (SetupChecks, layout C): one line per check, the name on the left and the status (dot and word) on
 * the right; a row that needs action adds a muted reason line and is one button with a chevron. quark.css writes the
 * same rules with q- classes, and a unit test keeps the two the same.
 */
export const SETUP_CHECKS_CSS = `
.qr-checks { margin: 0; padding: 0; list-style: none; }
.qr-checks:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: -2px; }
.qr-checks > li + li { border-top: 1px solid var(--q-color-split); }
.qr-check { display: flex; flex-direction: column; justify-content: center; box-sizing: border-box; width: 100%; min-height: var(--q-layout-tap-target); margin: 0; padding: var(--q-space-2) var(--q-space-4); border: 0; background: transparent; color: color-mix(in srgb, var(--q-color-ink) 88%, transparent); font-family: var(--q-font); font-size: var(--q-size-body); line-height: var(--q-control-line-height); text-align: start; }
button.qr-check { cursor: pointer; }
button.qr-check:hover:not([aria-disabled="true"]) { background: var(--q-color-ground); }
button.qr-check:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: -2px; }
button.qr-check[aria-disabled="true"] { cursor: progress; }
.qr-check__line { display: flex; align-items: center; gap: var(--q-space-2); }
.qr-check__label { flex: 1 1 auto; min-width: 0; color: var(--q-color-ink); font-weight: var(--q-weight-strong); overflow-wrap: anywhere; }
.qr-check__status { flex: none; white-space: nowrap; }
.qr-check__chevron { display: inline-flex; flex: none; color: var(--q-color-muted); }
.qr-check__reason { color: var(--q-color-muted); }
`;

/**
 * The image (Image): a white plate behind the picture,  and the keyboard's focus ring. The plate is the light colour scheme's Canvas, which is white
 * (and the user's own background colour in a forced-colours mode), so no colour is written here. `--bare` takes
 * the plate away. `--zoom` (an image that opens in the lightbox) shows the zoom cursor; quark.css gives it to a q-image
 * link, which always opens. quark.css writes the same rules with q- classes, and a unit test keeps the two the same.
 */
export const IMAGE_CSS = `
.qr-image { position: relative; display: inline-block; padding: var(--q-space-2); border: 1px solid var(--q-color-line-soft); border-radius: var(--q-radius-control); background: Canvas; color-scheme: light; vertical-align: middle; }
.qr-image--bare { padding: 0; border: 0; background: transparent; }
.qr-image img { display: block; max-width: 100%; height: auto; }
.qr-image:focus-visible { outline: 2px solid var(--q-color-primary); outline-offset: 1px; }
.qr-image--zoom { cursor: zoom-in; }
`;

/**
 * Ant's own lightbox (Image's preview), maximised like quark.css's q-lightbox: the picture is as large as the window
 * allows, inside --q-space-6 at the top and sides, and above Ant's toolbar at the bottom. Ant's own picture stops at
 * 70% of the window's height. The room kept at the bottom is the toolbar's offset (--q-space-6), its height (Ant's
 * operation icon, 1.5 times the small text size, with --q-control-space-sm above and below), the "2 / 5" line and its
 * gap (--q-space-4), and --q-space-2 clear above. Like q-lightbox, a small picture is not enlarged, unless the image asks
 * to fill (`fill`): then it fills that room up to twice its own pixel size (Image gives the picture that size as
 * --q-lightbox-natural-width and -height), never stretched. A picture whose image has a plate (Image marks it, per image,
 * inside a group too) sits on the same white. The backdrop is opaque black, so nothing of the page shows through.
 * Every edge adds the phone's safe area (env(safe-area-inset-*)): the picture's room, the close button, the side
 * buttons and the toolbar with its "2 / 5" line; the close button and side buttons are a full tap target. In a set,
 * the side buttons get their own room beside the picture from 600px; under 600px they sit at the bottom, level with
 * the "2 / 5" line, so the picture keeps the phone's width. Ant renders the preview into the page's body, so these
 * rules are not under .qr-image.
 */
const LIGHTBOX_TOOLBAR = "2 * var(--q-control-space-sm) + 1.5 * var(--q-control-size-small)";
const LIGHTBOX_BOTTOM = `env(safe-area-inset-bottom, 0px) + var(--q-space-6) + ${LIGHTBOX_TOOLBAR} + var(--q-space-4) + var(--q-control-line-height) + var(--q-space-2)`;
export const IMAGE_PREVIEW_CSS = `
.qr-image-preview__mask { background: CanvasText; color-scheme: light; }
.qr-image-preview__body { inset: calc(env(safe-area-inset-top, 0px) + var(--q-space-6)) calc(env(safe-area-inset-right, 0px) + var(--q-space-6)) calc(${LIGHTBOX_BOTTOM}) calc(env(safe-area-inset-left, 0px) + var(--q-space-6)); container-type: size; }
.qr-image-preview__body > img { max-width: 100%; max-height: 100%; }
.qr-image-preview__img--plate { background: Canvas; color-scheme: light; }
.qr-image-preview__img--fill { width: min(100cqw, 100cqh * var(--q-lightbox-natural-width) / var(--q-lightbox-natural-height), 2px * var(--q-lightbox-natural-width)); height: auto; }
.qr-image-preview__close, .qr-image-preview .ant-image-preview-switch { box-sizing: border-box; min-width: var(--q-layout-tap-target); min-height: var(--q-layout-tap-target); align-items: center; justify-content: center; }
.qr-image-preview__close { top: calc(env(safe-area-inset-top, 0px) + var(--q-control-space-sm)); inset-inline-end: calc(env(safe-area-inset-right, 0px) + var(--q-control-space-sm)); }
.qr-image-preview .ant-image-preview-switch-prev { inset-inline-start: calc(env(safe-area-inset-left, 0px) + var(--q-control-space-sm)); }
.qr-image-preview .ant-image-preview-switch-next { inset-inline-end: calc(env(safe-area-inset-right, 0px) + var(--q-control-space-sm)); }
.qr-image-preview__footer { bottom: calc(env(safe-area-inset-bottom, 0px) + var(--q-space-6)); }
.qr-image-preview:has(.ant-image-preview-switch) .qr-image-preview__body { right: calc(env(safe-area-inset-right, 0px) + var(--q-control-space-sm) + var(--q-layout-tap-target) + var(--q-space-2)); left: calc(env(safe-area-inset-left, 0px) + var(--q-control-space-sm) + var(--q-layout-tap-target) + var(--q-space-2)); }
@media (max-width: 599px) {
.qr-image-preview__actions { gap: var(--q-space-1); padding-inline: var(--q-space-2); }
.qr-image-preview:has(.ant-image-preview-switch) .qr-image-preview__body { right: calc(env(safe-area-inset-right, 0px) + var(--q-space-6)); left: calc(env(safe-area-inset-left, 0px) + var(--q-space-6)); bottom: calc(${LIGHTBOX_BOTTOM} + var(--q-layout-tap-target) / 2 - var(--q-control-line-height) / 2); }
.qr-image-preview .ant-image-preview-switch { top: auto; bottom: calc(env(safe-area-inset-bottom, 0px) + var(--q-space-6) + ${LIGHTBOX_TOOLBAR} + var(--q-space-4) + var(--q-control-line-height) / 2 - var(--q-layout-tap-target) / 2); transform: none; }
}
`;

/**
 * PageHeader's trail: quark.css's q-page-header__trail rules, word for word, under the qr- prefix.
 * PageHeader also drops the steps but the last under 600px itself; the width query here keeps the first render
 * on a phone, before the width is known, on one line too.
 */
export const PAGE_HEADER_TRAIL_CSS = `
.qr-page-header__trail {
  flex: 0 0 100%;
  min-width: 0;
  font-family: var(--q-font);
  font-size: var(--q-size-body);
  line-height: var(--q-control-line-ratio);
}
.qr-page-header__trail-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--q-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.qr-page-header__trail-step {
  display: flex;
  align-items: center;
  gap: var(--q-space-2);
  min-width: 0;
}
.qr-page-header__trail-separator {
  color: var(--q-color-muted);
}
.qr-page-header__trail-link {
  display: inline-flex;
  align-items: center;
  gap: var(--q-space-1);
  min-width: 0;
  color: var(--q-color-link, var(--q-color-primary));
  text-decoration: underline;
}
.qr-page-header__trail-link:hover {
  color: var(--q-control-link-hover);
}
.qr-page-header__trail-link:active {
  color: var(--q-control-link-active);
}
.qr-page-header__trail-link:focus-visible {
  outline: 2px solid var(--q-color-primary);
  outline-offset: 1px;
}
.qr-page-header__trail-chevron {
  display: none;
  flex: none;
}
@media (max-width: 599px) {
  .qr-page-header__trail-list {
    flex-wrap: nowrap;
  }
  .qr-page-header__trail-step:not(:last-child) {
    display: none;
  }
  .qr-page-header__trail-separator {
    display: none;
  }
  .qr-page-header__trail-chevron {
    display: inline-flex;
  }
  .qr-page-header__trail-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
`;

/**
 * PageHeader's phone action bar: its buttons share the bar's width, one inside a wrapper (a Tooltip's span, a Space, an
 * Upload) too. An icon-only button keeps its size. All start from one width, wider than a button's own padding, so that
 * a bare button and a wrapped one come out equal. The same as quark.css's rule for q-page-header__actions under 600px.
 */
export const PAGE_HEADER_BAR_CSS = `
.qr-page-header__actions--bar :is(.ant-btn:not(.ant-btn-icon-only), :has(.ant-btn:not(.ant-btn-icon-only))) { flex: 1 1 var(--q-layout-tap-target); width: 100%; }
`;

export const COMPONENT_CSS = `
.qr-status-header { box-shadow: inset 0 1px 0 color-mix(in srgb, var(--q-on-block) 40%, transparent); }
.qr-status-header--under-status-bar { box-shadow: none; }
.qr-clickable { position: relative; }
.ant-table-wrapper .ant-table-tbody > tr.qr-clickable > td { position: static; }
.qr-list { margin: 0; padding: 0; list-style: none; border: 1px solid var(--q-color-line); border-radius: var(--q-control-radius-large); font-family: var(--q-font); }
.qr-list__item { display: flex; align-items: center; gap: var(--q-space-3); box-sizing: border-box; min-height: var(--q-layout-tap-target); padding: var(--q-control-space-sm) var(--q-control-space-lg); color: color-mix(in srgb, var(--q-color-ink) 88%, transparent); font-size: var(--q-size-body); line-height: var(--q-control-line-height); }
li.qr-list__item:not(:last-child) { border-bottom: 1px solid var(--q-color-split); }
.qr-list__main { flex: 1 1 auto; min-width: 0; }
.qr-list__meta { color: var(--q-color-muted); }
li.qr-clickable:hover, .qr-clickable:hover > td { background: var(--q-color-ground); }
.ant-table-tbody > tr > td.qr-depth::before { content: ""; display: inline-block; width: calc(var(--q-space-5) * var(--q-depth, 0)); }
.qr-row-link { color: var(--q-color-link, var(--q-color-primary)); text-decoration: underline; }
.qr-row-link:hover { color: var(--q-control-link-hover); }
.qr-row-link:active { color: var(--q-control-link-active); }
.qr-row-link::after { content: ""; position: absolute; inset: 0; z-index: 1; }
.qr-row-link:focus-visible { outline: none; }
.qr-row-link:focus-visible::after { outline: 2px solid var(--q-color-primary); outline-offset: -2px; }
.qr-row-control { position: relative; z-index: 2; }
.qr-row-chevron { display: none; color: var(--q-color-muted); }
@media (max-width: 599px) { .qr-row-chevron { display: inline-flex; } }
.qr-settings-row + .qr-settings-row { border-top: 1px solid var(--q-color-split); }
.qr-sidebar {
  display: flex;
  flex-direction: column;
  flex: none;
  box-sizing: border-box;
  width: var(--q-layout-sidebar-width);
  height: 100%;
  margin: 0;
  border-inline-end: 1px solid var(--q-sidebar-line);
  background-color: var(--q-sidebar-bg);
  background-image: linear-gradient(var(--q-sidebar-bg), var(--q-sidebar-bg-end));
  color: var(--q-sidebar-ink);
  font-family: var(--q-font);
  font-size: var(--q-size-body);
}
.qr-sidebar__brand {
  display: flex;
  align-items: center;
  flex: none;
  box-sizing: border-box;
  height: var(--q-layout-sidebar-brand-height);
  margin: 0;
  padding: 0 var(--q-space-5);
  overflow: hidden;
  color: var(--q-sidebar-brand-ink);
  font-size: var(--q-size-headline);
  font-weight: var(--q-weight-strong);
  line-height: 1;
  white-space: nowrap;
}
.qr-sidebar__nav {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  gap: var(--q-space-4);
  min-height: 0;
  margin: 0;
  padding: 0 var(--q-space-3);
  overflow-y: auto;
}
.qr-sidebar__group {
  display: flex;
  flex-direction: column;
  gap: var(--q-space-1);
}
.qr-sidebar__heading {
  display: flex;
  align-items: flex-end;
  box-sizing: border-box;
  height: var(--q-layout-sidebar-child-height);
  margin: 0;
  padding: 0 var(--q-space-3) var(--q-space-1);
  color: var(--q-sidebar-heading);
  font-size: var(--q-size-caption);
  font-weight: var(--q-weight-strong);
  letter-spacing: var(--q-layout-sidebar-heading-tracking);
  line-height: 1;
  text-transform: uppercase;
}
.qr-sidebar__list,
.qr-sidebar__children,
.qr-sidebar__footer {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}
.qr-sidebar__list,
.qr-sidebar__footer {
  gap: var(--q-space-1);
}
.qr-sidebar__footer {
  flex: none;
  padding: var(--q-space-3) var(--q-space-3) var(--q-space-4);
  border-top: 1px solid var(--q-sidebar-divider);
}
.qr-sidebar__item,
.qr-sidebar__child {
  display: flex;
  align-items: center;
  gap: var(--q-space-3);
  box-sizing: border-box;
  width: 100%;
  height: var(--q-layout-sidebar-item-height);
  margin: 0;
  padding: 0 var(--q-space-3);
  border: 0;
  border-radius: var(--q-control-radius-large);
  background: transparent;
  color: var(--q-sidebar-ink);
  cursor: pointer;
  font-family: inherit;
  font-size: var(--q-size-body);
  font-weight: var(--q-weight-regular);
  line-height: 1.25;
  text-align: start;
  text-decoration: none;
}
.qr-sidebar__child {
  height: var(--q-layout-sidebar-child-height);
  padding-inline-start: calc(var(--q-space-3) * 2 + var(--q-layout-sidebar-icon-size));
  color: var(--q-sidebar-muted);
}
.qr-sidebar__item:hover,
.qr-sidebar__child:hover {
  background: var(--q-sidebar-hover-bg);
}
.qr-sidebar__item[aria-current="page"],
.qr-sidebar__child[aria-current="page"] {
  background: var(--q-sidebar-active-bg);
  color: var(--q-sidebar-active-ink);
  font-weight: var(--q-weight-strong);
}
.qr-sidebar__item:focus-visible,
.qr-sidebar__child:focus-visible {
  outline: 2px solid var(--q-sidebar-ink);
  outline-offset: -2px;
}
.qr-sidebar__icon,
.qr-sidebar__chevron {
  display: inline-flex;
  flex: none;
  color: var(--q-sidebar-muted);
}
.qr-sidebar__icon {
  font-size: var(--q-layout-sidebar-icon-size);
}
.qr-sidebar__chevron {
  font-size: var(--q-size-caption);
}
.qr-sidebar__item[aria-current="page"] .qr-sidebar__icon {
  color: inherit;
}
.qr-sidebar__item[aria-expanded="false"] .qr-sidebar__chevron {
  transform: rotate(-90deg);
}
.qr-sidebar__label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.qr-tabs {
  position: fixed;
  inset: auto 0 0;
  z-index: 10;
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: 1fr auto auto 1fr;
  box-sizing: border-box;
  height: var(--q-layout-bottom-tabs-height);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  border-top: 1px solid var(--q-color-line);
  background: var(--q-color-surface);
  font-family: var(--q-font);
}
/* Each tab is as wide as its label where they all fit, and shares the room left over; where they don't, the longest
 labels take a second line. The icons, and the labels' first lines, are level across the tabs. */
.qr-tabs__tab {
  display: grid;
  grid-row: 1 / -1;
  grid-template-rows: subgrid;
  justify-items: center;
  min-width: 0;
  margin: 0;
  padding: 0 calc(var(--q-space-1) / 2);
  border: 0;
  background: transparent;
  color: var(--q-color-muted);
  cursor: pointer;
  font-family: inherit;
  font-size: var(--q-size-caption);
  line-height: 1.25;
}
.qr-tabs__label {
  display: -webkit-box;
  grid-row: 3;
  max-width: 100%;
  margin-top: var(--q-space-1);
  overflow: hidden;
  overflow-wrap: anywhere;
  text-align: center;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.qr-tabs__tab > .qr-tabs__icon {
  grid-row: 2;
}
.qr-tabs__icon {
  display: inline-flex;
  flex: none;
  font-size: var(--q-layout-sidebar-icon-size);
}
.qr-tabs__tab[aria-current],
.qr-tabs__row[aria-current] {
  color: var(--q-color-primary);
}
.qr-tabs__tab[aria-current] {
  box-shadow: inset 0 2px 0 var(--q-color-primary);
}
.qr-tabs__row[aria-current] {
  background: var(--q-control-item-active);
}
.qr-tabs__more {
  margin: 0;
  padding: 0;
  list-style: none;
}
.qr-tabs__row,
.qr-tabs__group {
  display: flex;
  align-items: center;
  gap: var(--q-space-3);
  box-sizing: border-box;
  width: 100%;
  min-height: var(--q-layout-tap-target);
  margin: 0;
  padding: 0 var(--q-space-3);
  border: 0;
  border-radius: var(--q-control-radius-large);
  background: transparent;
  color: var(--q-color-ink);
  font-family: var(--q-font);
  font-size: var(--q-size-body);
  line-height: var(--q-control-line-height);
  text-align: start;
}
.qr-tabs__group {
  color: var(--q-color-muted);
}
.qr-tabs__row {
  cursor: pointer;
}
.qr-tabs__row--page {
  padding-inline-start: calc(var(--q-space-3) * 2 + var(--q-layout-sidebar-icon-size));
}
.qr-tabs__tab:focus-visible,
.qr-tabs__row:focus-visible {
  outline: 2px solid var(--q-color-primary);
  outline-offset: -2px;
}
${PAGE_HEADER_TRAIL_CSS}${PAGE_HEADER_BAR_CSS}${DONE_CSS}${TABLE_BAR_CSS}${SUMMARY_ROW_CSS}${PICK_OR_ADD_CSS}${REPEATABLE_ROWS_CSS}${PHONE_LIST_CSS}${SETUP_CHECKS_CSS}${IMAGE_CSS}${IMAGE_PREVIEW_CSS}`;

const injected = new Map<string, HTMLStyleElement>();

/**
 * Writes a stylesheet into the document head once per id, in Quark's cascade layer (layers.ts), and replaces
 * its text when the text changes.
 */
export function useQuarkStyle(id: string, rules: string): void {
  useInsertionEffect(() => {
    if (typeof document === "undefined") return;
    const css = rules ? inQuarkLayer(rules) : "";
    let el = injected.get(id);
    if (!el || !el.isConnected) {
      el = document.createElement("style");
      el.dataset.quark = id;
      document.head.appendChild(el);
      injected.set(id, el);
    }
    if (el.textContent !== css) el.textContent = css;
  }, [id, rules]);
}

/** The component rules above, written once for the page. */
export function useComponentStyles(): void {
  useQuarkStyle("components", COMPONENT_CSS);
}
