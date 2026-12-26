import { expect, test } from "@playwright/test";

/**
 * The menu overlay's contrast, measured on the pixels a reader actually sees.
 *
 * This exists because `pages.spec.ts` structurally CANNOT catch it, twice over:
 *
 *  1. The overlay is closed on load, so axe never walks it. Every page in that
 *     suite audits a document in which this dialog does not exist.
 *  2. Even opened, axe's color-contrast rule gives up on a `background-image`
 *     ground — it can determine a background COLOUR, not a gradient composited
 *     over a photograph — and returns "incomplete", which is not a violation.
 *     The wash is exactly that: a 92%-opaque flat colour over /menu-beach.jpg.
 *
 * So the menu sat at 2.85-2.96:1 on white text — all nine links, at both
 * widths — through an a11y suite that was green, and through a design review.
 * The audit that finally surfaced it reported it as a defect of the two pills;
 * measuring showed it was the entire overlay.
 *
 * The mechanism here is the one the wash requires: rebuild `background-size:
 * cover` on a canvas, composite the wash over it at its real alpha, and take
 * the WORST pixel under each link's box. That is deliberately conservative —
 * the box includes padding where no glyph sits, so a real glyph's ground is
 * never worse than what this asserts.
 *
 * Failing this means the wash, the photo, or a link's ink or type size moved.
 * Do not relax the thresholds; they are WCAG 2.1 AA (1.4.3), not a house
 * preference.
 */

const WIDTHS = [390, 1440];

/* This file used to also assert a MIN_PILL_VISIBILITY floor on the close
 * button's coloured press disc, against the same composited ground. Markup
 * round I1 pin #3 removed that disc outright — Tim asked for it "totally gone"
 * after it kept showing on :active — so the assertion measured an element that
 * no longer exists and failed on a null. If the disc is ever reinstated,
 * restore the visibility floor with it: the coupling it caught — darkening the
 * wash to the pill's own colour leaves every link assertion here green and the
 * affordance gone — comes back the moment the disc does. */

type Row = {
  label: string;
  fontPx: number;
  worst: number;
  bold: boolean;
};

const measure = async (only: number | null) => {
  const lum = ([r, g, b]: number[]) => {
    const f = (c: number) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a: number[], b: number[]) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };

  const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
  const bg = getComputedStyle(dialog).backgroundImage;
  const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/)!;
  const washRGB = [Number(m[1]), Number(m[2]), Number(m[3])];
  const washA = m[4] === undefined ? 1 : Number(m[4]);
  const photoURL = (bg.match(/url\("([^"]+)"\)/) || [])[1];

  const W = dialog.clientWidth;
  const H = dialog.clientHeight;

  const img = new Image();
  img.src = photoURL;
  await img.decode();

  // `background-size: cover; background-position: 50%`, reproduced exactly.
  const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  const data = g.getImageData(0, 0, W, H).data;

  const composite = (x: number, y: number) => {
    const i = (W * y + x) << 2;
    return [0, 1, 2].map((k) =>
      Math.round(washRGB[k] * washA + data[i + k] * (1 - washA)),
    );
  };

  // A link's own ink and fill, resolved through a canvas so any CSS colour
  // syntax lands as sRGB bytes, then laid over whatever is under it.
  const probe = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true })!;
  const rgba = (css: string) => {
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = css;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    return { rgb: [r, g, b], a: a / 255 };
  };
  const over = (top: { rgb: number[]; a: number }, under: number[]) =>
    [0, 1, 2].map((k) => top.rgb[k] * top.a + under[k] * (1 - top.a));

  const rows: Row[] = [];
  for (const [i, a] of Array.from(dialog.querySelectorAll("a")).entries()) {
    if (only !== null && i !== only) continue;
    const label = (a.textContent || "").trim();
    if (!label) continue;
    const r = a.getBoundingClientRect();
    const cs = getComputedStyle(a);
    const ink = rgba(cs.color);
    const fill = rgba(cs.backgroundColor);
    let worst = Infinity;
    for (
      let y = Math.max(0, Math.ceil(r.top));
      y < Math.min(H, r.bottom);
      y += 2
    ) {
      for (
        let x = Math.max(0, Math.ceil(r.left));
        x < Math.min(W, r.right);
        x += 2
      ) {
        const ground = over(fill, composite(x, y));
        const v = ratio(over(ink, ground), ground);
        if (v < worst) worst = v;
      }
    }
    rows.push({
      label: label.slice(0, 30),
      fontPx: parseFloat(cs.fontSize),
      bold: Number(cs.fontWeight) >= 700,
      worst: Math.round(worst * 100) / 100,
    });
  }

  return { rows, washRGB, washA };
};

// WCAG 2.1 AA 1.4.3: large text (>=24px, or >=18.66px bold) needs 3.0:1,
// everything else 4.5:1. The mobile pill labels are 15px — the reason the
// wash could not simply stay a lighter tone.
const floor = (r: Row) =>
  r.fontPx >= 24 || (r.bold && r.fontPx >= 18.66) ? 3.0 : 4.5;

for (const width of WIDTHS) {
  test(
    `the open menu holds AA on every link @${width}`,
    { tag: "@smoke" },
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      // Reduce, so nothing is sampled mid-fade — a half-opaque link would blend
      // toward the wash and report a spurious failure. It is also the honest
      // baseline: this is exactly the surface a motion-averse visitor gets.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/", { waitUntil: "networkidle" });
      await page.getByLabel("Open menu").click();
      await expect(page.getByRole("dialog")).toBeVisible();

      const { rows } = await page.evaluate(measure, null);

      // Guard the guard: with no links measured, a per-link loop would pass
      // vacuously.
      expect(rows.length, "links measured in the overlay").toBeGreaterThan(0);

      for (const r of rows) {
        const need = floor(r);
        expect(
          r.worst,
          `"${r.label}" at ${r.fontPx}px needs ${need}:1 on the menu wash`,
        ).toBeGreaterThanOrEqual(need);
      }
    },
  );

  test(
    `the open menu holds AA on every link while it is hovered @${width}`,
    { tag: "@smoke" },
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/", { waitUntil: "networkidle" });
      await page.getByLabel("Open menu").click();
      const links = page.getByRole("dialog").locator("a");
      await expect(links.first()).toBeVisible();

      let changed = 0;
      let measured = 0;
      for (let i = 0; i < (await links.count()); i++) {
        const link = links.nth(i);
        if (!(await link.textContent())?.trim()) continue;
        const ink = () => link.evaluate((a) => getComputedStyle(a).color);
        const rest = await ink();
        await link.hover();
        await expect
          .poll(() => link.evaluate((a) => a.matches(":hover")))
          .toBe(true);
        // Reduced motion leaves a 0.01ms transition, not none: let it finish.
        await link.evaluate(async (a) => {
          await new Promise(requestAnimationFrame);
          await Promise.all(
            a
              .getAnimations({ subtree: true })
              .map((t) => t.finished.catch(() => {})),
          );
        });
        const {
          rows: [row],
        } = await page.evaluate(measure, i);
        if ((await ink()) !== rest) changed++;
        measured++;
        expect(
          row.worst,
          `"${row.label}" hovered, at ${row.fontPx}px, needs ${floor(row)}:1 on the menu wash`,
        ).toBeGreaterThanOrEqual(floor(row));
      }
      expect(measured, "links measured in the overlay").toBeGreaterThan(0);
      // The control: Playwright's hover reaches the links' hover styles at all.
      expect(changed, "links whose ink answers a hover").toBeGreaterThan(0);
    },
  );
}
