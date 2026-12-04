/*
 * @pcl/quark-ui/quark-image.js: the lightbox for quark.css's q-image, for a page without React.
 * Plain JavaScript with no dependencies and no network requests; it works as a classic <script> or a module:
 *
 *   <script src="/static/quark-image.js" defer></script>
 *
 * Copy it from the same @pcl/quark-ui version as quark.css. A click, Enter or Space on <a class="q-image"
 * href="full.png"><img alt="…"></a> opens the link's picture in a <dialog class="q-lightbox"> over the whole
 * window instead of following the link. Escape, the close button or a click on the backdrop closes it, and
 * focus returns to the image that opened it. The q-image links inside one q-image-group open as one set: the
 * arrow keys and the side buttons move between them, with "2 / 5" under the picture, and each move is
 * announced as the picture's alt text and its place ("Signature, 2 of 5"). An image without alt text is
 * labelled "Image" and named in a console warning. A q-image--bare link opens without the white plate. A
 * q-image--fill link (a screenshot) opens enlarged to fill the window, up to twice its own pixel size. A click
 * with a modifier key (to open in a new tab) is left to the browser. The script listens
 * on the document, so images added to the page later work too, and it installs itself once however many
 * times it is loaded. Everything it draws is quark.css's q-lightbox classes; the one inline style it sets is
 * the shown picture's own pixel size, as --q-lightbox-natural-width and --q-lightbox-natural-height, which
 * q-lightbox--fill reads to cap the enlargement.
 */
(function () {
  "use strict";
  if (typeof document === "undefined") return;
  var root = document.documentElement;
  if (root.hasAttribute("data-q-image")) return;
  root.setAttribute("data-q-image", "");

  var SVG = "http://www.w3.org/2000/svg";
  // Ant Design's CloseOutlined, LeftOutlined and RightOutlined (@ant-design/icons-svg), as Ant's preview draws them.
  var ICONS = {
    close:
      "M799.86 166.31c.02 0 .04.02.08.06l57.69 57.7c.04.03.05.05.06.08a.12.12 0 010 .06c0 .03-.02.05-.06.09L569.93 512l287.7 287.7c.04.04.05.06.06.09a.12.12 0 010 .07c0 .02-.02.04-.06.08l-57.7 57.69c-.03.04-.05.05-.07.06a.12.12 0 01-.07 0c-.03 0-.05-.02-.09-.06L512 569.93l-287.7 287.7c-.04.04-.06.05-.09.06a.12.12 0 01-.07 0c-.02 0-.04-.02-.08-.06l-57.69-57.7c-.04-.03-.05-.05-.06-.07a.12.12 0 010-.07c0-.03.02-.05.06-.09L454.07 512l-287.7-287.7c-.04-.04-.05-.06-.06-.09a.12.12 0 010-.07c0-.02.02-.04.06-.08l57.7-57.69c.03-.04.05-.05.07-.06a.12.12 0 01.07 0c.03 0 .05.02.09.06L512 454.07l287.7-287.7c.04-.04.06-.05.09-.06a.12.12 0 01.07 0z",
    prev: "M724 218.3V141c0-6.7-7.7-10.4-12.9-6.3L260.3 486.8a31.86 31.86 0 000 50.3l450.8 352.1c5.3 4.1 12.9.4 12.9-6.3v-77.3c0-4.9-2.3-9.6-6.1-12.6l-360-281 360-281.1c3.8-3 6.1-7.7 6.1-12.6z",
    next: "M765.7 486.8L314.9 134.7A7.97 7.97 0 00302 141v77.3c0 4.9 2.3 9.6 6.1 12.6l360 281.1-360 281.1c-3.9 3-6.1 7.7-6.1 12.6V883c0 6.7 7.7 10.4 12.9 6.3l450.8-352.1a31.96 31.96 0 000-50.4z",
  };

  var dialog = null;
  var picture = null;
  var prev = null;
  var next = null;
  var count = null;
  var status = null;
  var items = [];
  var index = 0;
  var opener = null;

  function icon(path) {
    var svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "64 64 896 896");
    svg.setAttribute("width", "1em");
    svg.setAttribute("height", "1em");
    svg.setAttribute("fill", "currentColor");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var shape = document.createElementNS(SVG, "path");
    shape.setAttribute("d", path);
    svg.appendChild(shape);
    return svg;
  }

  function button(kind, label, onClick) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "q-lightbox__button q-lightbox__" + kind;
    b.setAttribute("aria-label", label);
    b.appendChild(icon(ICONS[kind]));
    b.addEventListener("click", onClick);
    return b;
  }

  function build() {
    if (dialog && dialog.isConnected) return;
    dialog = document.createElement("dialog");
    dialog.className = "q-lightbox";
    picture = document.createElement("img");
    picture.className = "q-lightbox__img";
    picture.addEventListener("load", sized);
    count = document.createElement("p");
    count.className = "q-lightbox__count";
    count.setAttribute("aria-hidden", "true");
    // Read out when the picture changes in a set; the dialog's own label covers the first picture.
    status = document.createElement("p");
    status.className = "q-lightbox__status";
    status.setAttribute("aria-live", "polite");
    prev = button("prev", "Previous image", function () {
      step(-1);
    });
    next = button("next", "Next image", function () {
      step(1);
    });
    dialog.appendChild(picture);
    dialog.appendChild(prev);
    dialog.appendChild(next);
    dialog.appendChild(count);
    dialog.appendChild(status);
    dialog.appendChild(button("close", "Close", close));
    // The dialog fills the window, so a click that lands on the dialog itself, not on the picture or a button,
    // is a click on the backdrop.
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) close();
    });
    dialog.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") step(-1);
      else if (event.key === "ArrowRight") step(1);
      else return;
      event.preventDefault();
    });
    dialog.addEventListener("close", function () {
      picture.removeAttribute("src");
      var back = opener;
      opener = null;
      if (back && back.isConnected) back.focus();
    });
    document.body.appendChild(dialog);
  }

  function setOf(link) {
    var group = link.closest(".q-image-group");
    if (!group) return [link];
    return Array.prototype.slice.call(group.querySelectorAll("a.q-image[href]"));
  }

  // The picture's own pixel size, for q-lightbox--fill's cap at twice that size.
  function sized() {
    if (!picture.naturalWidth) return;
    picture.style.setProperty("--q-lightbox-natural-width", String(picture.naturalWidth));
    picture.style.setProperty("--q-lightbox-natural-height", String(picture.naturalHeight));
  }

  function show(i) {
    index = i;
    var link = items[i];
    var thumb = link.querySelector("img");
    var alt = ((thumb && thumb.getAttribute("alt")) || "").trim();
    if (!alt) console.warn("quark-image.js: the image " + ((thumb && thumb.getAttribute("src")) || link.getAttribute("href")) + " has no alt text; give its <img> an alt saying what it shows.");
    picture.style.removeProperty("--q-lightbox-natural-width");
    picture.style.removeProperty("--q-lightbox-natural-height");
    picture.src = link.href;
    picture.alt = alt;
    if (picture.complete) sized();
    dialog.setAttribute("aria-label", alt || "Image");
    dialog.classList.toggle("q-lightbox--plate", !link.classList.contains("q-image--bare"));
    dialog.classList.toggle("q-lightbox--fill", link.classList.contains("q-image--fill"));
    var many = items.length > 1;
    dialog.classList.toggle("q-lightbox--set", many);
    prev.hidden = !many;
    next.hidden = !many;
    count.hidden = !many;
    prev.disabled = i === 0;
    next.disabled = i === items.length - 1;
    count.textContent = many ? i + 1 + " / " + items.length : "";
    return alt || "Image";
  }

  function step(offset) {
    var target = index + offset;
    if (target < 0 || target > items.length - 1) return;
    status.textContent = show(target) + ", " + (target + 1) + " of " + items.length;
  }

  function open(link) {
    build();
    items = setOf(link);
    status.textContent = "";
    show(Math.max(0, items.indexOf(link)));
    opener = link;
    if (!dialog.open) dialog.showModal();
  }

  function close() {
    if (dialog && dialog.open) dialog.close();
  }

  function linkOf(target) {
    return target && target.closest ? target.closest("a.q-image[href]") : null;
  }

  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = linkOf(event.target);
    if (!link) return;
    event.preventDefault();
    open(link);
  });

  // A link answers Enter but not Space; the image is a button to its user, so Space opens it too.
  document.addEventListener("keydown", function (event) {
    if (event.key !== " " || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    var link = linkOf(event.target);
    if (!link) return;
    event.preventDefault();
    open(link);
  });
})();
