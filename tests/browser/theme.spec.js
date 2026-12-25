// Brand × mode must resolve correctly at any nesting depth. Before the mode
// flags (--sk-if-light / --sk-if-dark), a brand on or inside a light island in
// a dark page got the DARK colour step (emerald-400 on a white surface).
import { test, expect } from "@playwright/test";
import { mount, rgb, token, RAMP } from "./helpers.js";

const primary = (page, sel) => token(page, sel, "--sk-color-primary");
const light = (ramp) => rgb(RAMP[ramp][600]);
const dark = (ramp) => rgb(RAMP[ramp][400]);

const TREE = `
  <div id="root-default"></div>
  <section id="verde" data-brand="verde"></section>
  <section id="verde-class" class="theme-verde"></section>
  <section id="verde-light-same" data-brand="verde" data-theme="light"></section>
  <section id="verde-dark-same" data-brand="verde" data-theme="dark"></section>
  <div id="light-island" data-theme="light">
    <section id="verde-in-light" data-brand="verde"></section>
  </div>
  <div id="dark-island" data-theme="dark">
    <section id="ember-in-dark" data-brand="ember"></section>
  </div>
  <div data-theme="light"><div data-brand="ember"><div id="ember-dark-3" data-theme="dark">
    <div id="verde-dark-4" class="theme-verde"><div id="verde-light-5" data-theme="light">
      <button id="deep-btn" class="sk-btn">Buy</button>
    </div></div>
  </div></div></div>`;

for (const rootTheme of ["dark", "light"]) {
  test.describe(`explicit ${rootTheme} page`, () => {
    const page_ = rootTheme === "dark" ? dark : light;

    test.beforeEach(async ({ page }) => {
      await mount(page, TREE, { "data-theme": rootTheme });
    });

    test("root and un-themed brand scopes follow the page mode", async ({ page }) => {
      expect(await primary(page, "#root-default")).toBe(page_("indigo"));
      expect(await primary(page, "#verde")).toBe(page_("emerald"));
      expect(await primary(page, "#verde-class")).toBe(page_("emerald"));
    });

    test("a brand carrying its own theme uses that theme", async ({ page }) => {
      expect(await primary(page, "#verde-light-same")).toBe(light("emerald"));
      expect(await primary(page, "#verde-dark-same")).toBe(dark("emerald"));
    });

    test("a brand inside a themed island uses the island's mode", async ({ page }) => {
      expect(await primary(page, "#light-island")).toBe(light("indigo"));
      expect(await primary(page, "#verde-in-light")).toBe(light("emerald"));
      expect(await primary(page, "#ember-in-dark")).toBe(dark("rose"));
    });

    test("alternating themes and brands resolve five levels deep", async ({ page }) => {
      expect(await primary(page, "#ember-dark-3")).toBe(dark("rose"));
      expect(await primary(page, "#verde-dark-4")).toBe(dark("emerald"));
      expect(await primary(page, "#verde-light-5")).toBe(light("emerald"));
      const btn = page.locator("#deep-btn");
      await expect(btn).toHaveCSS("background-color", light("emerald"));
      await expect(btn).toHaveCSS("color", "rgb(255, 255, 255)");
    });
  });
}

for (const scheme of ["dark", "light"]) {
  test.describe(`system preference: ${scheme} (no data-theme on <html>)`, () => {
    const sys = scheme === "dark" ? dark : light;

    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await mount(page, TREE);
    });

    test("the page and its brand scopes follow the OS", async ({ page }) => {
      expect(await primary(page, "#root-default")).toBe(sys("indigo"));
      expect(await primary(page, "#verde")).toBe(sys("emerald"));
    });

    test("explicit islands still win over the OS", async ({ page }) => {
      expect(await primary(page, "#verde-in-light")).toBe(light("emerald"));
      expect(await primary(page, "#verde-light-same")).toBe(light("emerald"));
      expect(await primary(page, "#ember-in-dark")).toBe(dark("rose"));
    });
  });
}

test("an explicit light page ignores an OS dark preference", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await mount(page, TREE, { "data-theme": "light" });
  expect(await primary(page, "#root-default")).toBe(light("indigo"));
  expect(await primary(page, "#verde")).toBe(light("emerald"));
});

test("a runtime rebrand of the pointer ramp reaches the semantic colour", async ({ page }) => {
  // README: "Rebrand in ~15 variables" — unlayered :root overrides must win.
  await mount(page, `<div id="x"></div>`);
  await page.addStyleTag({ content: ":root { --sk-brand-600: #d21f6b; }" });
  expect(await primary(page, "#x")).toBe(rgb("#d21f6b"));
});

test.describe("native UI follows the mode", () => {
  test("color-scheme is set per theme scope", async ({ page }) => {
    await mount(page, `<div id="island" data-theme="light"></div>`, { "data-theme": "dark" });
    await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
    await expect(page.locator("#island")).toHaveCSS("color-scheme", "light");
  });

  test("color-scheme follows the OS when no theme is set", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await mount(page, "");
    await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  });
});

test("the select chevron picks its stroke from the mode in scope", async ({ page }) => {
  // neutral-500 (#647186) in light, neutral-400 (#8A98AE) in dark — including
  // inside a light island on a dark page, which ancestor selectors got wrong.
  await mount(
    page,
    `<select id="dark" class="sk-select"><option>a</option></select>
     <div data-theme="light"><select id="light" class="sk-select"><option>a</option></select></div>`,
    { "data-theme": "dark" },
  );
  const stroke = (sel) =>
    page.locator(sel).evaluate((el) => /stroke='%23(\w+)'/.exec(getComputedStyle(el).backgroundImage)?.[1]);
  expect(await stroke("#dark")).toBe("8A98AE");
  expect(await stroke("#light")).toBe("647186");
});
