import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Stepper } from "../src/index.js";

const input = () => screen.getByRole("spinbutton", { name: "Quantity" }) as HTMLInputElement;

describe("Stepper", () => {
  it("lets the user type a multi-digit value that passes through out-of-range text", async () => {
    // Regression: every keystroke used to be clamped, so with min=10 typing
    // "2" on the way to "25" snapped the field to 10.
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Stepper min={10} max={99} defaultValue={12} onValueChange={onValueChange} />);

    await user.clear(input());
    expect(input().value).toBe("");
    await user.type(input(), "2");
    expect(input().value).toBe("2");
    await user.type(input(), "5");
    expect(input().value).toBe("25");
    expect(onValueChange).toHaveBeenLastCalledWith(25);
    // Only in-range values are committed while typing.
    expect(onValueChange.mock.calls.flat()).not.toContain(2);
  });

  it("clamps an out-of-range value on blur", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Stepper min={1} max={99} defaultValue={5} onValueChange={onValueChange} />);

    await user.clear(input());
    await user.type(input(), "250");
    expect(input().value).toBe("250");
    await user.tab();
    expect(input().value).toBe("99");
    expect(onValueChange).toHaveBeenLastCalledWith(99);
  });

  it("clamps on Enter", async () => {
    const user = userEvent.setup();
    render(<Stepper min={10} max={99} defaultValue={20} />);
    await user.clear(input());
    await user.type(input(), "3{Enter}");
    expect(input().value).toBe("10");
  });

  it("restores the last value when the field is left empty", async () => {
    // Regression: Number("") is 0, so clearing used to commit clamp(0) = min.
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Stepper min={1} max={99} defaultValue={7} onValueChange={onValueChange} />);

    await user.clear(input());
    await user.tab();
    expect(input().value).toBe("7");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("steps with the buttons and disables them at the bounds", async () => {
    const user = userEvent.setup();
    render(<Stepper min={1} max={3} defaultValue={2} />);
    const dec = screen.getByRole("button", { name: "Decrease" });
    const inc = screen.getByRole("button", { name: "Increase" });

    await user.click(inc);
    expect(input().value).toBe("3");
    expect(inc).toBeDisabled();
    await user.click(dec);
    await user.click(dec);
    expect(input().value).toBe("1");
    expect(dec).toBeDisabled();
  });

  it("settles a half-typed draft before a button press steps", async () => {
    // Clicking a button blurs the field first, so the draft "3" is clamped to
    // min (10) and the step then applies to that — never to stale text.
    const user = userEvent.setup();
    render(<Stepper min={10} max={99} defaultValue={20} />);
    await user.clear(input());
    await user.type(input(), "3");
    await user.click(screen.getByRole("button", { name: "Increase" }));
    expect(input().value).toBe("11");
  });

  it("works controlled", async () => {
    const user = userEvent.setup();
    function Host() {
      const [v, setV] = useState(10);
      return <Stepper min={10} max={99} value={v} onValueChange={setV} />;
    }
    render(<Host />);
    await user.clear(input());
    await user.type(input(), "42");
    expect(input().value).toBe("42");
    await user.tab();
    expect(input().value).toBe("42");
  });

  it("clamps an out-of-range defaultValue", () => {
    render(<Stepper min={1} defaultValue={0} />);
    expect(input().value).toBe("1");
  });
});
