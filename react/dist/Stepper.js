"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// STEPPER — a quantity control emitting the `.sk-stepper` classes. Supports
// controlled (`value` + `onValueChange`) and uncontrolled (`defaultValue`) use.
// No styling lives here; visuals come from dist/shopkit.css.
import { forwardRef, useState } from "react";
import { cls } from "./classes.js";
import { cx } from "./cx.js";
export const Stepper = forwardRef(function Stepper({ value, defaultValue, min = 1, max, step = 1, onValueChange, size, label, className, ...rest }, ref) {
    const clamp = (n) => {
        let out = n;
        if (out < min)
            out = min;
        if (max != null && out > max)
            out = max;
        return out;
    };
    // Clamp the initial uncontrolled value so an out-of-range `defaultValue`
    // (e.g. 0 with min=1) never seeds an invalid state. Lazy init keeps it to
    // the first render.
    const [state, setState] = useState(() => clamp(defaultValue ?? min));
    const isControlled = value !== undefined;
    const val = isControlled ? value : state;
    const commit = (next) => {
        const clamped = clamp(next);
        if (!isControlled)
            setState(clamped);
        onValueChange?.(clamped);
    };
    // While the user types, the field shows their raw text (`draft`) so partial
    // input ("" on the way to "25", or "2" with min=10) is never clamped out
    // from under them. In-range numbers commit live; everything else waits for
    // blur / Enter, where the draft is clamped (or discarded if not a number).
    const [draft, setDraft] = useState(null);
    const dec = () => { setDraft(null); commit(val - step); };
    const inc = () => { setDraft(null); commit(val + step); };
    const parse = (raw) => {
        if (raw.trim() === "")
            return null;
        const n = Number(raw);
        return Number.isNaN(n) ? null : n;
    };
    const handleInput = (e) => {
        const raw = e.target.value;
        setDraft(raw);
        const n = parse(raw);
        if (n !== null && clamp(n) === n)
            commit(n);
    };
    const settle = () => {
        if (draft === null)
            return;
        const n = parse(draft);
        setDraft(null);
        if (n !== null && clamp(n) !== val)
            commit(n);
    };
    return (_jsxs("div", { ref: ref, className: cx(cls.stepper, size && cls.stepperSize[size], className), ...rest, children: [_jsx("button", { type: "button", className: cls.stepperBtn, "aria-label": "Decrease", onClick: dec, disabled: val <= min, children: "\u2212" }), _jsx("input", { className: cls.stepperInput, type: "number", value: draft ?? val, min: min, max: max, step: step, "aria-label": label ?? "Quantity", onChange: handleInput, onBlur: settle, onKeyDown: (e) => {
                    if (e.key === "Enter")
                        settle();
                } }), _jsx("button", { type: "button", className: cls.stepperBtn, "aria-label": "Increase", onClick: inc, disabled: max != null && val >= max, children: "+" })] }));
});
