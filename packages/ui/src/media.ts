"use client";

import { useEffect, useState } from "react";
import { PHONE_QUERY } from "./breakpoints.js";

export { PHONE_QUERY };

/** Whether a media query matches, kept current. False on the server and before the first effect. */
export function useMedia(query: string): boolean {
  // False on the first render everywhere, so a server-rendered page and its first client render agree.
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener?.("change", update);
    return () => list.removeEventListener?.("change", update);
  }, [query]);
  return matches;
}


/** True under 600px. */
export function usePhoneWidth(): boolean {
  return useMedia(PHONE_QUERY);
}
