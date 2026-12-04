// Shared phone parsing and formatting for browser and server callers.
// It imports no React and no Ant Design, so a server can load it.
//
// A number is kept in E.164 ("+6591234567"). Typing without a country code is read in
// the country the app passes; there is no default country. The check is on length
// ("possible"), not on number-range "valid", so a stored number does not stop working
// after a library update.
//
// A caller that will send an SMS to the number passes { purpose: "sms" }. Only then does
// a Singapore number need exactly 8 digits, because SMS go to 8-digit mobiles (1800 lines
// get no SMS), and only then does the copy say "mobile number". Any other number, such as
// a contact number, is checked on length alone and called a "phone number".
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  validatePhoneNumberLength,
  type CountryCode,
} from "libphonenumber-js";
import { enMessages, type QuarkMessages } from "./messages.js";

export type { CountryCode };

export type PhoneCheck = { ok: true; e164: string } | { ok: false; problem: string };

/** What the number is for. "sms": an SMS will be sent to it, so it must be a mobile that can receive one. */
export type PhonePurpose = "sms";

/** The phone helper's words: QuarkMessages' phone group, and its intl for country names. Default: English. */
export type PhoneMessages = { phone: QuarkMessages["phone"]; intl: string };

export type PhoneCheckOptions = {
  purpose?: PhonePurpose;
  /** The words of a problem, such as ThemeProvider's language (useQuarkMessages()). Default: English. */
  messages?: PhoneMessages;
};

/** The noun the copy uses for the number: "mobile number" for SMS, otherwise "phone number". */
export const phoneNoun = (options?: PhoneCheckOptions) => {
  const words = (options?.messages ?? enMessages).phone;
  return options?.purpose === "sms" ? words.mobileNumber : words.phoneNumber;
};

const regionNames = new Map<string, Intl.DisplayNames | null>();
/**
 * A country's name, in English or in the language given (a BCP 47 tag such as "zh-CN"). A number there is ignored, so
 * `.map(countryName)`, which passes an index, names them in English.
 */
export const countryName = (country: CountryCode, languageArg?: string | number) => {
  const language = typeof languageArg === "string" ? languageArg : "en";
  if (!regionNames.has(language)) regionNames.set(language, typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames([language], { type: "region" }) : null);
  return regionNames.get(language)?.of(country) ?? country;
};
export const callingCode = (country: CountryCode) => `+${getCountryCallingCode(country)}`;

export const COUNTRIES: { code: CountryCode; name: string; callingCode: string }[] = getCountries()
  .map((code) => ({ code, name: countryName(code), callingCode: callingCode(code) }))
  .sort((a, b) => a.name.localeCompare(b.name));

export function toE164(input: string, country: CountryCode, options?: PhoneCheckOptions): string | null {
  const check = checkPhone(input, country, options);
  return check.ok ? check.e164 : null;
}

export function checkPhone(input: string, country: CountryCode, options?: PhoneCheckOptions): PhoneCheck {
  const sms = options?.purpose === "sms";
  const { phone: words, intl } = options?.messages ?? enMessages;
  const typed = input.trim();
  if (!typed) return { ok: false, problem: words.enter(phoneNoun(options)) };
  if (/[a-z]/i.test(typed)) return { ok: false, problem: words.onlyDigits };
  const parsed = parsePhoneNumberFromString(typed, country);
  if (!parsed) {
    if (typed.startsWith("+") && validatePhoneNumberLength(typed) === "INVALID_COUNTRY") return { ok: false, problem: words.noSuchCountryCode };
    return { ok: false, problem: words.notANumber };
  }
  const sgLength = !sms || parsed.countryCallingCode !== "65" || parsed.nationalNumber.length === 8;
  if (parsed.isPossible() && sgLength) return { ok: true, e164: parsed.number };
  const where = parsed.country ? countryName(parsed.country, intl) : words.countryCode(parsed.countryCallingCode);
  const length = validatePhoneNumberLength(parsed.number);
  const hint = digitsHint(parsed.country, sms, words, intl);
  if (length === "TOO_SHORT") return { ok: false, problem: `${words.tooShort(where)}${hint}` };
  if (length === "TOO_LONG") return { ok: false, problem: `${words.tooLong(where)}${hint}` };
  return { ok: false, problem: `${words.wrongLength(where)}${hint}` };
}

const digitsHint = (country: CountryCode | undefined, sms: boolean, words: QuarkMessages["phone"], intl: string) => {
  if (!country) return "";
  if (country === "SG" && sms) return words.singaporeDigits;
  return words.checkDigits(countryName(country, intl));
};

export function formatPhone(e164: string): string {
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;
}

export function splitPhone(value: string, fallback: CountryCode): { country: CountryCode; text: string } {
  if (!value) return { country: fallback, text: "" };
  const parsed = parsePhoneNumberFromString(value, fallback);
  if (parsed?.country) return { country: parsed.country, text: parsed.formatNational() };
  return { country: fallback, text: new AsYouType(fallback).input(value) };
}

export function typePhone(text: string, country: CountryCode): { text: string; value: string; country: CountryCode } {
  const international = text.trim().startsWith("+");
  const asYouType = international ? new AsYouType() : new AsYouType(country);
  const formatted = asYouType.input(text);
  const value = asYouType.getNumberValue() ?? (international && /\d/.test(text) ? `+${text.replace(/\D/g, "")}` : "");
  return { text: formatted, value, country: (international && asYouType.getCountry()) || country };
}
