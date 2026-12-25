import { fileURLToPath } from "node:url";

export const CSS_PATH = fileURLToPath(new URL("../../dist/shopkit.css", import.meta.url));

/**
 * Load a blank document with the compiled stylesheet and the given body.
 * `html` are attributes for the <html> element, e.g. { "data-theme": "dark" }.
 */
export async function mount(page, body, html = {}) {
  const attrs = Object.entries(html).map(([k, v]) => ` ${k}="${v}"`).join("");
  await page.setContent(`<!doctype html><html lang="en"${attrs}><head><meta charset="utf-8"></head><body>${body}</body></html>`);
  await page.addStyleTag({ path: CSS_PATH });
}

/** "#0F8749" → "rgb(15, 135, 73)", the form getComputedStyle reports. */
export function rgb(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

/**
 * Resolved value of a colour token at an element. Custom properties report
 * their token text, so paint it onto a throwaway child and read that back.
 */
export async function token(page, selector, name) {
  return page.locator(selector).evaluate((el, prop) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${prop})`;
    el.appendChild(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, name);
}

// Ramp steps the semantic layer maps to (see scss/tokens/_primitives.scss).
export const RAMP = {
  indigo: { 400: "#818CF8", 600: "#4F46E5" },
  emerald: { 400: "#2FC275", 600: "#0F8749" },
  rose: { 400: "#F14E77", 600: "#C20E3A" },
};
