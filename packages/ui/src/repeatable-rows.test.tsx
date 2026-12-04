import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { App, Form, Input, Select } from "antd";
import { createRef, useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { filledRows, isEmptyRow, RepeatableRows, type RepeatableRowsHandle } from "./repeatable-rows.js";
import { renderUi } from "./test-utils.js";

function Emails({ initial, max, onSave = () => {}, external }: { initial: string[]; max?: number; onSave?: (rows: string[]) => void; external?: string[] }) {
  const [rows, setRows] = useState(initial);
  const ref = useRef<RepeatableRowsHandle<string>>(null);
  return (
    <App>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ref.current!.validate().then(onSave, () => {});
        }}
      >
        <RepeatableRows<string>
          ref={ref}
          value={rows}
          onChange={setRows}
          emptyRow=""
          max={max}
          itemName="recipient"
          renderRow={(field, index) => (
            <Form.Item name={field.name} rules={[{ type: "email", message: "Enter an email address." }]}>
              <Input aria-label={`Recipient ${index + 1}`} />
            </Form.Item>
          )}
        />
        <button type="submit">Save</button>
      </form>
      {external ? (
        <button type="button" onClick={() => setRows(external)}>
          Replace
        </button>
      ) : null}
      <output aria-label="Value">{JSON.stringify(rows)}</output>
    </App>
  );
}

const value = () => screen.getByLabelText("Value").textContent;

describe("RepeatableRows", () => {
  it("adds an empty row under the last and moves focus into it", async () => {
    const user = userEvent.setup();
    renderUi(<Emails initial={["a@example.com"]} />);
    await user.click(screen.getByRole("button", { name: "Add another" }));
    const added = await screen.findByLabelText("Recipient 2");
    await waitFor(() => expect(added).toHaveFocus());
    expect(added).toHaveValue("");
    expect(value()).toBe(JSON.stringify(["a@example.com", ""]));
  });

  it("removes only that row, and Undo puts it back where it was", async () => {
    const user = userEvent.setup();
    renderUi(<Emails initial={["a@example.com", "b@example.com", "c@example.com"]} />);
    await user.click(screen.getByRole("button", { name: "Remove recipient 2" }));
    await waitFor(() => expect(value()).toBe(JSON.stringify(["a@example.com", "c@example.com"])));
    await user.click(await screen.findByRole("button", { name: /^Undo removing/ }));
    await waitFor(() => expect(value()).toBe(JSON.stringify(["a@example.com", "b@example.com", "c@example.com"])));
  });

  it("keeps one empty row when the only row is removed", async () => {
    const user = userEvent.setup();
    renderUi(<Emails initial={["a@example.com"]} />);
    await user.click(screen.getByRole("button", { name: "Remove recipient 1" }));
    await waitFor(() => expect(value()).toBe(JSON.stringify([""])));
    await user.click(await screen.findByRole("button", { name: /^Undo removing/ }));
    await waitFor(() => expect(value()).toBe(JSON.stringify(["a@example.com"])));
  });

  it("disables Add another at the most rows", () => {
    renderUi(<Emails initial={["a@example.com", "b@example.com"]} max={2} />);
    expect(screen.getByRole("button", { name: "Add another" })).toBeDisabled();
  });

  it("does not submit the form on Enter in a row", () => {
    const onSave = vi.fn();
    renderUi(<Emails initial={["a@example.com"]} onSave={onSave} />);
    const input = screen.getByLabelText("Recipient 1");
    const event = fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });
    expect(event).toBe(false);
  });

  it("saves the filled rows as typed, and an invalid row blocks the save", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderUi(<Emails initial={["a@example.com", "", "B@Example.com"]} onSave={onSave} />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(["a@example.com", "B@Example.com"]));
    onSave.mockClear();
    await user.type(screen.getByLabelText("Recipient 2"), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter an email address.")).toBeInTheDocument();
    await act(async () => {});
    expect(onSave).not.toHaveBeenCalled();
  });

  it("works inside a Form through name, a row of several fields as one", async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    renderUi(
      <App>
        <Form initialValues={{ contacts: [{ name: "Amina", email: "amina@example.com" }] }} onFinish={(v) => onFinish(filledRows(v.contacts))}>
          <RepeatableRows<{ name: string; email: string }>
            name="contacts"
            emptyRow={{ name: "", email: "" }}
            itemName="contact"
            renderRow={(field, index) => (
              <>
                <Form.Item name={[field.name, "name"]} label="Name">
                  <Input aria-label={`Name, contact ${index + 1}`} />
                </Form.Item>
                <Form.Item name={[field.name, "email"]} label="Email">
                  <Input aria-label={`Email, contact ${index + 1}`} />
                </Form.Item>
              </>
            )}
          />
          <button type="submit">Save</button>
        </Form>
      </App>,
    );
    await user.click(screen.getByRole("button", { name: "Add another" }));
    await user.type(screen.getByLabelText("Name, contact 2"), "Wei");
    await user.click(screen.getByRole("button", { name: "Remove contact 1" }));
    await user.click(await screen.findByRole("button", { name: /^Undo removing/ }));
    await user.click(screen.getByRole("button", { name: "Add another" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onFinish).toHaveBeenCalledWith([
        { name: "Amina", email: "amina@example.com" },
        { name: "Wei", email: "" },
      ]),
    );
  });

  it("counts a row empty when every field is blank", () => {
    expect(isEmptyRow("  ")).toBe(true);
    expect(isEmptyRow({ name: "", email: " ", role: undefined })).toBe(true);
    expect(isEmptyRow({ name: "Wei", email: "" })).toBe(false);
    expect(filledRows(["", " a@example.com "])).toEqual([" a@example.com "]);
  });
});

const undoButtons = () => screen.getAllByRole("button", { name: /^Undo removing/ });
const lastUndo = async () => {
  const all = await screen.findAllByRole("button", { name: /^Undo removing/ });
  return all[all.length - 1]!;
};

// These drive Ant's Form and message through user-event, which takes 1 to 2 seconds a test unloaded; a shared host can triple it.
describe("RepeatableRows review fixes ", { timeout: 20000 }, () => {
  afterEach(() => vi.useRealTimers());
  it("1. Undo respects max: it reuses an empty row rather than going past it", async () => {
    const user = userEvent.setup();
    renderUi(<Emails initial={["a@example.com", "b@example.com", "c@example.com"]} max={3} />);
    await user.click(screen.getByRole("button", { name: "Remove recipient 2" }));
    await user.click(screen.getByRole("button", { name: "Add another" }));
    await waitFor(() => expect(value()).toBe(JSON.stringify(["a@example.com", "c@example.com", ""])));
    await user.click(await lastUndo());
    await waitFor(() => expect(value()).toBe(JSON.stringify(["a@example.com", "b@example.com", "c@example.com"])));
  });

  it("1. Undo at max with every row filled refuses and keeps the rows", async () => {
    const user = userEvent.setup();
    renderUi(<Emails initial={["a@example.com", "b@example.com", "c@example.com"]} max={3} />);
    await user.click(screen.getByRole("button", { name: "Remove recipient 2" }));
    await user.click(screen.getByRole("button", { name: "Add another" }));
    await user.type(screen.getByLabelText("Recipient 3"), "d@example.com");
    await user.click(await lastUndo());
    expect(await screen.findByText("The list holds at most 3. Remove a row first.")).toBeInTheDocument();
    expect(value()).toBe(JSON.stringify(["a@example.com", "c@example.com", "d@example.com"]));
  });

  it("2. an inline emptyRow does not reset typed text when the parent re-renders", async () => {
    const user = userEvent.setup();
    function Parent() {
      const [, setTick] = useState(0);
      return (
        <App>
          <RepeatableRows<{ email: string }>
            emptyRow={{ email: "" }}
            renderRow={(field, index) => (
              <Form.Item name={[field.name, "email"]}>
                <Input aria-label={`Email ${index + 1}`} />
              </Form.Item>
            )}
          />
          <button type="button" onClick={() => setTick((n) => n + 1)}>
            Rerender
          </button>
        </App>
      );
    }
    renderUi(<Parent />);
    await user.type(screen.getByLabelText("Email 1"), "kept@example.com");
    await user.click(screen.getByRole("button", { name: "Rerender" }));
    await act(async () => {});
    expect(screen.getByLabelText("Email 1")).toHaveValue("kept@example.com");
  });

  it("3. inside a parent Form.List: remove offers Undo, and the only row never goes to zero", async () => {
    const user = userEvent.setup();
    renderUi(
      <App>
        <Form initialValues={{ places: [{ name: "North", emails: ["a@example.com"] }] }}>
          <Form.List name="places">
            {(places) =>
              places.map((place) => (
                <RepeatableRows<string>
                  key={place.key}
                  name={[place.name, "emails"]}
                  emptyRow=""
                  itemName="recipient"
                  renderRow={(field, index) => (
                    <Form.Item name={field.name}>
                      <Input aria-label={`Recipient ${index + 1}`} />
                    </Form.Item>
                  )}
                />
              ))
            }
          </Form.List>
        </Form>
      </App>,
    );
    await user.click(screen.getByRole("button", { name: "Remove recipient 1" }));
    expect(screen.getByLabelText("Recipient 1")).toHaveValue("");
    await user.click(await lastUndo());
    await waitFor(() => expect(screen.getByLabelText("Recipient 1")).toHaveValue("a@example.com"));
    expect(screen.queryByLabelText("Recipient 2")).toBeNull();
  });

  it("4. validate() attaches through ref with forwardRef, so it works on React 18 as on 19", () => {
    const ref = createRef<RepeatableRowsHandle<string>>();
    renderUi(
      <App>
        <RepeatableRows<string> ref={ref} value={["a@example.com"]} emptyRow="" renderRow={(field) => <Form.Item name={field.name}><Input aria-label="Recipient" /></Form.Item>} />
      </App>,
    );
    expect(typeof ref.current?.validate).toBe("function");
    expect((RepeatableRows as unknown as { $$typeof?: symbol }).$$typeof).toBe(Symbol.for("react.forward_ref"));
  });

  it("5. after a remove, focus goes to the message's Undo; Tab or Escape takes it to the row now in that place", async () => {
    const user = userEvent.setup();
    renderUi(<Emails initial={["a@example.com", "b@example.com", "c@example.com"]} />);
    await user.click(screen.getByRole("button", { name: "Remove recipient 2" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Undo removing “b@example.com”" })).toHaveFocus());
    await user.keyboard("{Tab}");
    await waitFor(() => expect(screen.getByLabelText("Recipient 2")).toHaveFocus());
    expect(screen.getByLabelText("Recipient 2")).toHaveValue("c@example.com");
    // The last row: the row before it takes focus.
    await user.click(screen.getByRole("button", { name: "Remove recipient 2" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Undo removing “c@example.com”" })).toHaveFocus());
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByLabelText("Recipient 1")).toHaveFocus());
    // The only row: the empty row left behind takes focus.
    await user.click(screen.getByRole("button", { name: "Remove recipient 1" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Undo removing “a@example.com”" })).toHaveFocus());
    await user.keyboard("{Tab}");
    await waitFor(() => expect(screen.getByLabelText("Recipient 1")).toHaveFocus());
    expect(screen.getByLabelText("Recipient 1")).toHaveValue("");
    // An empty row offers no Undo: focus goes straight to the row.
    await user.click(screen.getByRole("button", { name: "Add another" }));
    await user.click(screen.getByRole("button", { name: "Remove recipient 2" }));
    await waitFor(() => expect(screen.getByLabelText("Recipient 1")).toHaveFocus());
  });

  it("6. one Undo, in the message: announced politely, kept open while it has focus, focus back to the row when it closes", async () => {
    // The message's 8 seconds run on a clock the test advances itself; real time still passes (shouldAdvanceTime), so waitFor works.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderUi(<Emails initial={["a@example.com", "b@example.com"]} />);
    await user.click(screen.getByRole("button", { name: "Remove recipient 2" }));
    const status = document.querySelector(".qr-rows [role=status]")!;
    expect(status).toHaveAttribute("aria-live", "polite");
    await waitFor(() => expect(status).toHaveTextContent("Removed “b@example.com”"));
    const undo = screen.getByRole("button", { name: "Undo removing “b@example.com”" });
    await waitFor(() => expect(undo).toHaveFocus());
    expect(undo.closest(".ant-message")).not.toBeNull();
    expect([...document.querySelectorAll(".qr-rows button")].map((b) => b.getAttribute("aria-label") ?? b.textContent)).toEqual(["Remove recipient 1", "Add another"]); // no Undo of its own
    // Focused, it stays open past its 8 seconds.
    await act(async () => { await vi.advanceTimersByTimeAsync(9000); });
    expect(screen.getByRole("button", { name: "Undo removing “b@example.com”" })).toBeInTheDocument();
    // Left without focus, it closes after its 8 seconds and focus returns to the row in that place.
    act(() => (document.activeElement as HTMLElement).blur());
    await act(async () => { await vi.advanceTimersByTimeAsync(9000); });
    await waitFor(() => expect(screen.queryByRole("button", { name: /^Undo removing/ })).toBeNull());
    await waitFor(() => expect(screen.getByLabelText("Recipient 1")).toHaveFocus());
  });

  it("7. two Undos after two removes put both rows back where they were", async () => {
    const user = userEvent.setup();
    renderUi(<Emails initial={["a@example.com", "b@example.com", "c@example.com"]} />);
    await user.click(screen.getByRole("button", { name: "Remove recipient 2" }));
    await user.click(screen.getByRole("button", { name: "Remove recipient 1" }));
    await waitFor(() => expect(value()).toBe(JSON.stringify(["c@example.com"])));
    const [undoB, undoA] = undoButtons();
    await user.click(undoB!);
    await user.click(undoA!);
    await waitFor(() => expect(value()).toBe(JSON.stringify(["a@example.com", "b@example.com", "c@example.com"])));
  });

  it("8. an Undo that outlives the control does nothing", async () => {
    const user = userEvent.setup();
    function Toggle() {
      const [shown, setShown] = useState(true);
      return (
        <App>
          <Form>
            {shown ? (
              <RepeatableRows<string> name="emails" emptyRow="" itemName="recipient" renderRow={(field, index) => <Form.Item name={field.name}><Input aria-label={`Recipient ${index + 1}`} /></Form.Item>} />
            ) : null}
            <Form.Item noStyle shouldUpdate>
              {(form) => <output aria-label="Value">{JSON.stringify(form.getFieldValue("emails") ?? null)}</output>}
            </Form.Item>
          </Form>
          <button type="button" onClick={() => setShown(false)}>
            Hide
          </button>
        </App>
      );
    }
    renderUi(<Toggle />);
    await user.type(screen.getByLabelText("Recipient 1"), "a@example.com");
    await user.click(screen.getByRole("button", { name: "Remove recipient 1" }));
    const undo = await lastUndo();
    await user.click(screen.getByRole("button", { name: "Hide" }));
    const before = value();
    await user.click(undo);
    await act(async () => {});
    expect(value()).toBe(before);
  });

  it("9. Undo removes only the placeholder it created, not a row the person left empty", async () => {
    const user = userEvent.setup();
    renderUi(<Emails initial={["a@example.com", ""]} />);
    await user.click(screen.getByRole("button", { name: "Remove recipient 1" }));
    await waitFor(() => expect(value()).toBe(JSON.stringify([""])));
    await user.click(await lastUndo());
    await waitFor(() => expect(value()).toBe(JSON.stringify(["a@example.com", ""])));
  });

  it("10.1 Undo after other adds and removes puts the row back in its place among the rows", async () => {
    const user = userEvent.setup();
    renderUi(<Emails initial={["a@example.com", "b@example.com", "c@example.com"]} />);
    await user.click(screen.getByRole("button", { name: "Remove recipient 2" }));
    await user.click(screen.getByRole("button", { name: "Add another" }));
    await user.type(screen.getByLabelText("Recipient 3"), "d@example.com");
    await user.click(screen.getByRole("button", { name: "Remove recipient 1" }));
    await waitFor(() => expect(value()).toBe(JSON.stringify(["c@example.com", "d@example.com"])));
    await user.click(undoButtons()[0]!);
    await waitFor(() => expect(value()).toBe(JSON.stringify(["b@example.com", "c@example.com", "d@example.com"])));
  });

  it("10.2 a new value from the parent after mount replaces the rows", async () => {
    const user = userEvent.setup();
    renderUi(<Emails initial={["a@example.com"]} external={["x@example.com", "y@example.com"]} />);
    await user.click(screen.getByRole("button", { name: "Replace" }));
    await waitFor(() => expect(screen.getByLabelText("Recipient 2")).toHaveValue("y@example.com"));
    expect(screen.getByLabelText("Recipient 1")).toHaveValue("x@example.com");
  });

  it("10.3 after a remove, an error stays on the row that has it", async () => {
    const user = userEvent.setup();
    renderUi(<Emails initial={["a@example.com", "b@example.com", "not-an-email"]} />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    const error = await screen.findByText("Enter an email address.");
    expect(error.closest("[data-row]")).toHaveAttribute("data-row", "2");
    await user.click(screen.getByRole("button", { name: "Remove recipient 1" }));
    await waitFor(() => expect(screen.getByText("Enter an email address.").closest("[data-row]")).toHaveAttribute("data-row", "1"));
    expect(screen.getByLabelText("Recipient 2")).toHaveValue("not-an-email");
  });

  it("10.4 Enter: holds the form and adds no row; passes through while composing, in a textarea and in a Select", async () => {
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    renderUi(
      <App>
        <form onSubmit={(e) => onSubmit(e.nativeEvent)}>
          <Form component={false}>
            <RepeatableRows<{ email: string; note: string; role: string }>
              name="rows"
              emptyRow={{ email: "", note: "", role: "" }}
              renderRow={(field, index) => (
                <>
                  <Form.Item name={[field.name, "email"]}>
                    <Input aria-label={`Email ${index + 1}`} />
                  </Form.Item>
                  <Form.Item name={[field.name, "note"]}>
                    <Input.TextArea aria-label={`Note ${index + 1}`} />
                  </Form.Item>
                  <Form.Item name={[field.name, "role"]}>
                    <Select aria-label={`Role ${index + 1}`} showSearch options={[{ value: "a", label: "Accounts" }]} />
                  </Form.Item>
                </>
              )}
            />
          </Form>
        </form>
      </App>,
    );
    const email = screen.getByLabelText("Email 1");
    expect(fireEvent.keyDown(email, { key: "Enter", keyCode: 13 })).toBe(false);
    expect(fireEvent.keyDown(email, { key: "Enter", keyCode: 229, isComposing: true })).toBe(true);
    expect(fireEvent.keyDown(screen.getByLabelText("Note 1"), { key: "Enter", keyCode: 13 })).toBe(true);
    expect(fireEvent.keyDown(screen.getByRole("combobox", { name: "Role 1" }), { key: "Enter", keyCode: 13, which: 13 })).toBe(false);
    await act(async () => {});
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByLabelText("Email 2")).toBeNull();
  });
});
