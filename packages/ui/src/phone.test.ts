import { describe, expect, it } from "vitest";
import { checkPhone, formatPhone, splitPhone, toE164, typePhone } from "./phone.js";

describe("reading a typed phone number", () => {
  it("reads a Singapore number typed without +65", () => {
    expect(toE164("91234567", "SG")).toBe("+6591234567");
    expect(toE164("9123 4567", "SG")).toBe("+6591234567");
    expect(toE164(" 9123-4567 ", "SG")).toBe("+6591234567");
  });
  it("reads a national number in the chosen country", () => {
    expect(toE164("07911 123456", "GB")).toBe("+447911123456");
    expect(toE164("(415) 555-2671", "US")).toBe("+14155552671");
  });
  it("refuses a number of the wrong length, in plain words", () => {
    expect(checkPhone("9123", "SG")).toEqual({
      ok: false,
      problem: "This number is too short for Singapore. Check the number of digits for Singapore.",
    });
    expect(checkPhone("9123", "SG", { purpose: "sms" })).toEqual({
      ok: false,
      problem: "This number is too short for Singapore. A Singapore number has 8 digits.",
    });
    expect(checkPhone("+44 79", "SG")).toEqual({ ok: false, problem: "This number is too short for country code +44." });
  });
  it("refuses what is not a phone number", () => {
    expect(checkPhone("", "SG")).toEqual({ ok: false, problem: "Enter a phone number." });
    expect(checkPhone("", "SG", { purpose: "sms" })).toEqual({ ok: false, problem: "Enter a mobile number." });
    expect(checkPhone("abc", "SG")).toEqual({ ok: false, problem: "A phone number has only digits." });
    expect(checkPhone("+999 123 456 789", "SG")).toEqual({
      ok: false,
      problem: "No country has this country code. Check the digits after the +.",
    });
  });
  it("for an SMS, refuses a Singapore number that is not exactly 8 digits, which the server once accepted", () => {
    const sms = { purpose: "sms" } as const;
    expect(checkPhone("+65 9123 45678", "GB", sms).ok).toBe(false);
    expect(checkPhone("+65 1800 123 4567", "GB", sms)).toEqual({
      ok: false,
      problem: "This number has the wrong number of digits for Singapore. A Singapore number has 8 digits.",
    });
    expect(toE164("+65 1800 123 4567", "GB", sms)).toBeNull();
    expect(toE164("+65 9123 4567", "GB", sms)).toBe("+6591234567");
  });
  it("without the SMS purpose, accepts any possible Singapore length, such as an 1800 line", () => {
    expect(checkPhone("+65 1800 123 4567", "GB")).toEqual({ ok: true, e164: "+6518001234567" });
    expect(toE164("1800 123 4567", "SG")).toBe("+6518001234567");
    expect(toE164("+65 9123 4567", "GB")).toBe("+6591234567");
    // A length no Singapore number has is still refused, with no SMS wording.
    expect(checkPhone("+65 9123 45678", "GB")).toEqual({
      ok: false,
      problem: "This number has the wrong number of digits for Singapore. Check the number of digits for Singapore.",
    });
  });
  it("reads a GB app's numbers in GB, the country the caller passes", () => {
    expect(toE164("07911 123456", "GB")).toBe("+447911123456");
    expect(toE164("91234567", "GB")).toBeNull();
    expect(checkPhone("07911", "GB")).toEqual({
      ok: false,
      problem: "This number is too short for United Kingdom. Check the number of digits for United Kingdom.",
    });
  });
});

describe("showing a phone number", () => {
  it("formats a stored number for reading", () => {
    expect(formatPhone("+6591234567")).toBe("+65 9123 4567");
    expect(formatPhone("not a number")).toBe("not a number");
  });
  it("splits a stored number into its country and the number as written there", () => {
    expect(splitPhone("+6591234567", "SG")).toEqual({ country: "SG", text: "9123 4567" });
    expect(splitPhone("", "SG")).toEqual({ country: "SG", text: "" });
    expect(splitPhone("", "GB")).toEqual({ country: "GB", text: "" });
  });
});

describe("typing into the phone box", () => {
  it("formats as typed and gives the number in international form", () => {
    expect(typePhone("91234567", "SG")).toEqual({ text: "9123 4567", value: "+6591234567", country: "SG" });
    expect(typePhone("", "SG")).toEqual({ text: "", value: "", country: "SG" });
  });
  it("follows the country of a number typed with a +", () => {
    expect(typePhone("+14155552671", "SG")).toEqual({ text: "+1 415 555 2671", value: "+14155552671", country: "US" });
  });
});

describe("no default country", () => {
  it("refuses, or fails to typecheck, when the country is left out", async () => {
    // Each call below is a type error (the country is a required parameter); `pnpm typecheck`
    // fails if any of them becomes optional, because the @ts-expect-error would then be unused.
    // @ts-expect-error the country is required
    expect(checkPhone("91234567").ok).toBe(false);
    // @ts-expect-error the country is required
    expect(toE164("91234567")).toBeNull();
    // @ts-expect-error the country is required
    expect(splitPhone("").country).toBeUndefined();
    const { phoneRules } = await import("./phone-input.js");
    // @ts-expect-error the country is required
    const [onBlur] = phoneRules({ required: true });
    await expect(onBlur!.validator(undefined, "91234567")).rejects.toThrow();
  });
});
