// Width breakpoints as plain values, with no "use client": a server component (or any server code) can import
// them and get the strings themselves, not client references.

/** Phone width: under 600px (Material 3's compact window class, the phone column of the conversion table). */
export const PHONE_QUERY = "(max-width: 599px)";
