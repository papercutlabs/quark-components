import { act, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { Image, ImageGroup } from "./image.js";
import { markup } from "./class-markup.js";
import { IMAGE_CSS, IMAGE_PREVIEW_CSS } from "./styles.js";
import { ThemeProvider } from "./theme-provider.js";
// The plain-HTML lightbox: it installs its listeners on the document when loaded.
import "./quark-image.js";

// jsdom has no modal dialog; every browser Quark supports does. This stands in for the two calls the script makes.
if (typeof HTMLDialogElement.prototype.showModal !== "function") {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const preview = () => document.body.querySelector<HTMLElement>(".qr-image-preview");

describe("Image", () => {
  // (0.1.23): the image comes out the same size whatever box-sizing the page uses.
  const plateOf = (container: HTMLElement) => container.querySelector<HTMLElement>(".qr-image")!;
  const pictureOf = (container: HTMLElement) => container.querySelector<HTMLElement>(".qr-image img")!;

  it("sizes the picture and clears the size Ant writes on the plate, for sizes in pixels", () => {
    const { container } = render(<Image src="a.png" alt="A" width={240} height="150px" />);
    expect(plateOf(container).style.width).toBe("");
    expect(plateOf(container).style.height).toBe("");
    expect(pictureOf(container).style.width).toBe("240px");
    expect(pictureOf(container).style.height).toBe("150px");
  });

  it("still sizes the picture when the app passes styles as a function, and keeps the app's own styles", () => {
    const styles = vi.fn(() => ({ root: { outline: "1px solid red" }, image: { opacity: 0.5 } }));
    const { container } = render(<Image src="a.png" alt="A" width={240} styles={styles} />);
    expect(styles).toHaveBeenCalled();
    expect(plateOf(container).style.width).toBe("");
    expect(plateOf(container).style.outline).toBe("1px solid red");
    expect(pictureOf(container).style.width).toBe("240px");
    expect(pictureOf(container).style.opacity).toBe("0.5");
  });

  it("lets the app's own styles.root and styles.image win", () => {
    const { container } = render(<Image src="a.png" alt="A" width={240} styles={{ root: { width: 300 }, image: { width: 100 } }} />);
    expect(plateOf(container).style.width).toBe("300px");
    expect(pictureOf(container).style.width).toBe("100px");
  });

  it("keeps a width that is not in pixels on the plate, held to content-box inline, so width 100% fills its box", () => {
    const { container } = render(<Image src="a.png" alt="A" width="100%" />);
    expect(plateOf(container).style.width).toBe("100%");
    expect(plateOf(container).style.boxSizing).toBe("content-box");
    expect(plateOf(container).style.maxWidth).toBe("calc(100% - 2 * var(--q-space-2) - 2px)");
    expect(pictureOf(container).style.width).toBe("");
  });

  it("keeps the size on the root when a placeholder is passed, so Ant's loading placeholder keeps it", () => {
    const { container } = render(<Image src="a.png" alt="A" width={240} height={150} placeholder={{ progress: true }} />);
    // While the picture loads, Ant draws its placeholder in the image's place, sized from the root's style.
    const placeholder = container.querySelector<HTMLElement>(".ant-image-progress-wrapper")!;
    expect(placeholder.style.width).toBe("240px");
    expect(placeholder.style.height).toBe("150px");
  });

  it("is Ant's Image with the alt text, on a plate by default", () => {
    const { container } = render(
      <ThemeProvider>
        <Image src="diagram.png" alt="Request, review and approve" width={240} />
      </ThemeProvider>,
    );
    const wrapper = container.querySelector(".ant-image");
    expect(wrapper).toHaveClass("qr-image");
    expect(wrapper).not.toHaveClass("qr-image--bare");
    expect(screen.getByAltText("Request, review and approve")).toHaveAttribute("src", "diagram.png");
    // Ant makes a previewable image one keyboard-reachable button named by its alt text.
    expect(screen.getByRole("button", { name: "Request, review and approve" })).toHaveAttribute("tabindex", "0");
  });

  it("takes the plate away with plate={false}", () => {
    const { container } = render(
      <ThemeProvider>
        <Image src="photo.jpg" alt="The yard" plate={false} />
      </ThemeProvider>,
    );
    expect(container.querySelector(".ant-image")).toHaveClass("qr-image", "qr-image--bare");
  });

  it("opens in Ant's in-page lightbox on a click, with the plate, and closes on Escape and on the backdrop", async () => {
    const changes: boolean[] = [];
    render(
      <ThemeProvider>
        <Image src="diagram.png" alt="Request, review and approve" preview={{ onOpenChange: (open) => changes.push(open) }} />
      </ThemeProvider>,
    );
    const open = () => act(async () => fireEvent.click(screen.getByRole("button", { name: "Request, review and approve" })));
    await open();
    const lightbox = preview();
    expect(lightbox).not.toBeNull();
    expect(lightbox!.querySelector(".qr-image-preview__body > img")).toHaveClass("qr-image-preview__img--plate");
    // The plate's own class stays on the image: on the lightbox it would pad and edge the whole window.
    expect(lightbox).not.toHaveClass("qr-image");
    expect(lightbox).toHaveAttribute("role", "dialog");
    expect(lightbox).toHaveAttribute("aria-modal", "true");
    expect(lightbox!.querySelector("img")).toHaveAttribute("src", "diagram.png");
    // Maximised: Quark's classes on the picture's box and Ant's toolbar, which the lightbox check measures in Chrome.
    expect(lightbox!.querySelector(".qr-image-preview__body > img")).not.toBeNull();
    expect(lightbox!.querySelector(".qr-image-preview__footer")).not.toBeNull();
    expect(changes).toEqual([true]);
    await act(async () => fireEvent.keyDown(window, { key: "Escape", keyCode: 27 }));
    expect(changes).toEqual([true, false]);
    await open();
    await act(async () => fireEvent.click(preview()!.querySelector(".ant-image-preview-mask")!));
    expect(changes).toEqual([true, false, true, false]);
  });

  it("keeps the app's own popup class and leaves the plate out of the lightbox with plate={false}", async () => {
    render(
      <ThemeProvider>
        <Image src="photo.jpg" alt="The yard" plate={false} classNames={{ popup: { root: "app-popup" } }} />
      </ThemeProvider>,
    );
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "The yard" })));
    const lightbox = preview();
    expect(lightbox).toHaveClass("app-popup");
    expect(lightbox!.querySelector(".qr-image-preview__body > img")).not.toHaveClass("qr-image-preview__img--plate");
  });

  it("shows the zoom cursor only on an image that opens", () => {
    const { container } = render(
      <ThemeProvider>
        <Image src="one.png" alt="Opens" />
        <Image src="two.png" alt="Does not open" preview={false} />
      </ThemeProvider>,
    );
    const [opens, still] = [...container.querySelectorAll(".qr-image")];
    expect(opens).toHaveClass("qr-image--zoom");
    expect(still).not.toHaveClass("qr-image--zoom");
  });
});

describe("Image fill", () => {
  it("marks the lightbox's picture to fill with fill, leaves it off by default, and marks Ant's backdrop and close button", async () => {
    render(
      <ThemeProvider>
        <Image src="shot.png" alt="Screenshot" fill />
        <Image src="photo.jpg" alt="Photo" />
      </ThemeProvider>,
    );
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Screenshot" })));
    const picture = () => preview()!.querySelector<HTMLImageElement>(".qr-image-preview__body > img")!;
    expect(picture()).toHaveClass("qr-image-preview__img--fill", "qr-image-preview__img--plate");
    expect(preview()!.querySelector(".ant-image-preview-mask")).toHaveClass("qr-image-preview__mask");
    expect(preview()!.querySelector(".ant-image-preview-close")).toHaveClass("qr-image-preview__close");
    await act(async () => fireEvent.keyDown(window, { key: "Escape", keyCode: 27 }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Photo" })));
    const shown = [...document.body.querySelectorAll<HTMLImageElement>(".qr-image-preview__body > img")].find((i) => i.getAttribute("src") === "photo.jpg")!;
    expect(shown).not.toHaveClass("qr-image-preview__img--fill");
  });

  it("decides fill per image inside an ImageGroup", async () => {
    render(
      <ThemeProvider>
        <ImageGroup>
          <Image src="shot.png" alt="Screenshot" fill />
          <Image src="sign.png" alt="Signature" />
        </ImageGroup>
      </ThemeProvider>,
    );
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Screenshot" })));
    const picture = () => preview()!.querySelector<HTMLImageElement>(".qr-image-preview__body > img")!;
    expect(picture()).toHaveClass("qr-image-preview__img--fill");
    await act(async () => fireEvent.keyDown(window, { key: "ArrowRight", keyCode: 39 }));
    expect(picture().getAttribute("src")).toBe("sign.png");
    expect(picture()).not.toHaveClass("qr-image-preview__img--fill");
  });
});

describe("ImageGroup", () => {
  it("opens its images in one lightbox, moving between them with the arrow keys", async () => {
    render(
      <ThemeProvider>
        <ImageGroup>
          <Image src="one.png" alt="One" />
          <Image src="two.png" alt="Two" />
          <Image src="three.png" alt="Three" />
        </ImageGroup>
      </ThemeProvider>,
    );
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "One" })));
    const lightbox = preview()!;
    const shown = () => lightbox.querySelector<HTMLImageElement>(".ant-image-preview-img")!.getAttribute("src");
    expect(shown()).toBe("one.png");
    await act(async () => fireEvent.keyDown(window, { key: "ArrowRight", keyCode: 39 }));
    expect(shown()).toBe("two.png");
    await act(async () => fireEvent.keyDown(window, { key: "ArrowRight", keyCode: 39 }));
    expect(shown()).toBe("three.png");
    await act(async () => fireEvent.keyDown(window, { key: "ArrowLeft", keyCode: 37 }));
    expect(shown()).toBe("two.png");
  });

  it("decides the plate per image, as the plain-HTML set does", async () => {
    render(
      <ThemeProvider>
        <ImageGroup>
          <Image src="diagram.png" alt="Diagram" />
          <Image src="photo.jpg" alt="Photo" plate={false} />
        </ImageGroup>
      </ThemeProvider>,
    );
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Diagram" })));
    const picture = () => preview()!.querySelector<HTMLImageElement>(".qr-image-preview__body > img")!;
    expect(picture().getAttribute("src")).toBe("diagram.png");
    expect(picture()).toHaveClass("qr-image-preview__img--plate");
    await act(async () => fireEvent.keyDown(window, { key: "ArrowRight", keyCode: 39 }));
    expect(picture().getAttribute("src")).toBe("photo.jpg");
    expect(picture()).not.toHaveClass("qr-image-preview__img--plate");
  });
});

describe("the image's rules", () => {
  it("write the same image rules as quark.css, with q- classes, both ways", () => {
    const quark = readFileSync(join(root, "src", "quark.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const blocks = (css: string) => [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1]!.trim().replace(/\s+/g, " "), decls: m[2]!.split(";").map((d) => d.trim()).filter(Boolean) }));
    // --zoom is React's alone: quark.css gives the zoom cursor to every q-image link, which always opens.
    const ours = blocks(IMAGE_CSS).filter((b) => b.selector !== ".qr-image--zoom").map((b) => ({ ...b, selector: b.selector.replace(/qr-/g, "q-") }));
    const theirs = blocks(quark).filter((b) => /^\.q-image(--bare)?( img|:focus-visible)?$/.test(b.selector));
    expect(ours.length).toBe(4);
    expect(theirs.map((b) => b.selector).sort()).toEqual(ours.map((b) => b.selector).sort());
    for (const block of ours) expect(theirs.find((b) => b.selector === block.selector)!.decls, block.selector).toEqual(block.decls);
    expect(IMAGE_CSS).toMatch(/\.qr-image--zoom \{ cursor: zoom-in; \}/);
    expect(quark).toMatch(/a\.q-image\[href\] \{\s*cursor: zoom-in;\s*\}/);
  });

  it("let Ant's lightbox picture fill the window above the toolbar, not Ant's 70% of the height, clear of the safe areas", () => {
    expect(IMAGE_PREVIEW_CSS).toMatch(/\.qr-image-preview__body \{ inset: calc\(env\(safe-area-inset-top, 0px\) \+ var\(--q-space-6\)\) calc\(env\(safe-area-inset-right, 0px\) \+ var\(--q-space-6\)\) calc\(env\(safe-area-inset-bottom, 0px\) /);
    expect(IMAGE_PREVIEW_CSS).toMatch(/\.qr-image-preview__body > img \{ max-width: 100%; max-height: 100%; \}/);
    for (const edge of ["top", "right", "bottom", "left"]) expect(IMAGE_PREVIEW_CSS).toContain(`env(safe-area-inset-${edge}, 0px)`);
  });

  it("fill up to twice the picture's own size in both lightboxes, by the same rule", () => {
    const quark = readFileSync(join(root, "src", "quark.css"), "utf8");
    const rule = "width: min(100cqw, 100cqh * var(--q-lightbox-natural-width) / var(--q-lightbox-natural-height), 2px * var(--q-lightbox-natural-width));";
    expect(IMAGE_PREVIEW_CSS).toContain(`.qr-image-preview__img--fill { ${rule} height: auto; }`);
    expect(quark).toMatch(/\.q-lightbox--fill \.q-lightbox__img \{\s*width: min\(100cqw, 100cqh \* var\(--q-lightbox-natural-width\) \/ var\(--q-lightbox-natural-height\), 2px \* var\(--q-lightbox-natural-width\)\);\s*height: auto;/);
  });

  it("draw the plate and the opaque backdrop from the light scheme's Canvas and CanvasText, never a written colour", () => {
    const quark = readFileSync(join(root, "src", "quark.css"), "utf8");
    expect(IMAGE_CSS).toMatch(/\.qr-image \{[^}]*background: Canvas; color-scheme: light;/);
    expect(quark).toMatch(/\.q-lightbox \{[^}]*background: CanvasText;\s*color-scheme: light;/);
    expect(IMAGE_PREVIEW_CSS).toContain(".qr-image-preview__mask { background: CanvasText; color-scheme: light; }");
  });

  it("ship quark-image.js as a package export, copied into dist by the build", () => {
    const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { exports: Record<string, string>; scripts: Record<string, string> };
    expect(manifest.exports["./quark-image.js"]).toBe("./dist/quark-image.js");
    expect(manifest.scripts.build).toContain("cp src/quark-image.js dist/quark-image.js");
  });
});

describe("quark-image.js, the lightbox for a page without React", () => {
  const page = (html: string) => {
    document.body.innerHTML = html;
  };
  const lightbox = () => document.body.querySelector<HTMLDialogElement>("dialog.q-lightbox");
  const isOpen = () => lightbox()!.hasAttribute("open");

  it("opens a q-image's picture in a dialog instead of following the link, with the plate and the alt text", async () => {
    page(markup.image);
    const link = document.querySelector<HTMLAnchorElement>("a.q-image")!;
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    link.querySelector("img")!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    const dialog = lightbox()!;
    expect(isOpen()).toBe(true);
    expect(dialog).toHaveClass("q-lightbox--plate");
    expect(dialog).toHaveAttribute("aria-label", "Request, review and approve, as three steps");
    const picture = dialog.querySelector<HTMLImageElement>(".q-lightbox__img")!;
    expect(picture.getAttribute("src")).toBe(link.href);
    expect(picture.alt).toBe("Request, review and approve, as three steps");
    // One image: no side buttons and no count.
    expect(dialog.querySelector<HTMLButtonElement>(".q-lightbox__prev")!.hidden).toBe(true);
    expect(dialog.querySelector<HTMLElement>(".q-lightbox__count")!.hidden).toBe(true);
  });

  it("closes on the close button and on a click on the backdrop, and gives focus back to the image", async () => {
    page(markup.image);
    const link = document.querySelector<HTMLAnchorElement>("a.q-image")!;
    link.click();
    lightbox()!.querySelector<HTMLButtonElement>(".q-lightbox__close")!.click();
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(link);
    link.click();
    expect(isOpen()).toBe(true);
    lightbox()!.querySelector<HTMLImageElement>(".q-lightbox__img")!.click();
    expect(isOpen()).toBe(true);
    lightbox()!.click();
    expect(isOpen()).toBe(false);
  });

  it("moves through a q-image-group with the arrow keys and the side buttons, stopping at the ends", async () => {
    page(markup.imageGroup);
    const links = [...document.querySelectorAll<HTMLAnchorElement>("a.q-image")];
    links[0]!.click();
    const dialog = lightbox()!;
    const shown = () => dialog.querySelector<HTMLImageElement>(".q-lightbox__img")!.getAttribute("src");
    const count = dialog.querySelector<HTMLElement>(".q-lightbox__count")!;
    const prev = dialog.querySelector<HTMLButtonElement>(".q-lightbox__prev")!;
    const next = dialog.querySelector<HTMLButtonElement>(".q-lightbox__next")!;
    expect(shown()).toBe(links[0]!.href);
    expect(count.textContent).toBe("1 / 3");
    expect(prev.disabled).toBe(true);
    dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(shown()).toBe(links[1]!.href);
    next.click();
    expect(shown()).toBe(links[2]!.href);
    expect(count.textContent).toBe("3 / 3");
    expect(next.disabled).toBe(true);
    dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(shown()).toBe(links[2]!.href);
    dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(shown()).toBe(links[1]!.href);
    prev.click();
    expect(shown()).toBe(links[0]!.href);
  });

  it("announces each move in a set as the picture's alt text and its place, and gives focus back to the image that opened it", async () => {
    page(markup.imageGroup);
    const links = [...document.querySelectorAll<HTMLAnchorElement>("a.q-image")];
    links[0]!.click();
    const dialog = lightbox()!;
    const status = dialog.querySelector<HTMLElement>(".q-lightbox__status")!;
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(dialog.querySelector(".q-lightbox__count")).toHaveAttribute("aria-hidden", "true");
    expect(dialog).not.toHaveAttribute("aria-modal");
    expect(status.textContent).toBe("");
    dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(status.textContent).toBe("The approvals screen, 2 of 3");
    expect(dialog).toHaveAttribute("aria-label", "The approvals screen");
    dialog.querySelector<HTMLButtonElement>(".q-lightbox__close")!.click();
    expect(document.activeElement).toBe(links[0]);
  });

  it("opens on Space, as a button does, and leaves the page where it was", async () => {
    page(markup.image);
    const link = document.querySelector<HTMLAnchorElement>("a.q-image")!;
    const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    link.dispatchEvent(space);
    expect(space.defaultPrevented).toBe(true);
    expect(isOpen()).toBe(true);
  });

  it("labels an image without alt text \"Image\" and names it in a console warning", async () => {
    page(`<a class="q-image" href="scan.png"><img src="scan-small.png"></a>`);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    document.querySelector<HTMLAnchorElement>("a.q-image")!.click();
    expect(lightbox()).toHaveAttribute("aria-label", "Image");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]![0])).toContain("scan-small.png");
  });

  it("leaves a click with a modifier key to the browser, and opens a bare image without the plate", async () => {
    page(markup.imageBare);
    const link = document.querySelector<HTMLAnchorElement>("a.q-image")!;
    // The window hears the click after the script's listener on the document: record what the script did, then
    // stop jsdom's own navigation, which it does not implement.
    let leftToBrowser = false;
    const after = (event: Event) => {
      leftToBrowser = !event.defaultPrevented;
      event.preventDefault();
    };
    window.addEventListener("click", after);
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, metaKey: true }));
    window.removeEventListener("click", after);
    expect(leftToBrowser).toBe(true);
    expect(lightbox()).toBeNull();
    link.click();
    expect(isOpen()).toBe(true);
    expect(lightbox()).not.toHaveClass("q-lightbox--plate");
  });
  it("marks a fill set for quark.css: q-lightbox--fill from q-image--fill, q-lightbox--set when there are side buttons, and the picture's own size once it loads", async () => {
    page(markup.imageFillGroup);
    const links = [...document.querySelectorAll<HTMLAnchorElement>("a.q-image")];
    links[0]!.click();
    const dialog = lightbox()!;
    expect(dialog).toHaveClass("q-lightbox--fill", "q-lightbox--set");
    const picture = dialog.querySelector<HTMLImageElement>(".q-lightbox__img")!;
    Object.defineProperty(picture, "naturalWidth", { configurable: true, value: 640 });
    Object.defineProperty(picture, "naturalHeight", { configurable: true, value: 400 });
    picture.dispatchEvent(new Event("load"));
    expect(picture.style.getPropertyValue("--q-lightbox-natural-width")).toBe("640");
    expect(picture.style.getPropertyValue("--q-lightbox-natural-height")).toBe("400");
    // A move clears the last picture's size until the next one loads.
    Object.defineProperty(picture, "complete", { configurable: true, value: false });
    dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(picture.style.getPropertyValue("--q-lightbox-natural-width")).toBe("");
    dialog.querySelector<HTMLButtonElement>(".q-lightbox__close")!.click();
    page(markup.image);
    document.querySelector<HTMLAnchorElement>("a.q-image")!.click();
    expect(lightbox()).not.toHaveClass("q-lightbox--fill");
    expect(lightbox()).not.toHaveClass("q-lightbox--set");
  });
});
