// Motion is switched by zeroing the duration tokens, never with !important.
import { test, expect } from "@playwright/test";
import { mount } from "./helpers.js";

const dur = (page, sel) =>
  page.locator(sel).evaluate((el) => getComputedStyle(el).getPropertyValue("--sk-dur-base").trim());

test("durations are live by default", async ({ page }) => {
  await mount(page, `<div id="x"></div>`);
  expect(await dur(page, "#x")).toBe("300ms");
});

test('data-motion="off" zeroes durations for its subtree only', async ({ page }) => {
  await mount(page, `<div id="on"></div><div data-motion="off"><div id="off"></div></div>`);
  expect(await dur(page, "#on")).toBe("300ms");
  expect(await dur(page, "#off")).toBe("0ms");
});

test.describe("OS prefers reduced motion", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  test("durations are zeroed", async ({ page }) => {
    await mount(page, `<div id="x"></div>`);
    expect(await dur(page, "#x")).toBe("0ms");
  });

  test('data-motion="full" on <html> opts the page back in', async ({ page }) => {
    await mount(page, `<div id="x"></div>`, { "data-motion": "full" });
    expect(await dur(page, "#x")).toBe("300ms");
  });

  test('data-motion="full" opts a subtree back in', async ({ page }) => {
    // Regression: MOTION.md documents this, but only the root case worked.
    await mount(page, `<div id="still"></div><section data-motion="full"><div id="moving"></div></section>`);
    expect(await dur(page, "#still")).toBe("0ms");
    expect(await dur(page, "#moving")).toBe("300ms");
  });

  test("a button's transition really becomes instant", async ({ page }) => {
    await mount(page, `<button id="b" class="sk-btn">Buy</button>`);
    const durations = await page.locator("#b").evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(durations.split(",").every((d) => parseFloat(d) === 0)).toBe(true);
  });
});
