import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

// THE OVERLAY TILE'S CAPTION. A feed tile (`_overlay`, the source's
// `layout: behind`) paints its caption over the image and reveals it on hover.
// Hover never fires on touch, so a hover-less device must show the caption
// without it, and keyboard focus must reveal it too. The fixture route is
// dev/blux-overlay: two tiles, the second caption holding a focusable link.
//
// Opacity is read from the caption text up to its tile, as the product of the
// computed opacities on the way (the caption box is the one that carries the
// transition). Not tagged @smoke: it waits on a hover transition.

const ROUTE = "/dev/blux-overlay";

const tiles = (page: Page) => page.locator("[data-grid-cell] > .group");

/** The product of computed opacities from `el` up to and including its tile
 *  (the `.group` ancestor), so the caption box's fade counts. */
async function captionOpacity(el: Locator): Promise<number> {
  return el.evaluate((node) => {
    let opacity = 1;
    let cur: HTMLElement | null = node as HTMLElement;
    while (cur) {
      opacity *= parseFloat(getComputedStyle(cur).opacity);
      if (cur.classList.contains("group")) break;
      cur = cur.parentElement;
    }
    return opacity;
  });
}

test("a grid row's gap is the gutter its cells give up", async ({ page }) => {
  // The gap and the cells' reserve come from one constant (#77): two cells and
  // the gap between them fill the row exactly.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(ROUTE);
  const { row, used, gap } = await page
    .locator("[data-grid-row]")
    .evaluate((el) => {
      const [a, b] = [...el.children].map((c) => c.getBoundingClientRect());
      return {
        row: el.getBoundingClientRect().width,
        used: a.width + b.width + (b.left - a.right),
        gap: b.left - a.right,
      };
    });
  expect(gap).toBeGreaterThan(0);
  expect(used).toBeCloseTo(row, 0);
});

test.describe("overlay caption on a pointer device", () => {
  test("hidden at rest, revealed on hover of its tile", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(ROUTE, { waitUntil: "networkidle" });
    const caption = tiles(page)
      .first()
      .getByText("Plain caption on the first tile.");

    // Control: at rest the caption is transparent.
    await expect.poll(() => captionOpacity(caption)).toBe(0);

    await tiles(page).first().hover();
    await expect.poll(() => captionOpacity(caption)).toBeGreaterThan(0.9);
  });
});

test.describe("overlay caption on a hover-less touch device", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("the caption is visible without hovering", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(ROUTE, { waitUntil: "networkidle" });
    expect(await page.evaluate(() => matchMedia("(hover: none)").matches)).toBe(
      true,
    );

    const caption = tiles(page)
      .first()
      .getByText("Plain caption on the first tile.");
    await expect.poll(() => captionOpacity(caption)).toBe(1);
  });
});

test.describe("overlay caption on keyboard focus", () => {
  test("Tab to the link reveals only its own tile's caption", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(ROUTE, { waitUntil: "networkidle" });

    const link = tiles(page)
      .nth(1)
      .getByRole("link", { name: "focusable link" });
    const firstCaption = tiles(page)
      .nth(0)
      .getByText("Plain caption on the first tile.");
    const secondCaption = tiles(page)
      .nth(1)
      .getByText("Caption with a", { exact: false });

    // Bounded Tab loop until the link is the focused element.
    let focused = false;
    for (let i = 0; i < 50 && !focused; i++) {
      await page.keyboard.press("Tab");
      focused = await link.evaluate((el) => el === document.activeElement);
    }
    expect(focused).toBe(true);

    await expect.poll(() => captionOpacity(secondCaption)).toBeGreaterThan(0.9);
    expect(await captionOpacity(firstCaption)).toBe(0);
  });
});
