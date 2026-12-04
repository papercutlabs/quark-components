"use client";

import type { ConfigProviderProps } from "antd";
import { createContext, useContext } from "react";
import { enMessages, type QuarkMessages } from "./messages.js";

/**
 * A language for ThemeProvider: Quark's words, and the Ant Design locale that goes with them (date pickers,
 * modals, pagination, empty states). English is `en`; Simplified Chinese is `zh`, from "@pcl/quark-ui/zh".
 */
export type QuarkLanguage = {
  messages: QuarkMessages;
  /** Ant's locale for this language. Omitted for English, where Ant's own (en_US) applies. */
  antLocale?: ConfigProviderProps["locale"];
};

/** English, the default: Quark's English words and Ant's own locale. */
export const en: QuarkLanguage = { messages: enMessages };

/**
 * The language a ThemeProvider settled on, its overrides merged in, with the Ant locale it gave Ant. A nested
 * ThemeProvider without a `language` of its own continues it.
 */
export const LanguageContext = createContext<QuarkLanguage>(en);

/** The words of the nearest ThemeProvider's language (English outside one). */
export function useQuarkMessages(): QuarkMessages {
  return useContext(LanguageContext).messages;
}
