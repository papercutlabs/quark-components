// The markup convention of each quark.css class, as HTML. The HTML stories show these snippets, and the
// drift story renders the same snippets next to their Ant Design components, so the markup a stylesheet-only
// app copies is exactly the markup the drift check measured.

// Icons from Ant Design's set (@ant-design/icons-svg), as inline SVG for apps without React. A stylesheet
// app copies the SVG of the icon it needs from the same set; it never draws an icon with a text character.
const svg = (path: string) => `<svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
export const icon = {
  arrowUp: svg("M868 545.5L536.1 163a31.96 31.96 0 00-48.3 0L156 545.5a7.97 7.97 0 006 13.2h81c4.6 0 9-2 12.1-5.5L474 300.9V864c0 4.4 3.6 8 8 8h60c4.4 0 8-3.6 8-8V300.9l218.9 252.3c3 3.5 7.4 5.5 12.1 5.5h81c6.8 0 10.5-8 6-13.2z"),
  arrowDown: svg("M862 465.3h-81c-4.6 0-9 2-12.1 5.5L550 723.1V160c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v563.1L255.1 470.8c-3-3.5-7.4-5.5-12.1-5.5h-81c-6.8 0-10.5 8.1-6 13.2L487.9 861a31.96 31.96 0 0048.3 0L868 478.5c4.5-5.2.8-13.2-6-13.2z"),
  checkMark: svg("M912 190h-69.9c-9.8 0-19.1 4.5-25.1 12.2L404.7 724.5 207 474a32 32 0 00-25.1-12.2H112c-6.7 0-10.4 7.7-6.3 12.9l273.9 347c12.8 16.2 37.4 16.2 50.3 0l488.4-618.9c4.1-5.1.4-12.8-6.3-12.8z"),
  check: svg("M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm193.5 301.7l-210.6 292a31.8 31.8 0 01-51.7 0L318.5 484.9c-3.8-5.3 0-12.7 6.5-12.7h46.9c10.2 0 19.9 4.9 25.9 13.3l71.2 98.8 157.2-218c6-8.3 15.6-13.3 25.9-13.3H699c6.5 0 10.3 7.4 6.5 12.7z"),
  more: svg("M456 231a56 56 0 10112 0 56 56 0 10-112 0zm0 280a56 56 0 10112 0 56 56 0 10-112 0zm0 280a56 56 0 10112 0 56 56 0 10-112 0z"),
  left: svg("M724 218.3V141c0-6.7-7.7-10.4-12.9-6.3L260.3 486.8a31.86 31.86 0 000 50.3l450.8 352.1c5.3 4.1 12.9.4 12.9-6.3v-77.3c0-4.9-2.3-9.6-6.1-12.6l-360-281 360-281.1c3.8-3 6.1-7.7 6.1-12.6z"),
  right: svg("M765.7 486.8L314.9 134.7A7.97 7.97 0 00302 141v77.3c0 4.9 2.3 9.6 6.1 12.6l360 281.1-360 281.1c-3.9 3-6.1 7.7-6.1 12.6V883c0 6.7 7.7 10.4 12.9 6.3l450.8-352.1a31.96 31.96 0 000-50.4z"),
  calendar: svg("M880 184H712v-64c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v64H384v-64c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v64H144c-17.7 0-32 14.3-32 32v664c0 17.7 14.3 32 32 32h736c17.7 0 32-14.3 32-32V216c0-17.7-14.3-32-32-32zm-40 656H184V460h656v380zM184 392V256h128v48c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-48h256v48c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-48h128v136H184z"),
  down: svg("M884 256h-75c-5.1 0-9.9 2.5-12.9 6.6L512 654.2 227.9 262.6c-3-4.1-7.8-6.6-12.9-6.6h-75c-6.5 0-10.3 7.4-6.5 12.7l352.6 486.1c12.8 17.6 39 17.6 51.7 0l352.6-486.1c3.9-5.3.1-12.7-6.4-12.7z"),
  logout: svg("M868 732h-70.3c-4.8 0-9.3 2.1-12.3 5.8-7 8.5-14.5 16.7-22.4 24.5a353.84 353.84 0 01-112.7 75.9A352.8 352.8 0 01512.4 866c-47.9 0-94.3-9.4-137.9-27.8a353.84 353.84 0 01-112.7-75.9 353.28 353.28 0 01-76-112.5C167.3 606.2 158 559.9 158 512s9.4-94.2 27.8-137.8c17.8-42.1 43.4-80 76-112.5s70.5-58.1 112.7-75.9c43.6-18.4 90-27.8 137.9-27.8 47.9 0 94.3 9.3 137.9 27.8 42.2 17.8 80.1 43.4 112.7 75.9 7.9 7.9 15.3 16.1 22.4 24.5 3 3.7 7.6 5.8 12.3 5.8H868c6.3 0 10.2-7 6.7-12.3C798 160.5 663.8 81.6 511.3 82 271.7 82.6 79.6 277.1 82 516.4 84.4 751.9 276.2 942 512.4 942c152.1 0 285.7-78.8 362.3-197.7 3.4-5.3-.4-12.3-6.7-12.3zm88.9-226.3L815 393.7c-5.3-4.2-13-.4-13 6.3v76H488c-4.4 0-8 3.6-8 8v56c0 4.4 3.6 8 8 8h314v76c0 6.7 7.8 10.5 13 6.3l141.9-112a8 8 0 000-12.6z"),
  list: svg("M912 192H328c-4.4 0-8 3.6-8 8v56c0 4.4 3.6 8 8 8h584c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8zm0 284H328c-4.4 0-8 3.6-8 8v56c0 4.4 3.6 8 8 8h584c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8zm0 284H328c-4.4 0-8 3.6-8 8v56c0 4.4 3.6 8 8 8h584c4.4 0 8-3.6 8-8v-56c0-4.4-3.6-8-8-8zM104 228a56 56 0 10112 0 56 56 0 10-112 0zm0 284a56 56 0 10112 0 56 56 0 10-112 0zm0 284a56 56 0 10112 0 56 56 0 10-112 0z"),
  close: svg("M799.86 166.31c.02 0 .04.02.08.06l57.69 57.7c.04.03.05.05.06.08a.12.12 0 010 .06c0 .03-.02.05-.06.09L569.93 512l287.7 287.7c.04.04.05.06.06.09a.12.12 0 010 .07c0 .02-.02.04-.06.08l-57.7 57.69c-.03.04-.05.05-.07.06a.12.12 0 01-.07 0c-.03 0-.05-.02-.09-.06L512 569.93l-287.7 287.7c-.04.04-.06.05-.09.06a.12.12 0 01-.07 0c-.02 0-.04-.02-.08-.06l-57.69-57.7c-.04-.03-.05-.05-.06-.07a.12.12 0 010-.07c0-.03.02-.05.06-.09L454.07 512l-287.7-287.7c-.04-.04-.05-.06-.06-.09a.12.12 0 010-.07c0-.02.02-.04.06-.08l57.7-57.69c.03-.04.05-.05.07-.06a.12.12 0 01.07 0c.03 0 .05.02.09.06L512 454.07l287.7-287.7c.04-.04.06-.05.09-.06a.12.12 0 01.07 0z"),
  plus: svg("M482 152h60q8 0 8 8v704q0 8-8 8h-60q-8 0-8-8V160q0-8 8-8zM192 474h672q8 0 8 8v60q0 8-8 8H160q-8 0-8-8v-60q0-8 8-8z"),
  filter: svg("M880.1 154H143.9c-24.5 0-39.8 26.7-27.5 48L349 597.4V838c0 17.7 14.2 32 31.8 32h262.4c17.6 0 31.8-14.3 31.8-32V597.4L907.7 202c12.2-21.3-3.1-48-27.6-48zM603.4 798H420.6V642h182.9v156zm9.6-236.6l-9.5 16.6h-183l-9.5-16.6L212.7 226h598.6L613 561.4z"),
};

export const markup = {
  // The totals above a table, and its flags (SummaryRow). A rise in a cost view is bad: the danger text, an arrow
  // named "Up" and the sign. The zero-count flag is disabled, its count still readable. The amounts are as Intl writes
  // them, a no-break space between the currency and the number.
  summaryRow: `<section class="q-summary" aria-label="Summary">
  <dl class="q-summary__figures">
    <div class="q-summary__figure"><dt class="q-summary__label">This period</dt><dd class="q-summary__value"><span class="q-summary__number">SGD&nbsp;48,210.00</span></dd></div>
    <div class="q-summary__figure"><dt class="q-summary__label">Previous period</dt><dd class="q-summary__value"><span class="q-summary__number">SGD&nbsp;43,480.00</span></dd></div>
    <div class="q-summary__figure"><dt class="q-summary__label">Change</dt><dd class="q-summary__value q-summary__change q-summary__change--bad"><span class="q-summary__number"><span role="img" aria-label="Up, unfavourable" class="q-summary__arrow">${icon.arrowUp}</span>+SGD&nbsp;4,730.00</span> <span class="q-summary__percent">(+10.9%)</span></dd></div>
    <div class="q-summary__figure"><dt class="q-summary__label">Count</dt><dd class="q-summary__value">41 services</dd></div>
  </dl>
  <div class="q-summary__flags" role="group" aria-label="Flags">
    <button class="q-flag" type="button" aria-pressed="true"><span class="q-flag__label">Unused</span><span class="q-flag__count">3</span></button>
    <button class="q-flag" type="button" aria-pressed="false"><span class="q-flag__label">Over budget</span><span class="q-flag__count">5</span></button>
    <button class="q-flag" type="button" aria-pressed="false" disabled><span class="q-flag__label">No owner</span><span class="q-flag__count">0</span></button>
  </div>
</section>`,
  buttonDefault: `<button class="q-button" type="button">Cancel</button>`,
  buttonPrimary: `<button class="q-button q-button--primary" type="button">Save</button>`,
  buttonDanger: `<button class="q-button q-button--danger" type="button">Delete</button>`,
  buttonQuiet: `<button class="q-button q-button--quiet" type="button">Skip</button>`,
  buttonDisabled: `<button class="q-button q-button--primary" type="button" disabled>Save</button>`,
  buttonDisabledDefault: `<button class="q-button" type="button" disabled>Cancel</button>`,
  buttonDisabledDanger: `<button class="q-button q-button--danger" type="button" disabled>Delete</button>`,
  buttonDisabledQuiet: `<button class="q-button q-button--quiet" type="button" disabled>Skip</button>`,
  buttonXl: `<button class="q-button q-button--primary q-button--xl" type="submit">Approve</button>`,
  // An action in flight, then done : the same button, busy with a spinner and a verb, then done.
  buttonBusy: `<button class="q-button q-button--primary" type="button" aria-busy="true" aria-disabled="true"><span class="q-spinner" aria-hidden="true"></span>Approving…</button>`,
  buttonBusyWaiting: `<button class="q-button q-button--primary" type="button" aria-busy="true" aria-disabled="true"><span class="q-spinner" aria-hidden="true"></span>Waiting for your passkey…</button>`,
  buttonDone: `<button class="q-button q-button--done" type="button" aria-disabled="true">${icon.checkMark}Done</button>`,
  card: `<section class="q-card">Card body</section>`,
  pillNeutral: `<span class="q-pill">Paused</span>`,
  pillDanger: `<span class="q-pill q-pill--danger">Refused</span>`,
  pillWarning: `<span class="q-pill q-pill--warning">Waiting</span>`,
  pillSuccess: `<span class="q-pill q-pill--success">Approved</span>`,
  fieldInput: `<div class="q-field">
  <label class="q-field__label" for="name">Name</label>
  <input class="q-input" id="name" name="name" aria-describedby="name-help">
  <p class="q-field__help" id="name-help">As it appears on the account</p>
</div>`,
  fieldError: `<div class="q-field q-field--error">
  <label class="q-field__label" for="reason">Reason</label>
  <textarea class="q-input" id="reason" name="reason" rows="2" aria-invalid="true" aria-describedby="reason-error"></textarea>
  <p class="q-field__error" id="reason-error">Say why, in a few words</p>
</div>`,
  // Three fields in one form, the middle one with a help line: the next label is as far from the help line as from a
  // plain field . quark-check's form-rhythm rule measures this story.
  fieldsInAForm: `<form>
  <div class="q-field">
    <label class="q-field__label" for="customer">Customer</label>
    <input class="q-input" id="customer" name="customer">
  </div>
  <div class="q-field">
    <label class="q-field__label" for="reference">Your reference</label>
    <input class="q-input" id="reference" name="reference" aria-describedby="reference-help">
    <p class="q-field__help" id="reference-help">A purchase order number, if Finance gave you one.</p>
  </div>
  <div class="q-field">
    <label class="q-field__label" for="note">Note</label>
    <input class="q-input" id="note" name="note">
  </div>
</form>`,
  fieldDisabled: `<div class="q-field">
 <label class="q-field__label" for="seat">Seat</label>
 <input class="q-input" id="seat" name="seat" value="example-account" disabled>
</div>`,
  list: `<ul class="q-list">
  <li><a class="q-list__row" href="#request-1">Write to billing.ts <span class="q-list__meta">2 min ago</span></a></li>
  <li><a class="q-list__row" href="#request-2">Run the migration <span class="q-list__meta">1 hour ago</span></a></li>
</ul>`,
  kv: `<dl class="q-kv">
 <dt>Seat</dt>
 <dd>example-account</dd>
 <dt>Asked</dt>
 <dd>10 October, 14:02</dd>
</dl>`,
  code: `<pre class="q-code" tabindex="0"><code>git push origin main --force</code></pre>`,
  bannerNeutral: `<div class="q-banner" role="status">Checking the request</div>`,
  bannerDanger: `<div class="q-banner q-banner--danger" role="alert">The request was refused</div>`,
  bannerWarning: `<div class="q-banner q-banner--warning" role="status">The guard is stopped</div>`,
  bannerSuccess: `<div class="q-banner q-banner--success" role="status">Approved</div>`,
  segmented: `<div class="q-segmented" role="radiogroup" aria-label="Period">
  <label class="q-segmented__item"><input type="radio" name="period" value="day" checked><span>Day</span></label>
  <label class="q-segmented__item"><input type="radio" name="period" value="week"><span>Week</span></label>
  <label class="q-segmented__item"><input type="radio" name="period" value="month"><span>Month</span></label>
  <label class="q-segmented__item"><input type="radio" name="period" value="year" disabled><span>Year</span></label>
</div>`,
  buttonIcon: `<button class="q-button q-button--quiet q-button--icon" type="button" aria-label="More actions">${icon.more}</button>`,
  linkAction: `<button class="q-button q-button--link" type="button">New place</button>`,
  linkInline: `<button class="q-button q-button--link q-button--inline" type="button">Change</button>`,
  linkDisabled: `<button class="q-button q-button--link" type="button" disabled>New place</button>`,
  compact: `<div class="q-compact">
  <input class="q-input" aria-label="Ticket number" placeholder="Ticket number">
  <button class="q-button" type="button">Find</button>
</div>`,
  statusDot: `<span class="q-status"><span class="q-status__dot q-status__dot--success" aria-hidden="true"></span>Delivered</span>`,
  statusDotTones: `<span class="q-status"><span class="q-status__dot" aria-hidden="true"></span>Draft</span>
<span class="q-status"><span class="q-status__dot q-status__dot--progress" aria-hidden="true"></span>On the road</span>
<span class="q-status"><span class="q-status__dot q-status__dot--warning" aria-hidden="true"></span>Waiting</span>
<span class="q-status"><span class="q-status__dot q-status__dot--danger" aria-hidden="true"></span>Failed</span>`,
  pageHeader: `<header class="q-page-header">
  <div class="q-page-header__heading">
    <h1 class="q-page-header__title">Job J-1042</h1>
    <span class="q-status"><span class="q-status__dot q-status__dot--progress" aria-hidden="true"></span>On the road</span>
  </div>
  <div class="q-page-header__actions">
    <button class="q-button" type="button">Print</button>
    <button class="q-button q-button--primary" type="button">Mark delivered</button>
  </div>
</header>`,
  // Page trail: the trail of the levels above it, in place of Back. Each step
  // after the first starts with its "/" separator; every link carries the chevron, which only a phone shows.
  pageHeaderTrail: `<header class="q-page-header">
  <nav class="q-page-header__trail" aria-label="Breadcrumb">
    <ol class="q-page-header__trail-list">
      <li class="q-page-header__trail-step"><a class="q-page-header__trail-link" href="/customers"><span class="q-page-header__trail-chevron" aria-hidden="true">${icon.left}</span><span class="q-page-header__trail-label">Customers</span></a></li>
      <li class="q-page-header__trail-step"><span class="q-page-header__trail-separator" aria-hidden="true">/</span><a class="q-page-header__trail-link" href="/customers/kestrel"><span class="q-page-header__trail-chevron" aria-hidden="true">${icon.left}</span><span class="q-page-header__trail-label">Kestrel Joinery</span></a></li>
    </ol>
  </nav>
  <div class="q-page-header__heading">
    <h1 class="q-page-header__title">T-5521</h1>
  </div>
</header>`,
  page: `<main class="q-page">
  <header class="q-page-header">
    <div class="q-page-header__heading">
      <h1 class="q-page-header__title">Jobs</h1>
    </div>
  </header>
  <section class="q-card">Fourteen jobs today</section>
  <section class="q-card">Three waiting for a driver</section>
</main>`,
  statusHeader: `<div class="q-status-header q-status-header--success">
  <div class="q-status-header__body">
    <div class="q-status-header__title"><span class="q-status-header__icon">${icon.check}</span><span>Delivered</span></div>
    <div class="q-status-header__detail">14:02</div>
  </div>
</div>`,
  statusHeaderUnderStatusBar: `<div class="q-status-header q-status-header--success q-status-header--under-status-bar">
  <div class="q-status-header__body">
    <div class="q-status-header__title"><span class="q-status-header__icon">${icon.check}</span><span>Delivered</span></div>
  </div>
</div>`,
  rows: `<ul class="q-list">
  <li class="q-list__item q-clickable">
    <div class="q-list__main"><a class="q-row-link" href="#job-1042">J-1042</a><div class="q-list__meta">North yard</div></div>
    <span class="q-status"><span class="q-status__dot q-status__dot--success" aria-hidden="true"></span>Delivered</span>
    <button class="q-button q-button--quiet q-button--icon q-row-control" type="button" aria-label="Actions for J-1042">${icon.more}</button>
    <span class="q-row-chevron">${icon.right}</span>
  </li>
  <li class="q-list__item q-clickable">
    <div class="q-list__main"><a class="q-row-link" href="#job-1043">J-1043</a><div class="q-list__meta">Harbour road</div></div>
    <span class="q-status"><span class="q-status__dot q-status__dot--progress" aria-hidden="true"></span>On the road</span>
    <button class="q-button q-button--quiet q-button--icon q-row-control" type="button" aria-label="Actions for J-1043">${icon.more}</button>
    <span class="q-row-chevron">${icon.right}</span>
  </li>
</ul>`,
  rowsTable: `<table>
  <tbody>
    <tr class="q-clickable">
      <td><a class="q-row-link" href="#job-1042">J-1042</a></td>
      <td><span class="q-status"><span class="q-status__dot q-status__dot--success" aria-hidden="true"></span>Delivered</span></td>
      <td><button class="q-button q-button--quiet q-button--icon q-row-control" type="button" aria-label="Actions for J-1042">${icon.more}</button></td>
    </tr>
  </tbody>
</table>`,
  sidebar: `<nav class="q-sidebar" aria-label="Main">
  <div class="q-sidebar__brand">Example Works</div>
  <div class="q-sidebar__nav">
    <div class="q-sidebar__group">
      <div class="q-sidebar__heading" id="q-sidebar-work">Work</div>
      <ul class="q-sidebar__list" aria-labelledby="q-sidebar-work">
        <li><a class="q-sidebar__item" href="#today"><span class="q-sidebar__icon">${icon.calendar}</span><span class="q-sidebar__label">Today</span></a></li>
        <li><a class="q-sidebar__item" href="#jobs"><span class="q-sidebar__icon">${icon.list}</span><span class="q-sidebar__label">Jobs</span></a></li>
      </ul>
    </div>
    <div class="q-sidebar__group">
      <div class="q-sidebar__heading" id="q-sidebar-manage">Manage</div>
      <ul class="q-sidebar__list" aria-labelledby="q-sidebar-manage">
        <li>
          <a class="q-sidebar__item" href="#people" aria-expanded="true"><span class="q-sidebar__icon">${icon.list}</span><span class="q-sidebar__label">Management</span><span class="q-sidebar__chevron">${icon.down}</span></a>
          <ul class="q-sidebar__children">
            <li><a class="q-sidebar__child" href="#people" aria-current="page"><span class="q-sidebar__label">People</span></a></li>
            <li><a class="q-sidebar__child" href="#places"><span class="q-sidebar__label">Places</span></a></li>
          </ul>
        </li>
      </ul>
    </div>
  </div>
  <ul class="q-sidebar__footer">
    <li><a class="q-sidebar__item" href="#logout"><span class="q-sidebar__icon">${icon.logout}</span><span class="q-sidebar__label">Log out</span></a></li>
  </ul>
</nav>`,
  sidebarSelected: `<nav class="q-sidebar" aria-label="Main">
  <div class="q-sidebar__nav">
    <div class="q-sidebar__group">
      <ul class="q-sidebar__list">
        <li><a class="q-sidebar__item" href="#today" aria-current="page"><span class="q-sidebar__icon">${icon.calendar}</span><span class="q-sidebar__label">Today</span></a></li>
        <li><a class="q-sidebar__item" href="#manage" aria-expanded="false"><span class="q-sidebar__icon">${icon.list}</span><span class="q-sidebar__label">Management</span><span class="q-sidebar__chevron">${icon.down}</span></a></li>
      </ul>
    </div>
  </div>
</nav>`,
  tableBar: `<div class="q-table-bar">
  <div class="q-table-bar__line">
    <input class="q-input q-table-bar__search" type="search" aria-label="Search jobs" placeholder="Search jobs">
    <span class="q-chip"><button class="q-chip__value" type="button" aria-haspopup="dialog">${icon.calendar}<span class="q-chip__text">Date</span>${icon.down}</button></span>
    <span class="q-chip q-chip--set"><button class="q-chip__value" type="button" aria-haspopup="dialog"><span class="q-chip__text">Customer: Harbourline Builders Group</span></button><button class="q-chip__remove" type="button" aria-label="Remove Customer">${icon.close}</button></span>
    <button class="q-button q-button--quiet" type="button">${icon.plus}Filter</button>
    <button class="q-button q-button--link" type="button">Clear</button>
  </div>
  <p class="q-table-bar__count" role="status"><span class="q-table-bar__number">113 jobs</span> <span class="q-table-bar__total">1,511,703 kg</span></p>
</div>`,
  tableBarPhone: `<div class="q-table-bar">
  <div class="q-table-bar__line q-table-bar__line--phone">
    <input class="q-input q-table-bar__search" type="search" aria-label="Search jobs" placeholder="Search jobs">
    <button class="q-button" type="button" aria-haspopup="dialog">${icon.filter}Filters (3)</button>
  </div>
  <div class="q-chips" data-more>
    <span class="q-chip q-chip--set"><button class="q-chip__value" type="button">${icon.calendar}<span class="q-chip__text">Date: This month</span></button></span>
    <span class="q-chip q-chip--set"><button class="q-chip__value" type="button"><span class="q-chip__text">Customer: Harbourline Builders Group</span></button></span>
    <span class="q-chip q-chip--set"><button class="q-chip__value" type="button"><span class="q-chip__text">Status: In progress</span></button></span>
  </div>
  <p class="q-table-bar__count" role="status"><span class="q-table-bar__number">113 jobs</span> <span class="q-table-bar__total">1,511,703 kg</span></p>
</div>`,
  phoneList: `<ul class="q-phone-list" aria-label="People">
  <li><a class="q-phone-row" href="#person-1"><span class="q-phone-row__primary">Alex Morgan</span><span class="q-phone-row__status"><span class="q-status"><span class="q-status__dot q-status__dot--warning" aria-hidden="true"></span>Never logged in</span></span><span class="q-phone-row__chevron" aria-hidden="true">${icon.right}</span></a></li>
  <li><a class="q-phone-row" href="#person-2"><span class="q-phone-row__primary">Carlos Mendes</span><span class="q-phone-row__status"><span class="q-status"><span class="q-status__dot q-status__dot--success" aria-hidden="true"></span>Logged in</span></span><span class="q-phone-row__chevron" aria-hidden="true">${icon.right}</span></a></li>
</ul>`,
  setupChecks: `<ul class="q-checks" tabindex="-1">
  <li><button class="q-check" type="button" aria-label="Location: Off. The office can't see where you are. Tap to turn it on."><span class="q-check__line"><span class="q-check__label">Location</span><span class="q-check__status"><span class="q-status"><span class="q-status__dot q-status__dot--warning" aria-hidden="true"></span>Off</span></span><span class="q-check__chevron" aria-hidden="true">${icon.right}</span></span><span class="q-check__reason">The office can't see where you are. Tap to turn it on.</span></button></li>
  <li><div class="q-check"><span class="q-check__line"><span class="q-check__label">Notifications</span><span class="q-check__status"><span class="q-status"><span class="q-status__dot q-status__dot--success" aria-hidden="true"></span>On</span></span></span></div></li>
</ul>`,
  image: `<a class="q-image" href="image-transparent.png" aria-haspopup="dialog"><img src="image-transparent.png" alt="Request, review and approve, as three steps" width="240" height="150"></a>`,
  imageBare: `<a class="q-image q-image--bare" href="image-screenshot-1.png" aria-haspopup="dialog"><img src="image-screenshot-1.png" alt="The jobs screen" width="240" height="150"></a>`,
  imageLarge: `<a class="q-image" href="image-screenshot-large.png" aria-haspopup="dialog"><img src="image-screenshot-2.png" alt="The approvals screen, full size" width="240" height="150"></a>`,
  imageFill: `<a class="q-image q-image--fill" href="image-screenshot-1.png" aria-haspopup="dialog"><img src="image-screenshot-1.png" alt="The jobs screen, enlarged in the lightbox" width="240" height="150"></a>`,
  imageFillGroup: `<div class="q-image-group">
  <a class="q-image q-image--fill" href="image-screenshot-wide.png" aria-haspopup="dialog"><img src="image-screenshot-wide.png" alt="The jobs screen, wide" width="160" height="64"></a>
  <a class="q-image q-image--fill" href="image-screenshot-1.png" aria-haspopup="dialog"><img src="image-screenshot-1.png" alt="The jobs screen" width="160" height="100"></a>
  <a class="q-image q-image--fill" href="image-transparent.png" aria-haspopup="dialog"><img src="image-transparent.png" alt="Request, review and approve, as three steps" width="160" height="100"></a>
</div>`,
  imageGroup: `<div class="q-image-group">
  <a class="q-image" href="image-screenshot-1.png" aria-haspopup="dialog"><img src="image-screenshot-1.png" alt="The jobs screen" width="160" height="100"></a>
  <a class="q-image" href="image-screenshot-2.png" aria-haspopup="dialog"><img src="image-screenshot-2.png" alt="The approvals screen" width="160" height="100"></a>
  <a class="q-image" href="image-screenshot-3.png" aria-haspopup="dialog"><img src="image-screenshot-3.png" alt="The settings screen" width="160" height="100"></a>
</div>`,
} as const;

export type MarkupName = keyof typeof markup;
