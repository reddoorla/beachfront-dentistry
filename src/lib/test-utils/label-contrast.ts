// Test support only: the contrast a control's label has at rest and on hover,
// computed from the classes it renders with. jsdom resolves no stylesheet, so
// this reads Tailwind colour utilities and app.css's `@theme` tokens. It
// asserts nothing about which colours they are.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/** The theme's colours, read from app.css's `@theme` block (cwd-relative:
 *  under jsdom `import.meta.url` is not a file: URL). */
const THEME: Record<string, string> = (() => {
  const css = readFileSync(resolve(process.cwd(), "src/app.css"), "utf8");
  const body = /@theme\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
  const out: Record<string, string> = {};
  for (const m of body.matchAll(
    /--color-([a-z0-9-]+):\s*(#[0-9a-f]{6}|white|black)\s*;/gi,
  )) {
    out[m[1]] =
      m[2] === "white" ? "#ffffff" : m[2] === "black" ? "#000000" : m[2];
  }
  return out;
})();

export type Rgb = [number, number, number];

const over = (top: Rgb, alpha: number, ground: Rgb) =>
  top.map((v, i) => alpha * v + (1 - alpha) * ground[i]) as Rgb;

/** An element's inline `rgb(r, g, b)` colour. */
export function rgbOf(css: string): Rgb {
  const m = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(css);
  if (!m) throw new Error(`"${css}" is not an opaque rgb()`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** A `text-`/`bg-` class's colour and alpha: a theme token or an arbitrary
 *  `[#rrggbb]` / `[#rrggbbaa]`, with any `/<pct>`. Anything else
 *  (`text-[15px]`, `bg-transparent`) is not a colour. */
function colour(cls: string, utility: "text" | "bg") {
  const m = new RegExp(
    `^${utility}-(?:\\[(#[0-9a-f]{6})([0-9a-f]{2})?\\]|([a-z][a-z0-9-]*))(?:/(\\d+))?$`,
    "i",
  ).exec(cls);
  const hex = m && (m[1] ?? THEME[m[3]]);
  if (!m || !hex) return undefined;
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
  const alpha =
    (m[2] ? parseInt(m[2], 16) / 255 : 1) *
    (m[4] === undefined ? 1 : Number(m[4]) / 100);
  return { rgb, alpha };
}

/** WCAG 2.x contrast between two sRGB colours. */
function contrast(a: Rgb, b: Rgb): number {
  const luminance = (rgb: Rgb) => {
    const [r, g, bl] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** A control's label against its own fill over `ground`, at rest and on hover.
 *  The hover fill replaces the rest fill, the hover ink falls back to the rest
 *  ink, and an `opacity-*` fades label and fill together toward the ground. */
export function labelContrast(className: string, ground: Rgb) {
  const under = (variant: string) =>
    className.split(/\s+/).flatMap((c) => {
      const at = c.lastIndexOf(":");
      return c.slice(0, Math.max(at, 0)) === variant ? [c.slice(at + 1)] : [];
    });
  const first = <T>(variant: string, read: (c: string) => T | undefined) =>
    [variant, ""]
      .flatMap(under)
      .map(read)
      .find((v) => v !== undefined);
  const fade = (c: string) => {
    const m = /^opacity-(\d+)$/.exec(c);
    return m ? Number(m[1]) / 100 : undefined;
  };
  const measure = (variant: string) => {
    const fill = first(variant, (c) => colour(c, "bg"));
    const ink = first(variant, (c) => colour(c, "text"));
    if (!ink) return NaN;
    const box = fill ? over(fill.rgb, fill.alpha, ground) : ground;
    const label = over(ink.rgb, ink.alpha, box);
    const alpha = first(variant, fade) ?? 1;
    return contrast(over(label, alpha, ground), over(box, alpha, ground));
  };
  return { rest: measure(""), hover: measure("hover") };
}
