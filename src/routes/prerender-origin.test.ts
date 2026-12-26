import { describe, it, expect, vi } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

// robots.txt, sitemap.xml and every prerendered page are built with kit 3's
// placeholder origin, "http://sveltekit-prerender" (paths.origin is not set:
// sveltekit.config.js says why). Each absolute URL they emit must go through
// $lib/seo's siteOrigin, which puts the build's production URL in its place.
// Kit 2 took that from prerender.origin, so these routes read url.origin
// directly; a revert to that builds green and ships the placeholder in the
// production sitemap, robots.txt and JSON-LD (measured on #90's review: 82
// files). In vitest the build has no URL, so the build origin is fixed here
// through the mock.
vi.mock("$lib/seo", async (importOriginal) => {
  const actual = await importOriginal<typeof import("$lib/seo")>();
  return {
    ...actual,
    siteOrigin: (url: Pick<URL, "origin"> | string) =>
      actual.siteOrigin(url, "https://beachfrontdentistry.com"),
  };
});

// The sitemap reads Prismic; the same mock convention as its own server.test.ts.
vi.mock("$lib/prismicio", () => ({
  createClient: () => ({
    getAllByType: async (type: string) =>
      type === "page" ? [{ uid: "home" }, { uid: "about" }] : [],
  }),
  isPlaceholderRepo: false,
  isFrozenSite: false,
}));
vi.mock("$lib/blux-frozen/load", () => ({ frozenUids: () => [] }));

const robots = await import("./robots.txt/+server");
const sitemap = await import("./sitemap.xml/+server");

const PLACEHOLDER = "http://sveltekit-prerender";
const src = join(import.meta.dirname, "..");

describe("prerendered while the build had a production URL", () => {
  it("robots.txt names the production sitemap, not the placeholder", async () => {
    const res = await (robots.GET as unknown as (e: { url: URL }) => Response)({
      url: new URL(`${PLACEHOLDER}/robots.txt`),
    });
    const body = await res.text();
    expect(body).toContain(
      "Sitemap: https://beachfrontdentistry.com/sitemap.xml",
    );
    expect(body).not.toContain(PLACEHOLDER);
  });

  it("sitemap.xml lists production URLs only, not the placeholder", async () => {
    const res = await (
      sitemap.GET as unknown as (e: {
        fetch: typeof fetch;
        url: URL;
      }) => Promise<Response>
    )({ fetch, url: new URL(`${PLACEHOLDER}/sitemap.xml`) });
    const xml = await res.text();
    const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(
      ([, loc]) => loc,
    );
    expect(locs).toContain("https://beachfrontdentistry.com/about");
    expect(
      locs.filter((loc) => !loc.startsWith("https://beachfrontdentistry.com/")),
    ).toEqual([]);
  });
});

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (
      /\.(svelte|ts|js)$/.test(entry) &&
      !/\.(test|spec)\.ts$/.test(entry)
    )
      out.push(full);
  }
  return out;
}

// Where a source file builds an origin from kit's url. Two reads are not
// origins put into output: $lib/seo's own siteOrigin, and PrismicPreview
// comparing a navigation's origin with the current one.
const ALLOWED = new Set(["lib/seo.ts", "lib/components/PrismicPreview.svelte"]);

type Mode = "code" | "block" | "html";

/** The source with every comment blanked to spaces, line by line. A block
 *  comment (slash-star or <!-- -->) stays open across lines, so a JSDoc
 *  continuation line is masked, while "* url.origin" in code outside any
 *  block is kept. A line comment is a line whose first non-space text is a
 *  double slash; a double slash inside a string such as "https://" is not one.
 *  Quotes are tracked per line, so a slash-star inside a string does not open
 *  a block. */
function maskComments(source: string): string[] {
  let mode: Mode = "code";
  return source.split("\n").map((line) => {
    if (mode === "code" && /^\s*\/\//.test(line)) return "";
    let out = "";
    let quote: string | null = null;
    let i = 0;
    while (i < line.length) {
      if (mode === "block") {
        if (line.startsWith("*/", i)) {
          mode = "code";
          out += "  ";
          i += 2;
        } else {
          out += " ";
          i += 1;
        }
        continue;
      }
      if (mode === "html") {
        if (line.startsWith("-->", i)) {
          mode = "code";
          out += "   ";
          i += 3;
        } else {
          out += " ";
          i += 1;
        }
        continue;
      }
      const c = line[i];
      if (quote !== null) {
        out += c;
        if (c === "\\") {
          out += line[i + 1] ?? "";
          i += 2;
          continue;
        }
        if (c === quote) quote = null;
        i += 1;
        continue;
      }
      if (c === '"' || c === "'" || c === "\u0060") {
        quote = c;
        out += c;
        i += 1;
        continue;
      }
      // A trailing line comment opens nothing, but keeps its text: in markup
      // `Home // {page.url.origin}` is a real read.
      if (line.startsWith("//", i) && /\s/.test(line[i - 1] ?? ""))
        return out + line.slice(i);
      if (line.startsWith("/*", i)) {
        mode = "block";
        out += "  ";
        i += 2;
        continue;
      }
      if (line.startsWith("<!--", i)) {
        mode = "html";
        out += "    ";
        i += 4;
        continue;
      }
      out += c;
      i += 1;
    }
    return out;
  });
}

/** 1-based line numbers of code that reads url.origin outside any comment.
 *  A read measured by its length (url.origin.length) is not an origin. */
function originReads(source: string): number[] {
  return maskComments(source).flatMap((line, i) =>
    /\burl\.origin\b(?!\.length\b)/.test(line) ? [i + 1] : [],
  );
}

describe("every absolute URL in prerendered output takes siteOrigin", () => {
  it("reads no url.origin outside siteOrigin, except to measure it", () => {
    const offenders = walk(src).flatMap((file) => {
      const rel = relative(src, file).split("\\").join("/");
      if (ALLOWED.has(rel)) return [];
      const lines = readFileSync(file, "utf8").split("\n");
      return originReads(lines.join("\n")).map(
        (n) => `${rel}:${n}: ${lines[n - 1].trim()}`,
      );
    });
    expect(offenders).toEqual([]);
  });

  it("sees a url.origin read when there is one (the instrument's control)", () => {
    expect(originReads("jsonLd={practiceJsonLd(page.url.origin)}")).toEqual([
      1,
    ]);
    expect(originReads("page.url.href.slice(page.url.origin.length)")).toEqual(
      [],
    );
  });

  it("a JSDoc continuation line naming url.origin is not reported", () => {
    const src = [
      "/**",
      " * the sitemap reads page.url.origin for its host",
      " */",
      "const x = 1;",
    ].join("\n");
    expect(originReads(src)).toEqual([]);
  });

  it("a code line beginning '* url.origin.length2' outside a block is reported", () => {
    const src = ["const n = 1;", "  * page.url.origin.length2"].join("\n");
    expect(originReads(src)).toEqual([2]);
  });

  it("a line comment is masked, but a double slash inside a string is not a comment", () => {
    expect(originReads("// page.url.origin is not read here")).toEqual([]);
    expect(
      originReads('const u = "https://"; const o = page.url.origin;'),
    ).toEqual([1]);
  });

  it("a trailing line comment cannot open a block that hides later code", () => {
    const src = ["foo(); // see /dev/*", "const o = page.url.origin;"];
    expect(originReads(src.join("\n"))).toEqual([2]);
  });

  it("an HTML comment in markup is masked", () => {
    expect(originReads("<!-- {page.url.origin} -->\n<p>x</p>")).toEqual([]);
  });

  it("a block comment's close ends the mask, so code after it is read", () => {
    const src = ["/* note */ const o = page.url.origin;"].join("\n");
    expect(originReads(src)).toEqual([1]);
  });

  it("builds the sitemap, the practice JSON-LD and the share links on siteOrigin", () => {
    const read = (rel: string) => readFileSync(join(src, rel), "utf8");
    expect(read("routes/sitemap.xml/+server.ts")).toMatch(
      /=\s*siteOrigin\(url\)/,
    );
    expect(read("routes/robots.txt/+server.ts")).toMatch(
      /\$\{siteOrigin\(url\)\}\/sitemap\.xml/,
    );
    expect(read("routes/+layout.svelte")).toMatch(
      /practiceJsonLd\(siteOrigin\(page\.url\)\)/,
    );
    expect(read("lib/components/ProductDetail.svelte")).toMatch(
      /pageUrl = \$derived\(\s*siteOrigin\(page\.url\)/,
    );
  });
});

describe("slices never read the page URL directly", () => {
  it("no file under src/lib/slices imports $app/state or $app/stores", () => {
    const slices = walk(join(src, "lib", "slices"));
    expect(slices.length).toBeGreaterThan(0);
    const offenders = slices.flatMap((file) =>
      /["']\$app\/(state|stores)["']/.test(readFileSync(file, "utf8"))
        ? [relative(src, file)]
        : [],
    );
    expect(
      offenders,
      "a slice that imports $app/state or $app/stores can read the page URL and ship the placeholder origin: have the route pass in an origin from $lib/seo's siteOrigin",
    ).toEqual([]);
  });
});
