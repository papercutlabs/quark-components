// Waiting for a screen to be ready, on real conditions and never on a fixed sleep: no request in
// flight for networkQuietMs (500 ms unless the config sets it), fonts loaded, every image that is on or near the screen loaded and decoded, map
// tiles loaded, finite animations finished, no busy indicator showing and the DOM unchanged for
// domQuietMs (300 ms unless the config sets it). Whatever is still not true at the deadline is returned as a note, so a report can say a
// screen was measured before it settled instead of hiding it. A page that kept changing is named: the
// note gives the three elements that changed in the most of the changes that restarted the quiet window
// (each change counted once per element), with the kinds of change and how many times, and how many other
// elements changed. With a timing object, the wait
// adds the time of each phase to it (network, fontsImages, busy, pageQuiet, in ms); timing adds no wait. A
// screen whose earlier waits left fewer than domQuietMs to watch for quiet is not said to have kept changing.

/** Counts the page's requests in flight, counts every request sent (dead-click reads it), and keeps the ones that failed, from the moment the page is created. */
export function trackNetwork(page) {
  const inflight = new Set();
  const failed = [];
  let lastChange = Date.now();
  let sent = 0;
  const done = (r) => {
    inflight.delete(r);
    lastChange = Date.now();
  };
  page.on("request", (r) => {
    sent += 1;
    inflight.add(r);
    lastChange = Date.now();
  });
  page.on("requestfinished", done);
  page.on("requestfailed", (r) => {
    failed.push(`${r.url()} (${r.failure()?.errorText ?? "failed"})`);
    done(r);
  });
  page.on("close", () => inflight.clear());
  return { quietFor: () => (inflight.size ? 0 : Date.now() - lastChange), pending: () => [...inflight].map((r) => r.url()), sent: () => sent, failed: () => [...failed] };
}

const poll = () => new Promise((r) => setTimeout(r, 50));

/** Waits until the screen is ready or the deadline passes; returns the conditions that were not met. */
export async function waitReady(page, net, timeoutMs, timing, { domQuietMs = 300, networkQuietMs = 500 } = {}) {
  const deadline = Date.now() + timeoutMs;
  const notes = [];
  const started = performance.now();
  while (net.quietFor() < networkQuietMs && Date.now() < deadline) await poll();
  if (timing) timing.network = (timing.network ?? 0) + (performance.now() - started);
  if (net.quietFor() < networkQuietMs) notes.push(`network still busy: ${net.pending().slice(0, 3).join(", ")}`);
  const readStart = performance.now();
  const pageNotes = await page
    .evaluate(async ([ms, quietMs]) => {
      const until = performance.now() + ms;
      const notes = [];
      const sleep = () => new Promise((r) => setTimeout(r, 50));
      const waitFor = async (test, what) => {
        while (!test()) {
          if (performance.now() >= until) return notes.push(what);
          await sleep();
        }
      };
      const phaseStart = performance.now();
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, Math.max(0, until - performance.now())))]);
      if (document.fonts.status !== "loaded") notes.push("fonts still loading");
      const near = (el) => el.getBoundingClientRect().top < innerHeight * 2;
      const images = () => [...document.images].filter((i) => (i.loading !== "lazy" || near(i)) && i.checkVisibility());
      await waitFor(() => images().every((i) => i.complete), "images still loading");
      await Promise.race([Promise.all(images().filter((i) => i.naturalWidth).map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, Math.max(0, until - performance.now())))]);
      await waitFor(() => !document.querySelector(".leaflet-tile:not(.leaflet-tile-loaded), .leaflet-tile-loading"), "map tiles still loading");
      const finite = () =>
        document.getAnimations().filter((a) => {
          const t = a.effect?.getComputedTiming?.();
          return a.playState === "running" && t && Number.isFinite(t.endTime) && t.iterations !== Infinity;
        });
      const busyStart = performance.now();
      await waitFor(() => finite().length === 0, "animations still running");
      await waitFor(() => ![...document.querySelectorAll(".ant-spin-spinning, .ant-skeleton-active, [aria-busy=true]")].some((e) => e.checkVisibility()), "a busy indicator is still showing");
      const quietStart = performance.now();
      let last = performance.now();
      // What restarted the quiet window: each observer callback restarts it, and counts once for each element that
      // changed in it, with the kinds of change. The callback only counts by node; the elements are named afterwards,
      // only the top three, so counting adds next to nothing to a page that changes a lot.
      const causes = new Map();
      const obs = new MutationObserver((records) => {
        last = performance.now();
        const seen = new Map();
        for (const m of records) {
          const node = m.type === "characterData" ? m.target.parentElement : m.target;
          const kinds = seen.get(node) ?? seen.set(node, new Set()).get(node);
          kinds.add(m.type === "attributes" ? "attribute " + m.attributeName : m.type);
        }
        for (const [node, kinds] of seen) {
          const c = causes.get(node) ?? causes.set(node, { n: 0, kinds: new Map() }).get(node);
          c.n += 1;
          for (const k of kinds) c.kinds.set(k, (c.kinds.get(k) ?? 0) + 1);
        }
      });
      obs.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
      const before = notes.length;
      await waitFor(() => performance.now() - last >= quietMs, "the page kept changing");
      obs.disconnect();
      if (notes.length > before) {
        // A short selector: the tag, then its id or first class, then any data-testid; an id or test id cut to 24
        // characters, so a note neither runs long nor carries much of an app's data.
        const cut = (v) => (v.length > 24 ? v.slice(0, 24) + "…" : v);
        const short = (el) => {
          if (!el || el.nodeType !== 1) return "document";
          const cls = typeof el.className === "string" ? el.className.split(/\s+/).filter(Boolean)[0] : "";
          const testid = el.getAttribute("data-testid");
          return `${el.tagName.toLowerCase()}${el.id ? "#" + cut(el.id) : cls ? "." + cut(cls) : ""}${testid ? `[data-testid=${cut(testid)}]` : ""}`;
        };
        const word = (k) => (k === "childList" ? "child list" : k === "characterData" ? "text" : k);
        const top = [...causes.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 3);
        // "span#clock: 14 changes (child list)": the element, how many changes it was in, and their kinds, with a count
        // each when there is more than one kind.
        const named = top.map(([el, c]) => {
          const kinds = [...c.kinds.entries()].sort((a, b) => b[1] - a[1]);
          return `${short(el)}: ${c.n} change${c.n === 1 ? "" : "s"} (${kinds.length === 1 ? word(kinds[0][0]) : kinds.map(([k, n]) => `${word(k)} ${n}`).join(", ")})`;
        });
        const more = causes.size - top.length;
        // With no change seen, the page did not keep changing: an earlier wait used up the time before the quiet window.
        notes[notes.length - 1] = named.length
          ? `the page kept changing: ${named.join("; ")}${more > 0 ? ` (and ${more.toLocaleString("en")} more element${more === 1 ? "" : "s"})` : ""}`
          : `fewer than ${quietMs}ms were left to watch the page for quiet: an earlier wait reached the deadline first`;
      }
      return { notes, fontsImages: busyStart - phaseStart, busy: quietStart - busyStart, pageQuiet: performance.now() - quietStart };
    }, [Math.max(1000, deadline - Date.now()), domQuietMs])
    .catch((e) => ({ notes: [`readiness could not be read: ${e.message.split("\n")[0]}`], failed: performance.now() - readStart }));
  if (timing) {
    // A readiness read that failed has its time under its own key, so no time goes uncounted.
    if (pageNotes.failed !== undefined) timing.readFailed = (timing.readFailed ?? 0) + pageNotes.failed;
    timing.fontsImages = (timing.fontsImages ?? 0) + (pageNotes.fontsImages ?? 0);
    timing.busy = (timing.busy ?? 0) + (pageNotes.busy ?? 0);
    timing.pageQuiet = (timing.pageQuiet ?? 0) + (pageNotes.pageQuiet ?? 0);
  }
  return [...notes, ...pageNotes.notes];
}
