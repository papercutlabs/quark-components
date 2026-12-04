"use client";

import { Input, Select, Space, type InputProps } from "antd";
import { useMemo, useState } from "react";
import { Flag } from "./flag.js";
import { useQuarkMessages } from "./language.js";
import { checkPhone, COUNTRIES, countryName, splitPhone, typePhone, type CountryCode, type PhoneMessages, type PhonePurpose } from "./phone.js";

type Country = (typeof COUNTRIES)[number];

/** The country picker's options, with each country named in the language (sorted in it). English is built once. */
const optionsOf = (countries: Country[]) => countries.map((c) => ({
  value: c.code,
  label: (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--q-space-1)" }}>
      <Flag country={c.code} />
      {c.callingCode}
    </span>
  ),
  // Searchable by the shown name and by the English one, the code and the calling code.
  search: `${c.name} ${countryName(c.code)} ${c.code} ${c.callingCode}`.toLowerCase(),
  full: (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <Flag country={c.code} />
      <span>
        {c.name} <span style={{ opacity: 0.55 }}>{c.callingCode}</span>
      </span>
    </span>
  ),
}));

const ENGLISH = optionsOf(COUNTRIES);
const byLanguage = new Map<string, typeof ENGLISH>([["en", ENGLISH]]);
function countryOptions(language: string): typeof ENGLISH {
  let options = byLanguage.get(language);
  if (!options) {
    const named = COUNTRIES.map((c) => ({ ...c, name: countryName(c.code, language) })).sort((a, b) => a.name.localeCompare(b.name, language));
    options = optionsOf(named);
    byLanguage.set(language, options);
  }
  return options;
}

export type PhoneInputProps = Omit<InputProps, "value" | "onChange" | "defaultValue" | "type"> & {
  value?: string;
  onChange?: (value: string) => void;
  /** The country a number typed without a + is read in. Comes from the app's config; there is no default. */
  defaultCountry: CountryCode;
  /** The country picker's accessible name. Default: the language's "Country". */
  countryLabel?: string;
};

export type PhoneRule = {
  validateTrigger?: string | string[];
  validator: (_: unknown, value?: string) => Promise<void>;
};

export function PhoneInput({ value, onChange, defaultCountry, countryLabel, size, disabled, style, ...input }: PhoneInputProps) {
  const words = useQuarkMessages();
  const OPTIONS = useMemo(() => countryOptions(words.intl), [words.intl]);
  const [state, setState] = useState(() => ({ ...splitPhone(value ?? "", defaultCountry), value: value ?? "" }));
  if (value !== undefined && value !== state.value) setState({ ...splitPhone(value, defaultCountry), value });

  const emit = (next: { text: string; value: string; country: CountryCode }) => {
    setState(next);
    if (next.value !== state.value) onChange?.(next.value);
  };

  return (
    <Space.Compact className="qr-phone-input" style={{ width: "100%", ...style }}>
      <Select
        aria-label={countryLabel ?? words.phone.country}
        size={size}
        disabled={disabled}
        value={state.country}
        options={OPTIONS}
        optionRender={(o) => (o.data as (typeof OPTIONS)[number]).full}
        showSearch
        optionFilterProp="search"
        filterOption={(q, o) => String((o as { search?: string } | undefined)?.search ?? "").includes(q.trim().toLowerCase())}
        popupMatchSelectWidth={300}
        style={{ width: size === "large" ? 112 : 104, flex: "none" }}
        onChange={(country: CountryCode) => {
          const national = state.text.trim().startsWith("+") ? "" : state.text;
          emit(typePhone(national, country));
        }}
      />
      <Input
        {...input}
        size={size}
        disabled={disabled}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={state.text}
        onChange={(e) => emit(typePhone(e.target.value, state.country))}
      />
    </Space.Compact>
  );
}

export type PhoneRulesOptions = {
  required: boolean;
  requiredMessage?: string;
  /** The app's configured country, the same one passed to PhoneInput. */
  country: CountryCode;
  /** "sms" when an SMS will be sent to the number, such as a login number. Leave it out for any other number. */
  purpose?: PhonePurpose;
  /** The words of the rules' messages. Default: English; usePhoneRules passes ThemeProvider's language. */
  messages?: PhoneMessages;
};

export function phoneRules({ required, requiredMessage, country, purpose, messages }: PhoneRulesOptions): PhoneRule[] {
  return [
    {
      validateTrigger: "onBlur",
      validator: async (_, value?: string) => {
        if (!value) {
          if (!required) return;
          // A blank number's problem: "Enter a mobile number." in the language's words.
          const blank = checkPhone("", country, { purpose, messages });
          throw new Error(requiredMessage ?? (blank.ok ? "" : blank.problem));
        }
        const check = checkPhone(value, country, { purpose, messages });
        if (!check.ok) throw new Error(check.problem);
      },
    },
    { validateTrigger: "onChange", validator: async () => {} },
  ];
}

/** phoneRules in the words of the nearest ThemeProvider's language. */
export function usePhoneRules(options: Omit<PhoneRulesOptions, "messages">): PhoneRule[] {
  const messages = useQuarkMessages();
  return phoneRules({ ...options, messages });
}
