import { test, expect, type Page } from "@playwright/test";

// No page may be wider than the screen, and no text a visitor can see
// may run past the right edge. Ported from williamson-construction-co
// tests/smoke/mobile-overflow.spec.ts (reddoorla/williamson-construction-co#46),
// itself from medical-solutions-of-texas (reddoorla/medical-solutions-of-texas#100)
// by way of vineyard-custom-homes (reddoorla/vineyard-custom-homes#108), for
// P1-90 (reddoorla/reddoor-maintenance#1876). On 2026-11-01 /services was
// 1132px wide at 1024: ServiceCategoryBand's two 640px tracks made the page
// scroll sideways from 992 to 1239. From 1240 to 1279 the two cards fitted, but
// flush with the screen, 0-20px from its edges. The band is one column from 992
// to 1279 now, so 992, 1024, 1100 and 1279 sit inside it and 1280 is the first
// two-column width. `mobile-ux.spec.ts` already covers 360-430.
//
// A plain desktop context at the device width, because Chromium's mobile
// emulation zooms the page out to fit and hides the overflow. Three changes
// from MSOT's check. Only text that straddles the edge counts: text wholly past
// it is a closed menu or a carousel slide parked off-screen, not a cut. Text the
// browser does not paint (hidden, or opacity 0) is skipped. And so is a line
// the ancestors that clip it leave nothing of: the sr-only pattern, and a
// slider's parked slides, run past the edge in layout but are never seen. A box
// the visitor can scroll (overflow auto or scroll) hides nothing they can
// scroll to.
//
// Not tagged @smoke: `measure()` reads layout rects, which this repo's
// CLAUDE.md ("`@smoke` is earned") keeps out of the gate. It runs with
// `pnpm test:scaffold` / `pnpm test:e2e`.

// One page per template (plus the two long-worded titles), the list tests/a11y/pages.spec.ts and
// mobile-ux.spec.ts audit (tests/smoke/routes.ts holds only `/`).
const ROUTES = [
  "/",
  "/your-first-visit",
  "/our-team",
  "/services",
  "/ask-the-doctor",
  "/contact-us",
  "/services/invisalign",
  // The longest single words in a 56/140px service title: "Reconstruction" ran
  // off the screen at 320-425 and 992-1091, "Discoloration" at 320-374 (measured at 320 and 360).
  "/services/full-reconstruction",
  "/services/tooth-discoloration",
  "/questions/how-to-stop-a-toothache-fast",
  "/team-members/dr-robert-quan",
];
const WIDTHS = [320, 390, 768, 820, 992, 1024, 1100, 1279, 1280];

async function gotoLoaded(page: Page, path: string, hydrated = true) {
  // Reduced motion, so scroll reveals do not hold below-the-fold text at
  // opacity 0 at load (the visibility check would skip it, and a cut there
  // would pass). @reddoorla/maintenance 0.90.1 and later already set it in
  // `contextOptions.reducedMotion`; this call is a redundant safeguard.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const res = await page.goto(path, { waitUntil: "load" });
  // An unpublished page would otherwise measure the error page and pass.
  expect(res?.ok(), `${path} answered ${res?.status()}`).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  if (!hydrated) return;
  // Measure the hydrated page. Before hydration the viewport store reads its
  // server default (1024) at every width, so a Slider was laid out for that
  // width (#119, fixed since; its sizes are CSS now). Measured at `load`,
  // /your-first-visit at 768 and 820 went red on 6 of 6 dev-server runs and 0
  // of 40 preview runs: a race, not a signal.
  // SvelteKit sets `history.scrollRestoration` to "manual" in `_start_router()`,
  // which runs only once `_hydrate()` has returned (kit 3.1.0, client.js
  // `start`); on a fresh load nothing sets it earlier. Two frames then let the
  // effects that hydration scheduled (the viewport store's commit) render.
  await page.waitForFunction(() => history.scrollRestoration === "manual");
  await page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      ),
  );
}

function measure(page: Page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const cut: string[] = [];
    // Whether a box forms a containing block for absolute and fixed
    // descendants other than by `position`: a transform in any of its forms,
    // filter or backdrop-filter, preserve-3d, paint/layout containment
    // (content-visibility: auto applies both), or will-change naming one.
    const formsBlock = (cs: CSSStyleDeclaration) =>
      cs.transform !== "none" ||
      cs.translate !== "none" ||
      cs.rotate !== "none" ||
      cs.scale !== "none" ||
      cs.perspective !== "none" ||
      cs.filter !== "none" ||
      cs.backdropFilter !== "none" ||
      cs.transformStyle === "preserve-3d" ||
      cs.contentVisibility === "auto" ||
      /paint|layout|strict|content/.test(cs.contain) ||
      /transform|translate|rotate|scale|perspective|filter/.test(cs.willChange);
    // The next box up in the flat tree: a slotted node climbs into its slot, and
    // a shadow tree's top climbs out to its host. (A closed shadow root hides
    // its slots from page script, so its clips are not seen.)
    const up = (a: Element): Element | null =>
      a.assignedSlot ??
      a.parentElement ??
      (a.parentNode instanceof ShadowRoot ? a.parentNode.host : null);
    // clip-path and mask-image clip whatever they paint, out-of-flow boxes
    // included, so they apply on every ancestor. Both are taken at the border
    // box: a mask paints nothing outside it, and clip-path is narrowed only for
    // an inset() with no negative inset (`inset(0 -100vmax)` reaches past the
    // box); any other shape leaves the line as it is.
    const clipsToBorderBox = (cs: CSSStyleDeclaration) =>
      cs.maskImage !== "none" ||
      (/^inset\(/.test(cs.clipPath) && !cs.clipPath.includes("-"));
    // How far right a line box can be seen, or null when none of it can be seen
    // on the screen. Each ancestor that clips narrows the line, axis by axis:
    // overflow hidden and clip and paint containment show only the ancestor's
    // padding box, which leaves nothing of the sr-only pattern's 1px box or of a
    // slider's parked slides. auto and scroll let the visitor scroll anything in
    // the box's scrollable extent into view, so past one of those the line can
    // sit anywhere in its box. Overflow and containment do not apply to plain
    // inline boxes. A clipping ancestor only clips boxes whose containing block
    // it is or contains. display: contents boxes have no rect. The returned edge
    // is the line's own right edge, so text cut by a full-width clipping section
    // still fails, except where the line's own block container ends it in an
    // ellipsis (text-overflow, Tailwind's `truncate`): there the text ends where
    // the clip does.
    const seen = (start: Element, line: DOMRect): number | null => {
      let [x0, x1, y0, y1] = [line.left, line.right, line.top, line.bottom];
      let end = line.right;
      // The block container whose inline content the line is: the only box
      // whose text-overflow draws an ellipsis on it.
      let blockOf: Element | null = start;
      while (
        blockOf &&
        /^(inline|contents)$/.test(getComputedStyle(blockOf).display)
      ) {
        blockOf = up(blockOf);
      }
      // An absolute box skips static ancestors up to its containing block; a
      // fixed box skips everything up to an ancestor that forms one by
      // transform, filter or containment (usually none: then nothing clips it).
      let escaped: "" | "absolute" | "fixed" = "";
      for (let a: Element | null = start; a && a !== document.body; a = up(a)) {
        const cs = getComputedStyle(a);
        if (cs.display === "contents") continue;
        const b = a.getBoundingClientRect();
        if (clipsToBorderBox(cs)) {
          [x0, x1] = [Math.max(x0, b.left), Math.min(x1, b.right)];
          [y0, y1] = [Math.max(y0, b.top), Math.min(y1, b.bottom)];
        }
        const block = formsBlock(cs);
        const containing =
          escaped === "fixed"
            ? block
            : escaped === "absolute"
              ? cs.position !== "static" || block
              : true;
        if (containing && cs.display !== "inline") {
          escaped = "";
          // The padding box, which overflow and paint containment clip to.
          const pl = b.left + a.clientLeft;
          const pt = b.top + a.clientTop;
          const [pr, pb] = [pl + a.clientWidth, pt + a.clientHeight];
          const scrolls = (o: string) => o === "auto" || o === "scroll";
          const paint =
            /paint|strict|content/.test(cs.contain) ||
            cs.contentVisibility === "auto";
          const xBefore = x1;
          if (scrolls(cs.overflowX)) {
            const l = pl - a.scrollLeft;
            if (Math.min(x1, l + a.scrollWidth) - Math.max(x0, l) <= 1)
              return null;
            [x0, x1] = [pl, pr];
          } else if (cs.overflowX !== "visible" || paint) {
            [x0, x1] = [Math.max(x0, pl), Math.min(x1, pr)];
          }
          if (scrolls(cs.overflowY)) {
            const t = pt - a.scrollTop;
            if (Math.min(y1, t + a.scrollHeight) - Math.max(y0, t) <= 1)
              return null;
            [y0, y1] = [pt, pb];
          } else if (cs.overflowY !== "visible" || paint) {
            [y0, y1] = [Math.max(y0, pt), Math.min(y1, pb)];
          }
          if (
            a === blockOf &&
            cs.textOverflow !== "clip" &&
            cs.overflowX !== "visible" &&
            x1 < xBefore - 1
          ) {
            end = Math.min(end, x1);
          }
        } else if (containing) {
          escaped = "";
        }
        if (x1 - x0 <= 1 || y1 - y0 <= 1) return null;
        if (cs.position === "fixed") escaped = "fixed";
        else if (cs.position === "absolute") escaped = "absolute";
      }
      // What the ancestors leave of it must also be on the screen.
      return x0 < vw - 1 && x1 > 1 ? end : null;
    };
    // Every text node, inside open shadow roots too.
    const texts: Text[] = [];
    const collect = (root: Node) => {
      const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      );
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (n instanceof Text) texts.push(n);
        else if (n instanceof Element && n.shadowRoot) collect(n.shadowRoot);
      }
    };
    collect(document.body);
    for (const n of texts) {
      if (!n.textContent?.trim()) continue;
      const el =
        n.parentElement ??
        (n.parentNode instanceof ShadowRoot ? n.parentNode.host : null);
      if (
        !el ||
        !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
      )
        continue;
      // Text the page marks inert is out of use: a carousel's peeking
      // next slide (a designed peek, not a cut), or a parked panel.
      if (el.closest("[inert]")) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      // A slotted text node is laid out inside its slot, so its clips start there.
      const start = n.assignedSlot ?? el;
      // A line counts when some of it can be seen on the screen and it
      // straddles the right edge.
      const cuts = [...range.getClientRects()].some((r) => {
        const end = seen(start, r);
        return end !== null && end > vw + 1 && r.left < vw - 1;
      });
      if (cuts)
        cut.push(
          `<${el.tagName.toLowerCase()}> "${n.textContent.trim().slice(0, 60)}"`,
        );
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: vw,
      cut,
    };
  });
}

for (const width of WIDTHS) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const path of ROUTES) {
      test(`${path} has no horizontal overflow`, async ({ page }) => {
        await gotoLoaded(page, path);
        const { scrollWidth, clientWidth, cut } = await measure(page);
        expect(
          scrollWidth,
          `page is wider than ${clientWidth}px`,
        ).toBeLessThanOrEqual(clientWidth);
        expect(cut, `text cut off at the ${clientWidth}px edge`).toEqual([]);
      });
    }
  });
}

// The layout before (or without) JavaScript. The team Slider used to choose its
// cell width in script, so the server drew the 1024 row at every width and cut
// "Dr. Robert Quan" at the screen edge at 480, 600, 767, 768 and 820 (#119).
// Its sizes are CSS breakpoints now, so the server's markup is the final layout.
test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  for (const width of [390, 480, 600, 767, 768, 820]) {
    test.describe(`at ${width}px`, () => {
      test.use({ viewport: { width, height: 800 } });
      for (const path of ["/", "/your-first-visit"]) {
        test(`${path} has no horizontal overflow`, async ({ page }) => {
          await gotoLoaded(page, path, false);
          // Hydration marks the next slide, peeking in at the edge, `inert`,
          // and measure() skips it as a designed peek. The server cannot know
          // which slide that is, so mark it here. That these boxes are the
          // hydrated ones is the next describe's check.
          await page
            .locator('[aria-roledescription="slide"]')
            .evaluateAll((slides) => {
              const vw = document.documentElement.clientWidth;
              // Never the first: it is the slide on show.
              for (const s of slides.slice(1)) {
                const r = s.getBoundingClientRect();
                if (r.left > 0 && r.right > vw + 1)
                  s.toggleAttribute("inert", true);
              }
            });
          const { scrollWidth, clientWidth, cut } = await measure(page);
          expect(
            scrollWidth,
            `page is wider than ${clientWidth}px`,
          ).toBeLessThanOrEqual(clientWidth);
          expect(cut, `text cut off at the ${clientWidth}px edge`).toEqual([]);
        });
      }
    });
  }
});

// The server's slider and the hydrated one must be the same boxes: a cell that
// changes size when the script arrives moves the page under the reader. Both
// pages' sliders are compared, every cell.
test.describe("a slider's server layout is its hydrated layout", () => {
  for (const path of ["/", "/your-first-visit"])
    for (const width of [390, 480, 600, 768, 820, 900, 1100, 1440]) {
      test(`${path} at ${width}px`, async ({ browser }) => {
        const boxOf = async (javaScriptEnabled: boolean) => {
          const context = await browser.newContext({
            javaScriptEnabled,
            reducedMotion: "reduce",
            viewport: { width, height: 800 },
          });
          const page = await context.newPage();
          await gotoLoaded(page, path, javaScriptEnabled);
          const boxes = await page
            .locator('[aria-roledescription="slide"]')
            .evaluateAll((cells) =>
              cells.map((c) => {
                const r = c.getBoundingClientRect();
                return [r.left, r.width].map(Math.round);
              }),
            );
          await context.close();
          return boxes;
        };
        const server = await boxOf(false);
        expect(server.length, "the page has a slider").toBeGreaterThan(0);
        expect(server).toEqual(await boxOf(true));
      });
    }
});
