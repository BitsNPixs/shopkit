// translateX is a physical transform. The --sk-dir multiplier (1, or -1 under
// [dir="rtl"]) has to mirror it for the tooltip, drawer and cart.
import { test, expect } from "@playwright/test";
import { mount } from "./helpers.js";

/** Horizontal distance between the tooltip bubble's centre and its host's. */
async function tooltipOffset(page, selector) {
  return page.locator(selector).evaluate((el) => {
    const host = el.getBoundingClientRect();
    const cs = getComputedStyle(el, "::after");
    const width = parseFloat(cs.width); // border-box (global box-sizing reset)
    const shift = new DOMMatrix(cs.transform).e;
    const left =
      cs.direction === "rtl" ? host.width - parseFloat(cs.right) - width : parseFloat(cs.left);
    return left + width / 2 + shift - host.width / 2;
  });
}

for (const dir of ["ltr", "rtl"]) {
  test.describe(`dir="${dir}"`, () => {
    for (const pos of ["top", "bottom"]) {
      test(`${pos} tooltip is centred on its host`, async ({ page }) => {
        // Regression: in RTL the bubble sat a full bubble-width off-centre.
        await mount(
          page,
          `<div style="padding:8rem"><button id="t" class="sk-btn" data-sk-tooltip="Add to wishlist"
             data-sk-tooltip-pos="${pos}">Host</button></div>`,
          { dir },
        );
        expect(Math.abs(await tooltipOffset(page, "#t"))).toBeLessThan(2);
      });
    }

    test("drawers start off-screen on the edge they are pinned to", async ({ page }) => {
      // Regression: in RTL they started one panel-width inside the viewport
      // and slid across it.
      await mount(
        page,
        `<dialog id="start" class="sk-drawer"><div class="sk-drawer__body">menu</div></dialog>
         <dialog id="end" class="sk-drawer sk-drawer--end"><div class="sk-drawer__body">menu</div></dialog>
         <dialog id="cart" class="sk-cart"><div class="sk-cart__body">cart</div></dialog>`,
        { dir, "data-motion": "off" },
      );
      const vw = page.viewportSize().width;

      for (const id of ["start", "end", "cart"]) {
        const dialog = page.locator(`#${id}`);
        await dialog.evaluate((d) => d.showModal());
        const open = await dialog.boundingBox();
        // The closed-state transform is where the slide begins.
        const shift = await dialog.evaluate((d) => {
          d.close();
          d.style.display = "block"; // give the closed dialog a box to measure
          const x = new DOMMatrix(getComputedStyle(d).transform).e;
          d.style.display = "";
          return x;
        });

        const pinnedLeft = open.x < vw / 2;
        // Start drawer hugs inline-start; --end and the cart hug inline-end.
        const expectLeft = (id === "start") === (dir === "ltr");
        expect(pinnedLeft, `${id} pinned to the ${expectLeft ? "left" : "right"}`).toBe(expectLeft);

        // It must start one full panel-width beyond the edge it is pinned to:
        // outward (negative x for a left-pinned panel), never across the page.
        expect(Math.sign(shift), `${id} slides in from its own edge`).toBe(pinnedLeft ? -1 : 1);
        expect(Math.abs(Math.abs(shift) - open.width), `${id} starts fully off its edge`).toBeLessThan(1);
        const pinnedEdge = pinnedLeft ? open.x : vw - (open.x + open.width);
        expect(pinnedEdge, `${id} sits flush with the viewport edge`).toBeLessThan(20);
      }
    });
  });
}

test('a dir="ltr" island inside an RTL page restores the multiplier', async ({ page }) => {
  await mount(page, `<div id="rtl"></div><div id="ltr" dir="ltr"></div>`, { dir: "rtl" });
  const dirToken = (sel) =>
    page.locator(sel).evaluate((el) => getComputedStyle(el).getPropertyValue("--sk-dir").trim());
  expect(await dirToken("#rtl")).toBe("-1");
  expect(await dirToken("#ltr")).toBe("1");
});
