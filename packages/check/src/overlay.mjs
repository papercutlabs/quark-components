// waitForOverlayOpen : for an app's own Playwright tests, wait until an Ant
// overlay has finished opening before reading it. Ant opens a dropdown, a modal, a drawer or an image preview in steps:
// for a moment its box is scaled to nothing and it carries a motion class (-appear, -enter, ant-zoom-), so a read right
// after the press finds nothing, or a half-drawn box. This resolves once an overlay of that kind is visible, no overlay
// of that kind carries a motion class (-appear, -enter, -leave, ant-zoom-) on an element Ant puts its motion on, and
// the boxes of the visible ones read the same twice in a row. Classes on elements inside the overlay are not read: an app's own class ending -leave does not hold it. It polls
// the page; it does not sleep for a fixed time. On timeout it throws, naming every overlay of that kind and its classes.

/** Each kind's overlay, as Ant draws it. */
export const OVERLAYS = {
  dropdown: ".ant-dropdown:not(.ant-dropdown-hidden)",
  modal: ".ant-modal-wrap .ant-modal",
  drawer: ".ant-drawer-open .ant-drawer-content-wrapper",
  "image-preview": ".ant-image-preview",
};

/**
 * Each kind's elements that carry Ant's motion classes, as selectors from the overlay's root (":root" is the root itself):
 * the dropdown's root; the modal's dialog and the mask beside it; the drawer's content wrapper and the mask beside it; the
 * image preview's root, the one element its motion goes on. Motion is read on these only, never on any element inside
 * the overlay, whose own classes are the app's.
 */
const MOTION_ON = {
  dropdown: [":root"],
  modal: [":root", "mask:.ant-modal-root|:scope > .ant-modal-mask"],
  drawer: [":root", "mask:.ant-drawer|:scope > .ant-drawer-mask"],
  "image-preview": [":root"],
};

const poll = () => new Promise((r) => setTimeout(r, 50));

/**
 * Waits until an overlay of the given kind has finished opening. kind is "dropdown", "modal", "drawer" or
 * "image-preview"; timeout is in ms (default 10000). Resolves with nothing; read the overlay afterwards.
 */
export async function waitForOverlayOpen(page, { kind, timeout = 10000 } = {}) {
  const selector = OVERLAYS[kind];
  if (!selector) throw new Error(`waitForOverlayOpen: kind is "${kind}"; it is one of ${Object.keys(OVERLAYS).join(", ")}`);
  const deadline = Date.now() + timeout;
  let last = null;
  let seen = [];
  for (;;) {
    const state = await page.evaluate(({ sel, on }) => {
      const MOTION = /(^|\s)([\w-]+-(appear|enter|leave)(-[\w]+)?|ant-zoom-[\w-]+)(?=\s|$)/;
      const carriers = (el) =>
        on.map((spec) => {
          if (spec === ":root") return el;
          const [up, down] = spec.slice("mask:".length).split("|");
          return el.closest(up)?.querySelector(down) ?? null;
        }).filter(Boolean);
      const moving = (el) => carriers(el).some((e) => typeof e.className === "string" && MOTION.test(e.className));
      // Every match counts, not the first visible one: a confirm modal opening over a settled modal, or a second
      // dropdown opening beside an open one, is still moving, and at its first frames it is not yet visible at all.
      const all = [...document.querySelectorAll(sel)];
      const open = all.filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      });
      const classes = all.map((el) => el.className);
      if (!open.length || all.some(moving)) return { ready: false, classes };
      const box = open.map((el) => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].join(","); }).join(";");
      return { ready: true, classes, box };
    }, { sel: selector, on: MOTION_ON[kind] });
    seen = state.classes;
    if (state.ready && state.box === last) return;
    last = state.ready ? state.box : null;
    if (Date.now() >= deadline) {
      throw new Error(`waitForOverlayOpen: no ${kind} (${selector}) finished opening within ${timeout}ms. On the page: ${seen.length ? seen.map((c) => `"${c}"`).join("; ") : "none"}`);
    }
    await poll();
  }
}
