import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { InputNumber } from "antd";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { PickOrAdd, type PickOrAddProps, type PickOrAddValue } from "./pick-or-add.js";
import { ThemeProvider } from "./theme-provider.js";
import { renderUi } from "./test-utils.js";
import { zh } from "./zh.js";

const LORRIES = [
  { value: "l1", label: "XD1234A" },
  { value: "l2", label: "XE5678B" },
];

function Lorry({ onCreate = () => {} }: { onCreate?: (text: string) => void }) {
  const [value, setValue] = useState<PickOrAddValue | null>(null);
  return (
    <>
      <PickOrAdd
        aria-label="Lorry"
        noun="lorry"
        options={LORRIES}
        value={value}
        onChange={setValue}
        onCreate={onCreate}
        newFields={(plate) => <InputNumber aria-label={`Empty weight of ${plate}`} />}
      />
      <output aria-label="Stored">{JSON.stringify(value)}</output>
    </>
  );
}

// Ant's Select reads a key's legacy \`which\`, which a browser sets and user-event does not; this presses the key
// on the focused field as a browser would.
const CODES = { Enter: 13, ArrowDown: 40, Escape: 27, Tab: 9 } as const;
const press = (key: keyof typeof CODES) => fireEvent.keyDown(document.activeElement!, { key, keyCode: CODES[key], which: CODES[key] });

// Select reports a new active option a moment after the key (a microtask), as it does between two key presses in
// a browser; this lets it.
const tick = () => act(async () => {});

const stored = () => screen.getByLabelText("Stored").textContent;

describe("PickOrAdd", () => {
  it("adds a new entry by keyboard: type, ArrowDown to the add option, Enter", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    renderUi(<Lorry onCreate={onCreate} />);
    const box = screen.getByRole("combobox", { name: "Lorry" });
    await user.click(box);
    await user.keyboard("XD");
    // One entry matches; the add option is last.
    expect(await screen.findByText("Add lorry “XD”")).toBeInTheDocument();
    press("ArrowDown");
    press("Enter");
    expect(onCreate).toHaveBeenCalledWith("XD");
    expect(stored()).toBe(JSON.stringify({ kind: "new", text: "XD" }));
    // The field shows the new words and the app's inputs appear under it.
    expect(screen.getByLabelText("Empty weight of XD")).toBeInTheDocument();
    expect(document.querySelector(".qr-pick-or-add .ant-select-content, .qr-pick-or-add .ant-select-selection-item")?.textContent).toContain("XD");
  });

  it("adds words that match nothing with Enter alone, trimmed", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    renderUi(<Lorry onCreate={onCreate} />);
    await user.click(screen.getByRole("combobox", { name: "Lorry" }));
    await user.keyboard("  XD1234K  ");
    expect(await screen.findByText("Add lorry “XD1234K”")).toBeInTheDocument();
    press("Enter");
    expect(onCreate).toHaveBeenCalledWith("XD1234K");
  });

  it("shows no add option for empty words or words that equal an entry, in any case", async () => {
    const user = userEvent.setup();
    renderUi(<Lorry />);
    const box = screen.getByRole("combobox", { name: "Lorry" });
    await user.click(box);
    expect(document.querySelector(".qr-pick-or-add__add")).toBeNull();
    await user.keyboard("xd1234a");
    await waitFor(() => expect(document.querySelector(".ant-select-item-option")).not.toBeNull());
    expect(document.querySelector(".qr-pick-or-add__add")).toBeNull();
    expect(screen.queryByText(/^Add lorry/)).toBeNull();
  });

  it("picks an existing entry by its id and shows no new-entry inputs", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    renderUi(<Lorry onCreate={onCreate} />);
    await user.click(screen.getByRole("combobox", { name: "Lorry" }));
    await user.keyboard("XE");
    await screen.findByTitle("XE5678B");
    press("Enter");
    expect(stored()).toBe(JSON.stringify({ kind: "existing", value: "l2" }));
    expect(onCreate).not.toHaveBeenCalled();
    expect(screen.queryByLabelText(/Empty weight/)).toBeNull();
  });

  it("takes the add option's words from the language, and addLabel wins", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider language={zh}>
        <PickOrAdd aria-label="车辆" noun="车辆" options={LORRIES} />
        <PickOrAdd aria-label="承运商" options={[]} addLabel={(t) => `Own words ${t}`} />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole("combobox", { name: "车辆" }));
    await user.keyboard("XD9");
    expect(await screen.findByText("新增车辆“XD9”")).toBeInTheDocument();
    press("Escape");
    await user.click(screen.getByRole("combobox", { name: "承运商" }));
    await user.keyboard("Tan");
    expect(await screen.findByText("Own words Tan")).toBeInTheDocument();
  });

  it("shows a controlled new value with its mark, and clearing gives null", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderUi(<PickOrAdd aria-label="Haulier" allowClear options={[]} value={{ kind: "new", text: "Tan Haulage" }} onChange={onChange} newFields={<span>Haulier details</span>} />);
    expect(screen.getByText("Tan Haulage")).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
    expect(screen.getByText("Haulier details")).toBeInTheDocument();
    const clear = document.querySelector(".ant-select-clear") as HTMLElement;
    expect(clear).not.toBeNull();
    fireEvent.mouseDown(clear);
    fireEvent.mouseUp(clear);
    await user.click(clear);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("drops the new-entry inputs when an existing entry replaces a new one", async () => {
    const user = userEvent.setup();
    renderUi(<Lorry />);
    await user.click(screen.getByRole("combobox", { name: "Lorry" }));
    await user.keyboard("XD1234K");
    await screen.findByText("Add lorry “XD1234K”");
    press("Enter");
    expect(screen.getByLabelText("Empty weight of XD1234K")).toBeInTheDocument();
    // Focus stays in the field; typing opens the list again. (The keyboard pick of an entry is tested above, and
    // after a choice jsdom's list misses the second Enter that real Chrome takes, so this one is a click.)
    await user.keyboard("XE");
    await user.click(await screen.findByTitle("XE5678B"));
    expect(stored()).toBe(JSON.stringify({ kind: "existing", value: "l2" }));
    expect(screen.queryByLabelText(/Empty weight/)).toBeNull();
  });

  it("does not offer to add the new entry already chosen again", async () => {
    const user = userEvent.setup();
    renderUi(<PickOrAdd aria-label="Lorry" noun="lorry" options={LORRIES} value={{ kind: "new", text: "XD1234K" }} />);
    const box = screen.getByRole("combobox", { name: "Lorry" });
    await user.click(box);
    await user.keyboard("xd1234k");
    await waitFor(() => expect(box).toHaveValue("xd1234k"));
    expect(document.querySelector(".qr-pick-or-add__add")).toBeNull();
    // Other new words still get the option.
    await user.keyboard("1");
    expect(await screen.findByText("Add lorry “xd1234k1”")).toBeInTheDocument();
  });

  for (const [what, words] of [["a partial match", "XD"], ["new words", "ZZ99"]] as const) {
    it(`chooses nothing on Tab with ${what}`, async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const onCreate = vi.fn();
      renderUi(<PickOrAdd aria-label="Lorry" noun="lorry" options={LORRIES} onChange={onChange} onCreate={onCreate} />);
      await user.click(screen.getByRole("combobox", { name: "Lorry" }));
      await user.keyboard(words);
      await waitFor(() => expect(document.querySelector(".ant-select-item-option-active")).not.toBeNull());
      press("Tab");
      expect(onChange).not.toHaveBeenCalled();
      expect(onCreate).not.toHaveBeenCalled();
      expect(screen.getByRole("combobox", { name: "Lorry" })).toHaveValue("");
    });
  }
});

describe("PickOrAdd enterRequiresExact", () => {
  // XD1234 is a partial match of XD1234A and XD1234B, and an exact match of the third entry, listed last.
  const PLATES = [
    { value: "a", label: "XD1234A" },
    { value: "b", label: "XD1234B" },
    { value: "c", label: "XD 1234" },
  ];
  const setup = (exactEnter = true) => {
    const onChange = vi.fn();
    const onCreate = vi.fn();
    renderUi(<PickOrAdd aria-label="Lorry" noun="lorry" options={PLATES.slice(0, 2)} enterRequiresExact={exactEnter} onChange={onChange} onCreate={onCreate} />);
    return { onChange, onCreate, box: screen.getByRole("combobox", { name: "Lorry" }) };
  };
  const activeText = () => document.querySelector(".ant-select-item-option-active")?.textContent;

  it("does nothing on Enter when only the default first match is active, and keeps the list open", async () => {
    const user = userEvent.setup();
    const { onChange, onCreate, box } = setup();
    await user.click(box);
    await user.keyboard("XD1234");
    await waitFor(() => expect(activeText()).toBe("XD1234A"));
    press("Enter");
    expect(onChange).not.toHaveBeenCalled();
    expect(onCreate).not.toHaveBeenCalled();
    expect(box).toHaveAttribute("aria-expanded", "true");
    expect(box).toHaveValue("XD1234");
  });

  it("chooses the entry equal to the words, ignoring case and spaces, even when it is not the active one", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderUi(<PickOrAdd aria-label="Lorry" noun="lorry" options={PLATES} enterRequiresExact onChange={onChange} />);
    const box = screen.getByRole("combobox", { name: "Lorry" });
    await user.click(box);
    await user.keyboard("xd1234");
    await waitFor(() => expect(activeText()).toBe("XD1234A"));
    // An exact match shows no add option beside it.
    expect(document.querySelector(".qr-pick-or-add__add")).toBeNull();
    press("Enter");
    expect(onChange).toHaveBeenCalledWith({ kind: "existing", value: "c" });
    expect(box).toHaveAttribute("aria-expanded", "false");
  });

  it("chooses a partial match the person moved to with ArrowDown", async () => {
    const user = userEvent.setup();
    const { onChange, box } = setup();
    await user.click(box);
    await user.keyboard("XD1234");
    await waitFor(() => expect(activeText()).toBe("XD1234A"));
    press("ArrowDown");
    await tick();
    expect(activeText()).toBe("XD1234B");
    press("Enter");
    expect(onChange).toHaveBeenCalledWith({ kind: "existing", value: "b" });
  });

  it("creates when the person moved to the add option", async () => {
    const user = userEvent.setup();
    const { onChange, onCreate, box } = setup();
    await user.click(box);
    await user.keyboard("XD1234");
    await screen.findByText("Add lorry “XD1234”");
    press("ArrowDown");
    await tick();
    press("ArrowDown");
    await tick();
    expect(activeText()).toBe("Add lorry “XD1234”");
    press("Enter");
    expect(onChange).toHaveBeenCalledWith({ kind: "new", text: "XD1234" });
    expect(onCreate).toHaveBeenCalledWith("XD1234");
  });

  it("forgets the arrow move when the words change", async () => {
    const user = userEvent.setup();
    const { onChange, box } = setup();
    await user.click(box);
    await user.keyboard("XD");
    await waitFor(() => expect(activeText()).toBe("XD1234A"));
    press("ArrowDown");
    await tick();
    await user.keyboard("1");
    await waitFor(() => expect(box).toHaveValue("XD1"));
    press("Enter");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps the standard behaviour when off: Enter chooses the first match", async () => {
    const user = userEvent.setup();
    const { onChange, box } = setup(false);
    await user.click(box);
    await user.keyboard("XD1234");
    await waitFor(() => expect(activeText()).toBe("XD1234A"));
    press("Enter");
    expect(onChange).toHaveBeenCalledWith({ kind: "existing", value: "a" });
  });

  it("shows an add option beside a spaced near-match when off, as before", async () => {
    const user = userEvent.setup();
    renderUi(<PickOrAdd aria-label="Lorry" noun="lorry" options={PLATES} />);
    await user.click(screen.getByRole("combobox", { name: "Lorry" }));
    await user.keyboard("XD1234");
    expect(await screen.findByText("Add lorry “XD1234”")).toBeInTheDocument();
  });

  describe("review of 0.1.27", () => {
    const AB = [
      { value: "a", label: "XD1234A" },
      { value: "b", label: "XD1234B" },
    ];
    const mount = (options: { value: string; label: string }[], props: Partial<PickOrAddProps> = {}) => {
      const onChange = vi.fn();
      const onCreate = vi.fn();
      const view = renderUi(<PickOrAdd aria-label="Lorry" noun="lorry" options={options} enterRequiresExact onChange={onChange} onCreate={onCreate} {...props} />);
      const rerender = (next: { value: string; label: string }[]) =>
        view.rerender(<PickOrAdd aria-label="Lorry" noun="lorry" options={next} enterRequiresExact onChange={onChange} onCreate={onCreate} {...props} />);
      return { onChange, onCreate, rerender, box: screen.getByRole("combobox", { name: "Lorry" }) };
    };
    const typeAndMoveToB = async (box: HTMLElement) => {
      const user = userEvent.setup();
      await user.click(box);
      await user.keyboard("XD1234");
      await waitFor(() => expect(activeText()).toBe("XD1234A"));
      press("ArrowDown");
      await tick();
      expect(activeText()).toBe("XD1234B");
    };

    it("1a. a list that changes length after the arrow move cancels it", async () => {
      const { onChange, rerender, box } = mount(AB);
      await typeAndMoveToB(box);
      rerender([AB[0]!, { value: "z", label: "XD1234Z" }, AB[1]!]);
      await tick();
      press("Enter");
      await tick();
      expect(onChange).not.toHaveBeenCalled();
    });

    it("1b. an entry replaced in place after the arrow move cancels it", async () => {
      const { onChange, rerender, box } = mount(AB);
      await typeAndMoveToB(box);
      rerender([AB[0]!, { value: "z", label: "XD1234Z" }]);
      await tick();
      expect(activeText()).toBe("XD1234Z");
      press("Enter");
      await tick();
      expect(onChange).not.toHaveBeenCalled();
    });

    it("1c. a hover after the arrow move cancels it", async () => {
      const { onChange, box } = mount(AB);
      await typeAndMoveToB(box);
      fireEvent.mouseMove(screen.getByTitle("XD1234A"));
      await tick();
      expect(activeText()).toBe("XD1234A");
      press("Enter");
      await tick();
      expect(onChange).not.toHaveBeenCalled();
    });

    it("2. an option the person moved to wins over the exact entry", async () => {
      const { onChange, box } = mount([...AB, { value: "c", label: "XD 1234" }]);
      await typeAndMoveToB(box);
      press("Enter");
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith({ kind: "existing", value: "b" });
    });

    it("3a. of several entries equal ignoring spaces, the one equal ignoring only case wins", async () => {
      const user = userEvent.setup();
      const { onChange, box } = mount([{ value: "spaced", label: "XD 1234" }, { value: "plain", label: "XD1234" }]);
      await user.click(box);
      await user.keyboard("XD1234");
      await tick();
      press("Enter");
      expect(onChange).toHaveBeenCalledWith({ kind: "existing", value: "plain" });
    });

    it("3b. several equal ignoring spaces and none ignoring only case: Enter chooses nothing, and no add option", async () => {
      const user = userEvent.setup();
      const { onChange, onCreate, box } = mount([{ value: "one", label: "XD 1234" }, { value: "two", label: "XD  1234" }]);
      await user.click(box);
      await user.keyboard("xd1234");
      await tick();
      expect(document.querySelector(".qr-pick-or-add__add")).toBeNull();
      press("Enter");
      await tick();
      expect(onChange).not.toHaveBeenCalled();
      expect(onCreate).not.toHaveBeenCalled();
    });

    it("4a. an arrow key pressed while an input method composes is not a move", async () => {
      const user = userEvent.setup();
      const { onChange, box } = mount(AB);
      await user.click(box);
      await user.keyboard("XD1234");
      await waitFor(() => expect(activeText()).toBe("XD1234A"));
      // The input method's own candidate list takes this ArrowDown; a hover after it is still only a hover.
      fireEvent.keyDown(box, { key: "ArrowDown", keyCode: 229, which: 229, isComposing: true });
      await tick();
      fireEvent.mouseMove(screen.getByTitle("XD1234B"));
      await tick();
      expect(activeText()).toBe("XD1234B");
      press("Enter");
      await tick();
      expect(onChange).not.toHaveBeenCalled();
    });

    it("4b. an Enter that confirms an input method's text chooses nothing, even with an exact entry", async () => {
      const user = userEvent.setup();
      const { onChange, box } = mount([{ value: "x", label: "XD1234" }]);
      await user.click(box);
      await user.keyboard("XD1234");
      await tick();
      fireEvent.keyDown(box, { key: "Enter", keyCode: 229, which: 229, isComposing: true });
      await tick();
      expect(onChange).not.toHaveBeenCalled();
      expect(box).toHaveValue("XD1234");
    });

    it("7. the entry equal ignoring spaces is listed, so what Enter chooses is in sight", async () => {
      const user = userEvent.setup();
      const { box } = mount([{ value: "s", label: "XD 1234" }]);
      await user.click(box);
      await user.keyboard("xd1234");
      expect(await screen.findByTitle("XD 1234")).toBeInTheDocument();
    });

    it("8. with no words, Enter chooses only an option moved to with the arrows", async () => {
      const user = userEvent.setup();
      const { onChange, box } = mount(AB);
      await user.click(box);
      await waitFor(() => expect(activeText()).toBe("XD1234A"));
      press("Enter");
      await tick();
      expect(onChange).not.toHaveBeenCalled();
      press("ArrowDown");
      await tick();
      press("Enter");
      expect(onChange).toHaveBeenCalledWith({ kind: "existing", value: "b" });
    });

    it("8b. an arrow key that only opens the list is not a move", async () => {
      const { onChange, box } = mount(AB);
      act(() => box.focus());
      expect(box).toHaveAttribute("aria-expanded", "false");
      press("ArrowDown");
      await tick();
      await waitFor(() => expect(activeText()).toBe("XD1234A"));
      press("Enter");
      await tick();
      expect(onChange).not.toHaveBeenCalled();
    });

    it("5a. without the option, defaultOpen opens the list as in 0.1.26", async () => {
      renderUi(<PickOrAdd aria-label="Lorry" options={AB} defaultOpen />);
      await waitFor(() => expect(screen.getByRole("combobox", { name: "Lorry" })).toHaveAttribute("aria-expanded", "true"));
    });

    it("5b. without the option, onDropdownVisibleChange is called as in 0.1.26", async () => {
      const user = userEvent.setup();
      const onDropdownVisibleChange = vi.fn();
      renderUi(<PickOrAdd aria-label="Lorry" options={AB} onDropdownVisibleChange={onDropdownVisibleChange} />);
      await user.click(screen.getByRole("combobox", { name: "Lorry" }));
      expect(onDropdownVisibleChange).toHaveBeenCalledWith(true);
    });

    it("5c. with the option, defaultOpen and onDropdownVisibleChange are honoured", async () => {
      const onDropdownVisibleChange = vi.fn();
      mount(AB, { defaultOpen: true, onDropdownVisibleChange });
      const box = screen.getByRole("combobox", { name: "Lorry" });
      await waitFor(() => expect(box).toHaveAttribute("aria-expanded", "true"));
      act(() => box.focus());
      press("Escape");
      await tick();
      expect(onDropdownVisibleChange).toHaveBeenCalledWith(false);
    });
  });
});
