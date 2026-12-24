"use client";
import { jsx as _jsx } from "react/jsx-runtime";
// TABS — ARIA tab pattern with roving tabindex. State (selected value) and
// keyboard nav live here; all visuals come from the `.sk-tabs*` / `.sk-tab`
// classes. Supports controlled (`value`+`onValueChange`) and uncontrolled
// (`defaultValue`) usage.
import { forwardRef, useRef, useState, useId, useCallback, useEffect, createContext, useContext } from "react";
import { cls } from "./classes.js";
import { cx } from "./cx.js";
/** Merge multiple refs (callback or object) into one callback ref. */
function mergeRefs(...refs) {
    return (node) => {
        for (const ref of refs) {
            if (typeof ref === "function")
                ref(node);
            else if (ref)
                ref.current = node;
        }
    };
}
/**
 * Make a tab `value` safe to embed in an id. ids are whitespace-separated in
 * `aria-controls` / `aria-labelledby`, so "Size guide" would otherwise split
 * into two dangling IDREFs. Escapes are unambiguous (`_` itself is escaped).
 */
function idPart(value) {
    return value.replace(/[^A-Za-z0-9-]/g, (c) => `_${c.charCodeAt(0).toString(16)}`);
}
const TabsContext = createContext(null);
function useTabsContext(component) {
    const ctx = useContext(TabsContext);
    if (!ctx)
        throw new Error(`<${component}> must be used inside <Tabs>.`);
    return ctx;
}
export function Tabs({ value, defaultValue, onValueChange, pill, className, children, ...rest }) {
    const baseId = useId();
    const [internal, setInternal] = useState(defaultValue);
    const isControlled = value !== undefined;
    const selected = isControlled ? value : internal;
    const setSelected = useCallback((v) => {
        if (!isControlled)
            setInternal(v);
        onValueChange?.(v);
    }, [isControlled, onValueChange]);
    // With neither `value` nor `defaultValue`, fall back to the first enabled
    // tab — otherwise every tab is tabIndex=-1 and the widget is unreachable by
    // keyboard. Child effects run in DOM order, so the first offer wins. (For
    // SSR pass `defaultValue` so the server markup already has a selection.)
    const offerDefault = useCallback((v) => {
        setInternal((prev) => prev ?? v);
    }, []);
    return (_jsx(TabsContext.Provider, { value: { selected, setSelected, offerDefault, baseId }, children: _jsx("div", { className: cx(cls.tabs, pill && cls.tabsPill, className), ...rest, children: children }) }));
}
export const TabsList = forwardRef(function TabsList({ className, children, onKeyDown, ...rest }, ref) {
    const listRef = useRef(null);
    const handleKeyDown = useCallback((e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented)
            return;
        const list = listRef.current;
        if (!list)
            return;
        const tabs = Array.from(list.querySelectorAll('[role="tab"]')).filter((t) => !t.hasAttribute("disabled") && t.getAttribute("aria-disabled") !== "true");
        if (tabs.length === 0)
            return;
        const current = document.activeElement;
        const idx = current ? tabs.indexOf(current) : -1;
        // Arrow keys follow the VISUAL order: under dir="rtl" the next tab in
        // DOM order sits to the left, so ArrowLeft advances.
        const rtl = getComputedStyle(list).direction === "rtl";
        const forward = rtl ? "ArrowLeft" : "ArrowRight";
        const backward = rtl ? "ArrowRight" : "ArrowLeft";
        let next = -1;
        switch (e.key) {
            case forward:
                next = idx < 0 ? 0 : (idx + 1) % tabs.length;
                break;
            case backward:
                next = idx < 0 ? 0 : (idx - 1 + tabs.length) % tabs.length;
                break;
            case "Home":
                next = 0;
                break;
            case "End":
                next = tabs.length - 1;
                break;
            default:
                return;
        }
        e.preventDefault();
        const target = tabs[next];
        target.focus();
        target.click();
    }, [onKeyDown]);
    return (_jsx("div", { ref: mergeRefs(listRef, ref), role: "tablist", className: cx(cls.tabsList, className), onKeyDown: handleKeyDown, ...rest, children: children }));
});
export const Tab = forwardRef(function Tab({ value, className, children, onClick, disabled, ...rest }, ref) {
    const ctx = useTabsContext("Tab");
    const selected = ctx.selected === value;
    const { offerDefault } = ctx;
    useEffect(() => {
        if (!disabled)
            offerDefault(value);
    }, [disabled, offerDefault, value]);
    return (_jsx("button", { ref: ref, role: "tab", type: "button", id: `${ctx.baseId}-tab-${idPart(value)}`, "aria-selected": selected, "aria-controls": `${ctx.baseId}-panel-${idPart(value)}`, tabIndex: selected ? 0 : -1, disabled: disabled, className: cx(cls.tab, className), onClick: (e) => {
            onClick?.(e);
            ctx.setSelected(value);
        }, ...rest, children: children }));
});
export const TabsPanel = forwardRef(function TabsPanel({ value, className, children, ...rest }, ref) {
    const ctx = useTabsContext("TabsPanel");
    const selected = ctx.selected === value;
    return (_jsx("div", { ref: ref, role: "tabpanel", id: `${ctx.baseId}-panel-${idPart(value)}`, "aria-labelledby": `${ctx.baseId}-tab-${idPart(value)}`, hidden: !selected, tabIndex: 0, className: cx(cls.tabsPanel, className), ...rest, children: children }));
});
