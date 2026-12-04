"use client";

import { useEffect, useState } from "react";
import { FLAG_LOADERS } from "./generated/flag-loaders.js";

// Flags are SVGs from country-flag-icons (MIT, 3x2 set). Each country's SVG is a separate
// dynamic import, so a page fetches only the flags it actually renders, once each.
const loaded = new Map<string, string>();
const pending = new Map<string, Promise<string | null>>();

function loadFlag(country: string): Promise<string | null> {
  const ready = loaded.get(country);
  if (ready) return Promise.resolve(ready);
  const loader = FLAG_LOADERS[country];
  if (!loader) return Promise.resolve(null);
  let promise = pending.get(country);
  if (!promise) {
    promise = loader()
      .then((module) => {
        const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(module.default)}`;
        loaded.set(country, src);
        return src;
      })
      .catch(() => null);
    pending.set(country, promise);
  }
  return promise;
}

export type FlagProps = { country: string; width?: number };

/** A country's flag, 3:2. Decorative: the country name next to it is the accessible label. */
export function Flag({ country, width = 18 }: FlagProps) {
  const [src, setSrc] = useState(() => loaded.get(country) ?? null);
  useEffect(() => {
    let live = true;
    void loadFlag(country).then((next) => {
      if (live) setSrc(next);
    });
    return () => {
      live = false;
    };
  }, [country]);
  const height = Math.round((width * 2) / 3);
  const shape = { width, height, borderRadius: 2, boxShadow: "0 0 0 1px var(--q-color-line)", flex: "none", verticalAlign: "middle" } as const;
  if (!src) return <span aria-hidden="true" data-flag={country} style={{ ...shape, display: "inline-block" }} />;
  return <img src={src} alt="" aria-hidden="true" data-flag={country} width={width} height={height} style={{ ...shape, display: "inline-block" }} />;
}
