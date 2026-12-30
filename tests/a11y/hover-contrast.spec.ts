import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

/**
 * Text keeps AA contrast while the pointer is on it (#81). axe audits a page at
 * rest, so a hover that fades its own label is invisible to pages.spec.ts:
 * `hover:opacity-60` shipped the footer's links at 2.70:1. axe cannot judge
 * text on a photograph either, so a `photo` case is measured at rest as well. The menu overlay
 * sits on a photograph and has its own spec, menu-wash-contrast.spec.ts.
 *
 * What a reader sees is measured: the ink through every opacity above it, over
 * the nearest painted background colour. A label on a photograph is measured
 * against the darkest pixel behind it instead (`photo`): deep teal passes on
 * white and is 3.08:1 on the CTA band's sky. WCAG 2.1 AA 1.4.3 sets the floors.
 */
const CASES = [
  { path: "/contact-us", name: "footer links", links: "footer a" },
  {
    path: "/contact-us",
    name: "the Read Reviews button",
    links: 'button[aria-expanded]:has-text("Read Reviews")',
    photo: true,
    content: true,
  },
  {
    path: "/your-first-visit",
    name: "first-visit list rows",
    links: ".visit-list-item",
    content: true,
  },
];

/** Every text run in the element: its contrast and the floor it needs. */
const measure = (root: Element, photo: number[] | null) => {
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
  const over = (top: number[], a: number, under: number[]) =>
    top.map((v, k) => v * a + under[k] * (1 - a));
  const lum = (rgb: number[]) => {
    const [r, g, b] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ancestors = (el: Element) => {
    const out: Element[] = [];
    for (let a: Element | null = el; a; a = a.parentElement) out.push(a);
    return out;
  };
  const rows = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || !n.textContent?.trim()) continue;
    const cs = getComputedStyle(el);
    const chain = ancestors(el);
    let ground = photo ?? [255, 255, 255];
    for (const a of photo ? [] : [...chain].reverse()) {
      const bg = rgba(getComputedStyle(a).backgroundColor);
      ground = over(bg.rgb, bg.a, ground);
    }
    const fade = chain.reduce(
      (o, a) => o * Number(getComputedStyle(a).opacity),
      1,
    );
    const ink = rgba(cs.color);
    const [hi, lo] = [
      lum(over(ink.rgb, ink.a * fade, ground)),
      lum(ground),
    ].sort((x, y) => y - x);
    const px = parseFloat(cs.fontSize);
    rows.push({
      text: n.textContent.trim().slice(0, 40),
      ratio: (hi + 0.05) / (lo + 0.05),
      need: px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700) ? 3 : 4.5,
    });
  }
  return rows;
};

/** The hover style has arrived. Reduced motion leaves a 0.01ms transition, not
 *  none, so a read right after `:hover` matches can still get the resting ink. */
const settled = (link: Locator) =>
  link.evaluate(async (a) => {
    await new Promise(requestAnimationFrame);
    await Promise.all(
      a.getAnimations({ subtree: true }).map((t) => t.finished.catch(() => {})),
    );
  });

/** The darkest pixel painted behind the element's text, which is hidden while
 *  the screenshot is taken. Dark is worst: every ink here is darker than its
 *  ground. */
async function darkestBehind(page: Page, link: Locator): Promise<number[]> {
  const clip = await link.evaluate((root) => {
    const text = document
      .createTreeWalker(root, NodeFilter.SHOW_TEXT, (n) =>
        n.textContent?.trim()
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP,
      )
      .nextNode()!;
    const range = document.createRange();
    range.selectNodeContents(text);
    const { x, y, width, height } = range.getBoundingClientRect();
    const el = text.parentElement!;
    el.style.setProperty("visibility", "hidden");
    return { x, y, width, height };
  });
  const shot = (await page.screenshot({ clip })).toString("base64");
  return link.evaluate(async (root, src) => {
    for (const el of root.querySelectorAll<HTMLElement>("[style]"))
      el.style.removeProperty("visibility");
    const img = new Image();
    img.src = `data:image/png;base64,${src}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [img.width, img.height];
    const g = canvas.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const { data } = g.getImageData(0, 0, img.width, img.height);
    let worst = [255, 255, 255];
    const weight = ([r, gr, b]: number[]) =>
      0.2126 * r ** 2.2 + 0.7152 * gr ** 2.2 + 0.0722 * b ** 2.2;
    for (let i = 0; i < data.length; i += 4) {
      const px = [data[i], data[i + 1], data[i + 2]];
      if (weight(px) < weight(worst)) worst = px;
    }
    return worst;
  }, shot);
}

/** The closing band's photograph is there and decoded. It is lazy, and without
 *  it the ground is white, which every ink here passes on. */
async function photoLoaded(link: Locator) {
  await link.scrollIntoViewIfNeeded();
  await expect
    .poll(
      () =>
        link.evaluate(async (el) => {
          const photo = [
            ...(el.closest("section")?.querySelectorAll("img") ?? []),
          ].find((img) => img.getBoundingClientRect().width >= innerWidth);
          if (!photo?.complete || !photo.naturalWidth) return false;
          await photo.decode();
          return true;
        }),
      { message: "the photograph behind the label" },
    )
    .toBe(true);
}

// A label on a photograph moves over the picture as the width changes, so those
// cases run on narrow phones too: at 375 "Read Reviews" sat on trees, 1.16:1.
// This reads the ground only: the pale footer wave drawn over a label passes.
for (const { path, name, links, photo, content } of CASES) {
  for (const width of [...(photo ? [320, 360, 375] : []), 390, 900, 1440]) {
    test(
      `${name} hold AA while hovered${photo ? " and at rest" : ""} @${width}`,
      // The band's photo and the first-visit list are Prismic content, and
      // publishing must not turn the merge gate red, so those run nightly.
      { tag: content ? [] : "@smoke" },
      async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path, { waitUntil: "networkidle" });
        const all = page.locator(links);
        let measured = 0;
        for (let i = 0; i < (await all.count()); i++) {
          const link = all.nth(i);
          if (!(await link.textContent())?.trim()) continue;
          if (photo) await photoLoaded(link);
          for (const state of photo ? ["at rest", "hovered"] : ["hovered"]) {
            if (state === "hovered") await link.hover();
            else await page.mouse.move(0, 0);
            await expect
              .poll(() => link.evaluate((a) => a.matches(":hover")))
              .toBe(state === "hovered");
            await settled(link);
            const ground = photo ? await darkestBehind(page, link) : null;
            for (const r of await link.evaluate(measure, ground)) {
              measured++;
              expect
                .soft(r.ratio, `"${r.text}" ${state} needs ${r.need}:1`)
                .toBeGreaterThanOrEqual(r.need);
            }
          }
        }
        expect(measured, `${name} measured`).toBeGreaterThan(0);
      },
    );
  }
}
