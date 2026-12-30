// The measurements. `measure` runs inside the page (Playwright serialises it), so it is one
// self-contained function: no imports and nothing from this module's scope. It returns, per rule id,
// the findings on the screen as drawn, and marks each offending element with data-quark-check so a
// screenshot can outline it.
//
// Controls are measured on their outer interactive box (Q15): an affix field's wrapper, not its inner
// input; Ant's number field, not its hover-revealed step handles; a select, not its search input; a
// checkbox's label, not its hidden input; a link whose ::after is stretched over a row, by that row.

/**
 * @param {{ rules: string[], phone: boolean, scale: number[] | null, linkColor: string | null,
 * helperSelectors: string[], focusPressed: boolean, builderWords: string[], fontFamilies: string[] }} opts
 */
/**
 * Measures every rule in opts.rules on the page. Returns { found: { rule: findings }, ruleMs: { rule: ms }, facts },
 * where facts is what the rules judged over the whole run read from this screen (across.mjs).
 */
export async function measure(opts) {
  // Each rule's block starts by asking on.has(its id), once, in order: the time from one ask to the next is that rule's.
  const want = new Set(opts.rules);
  const marks = [];
  const on = { has: (id) => (marks.push([id, performance.now()]), want.has(id)) };
  const found = {};
  const marked = [];
  const add = (rule, el, text) => {
    (found[rule] ??= []).push(text);
    if (el) marked.push([el, rule]);
  };
  const W = document.documentElement.clientWidth;
  // Map widgets draw their own tiles and controls; they are not app UI. This list is Quark's, not an app's.
  const IGNORE = ".leaflet-container, .maplibregl-map, .mapboxgl-map, .gm-style";
  const ignored = (el) => !!el.closest(IGNORE);
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const words = (s) => (s || "").trim().replace(/\s+/g, " ");
  const describe = (el) => {
    const label = el.getAttribute("aria-label") || words(el.textContent).slice(0, 40) || el.getAttribute("placeholder") || el.getAttribute("title") || "";
    const cls = typeof el.className === "string" ? el.className.split(/\s+/).filter(Boolean)[0] : "";
    return `${el.tagName.toLowerCase()}${cls ? "." + cls : ""}${label ? ` "${label}"` : ""}`;
  };
  const px = (v) => parseFloat(v) || 0;
  const round = (n) => Math.round(n * 10) / 10;
  // What of a rect is drawn : the rect cut by every box from `from` up to `stop` (both
  // included; never the body, whose overflow belongs to the window) that clips what it holds, or null when
  // nothing of it is left. A box clips an axis when its overflow on that axis is hidden, clip, auto or
  // scroll, and both axes when it has contain: paint (strict and content include it), each at its padding
  // box. A box with display: contents or display: inline clips nothing (overflow does not apply to it, and
  // the first measures 0 by 0), so it is passed over. A clip-path cuts only when it is inset() with
  // non-negative lengths or percentages and the default border-box reference, at that inset of the border
  // box; any other clip-path (a negative inset, another shape, another reference box) is not taken as a
  // cut, so what it might hide is still measured. Text cut with an ellipsis is the common case; an image, a
  // control or a slide in a clipping box is the same. The walk follows DOM parents, not containing blocks:
  // content laid out absolute or fixed can escape a clip its DOM parent draws. content-inset does not
  // measure such content; page-width does, so a fixed strip inside an overflow: hidden box is taken as cut
  // there (a known gap, left as it is). Used by page-width, one-line-rows and content-inset.
  const CLIPS = /^(hidden|clip|auto|scroll)$/;
  // The inset an inset() clip-path cuts at, as [top, right, bottom, left] px, or null when it is not one we cut at.
  const insetCut = (clipPath, r) => {
    const m = clipPath.match(/^inset\(([^()]*)\)(?:\s+border-box)?$/);
    if (!m) return null;
    const parts = m[1].split(/\s+round\s+/)[0].trim().split(/\s+/);
    if (parts.length < 1 || parts.length > 4) return null;
    const [t, rt = t, b = t, l = rt] = parts;
    const out = [[t, r.height], [rt, r.width], [b, r.height], [l, r.width]].map(([v, of]) => {
      const n = v.match(/^([\d.]+)(px|%)?$/);
      if (!n || (n[2] === undefined && parseFloat(n[1]) !== 0)) return null;
      return n[2] === "%" ? (parseFloat(n[1]) / 100) * of : parseFloat(n[1]);
    });
    return out.every((v) => v !== null) ? out : null;
  };
  const visibleRect = (rect, from, stop) => {
    let v = { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left };
    for (let a = from; a && a !== document.body; a = a === stop ? null : a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.display === "contents" || cs.display === "inline") continue;
      const paint = /\b(paint|strict|content)\b/.test(cs.contain);
      const x = paint || CLIPS.test(cs.overflowX);
      const y = paint || CLIPS.test(cs.overflowY);
      const path = cs.clipPath && cs.clipPath !== "none" ? cs.clipPath : null;
      if (!x && !y && !path) continue;
      const r = a.getBoundingClientRect();
      const inner = { top: r.top + px(cs.borderTopWidth), right: r.right - px(cs.borderRightWidth), bottom: r.bottom - px(cs.borderBottomWidth), left: r.left + px(cs.borderLeftWidth) };
      if (x) { v.left = Math.max(v.left, inner.left); v.right = Math.min(v.right, inner.right); }
      if (y) { v.top = Math.max(v.top, inner.top); v.bottom = Math.min(v.bottom, inner.bottom); }
      const cut = path && insetCut(path, r);
      if (cut) v = { top: Math.max(v.top, r.top + cut[0]), right: Math.min(v.right, r.right - cut[1]), bottom: Math.min(v.bottom, r.bottom - cut[2]), left: Math.max(v.left, r.left + cut[3]) };
    }
    return v.right - v.left > 0 && v.bottom - v.top > 0 ? v : null;
  };
  // A data table: not a key-value list (Ant Descriptions), not a date picker's calendar, not layout.
  const NOT_DATA = ".ant-descriptions, .ant-picker-dropdown, .ant-picker-panel, [role=presentation], [role=none]";
  // The column's heading (cell-overlap's and text-fit's): the header cell whose span holds the cell's left edge, from
  // the last header row up, so a colspan in the row, a grouped header or a heading spanning two rows still names the
  // right column. A cell squeezed to 1px or less spans nothing, so in a row with as many cells as the header's last
  // row it is the header cell in the same place.
  const headerCell = (cell, c) => {
    const head = cell.closest("table")?.querySelector("thead") ?? cell.closest(".ant-table")?.querySelector(".ant-table-header thead");
    if (!head) return null;
    const rows = [...head.querySelectorAll(":scope > tr")].reverse();
    if (c.width <= 1 && rows[0]?.children.length === cell.parentElement.children.length) return rows[0].children[cell.cellIndex];
    const holds = (h) => { const r = h.getBoundingClientRect(); return r.left <= c.left + 1 && r.right > c.left + 1; };
    return rows.map((tr) => [...tr.children].find(holds)).find(Boolean) ?? null;
  };
  const heading = (cell, c) => words(headerCell(cell, c)?.textContent).slice(0, 30) || `column ${[...cell.parentElement.children].indexOf(cell) + 1}`;


  if (on.has("page-width")) {
    const frames = [...document.querySelectorAll("body *")].filter((el) => {
      const cs = getComputedStyle(el);
      return (cs.overflowX === "auto" || cs.overflowX === "scroll") && el.scrollWidth > el.clientWidth + 1;
    });
    const inFrame = (el) => frames.some((f) => f !== el && f.contains(el));
    const sw = document.documentElement.scrollWidth;
    if (sw > W + 1) add("page-width", null, `the page is ${sw}px wide in a ${W}px window`);
    const OVERLAY = ".ant-drawer, .ant-modal-wrap, .ant-select-dropdown, .ant-dropdown, .ant-popover, .ant-tooltip, .ant-picker-dropdown, .ant-message, .ant-notification";
    for (const el of document.body.querySelectorAll("*")) {
      if (!vis(el) || ignored(el) || inFrame(el) || el.closest(OVERLAY)) continue;
      const r = el.getBoundingClientRect();
      if (r.right <= W + 1 || r.width >= W * 3) continue;
      // Cut inside the window by a box that clips it (overflow, contain: paint): not drawn past the edge.
      const d = visibleRect(r, el.parentElement, null);
      if (!d || d.right <= W + 1) continue;
      const pr = el.parentElement?.getBoundingClientRect();
      if (pr && pr.right > W + 1 && el.parentElement !== document.body) continue;
      add("page-width", el, `${describe(el)} reaches ${Math.round(r.right)}px in a ${W}px window`);
    }
  }

  // How a box draws a visible boundary (content-inset's and text-fit's): a border on all four sides, a shadow, or a
  // background other than its backdrop's.
  const SIDES = ["top", "right", "bottom", "left"];
  const prop = (cs, p) => cs.getPropertyValue(p);
  const alpha = (c) => {
    if (!c || c === "transparent") return 0;
    const slash = c.match(/\/\s*([\d.]+)(%?)\s*\)$/);
    if (slash) return parseFloat(slash[1]) / (slash[2] ? 100 : 1);
    const m = c.match(/^rgba\(([^)]*)\)$/);
    return m ? parseFloat(m[1].split(",")[3]) : 1;
  };
  const backdrop = (el) => {
    for (let a = el; a; a = a.parentElement) {
      const c = getComputedStyle(a).backgroundColor;
      if (alpha(c) > 0) return c;
    }
    return "rgb(255, 255, 255)";
  };
  // How a box is bounded, or null: a border on all four sides, a shadow (an outer one, or a ring)
  // or a background other than its backdrop's.
  const bounded = (el, cs) => {
    if (SIDES.every((s) => px(prop(cs, `border-${s}-width`)) > 0 && !/none|hidden/.test(prop(cs, `border-${s}-style`)) && alpha(prop(cs, `border-${s}-color`)) > 0)) return "border";
    if (cs.boxShadow !== "none") {
      const drawn = cs.boxShadow.split(/,(?![^(]*\))/).some((l) => {
        const colour = l.match(/(rgba?|color|oklch|oklab|lab|lch|hsla?)\([^)]*\)/)?.[0] ?? "";
        const [, , blur = 0, spread = 0] = (l.replace(colour, "").match(/-?[\d.]+px/g) ?? []).map(px);
        return alpha(colour || "black") > 0 && (blur > 0 || spread > 0);
      });
      if (drawn) return "shadow";
    }
    if (alpha(cs.backgroundColor) > 0 && cs.backgroundColor !== backdrop(el.parentElement)) return "background";
    return null;
  };

  // The outer interactive box of a control part.
  const WRAPPER = ".ant-input-affix-wrapper, .ant-input-number, .ant-select, .ant-picker, .ant-checkbox-wrapper, .ant-radio-wrapper, .ant-radio-button-wrapper, .ant-switch, .ant-segmented-item, .ant-mentions, .ant-cascader, .ant-tree-select";
  const outerBox = (el) => {
    if (el.closest(".ant-input-number-handler-wrap, .ant-input-number-actions")) return el.closest(".ant-input-number") ?? el;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.getAttribute("role") === "combobox") {
      const w = el.closest(WRAPPER);
      if (w) return w;
      const label = el.closest("label");
      if (label && el.type !== "text") return label;
    }
    // A stretched link's own box is the row it is stretched over. A control that is itself positioned holds its pseudo-element.
    for (const pseudo of getComputedStyle(el).position === "static" ? ["::after", "::before"] : []) {
      const cs = getComputedStyle(el, pseudo);
      if (cs.content !== "none" && cs.position === "absolute" && el.offsetParent) return el.offsetParent;
    }
    return el;
  };

  // The least size of a target, 24 by 24 (WCAG 2.5.8). content-inset reads it too: a bounded box no taller
  // than this, holding one line, is a chip or a badge.
  const TARGET = 24;


  if (on.has("target-size")) {
    const SEL = "button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=menuitem], [role=tab], [role=checkbox], [role=radio], [role=switch], [role=option], [role=combobox]";
    const boxes = new Map();
    for (const el of document.querySelectorAll(SEL)) {
      if (ignored(el)) continue;
      const box = outerBox(el);
      if (!vis(box) || boxes.has(box)) continue;
      // A target inside another target (an icon button in a row link) is its own target; a part inside its box is not.
      boxes.set(box, el);
    }
    const inline = (el) => {
      if (el.tagName !== "A" || getComputedStyle(el).display !== "inline") return false;
      const p = el.parentElement;
      return !!p && words(p.textContent).length > words(el.textContent).length + 3;
    };
    const all = [...boxes.keys()].map((b) => ({ b, r: b.getBoundingClientRect() }));
    // Ant gives a tab's role to its words and takes the press on the box around them, so that box is the tab's size.
    const pressed = (b, r) => (b.matches(".ant-tabs-tab-btn") ? b.closest(".ant-tabs-tab")?.getBoundingClientRect() ?? r : r);
    const small = all.filter(({ b, r }) => (pressed(b, r).width < TARGET - 0.01 || pressed(b, r).height < TARGET - 0.01) && !inline(boxes.get(b)));
    const centre = (r) => [r.left + r.width / 2, r.top + r.height / 2];
    const distToRect = ([x, y], r) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    // A target counts as a neighbour only where it can be touched. One a dialog or drawer is drawn over (a list's row
    // links under the detail drawer open on it) is no target there: while a modal dialog or drawer is open, only
    // what is inside it is touched (as for covered below), and where the window shows the target some point of its box
    // must hit it or a part of it. A target past the window cannot be hit-tested and counts unless a modal is open.
    const modals = [...document.querySelectorAll("[aria-modal=true], dialog:modal, .ant-modal-wrap, .ant-drawer-open")].filter(vis);
    const reached = new Map();
    const touchable = (o) => {
      if (!reached.has(o.b)) {
        const { left, right, top, bottom } = o.r;
        const pts = [[(left + right) / 2, (top + bottom) / 2], [left + 2, top + 2], [right - 2, top + 2], [left + 2, bottom - 2], [right - 2, bottom - 2]].filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < innerHeight);
        const under = modals.length > 0 && !modals.some((m) => m.contains(o.b));
        reached.set(o.b, !under && (!pts.length || pts.some(([x, y]) => { const hit = document.elementFromPoint(x, y); return !!hit && o.b.contains(hit); })));
      }
      return reached.get(o.b);
    };
    for (const s of small) {
      const c = centre(s.r);
      const crowded = all.some((o) => o.b !== s.b && !o.b.contains(s.b) && !s.b.contains(o.b) && (distToRect(c, o.r) < 12 || (small.includes(o) && Math.hypot(c[0] - centre(o.r)[0], c[1] - centre(o.r)[1]) < 24)) && touchable(o));
      if (crowded) add("target-size", s.b, `${describe(s.b)} is ${round(s.r.width)}x${round(s.r.height)}`);
    }
  }


  // The elements a user types or picks a value in (field-16px and title-size).
  const EDITABLE = "input, textarea, select, [contenteditable=''], [contenteditable=true]";
  const SKIP = /^(checkbox|radio|range|color|file|submit|button|image|reset|hidden)$/;

  if (on.has("field-16px") && opts.phone) {
    for (const el of document.querySelectorAll(EDITABLE)) {
      if (ignored(el) || (el.tagName === "INPUT" && SKIP.test(el.type)) || el.readOnly || el.disabled) continue;
      if (!vis(outerBox(el))) continue;
      const fs = px(getComputedStyle(el).fontSize);
      if (fs < 15.99) add("field-16px", outerBox(el), `${describe(el)} is ${fs}px`);
    }
  }


  if (on.has("compound-parity")) {
    const textOf = (part) => part.matches("input, textarea") ? part : part.querySelector("input:not([type=hidden]), textarea, .ant-select-selection-item, .ant-select-content, .ant-select-selection-placeholder, .ant-btn > span:not(.ant-btn-icon), .ant-input-group-addon") ?? part;
    const check = (group, label, parts) => {
      const ps = parts.filter(vis);
      if (ps.length < 2) return;
      const hs = [...new Set(ps.map((p) => Math.round(p.getBoundingClientRect().height)))];
      const textParts = ps.filter((p) => words(p.textContent) || p.querySelector("input, textarea") || p.matches("input, textarea"));
      const fs = [...new Set(textParts.map((p) => getComputedStyle(textOf(p)).fontSize))];
      if (Math.max(...hs) - Math.min(...hs) > 1 || fs.length > 1) add("compound-parity", group, `${label}: heights ${hs.join("/")}px, text ${fs.join("/")}`);
    };
    const done = new Set();
    for (const g of document.querySelectorAll(".ant-space-compact")) {
      if (ignored(g) || done.has(g)) continue;
      done.add(g);
      check(g, "compact group", [...g.children].map((c) => (c.matches(".ant-space-compact-item, .ant-space-item") && c.firstElementChild ? c.firstElementChild : c)).map(outerBox));
    }
    for (const g of document.querySelectorAll(".ant-input-group")) {
      if (ignored(g)) continue;
      check(g, "field with addon", [...g.children].map(outerBox));
    }
    for (const g of document.querySelectorAll(".ant-otp")) if (!ignored(g)) check(g, "code input", [...g.querySelectorAll("input")].map((i) => i.closest(".ant-input, .ant-otp-input") ?? i));
    for (const g of document.querySelectorAll(".ant-picker-range")) if (!ignored(g)) check(g, "date range", [...g.querySelectorAll(".ant-picker-input")]);
    // Buttons side by side in one group (two or more buttons as the only children of a row, at most
    // 8px apart) are one visual control: the same height, text size, weight and corner radius.
    for (const g of document.querySelectorAll("body *")) {
      if (ignored(g) || g.closest(".ant-space-compact, .ant-input-group, .ant-modal-footer, .ant-popconfirm, .ant-picker-dropdown, .ant-pagination")) continue;
      const kids = [...g.children].filter(vis);
      if (kids.length < 2 || !kids.every((k) => k.matches("button, .ant-btn, .q-button") || (k.children.length === 1 && k.firstElementChild.matches("button, .ant-btn, .q-button")))) continue;
      const buttons = kids.map((k) => (k.matches("button, .ant-btn, .q-button") ? k : k.firstElementChild));
      const rs = buttons.map((b) => b.getBoundingClientRect());
      // One line: each button overlaps the previous one vertically and sits just to its right.
      if (!rs.every((r, i) => i === 0 || (Math.min(r.bottom, rs[i - 1].bottom) - Math.max(r.top, rs[i - 1].top) > 0 && r.left >= rs[i - 1].right - 0.5 && r.left - rs[i - 1].right <= 8.5))) continue;
      const css = buttons.map((b) => getComputedStyle(b));
      const differs = [
        ["heights", rs.map((r) => Math.round(r.height))],
        ["text", css.map((c) => c.fontSize)],
        ["weights", css.map((c) => c.fontWeight)],
        ["corners", css.map((c) => c.borderTopLeftRadius)],
      ].filter(([, vals]) => new Set(vals).size > 1);
      if (differs.length) add("compound-parity", g, `buttons in one group: ${differs.map(([what, vals]) => `${what} ${[...new Set(vals)].join("/")}`).join(", ")}`);
    }
  }


  if (on.has("link-style")) {
    let expected = null;
    const probe = document.createElement("span");
    document.body.appendChild(probe);
    for (const v of opts.linkColor ? [opts.linkColor] : ["var(--q-color-link)", "var(--q-color-primary)", "var(--ant-color-link)", "var(--ant-color-primary)"]) {
      probe.style.color = v.startsWith("var(") ? v.replace(/\)$/, ", rgb(1, 2, 3))") : v;
      const c = getComputedStyle(probe).color;
      if (probe.style.color && c !== "rgb(1, 2, 3)") { expected = c; break; }
    }
    probe.remove();
    // Settle the layout the probe left behind now, so its time is this rule's and not the next one's.
    void document.body.offsetHeight;
    const NOT_LINK = "nav, [role=navigation], [role=menu], [role=menubar], [role=tablist], .ant-menu, .ant-tabs-nav, .ant-pagination, .ant-breadcrumb, .ant-dropdown, .ant-steps, .ant-anchor, .ant-btn:not(.ant-btn-link):not(.ant-btn-variant-link)";
    const links = [...document.querySelectorAll("a[href], .ant-btn-link, .ant-btn-variant-link")].filter((el) => {
      if (!vis(el) || ignored(el) || el.closest(NOT_LINK) || !words(el.textContent)) return false;
      if (el.disabled || el.classList.contains("ant-btn-dangerous") || el.classList.contains("ant-btn-color-dangerous")) return false;
      if (el instanceof SVGElement) return false; // a link in a drawing is a shape or its label, not a text link
      if (el.tagName === "A" && !el.matches(".ant-btn") && !/^inline/.test(getComputedStyle(el).display)) return false; // a block link is a row or a card, not a text link
      return true;
    });
    for (const el of links) {
      const cs = getComputedStyle(el);
      const textEls = [el, ...el.querySelectorAll("*")].filter((c) => [...c.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
      const underlined = textEls.length > 0 && textEls.every((c) => {
        for (let a = c; a; a = a === el ? null : a.parentElement) if (getComputedStyle(a).textDecorationLine.includes("underline")) return true;
        return false;
      });
      const colourOk = !expected || textEls.every((c) => getComputedStyle(c).color === expected);
      if (!underlined || !colourOk) add("link-style", el, `${describe(el)}: ${colourOk ? "" : `colour ${cs.color}, not ${expected}`}${!colourOk && !underlined ? "; " : ""}${underlined ? "" : "no underline"}`);
    }
  }


  if (on.has("helper-slot-action")) {
    const slots = [".ant-form-item-extra", ".ant-form-item-explain", ".q-field__help", ".q-field__error", "[data-quark-slot=help]", ...opts.helperSelectors].join(", ");
    // Something you can press: a link or button, or anything showing the pointer (a click handler on a span).
    for (const el of document.querySelectorAll(`:is(${slots}) *`)) {
      if (!vis(el) || ignored(el)) continue;
      const pressable = el.matches("a[href], button, [role=button], [role=link]") || (getComputedStyle(el).cursor === "pointer" && getComputedStyle(el.parentElement).cursor !== "pointer");
      if (pressable && !el.parentElement.closest("a[href], button, [role=button], [role=link]")) add("helper-slot-action", el, `${describe(el)} in a field's helper text`);
    }
  }


  if (on.has("field-prose")) {
    const SENTENCE_END = /[.!?](?=[\s)\]"'”’]|$)|[。！？]/g;
    // Words whose full stop marks an abbreviation, not the end of a sentence. Record lines carry company and reference
    // abbreviations ("Tan Haulage Pte. Ltd.", "Ref. 4471"), which are not prose. Matched as a whole word, any case.
    const ABBREVIATIONS = ["Pte", "Ltd", "Co", "Inc", "Bhd", "No", "Ref", "St", "approx", "e.g", "i.e", "etc"];
    const ABBREVIATED = new RegExp(`(?<![\\p{L}.])(?:${ABBREVIATIONS.map((w) => w.replace(".", "\\.")).join("|")})$`, "iu");
    const prose = (text) => [...text.matchAll(SENTENCE_END)].some((m) => m[0] !== "." || !ABBREVIATED.test(text.slice(0, m.index)));
    const lines = [...document.querySelectorAll(".ant-form-item-extra")];
    for (const explain of document.querySelectorAll(".ant-form-item-explain")) {
      const parts = explain.children.length ? [...explain.children] : [explain];
      for (const line of parts) if (!line.matches(".ant-form-item-explain-error, .ant-form-item-explain-warning")) lines.push(line);
    }
    for (const el of lines) {
      if (!vis(el) || ignored(el)) continue;
      const text = words(el.innerText);
      if (prose(text)) add("field-prose", el, `"${text.slice(0, 160)}" is a sentence under a field. Fix: remove it, or move what a user needs once into a tooltip on the field's label (an InfoButton beside it on a phone)`);
    }
  }


  if (on.has("row-open-button")) {
    const ROW = "tr, [role=row], .ant-list-item, .q-list > li, .qr-list > li";
    for (const el of document.querySelectorAll(`:is(${ROW}) :is(button, [role=button], a[href])`)) {
      if (!vis(el) || ignored(el)) continue;
      const name = words(el.getAttribute("aria-label") || el.textContent || el.getAttribute("title"));
      if (/^(view|open|details|show details)\b/i.test(name) || el.querySelector(".anticon-eye, [data-icon=eye]")) add("row-open-button", el, `${describe(el)} opens the record from a button on the row`);
    }
    // A row is clickable when it shows the pointer or carries a click handler: a DOM onclick, or React's
    // onClick prop (read from React's props key on the element, which is how Ant's onRow attaches it).
    // Ant's table puts its own onClick on every row, so for an Ant row the question is whether the
    // table's onRow gives this row an onClick: read from React's fiber, walking up to the Table.
    const handler = (el) => {
      if (el.hasAttribute("onclick")) return true; // (the onclick property is not used: libraries set it on every row)
      const fiberKey = Object.keys(el).find((k) => k.startsWith("__reactFiber$"));
      if (el.classList.contains("ant-table-row") && fiberKey) {
        let record;
        let index;
        for (let f = el[fiberKey]; f; f = f.return) {
          const p = f.memoizedProps;
          if (!p || typeof p !== "object") continue;
          if (record === undefined && "record" in p) { record = p.record; index = p.index; }
          if (typeof p.onRow === "function") {
            try { return typeof p.onRow(record, index)?.onClick === "function"; } catch { return false; }
          }
        }
        return false;
      }
      const key = Object.keys(el).find((k) => k.startsWith("__reactProps$"));
      return !!(key && el[key] && typeof el[key].onClick === "function");
    };
    for (const row of document.querySelectorAll("tbody > tr, [role=row], .ant-list-item, .qr-list > li")) {
      if (!vis(row) || ignored(row) || row.closest("thead") || (getComputedStyle(row).cursor !== "pointer" && !handler(row))) continue;
      const first = row.querySelector(":scope > td, :scope > [role=cell], :scope > [role=gridcell]");
      if (!(first ?? row).querySelector("a[href]")) add("row-open-button", row, `${describe(row)} is clickable but has no link in its ${first ? "first cell" : "content"}`);
    }
  }


  if (on.has("one-line-rows")) {
    for (const tbody of document.querySelectorAll("tbody")) {
      if (!vis(tbody) || ignored(tbody) || tbody.closest(NOT_DATA)) continue;
      const rows = [...tbody.children].filter((r) => r.tagName === "TR" && vis(r) && !r.matches(".ant-table-placeholder, .ant-table-expanded-row, .ant-table-measure-row, [aria-hidden=true]"));
      let wrapped = 0;
      let firstText = "";
      for (const row of rows) {
        const wraps = [...row.children].some((td) => {
          const tops = [];
          const walker = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            if (!n.textContent.trim() || !n.parentElement || !vis(n.parentElement)) continue;
            const range = document.createRange();
            range.selectNodeContents(n);
            // A line cut away by a clipping box (a cell clamped to one line) is not drawn.
            for (const r of range.getClientRects()) if (r.width > 0 && visibleRect(r, n.parentElement, td)) tops.push(r);
          }
          if (tops.length < 2) return false;
          const lh = Math.min(...tops.map((r) => r.height));
          const lines = tops.map((r) => r.top).sort((a, b) => a - b);
          return lines.at(-1) - lines[0] > lh * 0.6;
        });
        if (wraps) { wrapped += 1; firstText ||= words(row.textContent).slice(0, 50); if (wrapped === 1) marked.push([row, "one-line-rows"]); }
      }
      if (wrapped) add("one-line-rows", null, `${wrapped} of ${rows.length} rows run to a second line, first: "${firstText}"`);
    }
  }


  if (on.has("numbers-right")) {
    const NUMBER = /^[-+−]?(?:[A-Z]{1,3}\$\s?|[$£€¥]\s?|[A-Z]{3}\s)?\d[\d,]*(?:\.\d+)?(?:\s?(?:%|kg|g|t|tonnes?|km|m|mi|min|mins|h|hr|hrs|s|l|L|ml|pcs))?$/;
    for (const td of document.querySelectorAll("tbody td, [role=cell], [role=gridcell]")) {
      const t = words(td.textContent);
      if (!NUMBER.test(t) || !vis(td) || ignored(td) || td.closest(NOT_DATA)) continue;
      const align = getComputedStyle(td).textAlign;
      if (align === "right" || align === "end") continue;
      // Content pushed to the right edge some other way (flex end) counts as right-aligned.
      const range = document.createRange();
      range.selectNodeContents(td);
      const cr = range.getBoundingClientRect();
      const tr = td.getBoundingClientRect();
      if (tr.right - px(getComputedStyle(td).paddingRight) - cr.right < 2) continue;
      add("numbers-right", td, `"${t}" is aligned ${align}`);
    }
  }


  if (on.has("symbol-icons")) {
    const SYMBOL = /[\p{Extended_Pictographic}\p{So}←-⇿✀-➿■-◿⋮⋯]/u;
    const ALLOWED = new Set(["©", "®", "™", "°", "℃", "℉", "№"]);
    // Angle quotation marks quote words in several languages, so they count only alone in a control with no words.
    const ANGLES = /^[‹›«»]+$/;
    const LETTER = /\p{L}/u;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || el.closest("script, style, svg, code, pre, kbd") || ignored(el) || !vis(el)) continue;
      const alone = n.textContent.trim();
      const control = el.closest("a, button, [role=button]");
      const m = ANGLES.test(alone) && control && !LETTER.test(control.textContent) ? alone : [...n.textContent].find((ch) => SYMBOL.test(ch) && !ALLOWED.has(ch));
      if (m) add("symbol-icons", el, `"${m}" in "${words(n.textContent).slice(0, 30)}"`);
    }
  }

  // Ant's layout components are measured like an app's own containers; the internals of Ant's other
  // components are the system's and are skipped (spacing-scale and content-inset).
  const LAYOUT = /^ant-(app|flex|space|space-item|row|col(-\d+)?|layout|layout-content|layout-sider-children|card-body|drawer-body|modal-body|form|tabs-tabpane|typography)$/;
  const antInternal = (el) => {
    const ant = (typeof el.className === "string" ? el.className.split(/\s+/) : []).filter((c) => c.startsWith("ant-"));
    return ant.length > 0 && !ant.some((c) => LAYOUT.test(c));
  };


  if (on.has("spacing-scale")) {
    let scale = opts.scale;
    if (!scale) {
      const root = getComputedStyle(document.documentElement);
      const steps = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => root.getPropertyValue(`--q-space-${n}`).trim()).filter((v) => /^\d+(\.\d+)?px$/.test(v)).map(px);
      scale = steps.length ? [0, ...steps] : [0, 4, 8, 12, 16, 24, 32];
    }
    // A gap made by an auto margin is the layout distributing free space, not a spacing step.
    const auto = (el, side) => {
      try { return String(el.computedStyleMap().get(`margin-${side}`)) === "auto"; } catch { return false; }
    };
    const onScale = (g) => scale.some((s) => Math.abs(g - s) < 0.5);
    const PAGE_HEADER = ".q-page-header, .qr-page-header";
    const isHeader = (el) => el.matches(PAGE_HEADER) || (el.childElementCount === 1 && el.firstElementChild.matches(PAGE_HEADER));
    const SECTION = "section, article";
    // An empty aria-hidden block is a spacer, such as the room PageHeader keeps at phone width for its
    // fixed action bar: not a page section.
    const spacer = (el) => el.getAttribute("aria-hidden") === "true" && !words(el.textContent);
    const pageSections = (box, a, b) => !spacer(a) && !spacer(b) && (box.matches(".q-page") || isHeader(a) || (a.matches(SECTION) && b.matches(SECTION)));
    const inFlow = (el) => {
      const cs = getComputedStyle(el);
      return cs.position !== "absolute" && cs.position !== "fixed" && cs.display !== "inline" && cs.display !== "contents" && cs.float === "none";
    };
    const gapValue = (v) => (v === "normal" ? 0 : px(v));
    for (const box of document.body.querySelectorAll("*")) {
      if (!vis(box) || ignored(box) || antInternal(box) || box.closest("svg, table")) continue;
      const cs = getComputedStyle(box);
      const flex = /flex/.test(cs.display);
      const grid = /grid/.test(cs.display);
      if (flex || grid) {
        const off = [["row gap", cs.rowGap], ["column gap", cs.columnGap]].filter(([, v]) => !onScale(gapValue(v)));
        for (const [prop, v] of off) add("spacing-scale", box, `${describe(box).slice(0, 50)} sets a ${prop} of ${v}`);
        if (off.length) continue;
      }
      const kids = [...box.children].filter((k) => vis(k) && inFlow(k));
      if (kids.length < 2) continue;
      if ([...box.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue; // running text
      if (/space-(between|around|evenly)/.test(cs.justifyContent) && flex) continue; // free space shared out
      const across = flex ? !cs.flexDirection.startsWith("column") : null;
      for (let i = 1; i < kids.length; i++) {
        const a = kids[i - 1].getBoundingClientRect();
        const b = kids[i].getBoundingClientRect();
        let gap = null;
        let where = "";
        if (across !== true && b.top >= a.bottom - 0.5 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0) {
          if (auto(kids[i - 1], "bottom") || auto(kids[i], "top")) continue;
          gap = b.top - a.bottom;
          where = "above";
        } else if (across !== false && b.left >= a.right - 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0) {
          if (auto(kids[i - 1], "right") || auto(kids[i], "left")) continue;
          gap = b.left - a.right;
          where = "before";
        }
        if (gap === null) continue;
        if (where === "above" && Math.abs(gap) < 0.5 && pageSections(box, kids[i - 1], kids[i])) {
          const under = isHeader(kids[i - 1]) ? `directly under the page header ${describe(kids[i - 1]).slice(0, 40)}` : `between page sections, under ${describe(kids[i - 1]).slice(0, 40)}`;
          add("spacing-scale", kids[i], `0px ${under}: ${describe(kids[i])} in ${describe(box).slice(0, 40)}; set the parent stack's gap`);
          continue;
        }
        if (grid || onScale(gap)) continue; // a grid's spacing is its gap values, checked above
        add("spacing-scale", kids[i], `${round(gap)}px ${where} ${describe(kids[i])} in ${describe(box).slice(0, 40)}`);
      }
    }
  }


  if (on.has("content-inset")) {
    const space2 = getComputedStyle(document.documentElement).getPropertyValue("--q-space-2").trim();
    const least = /^\d+(\.\d+)?px$/.test(space2) ? px(space2) : 8;
    // Controls: never containers, and nothing inside one is.
    const CONTROL = `button, input, select, textarea, summary, [role=textbox], [role=combobox], [role=listbox], [role=option], [role=tab], [role=menuitem], [role=switch], [role=checkbox], [role=radio], [role=slider], [role=progressbar], [role=tooltip], [role=separator], .ant-btn, ${WRAPPER}, .ant-segmented, .ant-tag, .ant-avatar, .ant-badge, .q-button, .q-pill, .q-input, .q-chip, .qr-chip, .q-segmented`;
    const INSIDE_NOTHING = `svg, table, ${CONTROL}, nav, [role=navigation], [role=tablist], [role=menubar]`;
    const REPLACED = "img, svg, canvas, video, picture, iframe, object, input, select, textarea";
    const SKIP = `hr, .ant-divider, .ant-card-head, .ant-card-cover, .ant-card-actions, ${IGNORE}`;
    const HOSTED = "table, [role=table], [role=grid], [role=treegrid], [role=list], ul, ol, .ant-table-wrapper, .ant-table, .ant-list, .q-list";
    const padding = (el, s) => px(prop(getComputedStyle(el), `padding-${s}`));
    const flushHost = (box, el) => {
      if (box.matches(".q-card--flush")) return true;
      const body = el.closest(".ant-card-body");
      return box.matches(".ant-card") && !!body && box.contains(body) && SIDES.every((s) => padding(body, s) === 0);
    };
    // A text's glyphs as drawn: each line cut by every clipping box from its own element up to the container.
    // Text cut with an ellipsis ends, ellipsis included, at the content box of the block it is laid out in
    // (the nearest box from its element up that is not inline or contents), so when that block clips across
    // and its text-overflow is not clip, the line is cut there too, inside the block's padding.
    const ellipsisCut = (el) => {
      let blk = el;
      while (blk && blk !== document.body && /^(inline|contents)$/.test(getComputedStyle(blk).display)) blk = blk.parentElement;
      if (!blk || blk === document.body) return null;
      const cs = getComputedStyle(blk);
      if (cs.textOverflow === "clip" || !CLIPS.test(cs.overflowX)) return null;
      const r = blk.getBoundingClientRect();
      return { left: r.left + px(cs.borderLeftWidth) + px(cs.paddingLeft), right: r.right - px(cs.borderRightWidth) - px(cs.paddingRight) };
    };
    const glyphs = (el, box) => {
      const range = document.createRange();
      const cut = ellipsisCut(el);
      const atCut = (v) => {
        if (!v || !cut) return v;
        const w = { ...v, left: Math.max(v.left, cut.left), right: Math.min(v.right, cut.right) };
        return w.right - w.left > 0 ? w : null;
      };
      const rs = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).flatMap((n) => { range.selectNodeContents(n); return [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0).map((r) => atCut(visibleRect(r, el, box))).filter(Boolean); });
      if (!rs.length) return null;
      return { top: Math.min(...rs.map((r) => r.top)), right: Math.max(...rs.map((r) => r.right)), bottom: Math.max(...rs.map((r) => r.bottom)), left: Math.min(...rs.map((r) => r.left)) };
    };
    // What is drawn inside a bounded box: { el, b, edge } for each text, replaced element and box that is
    // itself bounded; edge marks a box (not a text), which may be a band or marked full-bleed.
    const contentOf = (box) => {
      const out = [];
      const text = (el) => { const g = glyphs(el, box); if (g) out.push({ el, b: g, edge: false }); };
      const walk = (el) => {
        for (const k of el.children) {
          if (k.matches(SKIP) || (k.matches(HOSTED) && flushHost(box, k))) continue;
          const cs = getComputedStyle(k);
          if (cs.display === "none" || cs.position === "absolute" || cs.position === "fixed") continue;
          if (cs.display !== "contents" && !vis(k)) continue;
          if (k.matches(REPLACED) || k.hasAttribute("data-quark-bleed") || (cs.display !== "contents" && bounded(k, cs))) {
            // A box as drawn: cut by the clipping boxes it sits in, up to the container; wholly cut away, it is not drawn.
            const b = visibleRect(k.getBoundingClientRect(), k.parentElement, box);
            if (b) out.push({ el: k, b, edge: true });
            continue;
          }
          text(k);
          walk(k);
        }
      };
      text(box);
      walk(box);
      return out;
    };
    for (const box of document.body.querySelectorAll("*")) {
      if (!vis(box) || ignored(box) || box.closest(INSIDE_NOTHING) || box.matches(`${SKIP}, .ant-layout`)) continue;
      if (antInternal(box) && !box.matches(".ant-card")) continue;
      const cs = getComputedStyle(box);
      if (/^inline|^contents$|^table|^none$/.test(cs.display)) continue;
      const how = bounded(box, cs);
      if (!how) continue;
      const items = contentOf(box);
      if (!items.length) continue;
      const r = box.getBoundingClientRect();
      // A chip or a badge: no taller than a target, one line of content.
      if (r.height <= TARGET + 0.5 && Math.max(...items.map((i) => i.b.top)) < Math.min(...items.map((i) => i.b.bottom))) continue;
      const border = (s) => px(prop(cs, `border-${s}-width`));
      const edge = { top: r.top + border("top"), right: r.right - border("right"), bottom: r.bottom - border("bottom"), left: r.left + border("left") };
      const gap = (b, s) => (s === "top" ? b.top - edge.top : s === "bottom" ? edge.bottom - b.bottom : s === "left" ? b.left - edge.left : edge.right - b.right);
      // A scrolling box's far edge on its scrolling axis is where its content runs on.
      const free = new Set();
      if (/auto|scroll/.test(cs.overflowY) && box.scrollHeight > box.clientHeight + 1) free.add("bottom");
      if (/auto|scroll/.test(cs.overflowX) && box.scrollWidth > box.clientWidth + 1) free.add("right");
      // A band is a child of the container itself (or of an Ant Card's body), never a box deeper in it.
      const body = box.matches(".ant-card") ? box.querySelector(":scope > .ant-card-body") : null;
      const close = [];
      for (const s of SIDES) {
        if (free.has(s)) continue;
        let nearest = null;
        for (const { el, b, edge: isBox } of items) {
          const g = gap(b, s);
          if (isBox && (el.parentElement === box || (body && el.parentElement === body))) {
            const across = Math.abs(gap(b, "left")) < 0.5 && Math.abs(gap(b, "right")) < 0.5;
            const down = Math.abs(gap(b, "top")) < 0.5 && Math.abs(gap(b, "bottom")) < 0.5;
            if ((across && (s === "left" || s === "right")) || (down && (s === "top" || s === "bottom"))) continue; // a band, on the sides it spans
            if ((across || down) && Math.abs(g) < 0.5) continue; // a band may touch
          }
          if (el.hasAttribute("data-quark-bleed") && Math.abs(g) < 0.5) continue; // a marked element may touch
          if (!nearest || g < nearest.g) nearest = { el, g };
        }
        if (nearest && nearest.g < least - 0.5) close.push({ s, ...nearest });
      }
      if (!close.length) continue;
      const name = describe(box).slice(0, 40);
      const what = `${name} (${how === "border" ? "bordered" : how === "shadow" ? "with a shadow" : "on its own background"})`;
      const pad = body ? `the card's body (${describe(body).slice(0, 30)}) padding through styles.body.padding` : `${name} padding`;
      for (const { el } of close) marked.push([el, "content-inset"]);
      const parts = close.map(({ s, el, g }) => `${describe(el).slice(0, 40)} is ${round(Math.max(g, 0))}px from its ${s} edge${g < -0.5 ? " (it runs past it)" : ""}`);
      add("content-inset", null, `content touches the edge of ${what}: ${parts.join("; ")}. Fix: give ${pad} of at least ${least}px (var(--q-space-2) or a larger step) on ${close.length === 1 ? "that side" : "those sides"}, or, for a child meant to run to the edge, mark it data-quark-bleed (a table or list running to a card's edge: put it in a q-card--flush card)`);
    }
  }


  if (on.has("form-rhythm")) {
    const FIELD = ".ant-form-item, .q-field";
    const LABEL = ".ant-form-item-label, .q-field__label";
    const CONTROL = ".ant-form-item-control-input, input:not([type=hidden]), select, textarea, button, [role=combobox], .ant-select, .ant-picker, .ant-input-number, .ant-segmented, .ant-radio-group, .ant-checkbox-wrapper, .ant-switch, .q-input, .q-segmented";
    const SECTION = ".ant-card-body, .ant-collapse-content-box, fieldset, section";
    const BETWEEN = "h1, h2, h3, h4, h5, h6, [role=heading], legend, .ant-divider, hr";
    const lineBoxes = (root, skip) => {
      const out = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!n.textContent.trim() || !el || (skip && skip(el)) || el.closest("script, style, svg") || !vis(el)) continue;
        const cs = getComputedStyle(el);
        const lh = px(cs.lineHeight) || px(cs.fontSize) * 1.2;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) {
          if (r.width < 0.5 || r.height < 0.5) continue;
          const mid = (r.top + r.bottom) / 2;
          out.push({ top: mid - lh / 2, bottom: mid + lh / 2, left: r.left, right: r.right });
        }
      }
      return out;
    };
    const fields = [...document.querySelectorAll(FIELD)].filter((f) => vis(f) && !ignored(f) && !f.parentElement?.closest(FIELD));
    if (fields.length > 1) {
      const geometry = new Map(
        fields.map((f) => {
          const label = f.querySelector(LABEL);
          // The label's box: an action beside its words (ActionLink's "New place") can move the words a pixel or two
          // within it, which is the label row's own business, not the form's rhythm.
          const labelTop = label && vis(label) ? label.getBoundingClientRect().top : null;
          const controls = [...f.querySelectorAll(CONTROL)].filter((c) => vis(c) && !(label && label.contains(c)));
          const below = lineBoxes(f, (el) => !!label && label.contains(el));
          const lows = [...controls.map((c) => c.getBoundingClientRect().bottom), ...below.map((l) => l.bottom)];
          const tops = labelTop !== null ? [labelTop] : controls.map((c) => c.getBoundingClientRect().top);
          const r = f.getBoundingClientRect();
          return [f, { r, last: lows.length ? Math.max(...lows) : r.bottom, first: tops.length ? Math.min(...tops) : r.top, margin: px(getComputedStyle(f).marginBottom) }];
        }),
      );
      // What is drawn outside every field: headings, dividers and lines of text. Something of it between two fields
      // means they are not one column.
      const outside = [
        ...[...document.querySelectorAll(BETWEEN)].filter((e) => vis(e) && !e.closest(FIELD)).map((e) => e.getBoundingClientRect()),
        ...lineBoxes(document.body, (el) => !!el.closest(FIELD)),
      ];
      const formOf = (f) => f.closest("form, .ant-form") ?? f.parentElement;
      const sectionOf = (f) => f.parentElement?.closest(SECTION) ?? null;
      const byForm = new Map();
      for (const f of fields) {
        const g = geometry.get(f);
        const above = fields.filter((o) => o !== f && formOf(o) === formOf(f) && geometry.get(o).r.bottom <= g.r.top + 1 && geometry.get(o).r.left < g.r.right - 1 && geometry.get(o).r.right > g.r.left + 1);
        if (!above.length) continue;
        // Only the fields directly above: none of them has another of them between it and this field.
        const nearest = Math.max(...above.map((o) => geometry.get(o).r.bottom));
        const direct = above.filter((o) => geometry.get(o).r.bottom >= nearest - geometry.get(o).r.height);
        const upper = direct.reduce((a, o) => (geometry.get(o).last > geometry.get(a).last ? o : a));
        const u = geometry.get(upper);
        if (sectionOf(upper) !== sectionOf(f)) continue;
        if (outside.some((b) => b.top >= u.last - 0.5 && b.bottom <= g.first + 0.5 && b.left < g.r.right && b.right > g.r.left)) continue;
        const list = byForm.get(formOf(f)) ?? byForm.set(formOf(f), []).get(formOf(f));
        const gap = g.first - u.last;
        // A row of fields under the same field, at the same gap, is one vote.
        if (list.some((v) => v.above === upper && Math.abs(v.gap - gap) < 0.5)) continue;
        list.push({ field: f, above: upper, gap, margin: u.margin });
      }
      const tell = (v, against) => add("form-rhythm", v.field, `${round(v.gap)}px from the last line of ${describe(v.above).slice(0, 40)} to the label of ${describe(v.field).slice(0, 40)}, where ${against}. Fix: give a help, error or extra line no padding or minimum height of its own, and keep the field's bottom margin after it (Quark's ThemeProvider does this for Ant's Form.Item)`);
      for (const votes of byForm.values()) {
        if (!votes.length) continue;
        if (votes.length === 1) {
          const [v] = votes;
          if (Math.abs(v.gap - v.margin) > 1) tell(v, `the field above has a bottom margin of ${round(v.margin)}px`);
          continue;
        }
        const gaps = votes.map((v) => v.gap);
        if (Math.max(...gaps) - Math.min(...gaps) <= 1) continue;
        // The rhythm: the 1px window holding the most gaps; on a tie, the one holding the upper fields' bottom margin.
        const margins = votes.map((v) => v.margin);
        const margin = margins.sort((x, y) => margins.filter((m) => m === y).length - margins.filter((m) => m === x).length)[0];
        const windows = gaps.map((lo) => ({ lo, n: gaps.filter((x) => x >= lo - 0.01 && x <= lo + 1.01).length }));
        const holds = (w) => margin >= w.lo - 0.01 && margin <= w.lo + 1.01;
        const best = windows.sort((x, y) => y.n - x.n || Number(holds(y)) - Number(holds(x)) || Math.abs(x.lo - margin) - Math.abs(y.lo - margin))[0];
        for (const v of votes) if (v.gap < best.lo - 0.01 || v.gap > best.lo + 1.01) tell(v, `the form's other fields have ${round(best.lo)}${best.n > 1 && gaps.some((x) => x > best.lo + 0.01 && x <= best.lo + 1.01) ? " to " + round(Math.max(...gaps.filter((x) => x >= best.lo - 0.01 && x <= best.lo + 1.01))) : ""}px`);
      }
    }
  }


  if (on.has("text-fit")) {
    const CJK = /[⺀-⿿　-ヿ㐀-䶿一-鿿豈-﫿＀-￯]/;
    const done = new Set();
    const blockOf = (el) => {
      for (let a = el; a && a !== document.body; a = a.parentElement) {
        const d = getComputedStyle(a).display;
        if (d !== "inline" && d !== "contents") return a;
      }
      return document.body;
    };
    const tell = (box, text, what) => {
      if (done.has(box)) return;
      done.add(box);
      const script = CJK.test(text) ? (/[A-Za-z]{2}/.test(text) ? " (Chinese and English on one line)" : " (Chinese)") : "";
      add("text-fit", box, `${describe(box).slice(0, 50)}${script}: ${what}`);
    };
    const drawsBoundary = (a, cs) => !!bounded(a, cs) || SIDES.some((side) => px(prop(cs, `border-${side}-width`)) > 0 && !/none|hidden/.test(prop(cs, `border-${side}-style`)) && alpha(prop(cs, `border-${side}-color`)) > 0);
    // What the text spills into. The nearest box from `from` up that draws a boundary or clips: its border box when
    // it draws a boundary, null when it clips (the cut finding judges that) or when nothing around does.
    const drawnEdge = (from) => {
      for (let a = from; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (cs.display === "contents" || cs.display === "inline") continue;
        if (/\b(paint|strict|content)\b/.test(cs.contain) || CLIPS.test(cs.overflowX) || CLIPS.test(cs.overflowY) || (cs.clipPath && cs.clipPath !== "none")) return null;
        if (drawsBoundary(a, cs)) return a.getBoundingClientRect();
      }
      return null;
    };
    // What else is drawn, found once and only when some text runs out of its box: every other text's glyphs, the drawn
    // extent of each svg (its parts' own boxes, which differ from the svg's), image, canvas and video, and the box of
    // each control (a field's, a button's, a select's border is at the edge of it).
    let drawn = null;
    const drawnContent = () => {
      if (drawn) return drawn;
      drawn = [];
      const reader = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const word = document.createRange();
      for (let t = reader.nextNode(); t; t = reader.nextNode()) {
        const own = t.parentElement;
        if (!t.textContent.trim() || !own || own.closest("script, style, svg, noscript, textarea") || ignored(own) || !vis(own)) continue;
        for (const m of t.textContent.matchAll(/\S+/g)) {
          word.setStart(t, m.index);
          word.setEnd(t, m.index + m[0].length);
          for (const r of word.getClientRects()) if (r.width > 0.5 && r.height > 0.5) drawn.push({ el: own, rect: r, text: true });
        }
      }
      for (const el of document.querySelectorAll("svg, img, canvas, video, button, input:not([type=hidden]), select, textarea, [role=button]")) {
        if (ignored(el) || !vis(el)) continue;
        if (el.namespaceURI === "http://www.w3.org/2000/svg") {
          for (const part of el.querySelectorAll("path, circle, ellipse, rect, line, polyline, polygon, text, image, use")) {
            const r = part.getBoundingClientRect();
            if (r.width > 0 || r.height > 0) drawn.push({ el, rect: r });
          }
        } else if (!/^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && el.getAttribute("role") !== "button" || drawsBoundary(el, getComputedStyle(el))) drawn.push({ el, rect: el.getBoundingClientRect() });
      }
      return drawn;
    };
    // An ellipsis marks a cut only where its box has room to show a letter of the text with the "…": the width of
    // the two in the text's own font. Table columns already told of, one finding each.
    const pen = document.createElement("canvas").getContext("2d");
    const letterAndEllipsis = (n, el) => {
      const cs = getComputedStyle(el);
      const first = n.textContent.match(/\S/u);
      const letter = document.createRange();
      letter.setStart(n, first.index);
      letter.setEnd(n, first.index + first[0].length);
      pen.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      return letter.getBoundingClientRect().width + pen.measureText("…").width;
    };
    const squeezedColumns = new Map();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent;
      const el = n.parentElement;
      if (!text.trim() || !el || el.closest("script, style, svg, noscript, textarea") || ignored(el)) continue;
      // A box squeezed to 0px across measures as not drawn; one with an ellipsis of its own is still judged.
      if (!vis(el) && !(el.getBoundingClientRect().width === 0 && el.getBoundingClientRect().height > 0 && getComputedStyle(el).textOverflow === "ellipsis" && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
      if (!rects.length) continue;
      const box = blockOf(el);
      if (done.has(box)) continue;
      // cut: walking up from the text, each box that clips cuts the line where it is still drawn. A box with an
      // ellipsis (across) or a line clamp (down) cuts it with a mark, which is fine, and what it cut is gone for the
      // boxes above; so is what a box that scrolls holds past its edge. A box without either that cuts a drawn line is
      // the finding. An ellipsis marks only the text whose own block is the clipping box (text-overflow does not reach
      // into a block child), and a line clamp only a -webkit-box whose clamped lines fit in it.
      // A choice's label (a segmented item, a tab, a radio button) is never cut, with an ellipsis or without: a choice
      // that cannot be read cannot be made. Its screen wraps the labels or uses another control.
      const choice = el.closest(".ant-segmented-item, [role=tab], .ant-radio-button-wrapper, .q-segmented__item");
      let cut = null;
      for (const t of rects) {
        let squeezed = null;
        let v = { top: t.top, right: t.right, bottom: t.bottom, left: t.left };
        for (let a = el; a && a !== document.body && !cut; a = a.parentElement) {
          const cs = getComputedStyle(a);
          if (cs.display === "contents" || cs.display === "inline") continue;
          const hidden = (o) => o === "hidden" || o === "clip";
          const scrolls = (o) => o === "auto" || o === "scroll";
          // A virtual list (Ant's Select, Cascader and TreeSelect options) scrolls with overflow hidden: the box moves
          // its rows itself and draws its own scrollbar, an element beside it whose class ends in "-scrollbar"
          // (.rc-virtual-list-scrollbar, Ant 6's .ant-select-dropdown-list-scrollbar). With that scrollbar the box
          // scrolls, as one with overflow auto does.
          const scrollbar = (c) => c !== a && typeof c.className === "string" && /(^|\s)[\w-]+-scrollbar(\s|$)/.test(c.className);
          // Ant's tab bar (rc-tabs) keeps every tab in .ant-tabs-nav-wrap, overflow hidden, and slides them with a transform;
          // the tabs past its edge are behind its "more" menu. It scrolls, as a virtual list does.
          const ownScroll = a.matches(".ant-tabs-nav-wrap") || [...a.children, ...(a.parentElement?.children ?? [])].some(scrollbar);
          const paint = /\b(paint|strict|content)\b/.test(cs.contain);
          const x = paint || hidden(cs.overflowX) || scrolls(cs.overflowX);
          const y = paint || hidden(cs.overflowY) || scrolls(cs.overflowY);
          const clipsElse = (cs.clip && cs.clip !== "auto") || (cs.clipPath && cs.clipPath !== "none");
          if (!x && !y && !clipsElse) continue;
          const r = a.getBoundingClientRect();
          // A box of 2px or less that clips is a visually hidden label's: nothing in it is drawn as text. One that
          // narrow with an ellipsis of its own is not a label but a box squeezed shut.
          const marks = cs.textOverflow === "ellipsis" && blockOf(el) === a;
          if ((r.width <= 2 && !(marks && !choice)) || r.height <= 2) { cut = "tiny"; break; }
          if (!x && !y) continue;
          const inner = { top: r.top + px(cs.borderTopWidth), right: r.right - px(cs.borderRightWidth), bottom: r.bottom - px(cs.borderBottomWidth), left: r.left + px(cs.borderLeftWidth) };
          const scrollX = scrolls(cs.overflowX) || ownScroll;
          const scrollY = scrolls(cs.overflowY) || ownScroll;
          const ellipsis = !choice && marks;
          const lines = parseInt(cs.webkitLineClamp, 10);
          const lineHeight = px(cs.lineHeight) || px(cs.fontSize) * 1.2;
          // -webkit-line-clamp clamps only a vertical -webkit-box; Chrome reports that box's display as flow-root, so
          // the vertical box orient is what is read.
          const clamp = !choice && (/-webkit-(inline-)?box/.test(cs.display) || cs.webkitBoxOrient === "vertical") && lines > 0 && lines * lineHeight <= inner.bottom - inner.top - px(cs.paddingTop) - px(cs.paddingBottom) + 1;
          const how = (axis) => `${paint ? "contain: paint" : `overflow ${axis === "x" ? cs.overflowX : cs.overflowY}`}, no ${axis === "x" ? "ellipsis" : "line clamp"}`;
          if (x && !scrollX && ellipsis) {
            const left = inner.left + px(cs.paddingLeft);
            const right = inner.right - px(cs.paddingRight);
            const room = Math.max(0, right - left);
            if ((t.right > right + 1 || t.left < left - 1) && room < letterAndEllipsis(n, el) - 0.5) {
              squeezed = { room };
              // Still asked of the boxes above, which may hide it whole: go on from the box's own place.
              v = { ...v, left: r.left, right: Math.max(r.right, r.left + 1) };
              continue;
            }
          }
          // A line wholly past the box is not drawn: a carousel's later slide beside it, or a row scrolled away, and
          // nothing above can cut it either. A line wholly below a box that neither scrolls nor clamps is text lost
          // without a mark: a fixed height that holds fewer lines than the text has.
          if (!(v.right > inner.left && v.left < inner.right && v.bottom > inner.top && v.top < inner.bottom)) {
            if (y && !scrollY && !clamp && v.top >= inner.bottom && v.left < inner.right && v.right > inner.left) { cut = { how: `cut off below the bottom edge of ${describe(a).slice(0, 40)} (${how("y")})` }; break; }
            cut = "hidden";
            break;
          }
          if (x && !scrollX && !ellipsis && (v.right > inner.right + 1 || v.left < inner.left - 1)) { cut = { how: `cut off at its ${v.right > inner.right + 1 ? "right" : "left"} edge by ${describe(a).slice(0, 40)} (${how("x")})` }; break; }
          if (y && !scrollY && !clamp && (v.bottom > inner.bottom + 1 || v.top < inner.top - 1)) { cut = { how: `cut off at its ${v.bottom > inner.bottom + 1 ? "bottom" : "top"} edge by ${describe(a).slice(0, 40)} (${how("y")})` }; break; }
          if (x) v = { ...v, left: Math.max(v.left, inner.left), right: Math.min(v.right, inner.right) };
          if (y) v = { ...v, top: Math.max(v.top, inner.top), bottom: Math.min(v.bottom, inner.bottom) };
        }
        cut ??= squeezed;
        if (cut && cut !== "hidden") break;
        if (cut === "hidden") cut = null;
      }
      if (cut === "tiny") continue;
      if (cut?.room !== undefined) {
        const cell = box.closest("tr > td, tr > th");
        let column = null;
        if (cell && !cell.closest(NOT_DATA)) {
          const c = cell.getBoundingClientRect();
          const key = headerCell(cell, c) ?? cell.closest("table");
          const told = squeezedColumns.get(key) ?? squeezedColumns.set(key, new Set()).get(key);
          const name = heading(cell, c);
          if (told.has(name)) continue;
          told.add(name);
          column = name;
        }
        tell(box, text, `"${words(text).slice(0, 30)}"${column ? ` in the ${column} column` : ""} is hidden: its box has ${round(cut.room)}px of room, too little for one letter and the "…". Fix: ${column ? "give the column a width that shows its text, or let the table scroll across" : "give the box room for its text, or let the text wrap"}`);
        continue;
      }
      if (cut && choice) { tell(box, text, `the choice "${words(text).slice(0, 30)}" is ${cut.how.replace(/, no (ellipsis|line clamp)\)$/, ")")}: a choice is never cut, with an ellipsis or without. Fix: give each choice the width of its words (a segmented control without block, or Ant's Segmented with labels that wrap), or use another control, such as a select`); continue; }
      if (cut) { tell(box, text, `"${words(text).slice(0, 30)}" is ${cut.how}. Fix: let the text wrap, give the box room for it, or end it with an ellipsis and show the full text on tap`); continue; }
      // line-height: lines closer together than the glyphs are tall.
      const cs = getComputedStyle(el);
      const tall = Math.max(...rects.map((r) => r.height));
      const tops = [...new Set(rects.map((r) => Math.round(r.top)))].sort((p, q) => p - q);
      const step = tops.length > 1 ? Math.min(...tops.slice(1).map((t, i) => t - tops[i])) : Infinity;
      const tight = `the glyphs are ${round(tall)}px tall and the line-height is ${cs.lineHeight}. Fix: a line-height of at least 1.5 for body text (Ant's default), never a fixed one under the font's height`;
      if (step < tall - 1) { tell(box, text, `its lines overlap: ${tight}`); continue; }
      // spill: drawn past the box it is laid out in, or past the control it labels (a label's own inline-block grows
      // with it, the button around it does not). Only what is drawn counts: a part a clipping box cuts away is not.
      const CONTROL = "button, [role=button], .ant-btn, .ant-tag, .ant-segmented-item, .ant-radio-button-wrapper, .qr-chip, .q-chip, .q-button";
      const control = el.closest(CONTROL);
      const boxes = [box];
      if (control && control !== box && control.contains(box)) boxes.push(control);
      // Only ink spills. A space a line wrapped at hangs past the box's edge under white-space pre-wrap (or break-spaces)
      // and draws nothing, so once a line seems to spill, the text is measured again without its whitespace: word by word.
      let lines = rects;
      let inked = false;
      const ink = () => {
        const out = [];
        const word = document.createRange();
        for (const m of text.matchAll(/\S+/g)) {
          word.setStart(n, m.index);
          word.setEnd(n, m.index + m[0].length);
          out.push(...[...word.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5));
        }
        return out;
      };
      spill: for (const target of boxes) {
      if (target === document.body) continue;
      const b = target.getBoundingClientRect();
      for (let i = 0; i < lines.length; i++) {
        const v = visibleRect(lines[i], el, null);
        if (!v) continue;
        // A single line's glyphs may stand out of a line-height smaller than the font by half the difference above
        // and below (Ant's badges and progress numbers do), overlapping nothing; only more than that is a spill.
        const lead = px(cs.lineHeight) ? Math.max(0, (tall - px(cs.lineHeight)) / 2) : 0;
        const past = { right: v.right - b.right, left: b.left - v.left, bottom: v.bottom - b.bottom - lead, top: b.top - v.top - lead };
        const side = Object.keys(past).find((k) => past[k] > 1);
        if (!side) continue;
        if (!inked) { inked = true; lines = ink(); i = -1; continue; }
        // The part that runs out, and whether it is damaged as drawn: it passes the edge of the nearest drawn boundary
        // around it (1px allowed), or it is drawn over another element's drawn content (more than 1px each way).
        const out = side === "right" ? { left: b.right, right: v.right, top: v.top, bottom: v.bottom }
          : side === "left" ? { left: v.left, right: b.left, top: v.top, bottom: v.bottom }
          : side === "bottom" ? { left: v.left, right: v.right, top: b.bottom + lead, bottom: v.bottom }
          : { left: v.left, right: v.right, top: v.top, bottom: b.top - lead };
        const edge = drawnEdge(target);
        const pastEdge = !!edge && (v.right > edge.right + 1 || v.left < edge.left - 1 || v.bottom > edge.bottom + 1 + lead || v.top < edge.top - 1 - lead);
        const overContent = drawnContent().some(({ el: other, rect, text }) => !target.contains(other) && (text || !other.contains(el)) && Math.min(out.right, rect.right) - Math.max(out.left, rect.left) > 1 && Math.min(out.bottom, rect.bottom) - Math.max(out.top, rect.top) > 1);
        if (!pastEdge && !overContent) continue;
        if ((side === "top" || side === "bottom") && px(cs.lineHeight) && px(cs.lineHeight) < tall - 1) tell(target, text, `its glyphs run ${round(past[side])}px past the box's ${side} edge: ${tight}`);
        else tell(target, text, `"${words(text).slice(0, 30)}" runs ${round(past[side])}px past its ${side} edge. Fix: let the label wrap or give the box a min-width instead of a width`);
        break spill;
      }
      }
    }
  }


  if (on.has("covered")) {
    const space2 = getComputedStyle(document.documentElement).getPropertyValue("--q-space-2").trim();
    const least = /^\d+(\.\d+)?px$/.test(space2) ? px(space2) : 8;
    const H = document.documentElement.clientHeight;
    const LAYER = ".ant-modal-root, .ant-modal-mask, .ant-modal-wrap, .ant-drawer, .ant-tooltip, .ant-popover, .ant-message, .ant-notification, .ant-image-preview-root, .ant-tour, [role=dialog], [role=alertdialog], [role=tooltip], [role=menu], [role=listbox], dialog[open]";
    const ANT_DROPDOWN = /(^|\s)ant-[\w-]*dropdown(\s|$)/;
    const inLayer = (el) => {
      if (el.closest(LAYER)) return true;
      for (let a = el; a; a = a.parentElement) if (typeof a.className === "string" && ANT_DROPDOWN.test(a.className)) return true;
      return false;
    };
    const modals = [...document.querySelectorAll("[aria-modal=true], dialog:modal, .ant-modal-wrap, .ant-drawer-open")].filter(vis);
    const opaqueBg = (cs) => {
      const c = cs.backgroundColor;
      if (!c || c === "transparent") return cs.backgroundImage !== "none";
      const slash = c.match(/\/\s*([\d.]+)(%?)\s*\)$/);
      const a = slash ? parseFloat(slash[1]) / (slash[2] ? 100 : 1) : (c.match(/^rgba\(([^)]*)\)$/) ? parseFloat(c.match(/^rgba\(([^)]*)\)$/)[1].split(",")[3]) : 1);
      return a >= 0.99 || cs.backgroundImage !== "none" || (cs.backdropFilter && cs.backdropFilter !== "none");
    };
    const paints = (cs) => {
      if (cs.backgroundColor && cs.backgroundColor !== "transparent" && !/,\s*0\)$|\/\s*0%?\s*\)$/.test(cs.backgroundColor)) return true;
      if (cs.backgroundImage !== "none" || cs.boxShadow !== "none") return true;
      return ["top", "right", "bottom", "left"].some((s) => px(cs.getPropertyValue(`border-${s}-width`)) > 0 && !/none|hidden/.test(cs.getPropertyValue(`border-${s}-style`)));
    };
    // The box that clips a fixed element: its containing block, when an ancestor makes one.
    const fixedBlock = (el) => {
      for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (cs.transform !== "none" || cs.filter !== "none" || cs.perspective !== "none" || /\b(paint|layout|strict|content)\b/.test(cs.contain) || /transform|filter|perspective/.test(cs.willChange) || (cs.backdropFilter && cs.backdropFilter !== "none")) return a;
      }
      return null;
    };
    const scrolls = (el, cs) => (/auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) || (/auto|scroll/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1);
    const scrollBox = (el) => {
      for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) if (scrolls(a, getComputedStyle(a))) return a;
      return null; // the window
    };
    // The candidates: { el, sticky, parts (the rects it draws, cut as drawn), see (true when it lets what is under it show), frame }.
    const cands = [];
    const pinned = new Set(); // every fixed or sticky element, judged or not
    for (const el of document.body.querySelectorAll("*")) {
      const cs = getComputedStyle(el);
      if (cs.position !== "fixed" && cs.position !== "sticky") continue;
      pinned.add(el);
      if (!vis(el) || ignored(el) || inLayer(el)) continue;
      if (cs.pointerEvents === "none" && el.closest("[aria-hidden=true]")) continue;
      const sticky = cs.position === "sticky";
      const r = el.getBoundingClientRect();
      if (!sticky && modals.length && r.left <= 0.5 && r.top <= 0.5 && r.right >= W - 0.5 && r.bottom >= H - 0.5) continue; // a modal's mask
      const block = sticky ? el.parentElement : fixedBlock(el);
      const cut = (rect) => {
        const v = block ? visibleRect(rect, block, null) : { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left };
        if (!v) return null;
        const w = { top: Math.max(v.top, 0), right: Math.min(v.right, W), bottom: Math.min(v.bottom, H), left: Math.max(v.left, 0) };
        return w.right - w.left > 0.5 && w.bottom - w.top > 0.5 ? w : null;
      };
      const parts = [];
      const collect = (node, ncs) => {
        if (node !== el && (ncs.position === "fixed" || inLayer(node))) return; // judged on its own
        // A box that paints is one part, opaque when its own background is; a line of text is a see-through part.
        if (paints(ncs)) { const c = cut(node.getBoundingClientRect()); if (c) parts.push({ ...c, see: !opaqueBg(ncs) }); return; }
        const range = document.createRange();
        for (const n of node.childNodes) {
          if (n.nodeType === 3 && n.textContent.trim()) { range.selectNodeContents(n); for (const t of range.getClientRects()) { const c = cut(t); if (c) parts.push({ ...c, see: true }); } }
          else if (n.nodeType === 1) { const kcs = getComputedStyle(n); if (kcs.display !== "none" && vis(n)) collect(n, kcs); }
        }
      };
      collect(el, cs);
      if (!parts.length) continue;
      const box = sticky ? scrollBox(el) : null;
      const fr = box ? visibleRect(box.getBoundingClientRect(), box, null) : null;
      const frame = fr ? { top: Math.max(fr.top, 0), right: Math.min(fr.right, W), bottom: Math.min(fr.bottom, H), left: Math.max(fr.left, 0) } : { top: 0, right: W, bottom: H, left: 0 };
      const axes = { x: cs.left !== "auto" || cs.right !== "auto", y: cs.top !== "auto" || cs.bottom !== "auto" };
      cands.push({ el, sticky, box, axes, parts, frame });
    }
    if (cands.length) {
      const nearestPinned = (el) => {
        for (let a = el; a && a !== document.body; a = a.parentElement) if (pinned.has(a)) return a;
        return null;
      };
      // Content: { el, r } for each line of text, replaced element and control, cut as drawn by every box that clips and
      // does not scroll (what a scrolling box hides, scrolling shows).
      const CTRL = "button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=combobox], [role=slider]";
      const REPL = "img, svg, canvas, video, picture, iframe, object";
      const drawn = (rect, from) => {
        let v = { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left };
        for (let a = from; a && a !== document.body; a = a.parentElement) {
          const cs = getComputedStyle(a);
          if (cs.display === "contents" || cs.display === "inline" || scrolls(a, cs)) continue;
          if (cs.position === "fixed") break;
          const paint = /\b(paint|strict|content)\b/.test(cs.contain);
          const x = paint || /hidden|clip/.test(cs.overflowX);
          const y = paint || /hidden|clip/.test(cs.overflowY);
          if (!x && !y) continue;
          const r = a.getBoundingClientRect();
          if (x) { v.left = Math.max(v.left, r.left + px(cs.borderLeftWidth)); v.right = Math.min(v.right, r.right - px(cs.borderRightWidth)); }
          if (y) { v.top = Math.max(v.top, r.top + px(cs.borderTopWidth)); v.bottom = Math.min(v.bottom, r.bottom - px(cs.borderBottomWidth)); }
        }
        return v.right - v.left > 0.5 && v.bottom - v.top > 0.5 ? v : null;
      };
      const content = [];
      const skip = (el) => ignored(el) || inLayer(el) || (modals.length && !modals.some((m) => m.contains(el)));
      const unit = (el) => el.closest(CTRL) ?? el.closest(REPL);
      const seen = new Set();
      for (const el of document.body.querySelectorAll(`${CTRL}, ${REPL}`)) {
        const u = el.matches(CTRL) ? (el.parentElement?.closest(CTRL) ?? outerBox(el)) : (el.parentElement?.closest(`${CTRL}, ${REPL}`) ?? el);
        if (seen.has(u) || skip(u) || !vis(u)) continue;
        seen.add(u);
        const r = drawn(u.getBoundingClientRect(), u.parentElement);
        if (r) content.push({ el: u, r, text: false });
      }
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!n.textContent.trim() || !el || el.closest("script, style, noscript, svg") || unit(el) || skip(el) || !vis(el)) continue;
        range.selectNodeContents(n);
        for (const t of range.getClientRects()) {
          const r = t.width > 0.5 && t.height > 0.5 ? drawn(t, el) : null;
          if (r) content.push({ el, r, text: true });
        }
      }
      // How far content can move against a candidate, per axis: [back, forward] px, from every box that scrolls it
      // and does not carry the candidate with it. Content in another pinned element (pin) moves with it: no box above a
      // fixed one moves it, and the box a sticky one sticks in does not move it on the axis of its offset.
      const reach = (el, cand, pin) => {
        const out = { x: [0, 0], y: [0, 0] };
        const pcs = pin ? getComputedStyle(pin) : null;
        const fixedPin = pcs?.position === "fixed";
        const stuck = pcs?.position === "sticky" ? { x: pcs.left !== "auto" || pcs.right !== "auto", y: pcs.top !== "auto" || pcs.bottom !== "auto", box: scrollBox(pin) } : null;
        const addBox = (sx, sy, mx, my, box, axes = { x: true, y: true }) => {
          if (axes.x && !(stuck?.x && stuck.box === box)) { out.x[0] += sx; out.x[1] += mx - sx; }
          if (axes.y && !(stuck?.y && stuck.box === box)) { out.y[0] += sy; out.y[1] += my - sy; }
        };
        for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
          const cs = getComputedStyle(a);
          // A non-scrolling shared wrapper does not end the walk to a sticky element's scrolling box.
          if (a.contains(cand.el) && !(cand.sticky && (a === cand.box || !scrolls(a, cs)))) break; // scrolls both together
          if (scrolls(a, cs)) addBox(/auto|scroll/.test(cs.overflowX) ? a.scrollLeft : 0, /auto|scroll/.test(cs.overflowY) ? a.scrollTop : 0, /auto|scroll/.test(cs.overflowX) ? a.scrollWidth - a.clientWidth : 0, /auto|scroll/.test(cs.overflowY) ? a.scrollHeight - a.clientHeight : 0, a, cand.sticky && a === cand.box ? cand.axes : undefined);
          if (cand.sticky && a === cand.box) return out;
          if (fixedPin && a === pin) return out;
        }
        if (!cand.sticky || !cand.box) {
          const d = document.scrollingElement ?? document.documentElement;
          // A horizontal-only sticky cell still moves down the page with its neighbours. Only an axis with a
          // sticky offset lets window scrolling move content against it; the other axis moves both together.
          addBox(window.scrollX, window.scrollY, Math.max(0, d.scrollWidth - W), Math.max(0, d.scrollHeight - H), null, cand.sticky ? cand.axes : undefined);
        }
        return out;
      };
      // The best clearance along one axis: content [lo, hi] can move back (toward the start, as its box scrolls back) or
      // forward (toward the end, as it scrolls on, which moves the content up or left) and must stay in [flo, fhi]
      // (when it fits there); the part takes [plo, phi]. Returns the largest gap reachable (negative: an overlap), or
      // null when the content can never be in the frame on this axis.
      const best = (lo, hi, [back, fwd], flo, fhi, plo, phi) => {
        const size = hi - lo;
        let min = lo - fwd, max = lo + back; // the content's start
        if (size <= fhi - flo + 0.5) { min = Math.max(min, flo); max = Math.min(max, fhi - size); }
        else { min = Math.max(min, fhi - size); max = Math.min(max, flo); }
        if (min > max + 0.5) return null;
        const before = plo - (min + size); // the content wholly before the part, at its earliest
        const after = max - phi; // wholly after it, at its latest
        return { gap: Math.max(before, after), side: before >= after ? "before" : "after", min, max };
      };
      const per = new Map(); // candidate -> Map(content element -> worst)
      for (const cand of cands) {
        for (const c of content) {
          if (cand.el.contains(c.el)) continue;
          // Content in another fixed or sticky element is judged as moving with that element.
          const np = nearestPinned(c.el);
          const pin = np && !np.contains(cand.el) ? np : null;
          if (cand.sticky) {
            const grid = cand.el.closest(".ant-table, table, [role=table], [role=grid], [role=treegrid]");
            if (grid && grid.contains(c.el)) continue;
          }
          const rch = reach(c.el, cand, pin);
          // A candidate's scrolling box constrains only content inside it. A footer below a sideways-scrolling
          // table, or a control beside a vertically-scrolling list, is visible in the window, outside that box.
          const frame = cand.box?.contains(c.el) ? cand.frame : { top: 0, right: W, bottom: H, left: 0 };
          for (const p of cand.parts) {
            // Content in another pinned element is judged only where that element's box overlaps this part: two bars
            // side by side (an action bar on the bottom tabs) have the tab bar's own edge between the tabs and the action
            // bar. Nor where that element is drawn over this part (a fixed rail over a sticky header).
            if (pin) {
              const q = pin.getBoundingClientRect();
              const qx = Math.min(q.right, p.right) - Math.max(q.left, p.left);
              const qy = Math.min(q.bottom, p.bottom) - Math.max(q.top, p.top);
              if (qx <= 0.5 || qy <= 0.5) continue;
              {
                const stack = document.elementsFromPoint(Math.max(q.left, p.left) + qx / 2, Math.max(q.top, p.top) + qy / 2);
                const pi = stack.findIndex((e) => pin === e || pin.contains(e));
                const fi = stack.findIndex((e) => cand.el === e || cand.el.contains(e));
                if (pi !== -1 && (fi === -1 || pi < fi)) continue;
              }
            }
            // See-through, now: text drawn under a candidate that lets it show.
            const ox = Math.min(c.r.right, p.right) - Math.max(c.r.left, p.left);
            const oy = Math.min(c.r.bottom, p.bottom) - Math.max(c.r.top, p.top);
            let finding = null;
            if (p.see && c.text && ox > 0.5 && oy > 0.5) finding = { over: true, by: Math.min(ox, oy), axis: ox < oy ? "x" : "y", through: true };
            else {
              const bx = best(c.r.left, c.r.right, rch.x, frame.left, frame.right, p.left, p.right);
              const by = best(c.r.top, c.r.bottom, rch.y, frame.top, frame.bottom, p.top, p.bottom);
              if (!bx || !by) continue; // never in view
              if (bx.gap >= least - 0.5 || by.gap >= least - 0.5) continue; // clear at some scroll position
              // Never clear: report it at the best position, on the axis the content could clear it along (the part leaves
              // room for it in the frame on that axis), the nearer of the two when both could.
              const room = (flo, fhi, plo, phi, size) => Math.max(plo - flo, fhi - phi) >= size;
              const rx = room(frame.left, frame.right, p.left, p.right, c.r.right - c.r.left);
              const ry = room(frame.top, frame.bottom, p.top, p.bottom, c.r.bottom - c.r.top);
              const axis = rx && !ry ? "x" : ry && !rx ? "y" : bx.gap >= by.gap ? "x" : "y";
              const g = axis === "x" ? bx : by;
              const other = axis === "x" ? by : bx;
              if (other.gap > -0.5) continue; // they never face each other: only near at a corner
              finding = g.gap > -0.5
                ? { over: false, gap: g.gap, side: axis === "x" ? (g.side === "before" ? "left" : "right") : (g.side === "before" ? "top" : "bottom") }
                : { over: true, by: -g.gap, axis };
            }
            // Painted order, where both are drawn at one point now: content drawn above the candidate is not covered by it.
            if (finding.over && ox > 0.5 && oy > 0.5) {
              const stack = document.elementsFromPoint(Math.max(c.r.left, p.left) + ox / 2, Math.max(c.r.top, p.top) + oy / 2);
              const ci = stack.findIndex((e) => e === c.el || c.el.contains(e));
              const fi = stack.findIndex((e) => cand.el === e || cand.el.contains(e));
              if (ci !== -1 && (fi === -1 ? false : ci < fi)) continue;
            }
            const score = finding.over ? -finding.by : finding.gap;
            const m = per.get(cand) ?? new Map();
            per.set(cand, m);
            const prev = m.get(c.el);
            if (!prev || score < prev.score) m.set(c.el, { ...finding, score });
          }
        }
      }
      for (const [cand, m] of per) {
        const list = [...m.entries()].sort((a, b) => a[1].score - b[1].score);
        const name = `${describe(cand.el).slice(0, 40)} (position: ${cand.sticky ? "sticky" : "fixed"})`;
        const say = ([el, f]) => f.over
          ? `${f.through ? "drawn through" : "drawn over"} ${describe(el).slice(0, 40)} by ${round(f.by)}px ${f.axis === "x" ? "across" : "down"}${f.through ? " (it has no opaque background, so both show)" : ""}`
          : `${round(f.gap)}px from ${describe(el).slice(0, 40)}, which sits at its ${f.side === "left" ? "left" : f.side === "right" ? "right" : f.side === "top" ? "top" : "bottom"} side`;
        const shown = list.slice(0, 3).map(say);
        if (list.length > 3) shown.push(`and ${list.length - 3} more`);
        marked.push([cand.el, "covered"]);
        for (const [el] of list.slice(0, 3)) marked.push([el, "covered"]);
        const fixes = [];
        if (list.some(([, f]) => !f.through)) fixes.push(`give the content beside it padding of at least its size plus ${least}px (var(--q-space-2)) on the side it faces, or move it`);
        if (list.some(([, f]) => f.through)) fixes.push("give it an opaque background of its own");
        const when = list.some(([, f]) => !f.through) ? " No scroll position shows that content clear of it." : "";
        add("covered", null, `${name} is ${shown.join("; ")}.${when} Fix: ${fixes.join("; ")}`);
      }
    }
  }


  if (on.has("cell-overlap")) {
    const CONTROLS = "a, button, input, select, textarea, [role=button], .ant-tag, .ant-input-number, .ant-select";
    const POPUP = ".ant-dropdown, .ant-select-dropdown, .ant-popover, .ant-tooltip, .ant-picker-dropdown, .ant-modal-root, .ant-modal-wrap, .ant-drawer, .ant-message, .ant-notification, .ant-image-preview-root, .ant-tour, [role=dialog], [role=alertdialog], [role=tooltip], [role=menu], [role=listbox], dialog[open]";
    // A display: contents box has no box of its own and measures 0 by 0, so what it holds is judged by the box it is drawn in.
    const boxOf = (el) => {
      while (el && getComputedStyle(el).display === "contents") el = el.parentElement;
      return el;
    };
    for (const cell of document.querySelectorAll("tr > td, tr > th")) {
      if (!vis(cell) || ignored(cell) || cell.closest("[aria-hidden=true]") || cell.closest(POPUP)) continue;
      const c = cell.getBoundingClientRect();
      const others = [...cell.parentElement.children].filter((o) => o !== cell && vis(o)).map((o) => o.getBoundingClientRect());
      const right = others.some((o) => o.left >= c.right - 1);
      const left = others.some((o) => o.right <= c.left + 1);
      const over = (v) => (right && v.right > c.right + 1 ? ["right", v.right - c.right] : left && v.left < c.left - 1 ? ["left", c.left - v.left] : null);
      if (!right && !left) continue;
      let hit = null;
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n && !hit; n = walker.nextNode()) {
        const el = n.parentElement && boxOf(n.parentElement);
        if (!n.textContent.trim() || !el || !vis(el) || el.closest(POPUP)) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) {
          const v = r.width > 0.5 ? visibleRect(r, el, cell) : null;
          const o = v && over(v);
          if (o) { hit = [el, words(n.textContent).slice(0, 40), o]; break; }
        }
      }
      for (const el of hit ? [] : cell.querySelectorAll(CONTROLS)) {
        if (!vis(el) || el.closest(POPUP)) continue;
        const v = visibleRect(el.getBoundingClientRect(), el.parentElement, cell);
        const o = v && over(v);
        if (o) { hit = [el, words(el.getAttribute("aria-label") || el.textContent).slice(0, 40) || el.tagName.toLowerCase(), o]; break; }
      }
      if (!hit) continue;
      const [el, what, [side, by]] = hit;
      marked.push([cell, "cell-overlap"]);
      add("cell-overlap", el, `"${what}" in the ${heading(cell, c)} column runs ${Math.round(by)}px past its cell's ${side} edge, over the cell beside it. Fix: give the column the width its content needs, or let the content wrap or end in an ellipsis`);
    }
  }


  if (on.has("focus-kept") && opts.focusPressed && window.__quarkCheckDoc === true) {
    const a = document.activeElement;
    if (!a || a === document.body || a === document.documentElement) add("focus-kept", null, "after the key press keyboard focus is on the page body, so a keyboard user starts again from the top of the page. Fix: when a link changes the screen without loading a page, move focus to the new content (its heading with tabindex=\"-1\", or its first control)");
    else if (!vis(a)) add("focus-kept", null, `after the key press keyboard focus is on ${describe(a)}, which is no longer drawn. Fix: move focus to the content that replaced it`);
  }


  if (on.has("inner-scroll")) {
    for (const el of document.body.querySelectorAll("*")) {
      const cs = getComputedStyle(el);
      if ((cs.overflowX !== "auto" && cs.overflowX !== "scroll") || el.clientWidth <= 0 || el.scrollWidth <= el.clientWidth + 1 || !vis(el) || ignored(el)) continue;
      add("inner-scroll", el, `${describe(el)} scrolls sideways inside itself: it is ${el.clientWidth}px wide and holds ${el.scrollWidth}px, so ${el.scrollWidth - el.clientWidth}px are hidden until scrolled`);
    }
  }

  // the review warnings. They share the reads below, each made once and only when a rule asks for it: the
  // drawn elements with their computed style, the drawn text nodes, the theme's colours and font families.
  const once = (f) => { let v; let done = false; return () => (done ? v : ((done = true), (v = f()))); };
  const OVERLAYS = ".ant-modal-root, .ant-modal-wrap, .ant-drawer, .ant-popover, .ant-tooltip, .ant-dropdown, .ant-select-dropdown, .ant-picker-dropdown, .ant-message, .ant-notification, .ant-image-preview-root, .ant-tour, [role=dialog], [role=alertdialog], [role=tooltip], [role=menu], [role=listbox], dialog[open]";
  // The app frame: the sidebar, the top bar and navigation. The content is everything else.
  const FRAME = ".ant-layout-sider, .ant-layout-header, .qr-sidebar, header, nav, aside, [role=navigation], [role=banner]";
  // A field's value and code are what the user or the system wrote, not the screen's words.
  const FIELDS = "input, textarea, select, [contenteditable=''], [contenteditable=true], .ant-select-selection-item, .ant-select-selection-search, .ant-input, .ant-picker-input";
  const CONTROLS = "button, input, select, textarea, summary, a[href], label, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=menuitem], [role=option], [role=combobox], [role=slider], [role=textbox], [role=spinbutton], [role=treeitem], [role=gridcell], [role=row]";
  const STATE = "[aria-selected=true], [aria-checked=true], [aria-pressed=true], [aria-current]:not([aria-current=false]), [class*=-selected], [class*=-checked], [class*=-active], [class*=-focused], :focus, :focus-within";
  const styles = new Map();
  const style = (el) => styles.get(el) ?? styles.set(el, getComputedStyle(el)).get(el);
  // Every drawn element outside map widgets and svg internals.
  const drawn = once(() => [...document.body.querySelectorAll("*")].filter((el) => !(el.parentElement?.closest("svg")) && !ignored(el) && vis(el)));
  // Every drawn text node: { n, el, text }.
  const texts = once(() => {
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = words(n.textContent);
      if (!text || !el || el.closest("script, style, noscript, template") || ignored(el) || !vis(el)) continue;
      out.push({ n, el, text });
    }
    return out;
  });
  // One canonical form per colour, so rgb(), rgba(), hex and color() written for one colour compare equal.
  const ctx2d = document.createElement("canvas").getContext("2d");
  const canon = (c) => { ctx2d.fillStyle = "#010203"; ctx2d.fillStyle = c; return ctx2d.fillStyle; };
  // The theme's custom properties: every --q-* and --ant-* declared on the root or in a style sheet (Ant's cssVar
  // scopes included), each resolved where it is declared.
  const themeVars = once(() => {
    const names = new Set();
    const root = getComputedStyle(document.documentElement);
    for (let i = 0; i < root.length; i++) if (/^--(q|ant)-/.test(root[i])) names.add(root[i]);
    const scopes = new Set([document.documentElement]);
    const walk = (rules) => {
      for (const rule of rules) {
        if (rule.cssRules) walk(rule.cssRules);
        if (!rule.style) continue;
        let any = false;
        for (let i = 0; i < rule.style.length; i++) if (/^--(q|ant)-/.test(rule.style[i])) { names.add(rule.style[i]); any = true; }
        if (any && rule.selectorText && scopes.size < 5) { try { const el = document.querySelector(rule.selectorText); if (el) scopes.add(el); } catch {} }
      }
    };
    for (const sheet of document.styleSheets) { try { walk(sheet.cssRules); } catch {} }
    return { names: [...names], scopes: [...scopes] };
  });
  // Colours the theme's own components draw: Ant's (from its tokens, which an app without cssVar does not expose) and
  // Quark's (.q-*, .qr-*). An app's own element drawing one of them uses the theme.
  const systemDrawn = (el) => antInternal(el) || (typeof el.className === "string" && /(^|\s)qr?-[a-z]/.test(el.className));
  // The colours of the theme's properties whose names match, resolved in each scope that declares them.
  const resolve = (names) => {
    const set = new Set();
    for (const scope of themeVars().scopes) {
      const host = document.createElement("div");
      host.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;color:rgb(1, 2, 3)";
      const probes = names.map((n) => { const p = document.createElement("i"); p.style.color = `var(${n})`; host.appendChild(p); return p; });
      (scope === document.documentElement ? document.body : scope).appendChild(host);
      for (const p of probes) { const c = getComputedStyle(p).color; if (c !== "rgb(1, 2, 3)") set.add(canon(c)); }
      host.remove();
    }
    return set;
  };
  const themeColours = once(() => {
    const set = resolve(themeVars().names);
    if (!set.size) return null;
    // The browser's own colours: what an element inherits when nothing sets it, and the system colours of native controls.
    const host = document.createElement("i");
    document.body.appendChild(host);
    for (const c of ["Canvas", "CanvasText", "ButtonFace", "ButtonText", "ButtonBorder", "Field", "FieldText", "GrayText", "LinkText", "VisitedText", "ActiveText", "Highlight", "HighlightText", "Mark", "MarkText", "AccentColor", "AccentColorText"]) { host.style.color = c; set.add(canon(getComputedStyle(host).color)); }
    host.remove();
    set.add(canon(getComputedStyle(document.documentElement).color));
    for (const el of drawn()) {
      if (!systemDrawn(el)) continue;
      const cs = style(el);
      set.add(canon(cs.color));
      if (alpha(cs.backgroundColor) > 0) set.add(canon(cs.backgroundColor));
    }
    return set;
  });
  // The theme's border colours: its properties named for borders, lines, dividers and splits, and the borders the
  // theme's own components draw.
  const borderColours = once(() => {
    const set = resolve(themeVars().names.filter((n) => /border|line|divider|split|outline/.test(n)));
    if (!set.size) return null;
    for (const el of drawn()) {
      if (!systemDrawn(el)) continue;
      const cs = style(el);
      for (const s of SIDES) if (px(prop(cs, `border-${s}-width`)) > 0) set.add(canon(prop(cs, `border-${s}-color`)));
    }
    return set;
  });
  const family = (f) => (f.split(",")[0] ?? "").trim().replace(/^["']|["']$/g, "").toLowerCase();
  const themeFamilies = once(() => {
    const set = new Set();
    const root = getComputedStyle(document.documentElement);
    const stacks = [...(opts.fontFamilies ?? [])];
    for (const n of themeVars().names) if (/^--(q-font(-mono)?|ant-font-family(-code)?)$/.test(n)) stacks.push(root.getPropertyValue(n));
    for (const scope of themeVars().scopes) { const cs = getComputedStyle(scope); for (const n of ["--ant-font-family", "--ant-font-family-code"]) stacks.push(cs.getPropertyValue(n)); }
    for (const s of stacks) for (const f of s.split(",")) { const v = family(f); if (v) set.add(v); }
    if (!set.size) return null;
    for (const el of drawn()) if (systemDrawn(el)) set.add(family(style(el).fontFamily));
    return set;
  });
  const bodySize = () => { const v = getComputedStyle(document.documentElement).getPropertyValue("--ant-font-size").trim() || getComputedStyle(document.documentElement).getPropertyValue("--q-size-body").trim(); return /^\d+(\.\d+)?px$/.test(v) ? px(v) : 14; };
  const lum = (c) => {
    const m = canon(c).match(/^#(..)(..)(..)$|^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/);
    if (!m) return null;
    const [r, g, b, a] = m[1] ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16), 1] : [+m[4], +m[5], +m[6], +m[7]];
    // Drawn on white: a lighter or more transparent colour has a higher value.
    return [r, g, b].map((v) => v * a + 255 * (1 - a)).reduce((s, v) => s + v, 0) / 3;
  };
  const sideBySide = (a, b) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 && (a.right <= b.left + 1 || b.right <= a.left + 1);
  const stacked = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && (a.bottom <= b.top + 1 || b.bottom <= a.top + 1);
  const boxed = (el) => !el.matches(`${CONTROLS}, svg, table, tr, td, th, hr, .ant-divider, ${IGNORE}`) && !el.closest("table, svg, button, .ant-btn, .ant-select, .ant-picker") && (!antInternal(el) || el.matches(".ant-card")) && !/^(inline|contents|table|none)/.test(style(el).display) && bounded(el, style(el));
  const wordList = (list) => (list.length ? new RegExp(`(?<![\\p{L}\\p{N}])(${list.map((w) => w.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")).join("|")})(?![\\p{L}\\p{N}])`, "iu") : null);
  // Drawn text outside fields, one entry per element: { el, text }.
  const proseOf = once(() => {
    const by = new Map();
    for (const t of texts()) {
      if (t.el.closest(FIELDS) || t.el.closest("svg")) continue;
      by.set(t.el, by.has(t.el) ? `${by.get(t.el)} ${t.text}` : t.text);
    }
    return [...by].map(([el, text]) => ({ el, text }));
  });

  // builder-words: the screen's own words (headings, column headers, buttons, links, labels, menu items, tabs, badges
  // and the page title) against Quark's default list, which warns, and the app's builderWords, which blocks. Data cells
  // and field values are not read.
  if (on.has("builder-words")) {
    const DEFAULT = ["item", "items", "entered", "entity", "entities", "payload", "schema", "enum", "boolean", "endpoint", "metadata", "params", "arguments", "variation", "variant", "lorem", "ipsum", "dummy", "TODO", "TBD"];
    const app = wordList(opts.builderWords ?? []);
    const quark = wordList(DEFAULT);
    // Foo is also a surname, so it counts only as the placeholder is written, in lower case.
    const placeholder = /(?<![\p{L}\p{N}])(foo)(?![\p{L}\p{N}])/u;
    const OWN = "h1, h2, h3, h4, h5, h6, [role=heading], th, [role=columnheader], button, a, [role=button], [role=link], label, .ant-form-item-label, [role=menuitem], [role=tab], .ant-tag, .ant-badge, .q-status, .q-pill, .ant-card-head-title, .ant-modal-title, .ant-drawer-title, legend, caption";
    const by = new Map();
    for (const t of texts()) {
      const owner = t.el.closest(OWN);
      if (!owner || t.el.closest(FIELDS) || (t.el.closest("td, [role=cell], [role=gridcell]") && !owner.matches("button, [role=button], .ant-tag, .ant-badge, .q-status, .q-pill"))) continue;
      by.set(owner, by.has(owner) ? `${by.get(owner)} ${t.text}` : t.text);
    }
    const check = (el, text, where) => {
      const a = app && text.match(app);
      const q = !a && (text.match(quark) ?? text.match(placeholder));
      if (a) add("builder-words", el, `"${a[1]}" in ${where} is a builders' word on this app's builderWords list. Fix: use the users' word for it; if the users do use this word, take it off builderWords`);
      else if (q) add("builder-words", el, `"${q[1]}" in ${where} is a builders' word on Quark's default list. Fix: use the users' word for it; if the users do use this word, write an exception naming them`);
    };
    for (const [el, text] of by) check(el, text, describe(el).slice(0, 60));
    if (document.title && !opts.story) check(null, document.title, "the page title"); // a story's title is Storybook's
  }

  // blank-area: (a) in a row of columns (a flex row, or one row of a grid), one column's drawn content ends at least
  // 96px, and a fifth of the row's height, above the tallest column's; (b) at 1024px and wider, an app frame's content spans less than 60% of the room
  // between the sidebar and the window's right edge. Drawn content is text, replaced elements, controls and bounded boxes.
  if (on.has("blank-area")) {
    const DRAWN = "img, svg, canvas, video, iframe, input, select, textarea, button";
    // The least blank height reported: 96px and a fifth of the row. A known blank area beside a taller panel measured
    // 109px in a 447px row.
    const BLANK = 96;
    const contentBottom = (col) => {
      let bottom = -Infinity;
      const range = document.createRange();
      const walker = document.createTreeWalker(col, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent.trim() || !n.parentElement || !vis(n.parentElement)) continue;
        range.selectNodeContents(n);
        const r = range.getBoundingClientRect();
        if (r.height > 0) bottom = Math.max(bottom, r.bottom);
      }
      for (const el of col.querySelectorAll(DRAWN)) if (vis(el)) bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
      for (const el of col.querySelectorAll("*")) if (vis(el) && bounded(el, style(el))) bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
      return bottom;
    };
    // A row's columns: a flex row's children, or a grid's children that share a top (one grid row).
    const rowsOf = (box, cs) => {
      const kids = [...box.children].filter((k) => vis(k) && !/absolute|fixed/.test(style(k).position)).map((k) => ({ k, r: k.getBoundingClientRect() })).filter(({ r }) => r.width >= 120);
      if (!/grid/.test(cs.display)) return [kids];
      const by = new Map();
      for (const c of kids) { const t = Math.round(c.r.top); (by.get(t) ?? by.set(t, []).get(t)).push(c); }
      return [...by.values()];
    };
    for (const row of drawn()) {
      const cs = style(row);
      if (!(/flex/.test(cs.display) && !cs.flexDirection.startsWith("column")) && !/grid/.test(cs.display)) continue;
      if (row.closest(`${FRAME}, ${OVERLAYS}, table`) || (antInternal(row) && !LAYOUT.test([...row.classList].find((c) => c.startsWith("ant-")) ?? ""))) continue;
      for (const all of rowsOf(row, cs)) {
        const cols = all.filter((c) => !c.k.matches(FRAME));
        if (cols.length < 2 || !cols.every((c, i) => i === 0 || sideBySide(cols[i - 1].r, c.r))) continue;
        const height = Math.max(...cols.map((c) => c.r.bottom)) - Math.min(...cols.map((c) => c.r.top));
        if (height < BLANK) continue;
        const ends = cols.map((c) => ({ ...c, end: contentBottom(c.k) })).filter((c) => c.end > -Infinity);
        if (ends.length < 2) continue;
        const tall = ends.reduce((a, b) => (b.end > a.end ? b : a));
        // The blank is beside a taller panel: the tallest column is a bounded box (a card or panel), not a column of
        // loose items such as a gallery of examples.
        if (!bounded(tall.k, style(tall.k))) continue;
        for (const c of ends) {
          const gap = tall.end - c.end;
          if (c === tall || gap < BLANK || gap < height / 5) continue;
          add("blank-area", c.k, `${describe(c.k).slice(0, 50)} ends ${Math.round(gap)}px above ${describe(tall.k).slice(0, 50)} in one row, leaving a blank ${Math.round(c.r.width)}x${Math.round(gap)}px area. Fix: move content into the gap, run the shorter column's last block to the row's foot, or reflow the row`);
        }
      }
    }
    const main = document.querySelector("main, [role=main], .ant-layout-content, .q-page");
    const sidebar = [...document.querySelectorAll(".ant-layout-sider, .qr-sidebar, aside, nav")].some((el) => vis(el) && el.getBoundingClientRect().height > document.documentElement.clientHeight / 2);
    if (W >= 1024 && main && vis(main) && sidebar) {
      const m = main.getBoundingClientRect();
      const room = W - m.left;
      let right = -Infinity;
      const range = document.createRange();
      for (const t of texts()) {
        if (!main.contains(t.el) || t.el.closest(OVERLAYS)) continue;
        range.selectNodeContents(t.n);
        const r = range.getBoundingClientRect();
        if (r.width > 0) right = Math.max(right, r.right);
      }
      for (const el of main.querySelectorAll(DRAWN)) if (vis(el) && !el.closest(OVERLAYS)) right = Math.max(right, el.getBoundingClientRect().right);
      for (const el of drawn()) if (main.contains(el) && el !== main && !el.closest(OVERLAYS) && bounded(el, style(el))) right = Math.max(right, el.getBoundingClientRect().right);
      const used = right - m.left;
      if (right > -Infinity && used < room * 0.6) add("blank-area", main, `the content is ${Math.round(used)}px wide in ${Math.round(room)}px of room at ${W}px. Fix: let the content stretch to the width, or give the room to the part the work happens in`);
    }
  }

  // theme-colours: every drawn text's colour and every background colour is one of the theme's colours (its --q-* and
  // --ant-* properties, alpha included), the browser's own (inherited when nothing sets it, and system colours), or one
  // the theme's own components draw on the page. Images, video, svg and map widgets are not read. No theme, no judgement.
  if (on.has("theme-colours")) {
    const set = themeColours();
    if (set) {
      const off = new Map();
      for (const el of drawn()) {
        if (systemDrawn(el) || el.matches("img, video, canvas, svg, iframe, picture")) continue;
        const cs = style(el);
        const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        const seen = [];
        // A text's colour is judged where it is set: the highest ancestor drawing the same colour. One set by Ant's or
        // Quark's own component, or by its stylesheet on a component's plain child (a .q-kv's dd), is the theme's.
        let setter = el;
        while (setter.parentElement && setter.parentElement !== document.body && style(setter.parentElement).color === cs.color) setter = setter.parentElement;
        if (own && !systemDrawn(setter) && !(setter.parentElement && systemDrawn(setter.parentElement)) && !set.has(canon(cs.color))) seen.push(["text", cs.color]);
        if (alpha(cs.backgroundColor) > 0 && !set.has(canon(cs.backgroundColor))) seen.push(["background", cs.backgroundColor]);
        for (const [what, c] of seen) { const k = `${what} ${c}`; (off.get(k) ?? off.set(k, []).get(k)).push(el); }
      }
      for (const [k, els] of off) {
        const [what, c] = [k.slice(0, k.indexOf(" ")), k.slice(k.indexOf(" ") + 1)];
        add("theme-colours", els[0], `${describe(els[0]).slice(0, 60)}${els.length > 1 ? ` and ${els.length - 1} more` : ""} draw${els.length > 1 ? "" : "s"} ${what} in ${c}, which is not one of the theme's colours. Fix: use the theme token for it (var(--q-color-…) or the Ant token) instead of a written value`);
        for (const el of els.slice(1, 20)) marked.push([el, "theme-colours"]);
      }
    }
  }

  // sibling-edges and text-start share the pairs of bounded sibling boxes.
  const pairs = once(() => {
    const out = [];
    const parents = new Set(drawn().filter((el) => boxed(el)).map((el) => el.parentElement));
    for (const p of parents) {
      if (!p) continue;
      const kids = [...p.children].filter((k) => vis(k) && boxed(k) && !/absolute|fixed/.test(style(k).position)).map((k) => ({ k, r: k.getBoundingClientRect() })).filter(({ r }) => r.height > TARGET + 0.5);
      for (let i = 1; i < kids.length; i++) out.push([kids[i - 1], kids[i]]);
    }
    return out;
  });
  // Stacked boxes are compared only in one column: a block box or a flex column, not a grid or a wrapping row.
  if (on.has("sibling-edges")) {
    for (const [a, b] of pairs()) {
      if (sideBySide(a.r, b.r) && Math.abs(a.r.width - b.r.width) <= 1 && Math.abs(a.r.top - b.r.top) <= 1 && Math.abs(a.r.height - b.r.height) > 1) {
        add("sibling-edges", b.k, `${describe(a.k).slice(0, 40)} and ${describe(b.k).slice(0, 40)} are siblings of one width but ${round(a.r.height)}px and ${round(b.r.height)}px tall. Fix: stretch the row's items to one height (align-items: stretch, the cards at height 100%)`);
      } else if (stacked(a.r, b.r) && !/grid|flex/.test(style(a.k.parentElement).display.replace("flex", style(a.k.parentElement).flexDirection.startsWith("column") ? "" : "flex")) && (Math.abs(a.r.left - b.r.left) > 1 || Math.abs(a.r.right - b.r.right) > 1)) {
        const side = Math.abs(a.r.left - b.r.left) > 1 ? ["left", a.r.left, b.r.left] : ["right", a.r.right, b.r.right];
        add("sibling-edges", b.k, `${describe(a.k).slice(0, 40)} and ${describe(b.k).slice(0, 40)} are stacked siblings with ${side[0]} edges at ${round(side[1])}px and ${round(side[2])}px. Fix: give the stacked boxes one width`);
      }
    }
  }

  // title-size: no drawn text in the content is larger than the theme's body size, except in the page header and an
  // overlay's own title.
  if (on.has("title-size")) {
    // Body text is the theme's body size, or the size most of the screen's text is set in when that is larger (a
    // theme that sets 16px text on phones).
    const chars = new Map();
    for (const t of texts()) { const z = round(px(style(t.el).fontSize)); chars.set(z, (chars.get(z) ?? 0) + t.text.length); }
    const common = [...chars].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
    const body = Math.max(bodySize(), common);
    const TITLES = ".q-page-header, .qr-page-header, .ant-modal-title, .ant-drawer-title, .ant-popover-title, [role=dialog] :is(h1, h2, h3, [role=heading]):first-of-type";
    const seen = new Set();
    // What a field draws beside its input, such as a select's chosen value, is part of the field (16px on phones).
    const fields = new Set([...document.querySelectorAll(EDITABLE)].filter((el) => !SKIP.test(el.type)).map((el) => el.closest(WRAPPER)).filter(Boolean));
    const inField = (el) => { const w = el.closest(WRAPPER); return !!w && fields.has(w); };
    for (const t of texts()) {
      if (seen.has(t.el) || t.el.closest(`${FRAME}, ${TITLES}, svg`) || t.el.closest(FIELDS) || inField(t.el)) continue;
      seen.add(t.el);
      const size = px(style(t.el).fontSize);
      if (size <= body + 0.5) continue;
      add("title-size", t.el, `"${t.text.slice(0, 50)}" is ${round(size)}px inside the content, larger than the ${body}px body text. Fix: set it at body size in bold`);
    }
  }

  // one-period (judged over the run, across.mjs): the date ranges this screen draws, in its content and in the app frame.
  const facts = {};
  if (on.has("one-period")) {
    // A screen with no app frame (a component on its own) has nowhere else to put a period, so it is not judged.
    const framed = [...document.querySelectorAll(FRAME)].some(vis);
    const periods = { content: [], frame: [] };
    for (const p of document.querySelectorAll(".ant-picker-range")) {
      if (!vis(p) || p.closest(OVERLAYS)) continue;
      const value = [...p.querySelectorAll("input")].map((i) => i.value).join(" to ");
      if (p.closest(FRAME)) { periods.frame.push(value); continue; }
      // A list's own date filter: a box up to six levels above the picker also holds the table or list it filters, or
      // up to three levels above it also holds a search field or another filter.
      let listFilter = false;
      for (let a = p.parentElement, i = 0; a && i < 6 && !listFilter; a = a.parentElement, i++) listFilter = !!a.querySelector("table, .ant-table, .ant-list, .q-list, .qr-list, [role=grid]") || (i < 3 && !!a.querySelector("input[type=search], .ant-input-search, .ant-select, .qr-table-bar, .q-chip, .qr-chip"));
      if (!listFilter && framed) periods.content.push(value);
    }
    facts.periods = periods;
  }

  // theme-fonts: every drawn text is set in a family from the theme's stacks (--q-font, --q-font-mono,
  // --ant-font-family, --ant-font-family-code, fallbacks included), the app's fontFamilies, or one the theme's own
  // components use. No theme, no judgement.
  if (on.has("theme-fonts")) {
    const set = themeFamilies();
    if (set) {
      const off = new Map();
      for (const t of texts()) {
        const f = family(style(t.el).fontFamily);
        if (!f || set.has(f) || t.el.closest("svg")) continue;
        (off.get(f) ?? off.set(f, []).get(f)).push(t.el);
      }
      const list = [...set].slice(0, 6).join(", ");
      for (const [f, els] of off) add("theme-fonts", els[0], `${describe(els[0]).slice(0, 60)}${els.length > 1 ? ` and ${els.length - 1} more` : ""} ${els.length > 1 ? "are" : "is"} set in "${f}", not one of the theme's fonts (${list}…). Fix: remove the font-family override so it takes the theme's font`);
    }
  }

  // pointer-no-action: an element showing the pointer (where its parent does not) with no link, native control,
  // interactive role or click handler on it or on an ancestor up to its nearest bounded box. A click handler is an
  // onclick attribute or a React onClick (as row-open-button reads it); a listener added another way, or delegated
  // from far up the page, is not seen. Ant's and Quark's own components are not read.
  if (on.has("pointer-no-action")) {
    const handled = (el) => {
      if (el.hasAttribute("onclick")) return true;
      const key = Object.keys(el).find((k) => k.startsWith("__reactProps$"));
      const p = key && el[key];
      return !!p && ["onClick", "onMouseDown", "onMouseUp", "onPointerDown", "onPointerUp"].some((h) => typeof p[h] === "function");
    };
    for (const el of drawn()) {
      if (style(el).cursor !== "pointer" || (el.parentElement && style(el.parentElement).cursor === "pointer") || systemDrawn(el) || el.closest(".ant-select, .ant-picker, .ant-upload, .ant-tabs, .ant-menu, .ant-table-thead, .ant-pagination, .ant-collapse-header, .ant-tree, .ant-slider")) continue;
      let ok = false;
      for (let a = el; a && !ok; a = a.parentElement) {
        ok = a.matches(CONTROLS) || handled(a);
        if (a !== el && bounded(a, style(a))) break;
      }
      if (!ok && !el.querySelector("a[href], button, [role=button], [role=link], input, select")) add("pointer-no-action", el, `${describe(el).slice(0, 60)} shows the pointer but has no link, control or click handler. Fix: link it to what it stands for, or remove cursor: pointer`);
    }
  }

  // conclusion-words: drawn text outside fields stating the app's own conclusion.
  if (on.has("conclusion-words")) {
    const re = wordList(["possible", "possibly", "likely", "unlikely", "at risk", "suspicious", "unusual", "looks late", "worth it", "short of"]);
    for (const { el, text } of proseOf()) {
      const m = text.match(re);
      if (m) add("conclusion-words", el, `"${text.slice(0, 60)}" states the app's conclusion ("${m[1]}"). Fix: show the facts the judgement rests on, with the difference as a number the list can sort by`);
    }
  }

  // known-controls (judged over the run, across.mjs): the kinds of interactive element on this screen that are neither
  // an Ant nor a Quark component. A kind is the element's tag, role and first class; a native element with no class is
  // the platform's own control and is not counted.
  if (on.has("known-controls")) {
    const kinds = new Set();
    for (const el of document.body.querySelectorAll(CONTROLS)) {
      if (el.matches("label, [role=row], [role=gridcell]") || ignored(el) || !vis(el)) continue;
      let component = false;
      for (let a = el, i = 0; a && i < 5 && !component; a = a.parentElement, i++) component = typeof a.className === "string" && /(^|\s)(ant-[a-z]|qr?-[a-z])/.test(a.className);
      if (component) continue;
      const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).filter(Boolean)[0] : "";
      if (!cls) continue;
      kinds.add(`${el.tagName.toLowerCase()}${el.getAttribute("role") ? `[role=${el.getAttribute("role")}]` : ""}.${cls}`);
    }
    facts.controls = [...kinds];
  }

  // sub-line: a smaller, lighter text block directly under a title (its next sibling, in the same box). A field's help
  // and extra lines (field-prose reads those) and an option's description inside a chooser are not read.
  if (on.has("sub-line")) {
    const CHOOSER = ".ant-form-item-extra, .ant-form-item-explain, .ant-select-item, [role=option], .ant-radio-wrapper, .ant-radio-button-wrapper, .ant-checkbox-wrapper, [role=menuitem], .ant-menu-item, .ant-dropdown-menu-item, .ant-segmented, .q-field__help, td, th";
    const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || (el.children.length === 1 && [...el.firstElementChild.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    for (const a of drawn()) {
      const b = a.nextElementSibling;
      if (!b || !vis(b) || a.closest(`${CHOOSER}, ${FIELDS}, ${FRAME}`) || b.matches(CHOOSER) || !ownText(a) || !ownText(b) || /^inline/.test(style(a).display) || /^inline/.test(style(b).display)) continue;
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      if (rb.top < ra.bottom - 1 || rb.top - ra.bottom > 12) continue;
      const [sa, sb] = [px(style(a).fontSize), px(style(b).fontSize)];
      const [la, lb] = [lum(style(a).color), lum(style(b).color)];
      if (sb < sa - 0.5 && la !== null && lb !== null && lb > la + 8) add("sub-line", b, `"${words(b.textContent).slice(0, 60)}" is a smaller, greyer line under "${words(a.textContent).slice(0, 40)}". Fix: remove it, or put it behind an info button on the title`);
    }
  }

  // no-pills: a box with a filled background of its own, holding one line of at most three words, with a corner radius
  // of at least half its height. A bordered box that is a control (Quark's .q-chip and .qr-chip, a filter) is not a pill;
  // nor is a button, field, switch, avatar, progress bar, status dot or count badge.
  if (on.has("no-pills")) {
    const NOT = ".q-chip, .qr-chip, button, .ant-btn, input, select, textarea, [role=button], [role=switch], [role=slider], [role=progressbar], .ant-switch, .ant-avatar, .ant-progress, .ant-badge-status-dot, .ant-badge-count, .ant-scroll-number, .ant-select-selection-item, .ant-segmented, .ant-radio-button-wrapper, .ant-steps, .q-status__dot";
    for (const el of drawn()) {
      const cs = style(el);
      const r = el.getBoundingClientRect();
      if (r.height > 48 || px(cs.borderTopLeftRadius) < r.height / 2 - 0.5 || px(cs.borderBottomRightRadius) < r.height / 2 - 0.5 || alpha(cs.backgroundColor) === 0) continue;
      if (el.closest(NOT) || el.closest(FIELDS) || cs.backgroundColor === backdrop(el.parentElement)) continue;
      const text = words(el.innerText);
      if (!text || text.split(" ").length > 3) continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      const lines = new Set([...range.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top)));
      if (lines.size > 1 && Math.max(...lines) - Math.min(...lines) > r.height / 2) continue;
      add("no-pills", el, `${describe(el).slice(0, 40)} ("${text}") is a pill. Fix: draw a status as a Badge with a dot and a word, a category as plain text, and an active filter as a select or segmented control`);
    }
  }

  // left-stripe: a box whose left border is 2px or more wider than its other borders, or another colour from them
  // (a left border with no hue, its red, green and blue within 24 of each other, is a separator, such as PickOrAdd's
  // line-coloured rule beside its fields, and is not read); an inset shadow on its left side only; or a ::before or ::after of 6px or less spanning its height at its left
  // edge. A focus ring, a selection, a control's state, a quotation, separators, tables and chart marks are not read.
  if (on.has("left-stripe")) {
    const NOT = `${STATE}, ${CONTROLS}, blockquote, hr, .ant-divider, [role=separator], table, svg, .ant-menu, .ant-tabs, .ant-steps, .ant-timeline, .ant-anchor`;
    for (const el of drawn()) {
      if (el.closest(NOT) || (antInternal(el) && !el.matches(".ant-card, .ant-alert"))) continue;
      const cs = style(el);
      const r = el.getBoundingClientRect();
      if (r.height < 16) continue;
      if (cs.borderTopLeftRadius === "50%") continue; // a circle, such as a spinner's ring, has no left edge
      const w = (s) => (/none|hidden/.test(prop(cs, `border-${s}-style`)) ? 0 : px(prop(cs, `border-${s}-width`)));
      const left = w("left");
      const others = ["top", "right", "bottom"];
      const rgb = cs.borderLeftColor.match(/^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/)?.slice(1).map(Number);
      const neutral = rgb && Math.max(...rgb) - Math.min(...rgb) <= 24;
      let stripe = 0;
      if (neutral) stripe = 0;
      else if (left >= 2 && others.every((s) => left >= w(s) + 2) && alpha(cs.borderLeftColor) > 0) stripe = left;
      else if (left >= 2 && others.every((s) => w(s) > 0) && others.some((s) => prop(cs, `border-${s}-color`) !== cs.borderLeftColor)) stripe = left;
      if (!stripe && /inset/.test(cs.boxShadow)) {
        const m = cs.boxShadow.split(/,(?![^(]*\))/).find((l) => /inset/.test(l) && alpha(l.match(/(rgba?|color)\([^)]*\)/)?.[0] ?? "black") > 0);
        const [x = 0, y = 0, blur = 0] = (m?.replace(/(rgba?|color)\([^)]*\)/, "").match(/-?[\d.]+px/g) ?? []).map(px);
        if (m && x >= 2 && y === 0 && blur === 0) stripe = x;
      }
      if (!stripe && bounded(el, cs)) {
        for (const pseudo of ["::before", "::after"]) {
          const ps = getComputedStyle(el, pseudo);
          if (ps.content === "none" || ps.content === "normal" || alpha(ps.backgroundColor) === 0) continue;
          const pw = px(ps.width);
          const ph = px(ps.height);
          if (pw > 0 && pw <= 6 && ph >= r.height * 0.8 && /absolute|fixed/.test(ps.position) && px(ps.left) <= 2) { stripe = pw; break; }
        }
      }
      if (stripe) add("left-stripe", el, `${describe(el).slice(0, 50)} has a ${round(stripe)}px coloured stripe on its left. Fix: remove the left border, inset shadow or pseudo-element; a status badge carries any state`);
    }
  }

  // code-text: drawn text outside fields and code blocks that is code: a placeholder in angle brackets or braces, a
  // snake_case name (lower-case words joined by underscores; a file name is not one), undefined, NaN, [object Object],
  // or a text that is exactly null.
  if (on.has("code-text")) {
    const PATTERNS = [
      ["a placeholder in angle brackets", /<[a-z][\w-]*>/i],
      ["a placeholder in braces", /\$?\{[^{}\s][^{}]*\}/],
      ["a snake_case name", /(?<![\w.])[a-z]+(?:_[a-z]+)+(?![\w]|\.[a-z0-9]{2,4}\b)/],
      ["an unset value", /(?<![\w])(undefined|NaN)(?![\w])|\[object Object\]|^null$/],
    ];
    for (const { el, text } of proseOf()) {
      if (el.closest("code, pre, kbd, samp")) continue;
      const hit = PATTERNS.find(([, re]) => re.test(text));
      if (hit) add("code-text", el, `"${text.slice(0, 60)}" in ${describe(el).slice(0, 40)} is code (${hit[0]}: "${text.match(hit[1])[0]}"). Fix: replace it with the users' word or the value it stands for`);
    }
  }

  // text-start: in a row of bounded boxes side by side at one width and one top, the first line of main text (the
  // body under any heading or card header) starts at one height in each.
  if (on.has("text-start")) {
    const HEAD = "h1, h2, h3, h4, h5, h6, [role=heading], .ant-card-head, header, .q-page-header";
    const mainTop = (box) => {
      const scope = box.querySelector(":scope > .ant-card-body") ?? box;
      const range = document.createRange();
      let top = Infinity;
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!n.textContent.trim() || !el || !vis(el) || (el.closest(HEAD) && box.contains(el.closest(HEAD)))) continue;
        range.selectNodeContents(n);
        const r = [...range.getClientRects()].find((x) => x.width > 0);
        if (r) { top = r.top; break; }
      }
      return top;
    };
    for (const [a, b] of pairs()) {
      if (!sideBySide(a.r, b.r) || Math.abs(a.r.width - b.r.width) > 1 || Math.abs(a.r.top - b.r.top) > 1) continue;
      const [ta, tb] = [mainTop(a.k), mainTop(b.k)];
      if (Number.isFinite(ta) && Number.isFinite(tb) && Math.abs(ta - tb) > 1) add("text-start", b.k, `the main text in ${describe(a.k).slice(0, 40)} starts at ${round(ta - a.r.top)}px and in ${describe(b.k).slice(0, 40)} at ${round(tb - b.r.top)}px. Fix: give the boxes one header height, or align their content to the top`);
    }
  }

  // one-value-cell: a table cell holding a status badge and any other drawn text. The badge's own text, and a visually
  // hidden duplicate of it for a screen reader, are not another value.
  if (on.has("one-value-cell")) {
    const STATUS = ".ant-badge-status, .q-status";
    for (const cell of document.querySelectorAll("tbody td, [role=cell], [role=gridcell]")) {
      const badge = cell.querySelector(STATUS);
      if (!badge || !vis(cell) || ignored(cell)) continue;
      const own = words(badge.innerText);
      const other = [];
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        const t = words(n.textContent);
        if (!t || !el || badge.contains(el) || !vis(el) || t === own) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 2 || r.height <= 2 || el.closest(OVERLAYS)) continue;
        other.push(t);
      }
      if (other.length) {
        const row = [...(cell.closest("tbody")?.children ?? [])].indexOf(cell.parentElement) + 1;
        add("one-value-cell", cell, `the cell in row ${row} holds a status ("${own.slice(0, 30)}") and "${other.join(" ").slice(0, 40)}". Fix: give the other value its own column, or put it behind the status with a visible sign`);
      }
    }
  }

  // chart-side-figures: beside a chart (an svg or canvas of at least 200 by 120px), in the same row up to five boxes up,
  // a box whose drawn text is only a figure, its label and at most one short line more (three lines, eight words besides
  // the figure). Figures above or below the chart are not read.
  if (on.has("chart-side-figures")) {
    const FIGURE = /^[-+−]?(?:[A-Z]{1,3}\$|[$£€¥])?\s?\d[\d,.]*\s?(?:%|[kKmMbB]n?|[a-zA-Z]{1,4})?$/;
    const figureOnly = (el) => {
      const lines = (el.innerText || "").split("\n").map(words).filter(Boolean);
      const figs = lines.filter((l) => FIGURE.test(l));
      const rest = lines.filter((l) => !FIGURE.test(l)).join(" ");
      // A figure, its label, and at most one short line beside them (a comparison such as "5.0% of revenue").
      return lines.length <= 3 && figs.length === 1 && (!rest || rest.split(" ").length <= 8);
    };
    const charts = [...document.querySelectorAll("svg, canvas")].filter((c) => !c.parentElement?.closest("svg") && vis(c) && !ignored(c) && c.getBoundingClientRect().width >= 200 && c.getBoundingClientRect().height >= 120);
    const reported = new Set();
    for (const c of charts) {
      const cr = c.getBoundingClientRect();
      for (let a = c, i = 0; a.parentElement && i < 5; a = a.parentElement, i++) {
        for (const sib of a.parentElement.children) {
          if (sib === a || !vis(sib) || reported.has(sib)) continue;
          if (!sideBySide(sib.getBoundingClientRect(), cr)) continue;
          for (const box of [sib, ...sib.querySelectorAll("*")]) {
            if (reported.has(box) || !vis(box) || !(box === sib || bounded(box, style(box))) || !figureOnly(box) || box.querySelector("svg, canvas")) continue;
            if (box !== sib && [...reported].some((r) => r.contains(box))) continue;
            reported.add(box);
            add("chart-side-figures", box, `${describe(box).slice(0, 50)} beside the chart ${describe(c).slice(0, 30)} holds only a figure and its label. Fix: draw the figure on the chart, as a label on its mark or in the chart's title row, and remove the box`);
          }
        }
      }
    }
  }

  // danger-style: a button or menu item whose label starts with cancel, delete, remove, revoke, end or void has the
  // danger style. A Cancel in a dialog's, drawer's or confirmation's own buttons, or beside the primary action it backs
  // out of, is not destructive, nor is removing a filter chip, a tag or an attached file.
  if (on.has("danger-style")) {
    const DANGER = ".ant-btn-dangerous, .ant-btn-color-dangerous, .ant-dropdown-menu-item-danger, .ant-menu-item-danger, .q-button--danger";
    const DISMISS = ".ant-modal-footer, .ant-modal-confirm-btns, .ant-drawer-footer, .ant-drawer-extra, .ant-popconfirm-buttons, .ant-popover-buttons, [role=dialog], [role=alertdialog]";
    for (const el of document.querySelectorAll("button, .ant-btn, [role=button], [role=menuitem], .ant-dropdown-menu-item")) {
      if (!vis(el) || ignored(el) || (el.parentElement?.closest("button, [role=button], [role=menuitem]"))) continue;
      const label = words(el.innerText || el.getAttribute("aria-label"));
      const m = label.match(/^(cancel|delete|remove|revoke|end|void)(?![\p{L}])/iu);
      if (!m || el.matches(DANGER) || el.closest(DANGER)) continue;
      // A plain Cancel that backs out of the action beside it (a primary or submit button in its group) is not destructive.
      if (/^cancel$/i.test(label) && (el.closest(DISMISS) || el.parentElement?.querySelector(":scope > :is(.ant-btn-primary, .ant-btn-variant-solid, .q-button--primary, [type=submit])"))) continue;
      // Removing a filter chip, a tag or an attached file before it is saved takes back a choice, not a record.
      if (el.closest(".q-chip, .qr-chip, .ant-tag, .ant-upload-list-item, .ant-select-selection-item")) continue;
      add("danger-style", el, `"${label.slice(0, 40)}" removes or ends something but is drawn like any other action. Fix: give it the danger style (danger on the Button or the menu item)`);
    }
  }

  // caption-about-piece: drawn text outside fields describing the piece itself rather than showing data.
  if (on.has("caption-about-piece")) {
    const re = wordList(["interface mockup", "mockup", "illustrative", "an illustration of", "not a client's data", "not real data", "sample screen", "example screen", "placeholder data"]);
    for (const { el, text } of proseOf()) {
      const m = text.match(re);
      if (m) add("caption-about-piece", el, `"${text.slice(0, 60)}" describes the piece rather than showing data ("${m[1]}"). Fix: remove it`);
    }
  }

  // box-overlap: two drawn bounded boxes in the page's flow (not positioned absolute, fixed or sticky; not in a table,
  // an svg, an open overlay or a control) whose drawn rectangles overlap by more than 1px, neither inside the other. A
  // box where covered, text-fit or cell-overlap already found something is not reported again.
  if (on.has("box-overlap")) {
    const already = marked.filter(([, rule]) => rule === "covered" || rule === "text-fit" || rule === "cell-overlap").map(([el]) => el);
    const boxes = drawn().filter((el) => boxed(el) && !el.closest(`${OVERLAYS}, .ant-avatar-group`))
      .filter((el) => { for (let a = el; a && a !== document.body; a = a.parentElement) if (/absolute|fixed|sticky/.test(style(a).position)) return false; return true; })
      .filter((el) => !already.some((m) => el.contains(m) || m.contains(el)))
      .map((el) => ({ el, r: visibleRect(el.getBoundingClientRect(), el.parentElement, null) }))
      .filter((b) => b.r);
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (w <= 1 || h <= 1) continue;
        const inside = (x, y) => x.left >= y.left - 1 && x.right <= y.right + 1 && x.top >= y.top - 1 && x.bottom <= y.bottom + 1;
        if (inside(a.r, b.r) || inside(b.r, a.r)) continue;
        add("box-overlap", b.el, `${describe(a.el).slice(0, 40)} and ${describe(b.el).slice(0, 40)} overlap by ${Math.round(w)}x${Math.round(h)}px. Fix: give them room in the layout (gap, wrap or a fixed size) instead of positioning one over the other`);
      }
    }
  }

  // heavy-border: a bounded box in the content whose border is 3px or wider on every side, or 2px or wider on every
  // side in a colour other than the theme's border colours (and those the theme's own components draw).
  if (on.has("heavy-border")) {
    const set = borderColours();
    for (const el of drawn()) {
      if (el.closest(`${STATE}, ${CONTROLS}, ${FRAME}, table, svg`) || (antInternal(el) && !el.matches(".ant-card"))) continue;
      const cs = style(el);
      const ws = SIDES.map((s) => (/none|hidden/.test(prop(cs, `border-${s}-style`)) || alpha(prop(cs, `border-${s}-color`)) === 0 ? 0 : px(prop(cs, `border-${s}-width`))));
      const least = Math.min(...ws);
      if (least < 2) continue;
      const colour = cs.borderTopColor;
      if (least < 3 && (!set || set.has(canon(colour)))) continue;
      add("heavy-border", el, `${describe(el).slice(0, 50)} sets itself apart with a ${round(least)}px ${colour} border. Fix: use the theme's border, and set the block apart with spacing and alignment`);
    }
  }


  if (on.has("focus-ring")) {
    const freeze = document.createElement("style");
    freeze.textContent = "*, *::before, *::after { transition: none !important; animation: none !important; }";
    document.head.appendChild(freeze);
    // A ring may be drawn on the element's ::before or ::after (a link whose ::after covers its row rings the row
    // there), so each box's signature includes those of its generated pseudo-elements.
    const ring = (s) => `${s.outlineStyle !== "none" && px(s.outlineWidth) > 0 ? `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}` : "none"} / ${s.boxShadow}`;
    const sig = (e) => {
      const parts = [ring(getComputedStyle(e))];
      for (const pseudo of ["::before", "::after"]) {
        const s = getComputedStyle(e, pseudo);
        parts.push(s.content === "none" || s.content === "normal" ? "-" : ring(s));
      }
      return parts.join(" | ");
    };
    const chain = (e) => { const c = [e]; for (let i = 0, p = e.parentElement; i < 4 && p; i++, p = p.parentElement) c.push(p); return c; };
    const turn = () => new Promise((done) => setTimeout(done, 0));
    // Whether focusing el changes a ring on it or above it; null when it does not take focus.
    const focusDraws = async (el, wait) => {
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      if (wait) await turn();
      const els = chain(el);
      const before = els.map(sig);
      el.focus({ focusVisible: true });
      if (document.activeElement !== el) return null;
      if (wait) await turn();
      return els.map(sig).some((v, i) => v !== before[i]);
    };
    const FOCUSABLE = "a[href], area[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex], [contenteditable]";
    const bare = [];
    for (const el of [...document.body.querySelectorAll(FOCUSABLE)]) {
      if (el.tabIndex < 0 || el.disabled || !vis(el) || ignored(el)) continue;
      // A ring drawn by a class that a UI framework sets from the focus event (Ant's tabs and selects) is not there
      // until the page has had a turn. Only an element that shows none at once is read again, with that turn.
      if ((await focusDraws(el, false)) === false && (await focusDraws(el, true)) === false) bare.push(el);
    }
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    freeze.remove();
    const kind = (e) => {
      const cls = typeof e.className === "string" ? e.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
      return `${e.tagName.toLowerCase()}${cls.length ? "." + cls.join(".") : ""}`;
    };
    const kinds = new Map();
    for (const el of bare) (kinds.get(kind(el)) ?? kinds.set(kind(el), []).get(kind(el))).push(el);
    for (const [k, list] of kinds) {
      add("focus-ring", list[0], `${list.length} ${k} ${list.length === 1 ? "shows" : "show"} no focus ring when a keyboard focuses ${list.length === 1 ? "it" : "them"}, such as ${describe(list[0])}. Fix: give the focused state an outline or box shadow (:focus-visible)`);
      for (const el of list.slice(1)) marked.push([el, "focus-ring"]);
    }
  }

  for (const [el, rule] of marked) el.setAttribute("data-quark-check", [el.getAttribute("data-quark-check"), rule].filter(Boolean).join(" "));
  const end = performance.now();
  const ruleMs = {};
  marks.forEach(([id, t], i) => {
    if (want.has(id)) ruleMs[id] = Math.round(((marks[i + 1]?.[1] ?? end) - t) * 10) / 10;
  });
  return { found, ruleMs, facts };
}
