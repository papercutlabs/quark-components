import { screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { PhoneInput, phoneRules } from "./phone-input.js";
import { renderUi } from "./test-utils.js";

function BoundPhone() {
  const [value, setValue] = useState("");
  return (
    <>
      <PhoneInput defaultCountry="SG" value={value} onChange={setValue} placeholder="9123 4567" />
      <output aria-label="Stored number">{value}</output>
    </>
  );
}

describe("PhoneInput", () => {
  it("formats as the person types and stores E.164", async () => {
    const user = userEvent.setup();
    renderUi(<BoundPhone />);
    const box = screen.getByPlaceholderText("9123 4567");
    await user.type(box, "91234567");
    expect(box).toHaveValue("9123 4567");
    expect(screen.getByLabelText("Stored number")).toHaveTextContent("+6591234567");
  });

  it("exposes a country picker and a telephone input", () => {
    renderUi(<PhoneInput defaultCountry="SG" placeholder="9123 4567" />);
    expect(screen.getByRole("combobox", { name: "Country" })).toBeInTheDocument();
    const box = screen.getByPlaceholderText("9123 4567");
    expect(box).toHaveAttribute("type", "tel");
    expect(box).toHaveAttribute("inputMode", "tel");
    expect(box).toHaveAttribute("autocomplete", "tel");
  });
});

describe("phoneRules", () => {
  it("checks a number in the country the app passes", async () => {
    const [onBlur] = phoneRules({ required: true, country: "GB" });
    await expect(onBlur!.validator(undefined, "07911 123456")).resolves.toBeUndefined();
    await expect(onBlur!.validator(undefined, "")).rejects.toThrow("Enter a phone number.");
    await expect(onBlur!.validator(undefined, "+65 9123 45678")).rejects.toThrow(/Singapore/);
    await expect(onBlur!.validator(undefined, "+65 1800 123 4567")).resolves.toBeUndefined();
  });
  it("applies the SMS rule and says mobile only when the purpose is sms", async () => {
    const [onBlur] = phoneRules({ required: true, country: "GB", purpose: "sms" });
    await expect(onBlur!.validator(undefined, "")).rejects.toThrow("Enter a mobile number.");
    await expect(onBlur!.validator(undefined, "+65 1800 123 4567")).rejects.toThrow("A Singapore number has 8 digits.");
  });
});

describe("PhoneInput country options", () => {
  it("shows each country as its name and calling code in text, with no emoji", async () => {
    const user = userEvent.setup();
    renderUi(<PhoneInput defaultCountry="SG" placeholder="9123 4567" />);
    const picker = screen.getByRole("combobox", { name: "Country" });
    await user.click(picker);
    await user.type(picker, "Singapore");
    expect(await screen.findByText("Singapore")).toBeInTheDocument();
    const options = document.querySelectorAll(".ant-select-item-option");
    expect(options.length).toBeGreaterThan(0);
    const text = [...options].map((o) => o.textContent ?? "").join("\n");
    expect(text).toContain("Singapore +65");
    expect(document.body.textContent ?? "").not.toMatch(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u);
  });
});

describe("PhoneInput flags", () => {
  it("shows an SVG flag image in each rendered option and in the chosen country, hidden from assistive technology", async () => {
    const user = userEvent.setup();
    renderUi(<PhoneInput defaultCountry="SG" placeholder="9123 4567" />);
    await waitFor(() => expect(document.querySelector('.ant-select-content img[data-flag="SG"]')).not.toBeNull());
    const picker = screen.getByRole("combobox", { name: "Country" });
    await user.click(picker);
    const options = [...document.querySelectorAll(".ant-select-item-option")];
    expect(options.length).toBeGreaterThan(5);
    await waitFor(() => {
      for (const option of options) {
        const img = option.querySelector("img[data-flag]");
        expect(img, option.textContent ?? "").not.toBeNull();
        expect(img!.getAttribute("src")).toMatch(/^data:image\/svg\+xml/);
        expect(img!.getAttribute("alt")).toBe("");
        expect(img!.getAttribute("aria-hidden")).toBe("true");
      }
    });
  });
});

describe("PhoneInput without a country", () => {
  it("does not typecheck: defaultCountry is required", () => {
    // @ts-expect-error defaultCountry is required; there is no default country
    const element = <PhoneInput placeholder="x" />;
    expect(element.props.defaultCountry).toBeUndefined();
  });
});
