"use client";

import { useCallback, useSyncExternalStore } from "react";
import { PHONE_QUERY } from "./breakpoints.js";

export { PHONE_QUERY };

const listFor = (query: string) => (typeof window === "undefined" || typeof window.matchMedia !== "function" ? null : window.matchMedia(query));

/**
 * Whether a media query matches, kept current. False on the server and in the first render of a page it sent, so the two
 * agree; right before anything is drawn, so a phone never shows the wide form first.
 */
export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (update: () => void) => {
      const list = listFor(query);
      list?.addEventListener?.("change", update);
      return () => list?.removeEventListener?.("change", update);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => listFor(query)?.matches ?? false,
    () => false,
  );
}

/** True under 600px. */
export function usePhoneWidth(): boolean {
  return useMedia(PHONE_QUERY);
}
