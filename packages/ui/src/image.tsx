"use client";

import { Image as AntImage, type ImageProps as AntImageProps } from "antd";
import { cloneElement, createContext, useContext, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { useComponentStyles } from "./styles.js";

type AntGroupProps = ComponentProps<typeof AntImage.PreviewGroup>;
/** Ant's semantic class names for an image, in their object form (Quark adds its own to them). */
type ImageClassNames = Exclude<NonNullable<AntImageProps["classNames"]>, (...args: never[]) => unknown>;
/** Ant's lightbox hook for the picture it shows, as an image and a group both take it. */
type PictureRender = (originalNode: ReactElement, info: { image: { url: string } } & Record<string, unknown>) => ReactNode;

export type ImageProps = Omit<AntImageProps, "alt" | "classNames"> & {
  /** What the image shows, for someone who cannot see it. Required. */
  alt: string;
  /**
   * A white plate behind the image, in the page and
   * in the lightbox, inside an `ImageGroup` too. Default: on.
   */
  plate?: boolean;
  /** The picture's width; the plate's padding and border sit outside it, whatever box-sizing the page uses. A width not in pixels, such as "100%", stays on the plate as Ant writes it. */
  width?: AntImageProps["width"];
  /** The picture's height; the plate's padding and border sit outside it, whatever box-sizing the page uses. */
  height?: AntImageProps["height"];
  /**
   * The lightbox enlarges the picture to fill the window, up to twice its own pixel size, never stretched. Default: off.
   */
  fill?: boolean;
  /** Ant's semantic class names, in their object form. */
  classNames?: ImageClassNames;
};

/** How the lightbox shows one picture: on the white plate, and enlarged to fill the window. */
type Look = { plate: boolean; fill: boolean };

const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ") || undefined;

/**
 * Each image in an ImageGroup says here whether it has a plate and fills the lightbox, keyed by the address the
 * lightbox opens, because Ant's group draws the lightbox itself and knows only that address.
 */
const GroupLooks = createContext<Map<string, Look> | null>(null);

/**
 * Adds Quark's classes to Ant's lightbox, keeping the app's own: the root, the opaque backdrop, the body that holds the
 * picture (sized to fill the window, styles.ts), the close button and the footer with Ant's toolbar.
 */
function withPreviewClass(classNames: ImageClassNames | undefined): ImageClassNames {
  const popup = classNames?.popup;
  return {
    ...classNames,
    popup: {
      ...popup,
      root: join("qr-image-preview", popup?.root),
      mask: join("qr-image-preview__mask", popup?.mask),
      body: join("qr-image-preview__body", popup?.body),
      close: join("qr-image-preview__close", popup?.close),
      footer: join("qr-image-preview__footer", popup?.footer),
      actions: join("qr-image-preview__actions", popup?.actions),
    },
  };
}

type PictureProps = { className?: string; style?: CSSProperties };

/**
 * The picture's own pixel size, read from the address the lightbox shows: the fill rule caps the enlargement at twice
 * it. The browser usually has the picture already (the page shows it, or Ant's preview just loaded it), so the size is
 * read at once, before the lightbox is painted, as quark-image.js does; otherwise it arrives when the picture loads.
 * (Ant's preview keeps the picture's own onLoad for itself.) Null until it is known, and for a different address than
 * the one asked.
 */
function useNaturalSize(url: string): [number, number] | null {
  const [size, setSize] = useState<{ url: string; width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    let live = true;
    const probe = new window.Image();
    const read = () => {
      if (live && probe.naturalWidth) setSize({ url, width: probe.naturalWidth, height: probe.naturalHeight });
    };
    probe.onload = read;
    probe.src = url;
    if (probe.complete) read();
    return () => {
      live = false;
      probe.onload = null;
    };
  }, [url]);
  return size && size.url === url ? [size.width, size.height] : null;
}

/** The lightbox's picture, enlarged to fill (`qr-image-preview__img--fill`) once its own pixel size is known. */
function FillPicture({ node, url }: { node: ReactElement<PictureProps>; url: string }) {
  const size = useNaturalSize(url);
  const style = size ? { ...node.props.style, "--q-lightbox-natural-width": size[0], "--q-lightbox-natural-height": size[1] } : node.props.style;
  return cloneElement(node, { className: join(node.props.className, "qr-image-preview__img--fill"), style: style as CSSProperties });
}

/**
 * Ant's lightbox with the look decided for the picture it shows: the picture gets `qr-image-preview__img--plate` and
 * fills the window as `look(address)` says. An app's own `imageRender` still runs, on the picture Quark marked.
 */
function withLook<P>(preview: P, look: (url: string) => Look): P {
  if (preview === false) return preview;
  const config = (typeof preview === "object" && preview ? preview : {}) as { imageRender?: PictureRender };
  const imageRender: PictureRender = (node, info) => {
    const { plate, fill } = look(info.image.url);
    const picture = node as ReactElement<PictureProps>;
    const plated = plate ? cloneElement(picture, { className: join(picture.props.className, "qr-image-preview__img--plate") }) : picture;
    const marked = fill ? <FillPicture node={plated} url={info.image.url} /> : plated;
    return config.imageRender ? config.imageRender(marked, info) : marked;
  };
  return { ...config, imageRender } as P;
}

/**
 * An image on Ant's Image. A click, or Enter or Space on the focused image, opens it in Ant's in-page
 * lightbox over the whole window, never a new browser tab, the picture as large as the window allows above Ant's
 * toolbar; Escape, the close button or a click on the backdrop closes it, and focus returns to the image. The backdrop
 * is opaque, and every control keeps clear of the phone's safe areas. Inside an `ImageGroup` the lightbox moves between
 * the group's images with the arrow keys. A white plate sits behind the image, in the page and in the lightbox, by
 * default (`plate={false}` takes it away, for this image alone). `fill` enlarges a screenshot to fill the lightbox, up
 * to twice its own pixel size. `alt` is required. Every other prop is Ant's: `preview={{ src }}` opens a larger file than the one shown, and
 * `preview={false}` turns the lightbox off (and the zoom cursor with it). In quark.css: `q-image` and `quark-image.js`.
 */
export function Image({ alt, plate = true, fill = false, classNames, styles, preview = true, src, width, height, placeholder, ...rest }: ImageProps) {
  useComponentStyles();
  const looks = useContext(GroupLooks);
  // The address the lightbox opens: Ant's own choice, the preview's src when given, else the image's.
  const url = (typeof preview === "object" && preview?.src) || src;
  if (looks && url) looks.set(url, { plate, fill });
  const root = join("qr-image", !plate && "qr-image--bare", preview !== false && "qr-image--zoom", classNames?.root);
  return (
    <AntImage
      {...rest}
      src={src}
      alt={alt}
      width={width}
      height={height}
      placeholder={placeholder}
      preview={withLook(preview, () => ({ plate, fill }))}
      classNames={{ ...withPreviewClass(classNames), root }}
      styles={sizeImage(styles, width, height, plate, placeholder !== undefined && placeholder !== false)}
    />
  );
}

/** A length in pixels: a number, or a string such as "160" or "160px". */
const inPixels = (v: AntImageProps["width"]) => v === undefined || typeof v === "number" || /^\d+(\.\d+)?(px)?$/.test(v.trim());

/**
 * Sizes the image so it comes out the same whatever box-sizing the page uses. Ant writes `width` and
 * `height` on its root, and the root carries the plate's padding and border, so the plate's size would depend on the
 * page's box-sizing: an app's unlayered `* { box-sizing: border-box }` beats any rule in @layer quark, and took 18px
 * out of the picture.
 *
 * 1. Sizes in pixels, the usual case, go on the picture alone and are cleared on the root, which takes its size from
 *    the picture plus the plate's padding and border.
 * 2. A size that is not in pixels (such as `width="100%"`), or an image with a `placeholder` (Ant's loading placeholder
 *    sizes itself from the root's style), stays on the root, as before. The root then states the box it is measured
 *    by, `content-box` with the plate inside the container, in its inline style, which no stylesheet rule beats, so
 *    `width="100%"` still fills its container with the plate, whatever the page's reset.
 *
 * The app's own `styles.root` and `styles.image` are applied last and win.
 */
function sizeImage(styles: AntImageProps["styles"], width: AntImageProps["width"], height: AntImageProps["height"], plate: boolean, placeholder: boolean): AntImageProps["styles"] {
  if (width === undefined && height === undefined) return styles;
  const onPicture = !placeholder && inPixels(width) && inPixels(height);
  const merge = (own: Exclude<AntImageProps["styles"], (...args: never[]) => unknown> | undefined) =>
    onPicture
      ? { ...own, root: { width: undefined, height: undefined, ...own?.root }, image: { width, height, ...own?.image } }
      : { ...own, root: { boxSizing: "content-box" as const, maxWidth: plate ? "calc(100% - 2 * var(--q-space-2) - 2px)" : "100%", ...own?.root } };
  if (typeof styles === "function") return (info) => merge(styles(info));
  return merge(styles);
}

export type ImageGroupProps = Omit<AntGroupProps, "classNames"> & {
  /** The plate for pictures passed as Ant's `items`, which have no `Image` of their own. Default: on. */
  plate?: boolean;
  /** Whether pictures passed as Ant's `items` fill the lightbox, as `Image`'s `fill`. Default: off. */
  fill?: boolean;
  /** Ant's semantic class names, in their object form. */
  classNames?: ImageClassNames;
};

/**
 * A group of images that open in one lightbox (Ant's Image.PreviewGroup): the arrow keys and the side buttons move
 * between them, with "2 / 5" under the picture. Put `Image`s inside it, each with its own plate, or pass Ant's `items`
 * for images the page does not show.
 */
export function ImageGroup({ plate = true, fill = false, classNames, preview = true, ...rest }: ImageGroupProps) {
  useComponentStyles();
  const looks = useRef(new Map<string, Look>()).current;
  return (
    <GroupLooks.Provider value={looks}>
      <AntImage.PreviewGroup {...rest} preview={withLook(preview, (url) => looks.get(url) ?? { plate, fill })} classNames={withPreviewClass(classNames)} />
    </GroupLooks.Provider>
  );
}
