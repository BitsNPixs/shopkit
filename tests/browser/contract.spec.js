// Structural contracts the class-existence parity guard cannot see.
import { test, expect } from "@playwright/test";
import * as sass from "sass";
import { fileURLToPath } from "node:url";
import { mount, rgb } from "./helpers.js";

test("breadcrumb separators render when the root class is present", async ({ page }) => {
  // The separator glyph token lives on .sk-breadcrumb; without that root class
  // `content` is invalid and no separator is generated.
  const list = `<ol class="sk-breadcrumb__list">
      <li class="sk-breadcrumb__item"><a class="sk-breadcrumb__link" href="#">Home</a></li>
      <li class="sk-breadcrumb__item" aria-current="page">Shoes</li></ol>`;
  await mount(page, `<nav id="ok" class="sk-breadcrumb">${list}</nav><nav id="bare">${list}</nav>`);
  const sep = (nav) =>
    page.locator(`${nav} li`).nth(1).evaluate((li) => getComputedStyle(li, "::before").content);
  expect(await sep("#ok")).toBe('"/"');
  expect(await sep("#bare")).toBe("none");
});

test("unlayered consumer CSS beats the library without !important", async ({ page }) => {
  await mount(page, `<button id="b" class="sk-btn">Buy</button>`);
  await page.addStyleTag({ content: "button { background: #ff0000; }" }); // lower specificity than .sk-btn
  await expect(page.locator("#b")).toHaveCSS("background-color", rgb("#ff0000"));
});

test("[hidden] survives a display utility", async ({ page }) => {
  await mount(page, `<div id="h" class="sk-flex" hidden>x</div>`);
  await expect(page.locator("#h")).toHaveCSS("display", "none");
});

test.describe("custom $prefix build", () => {
  // Regression: _layers.scss declared `<prefix>.*` layers while every partial
  // emitted into hard-coded `sk.*` layers, which scrambled the cascade order.
  const scssDir = fileURLToPath(new URL("../../scss/", import.meta.url));
  const css = sass.compileString(
    `@use "config" with ($prefix: "acme");\n@use "shopkit";`,
    { loadPaths: [scssDir], style: "expanded" },
  ).css;

  test("leaves no sk- class, token or layer behind", () => {
    expect(css).not.toMatch(/(^|[^a-z])sk[.-]/);
    expect(css).toContain(".acme-btn");
    expect(css).toContain("--acme-color-primary");
  });

  test("declares the layer order first and uses only those layers", () => {
    const order = ["reset", "tokens", "base", "layout", "components", "utilities"].map((l) => `acme.${l}`);
    // The order statement must precede every layer block (allowing @charset).
    const names = order.map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(",\\s*");
    const statement = new RegExp(`^(@charset[^;]*;\\s*)?@layer\\s+${names};`);
    expect(css.trimStart()).toMatch(statement);
    const used = new Set([...css.matchAll(/@layer ([\w.]+) \{/g)].map((m) => m[1]));
    expect([...used].sort()).toEqual([...order].sort());
  });

  test("still lets utilities beat components in the browser", async ({ page }) => {
    await page.setContent(`<!doctype html><button id="b" class="acme-btn acme-hidden">x</button>`);
    await page.addStyleTag({ content: css });
    await expect(page.locator("#b")).toHaveCSS("display", "none");
  });
});
