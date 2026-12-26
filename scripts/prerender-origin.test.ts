// @vitest-environment node
//
// The origin check in prerender-origin.mjs is the instrument that catches a
// placeholder or wrong-origin URL in the built site (#92). Each rule gets a
// temp tree that must trip it, and a clean tree that must not: an instrument
// proven only to refuse is not proven.
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { PRODUCTION, control, scan } from "./prerender-origin.mjs";

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((r) => rm(r, { recursive: true, force: true })),
  );
});

/** A build tree with the given files (relative path -> text). */
async function tree(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "prerender-origin-"));
  roots.push(root);
  for (const [rel, text] of Object.entries(files)) {
    const full = join(root, rel);
    await mkdir(dirname(full), { recursive: true });
    await writeFile(full, text);
  }
  return root;
}

const page = (extra = "") =>
  `<!doctype html><html><head>` +
  `<link rel="canonical" href="${PRODUCTION}/">` +
  `<meta property="og:url" content="${PRODUCTION}/">` +
  `</head><body>${extra}</body></html>`;

const robots = (sitemap = `${PRODUCTION}/sitemap.xml`) =>
  `User-agent: *\nAllow: /\nSitemap: ${sitemap}\n`;

const sitemap = (...locs: string[]) =>
  `<?xml version="1.0"?><urlset>` +
  locs.map((l) => `<url><loc>${l}</loc></url>`).join("") +
  `</urlset>`;

/** A small, fully clean tree: three pages plus robots and sitemap. */
const clean = (): Record<string, string> => ({
  "index.html": page("<h1>Home</h1>"),
  "about/index.html": page(
    `<a href="${PRODUCTION}/contact">c</a>` +
      `<svg xmlns="http://www.w3.org/2000/svg"></svg>` +
      `<a href="https://fonts.googleapis.com/css">f</a>`,
  ),
  "contact/index.html": page("<p>contact</p>"),
  "robots.txt": robots(),
  "sitemap.xml": sitemap(`${PRODUCTION}/`, `${PRODUCTION}/about`),
});

describe("scan: clean trees and the rules that must not fire", () => {
  it("a clean small tree reports no offenders", async () => {
    const root = await tree(clean());
    const r = scan(root);
    expect(r.offenders).toEqual([]);
    expect(r.files).toBe(Object.keys(clean()).length);
  });

  it("an svg namespace URL and an external https link are not reported", async () => {
    const root = await tree(clean());
    const r = scan(root);
    expect(r.offenders.map((o) => o.url)).not.toContain(
      "http://www.w3.org/2000/svg",
    );
    expect(r.offenders.map((o) => o.url)).not.toContain(
      "https://fonts.googleapis.com/css",
    );
    expect(r.offenders).toEqual([]);
  });

  it("does not inspect _app/immutable, where the build keeps its own constants", async () => {
    const files = clean();
    files["_app/immutable/chunks/x.js"] = `const h="http://localhost:4173";`;
    const r = scan(await tree(files));
    expect(r.offenders).toEqual([]);
  });

  it("ignores binary files (a NUL byte)", async () => {
    const root = await tree(clean());
    await writeFile(
      join(root, "logo.png"),
      Buffer.concat([Buffer.from([0, 1, 2]), Buffer.from("https://null/x")]),
    );
    expect(scan(root).offenders).toEqual([]);
  });
});

describe("scan: the placeholder and the host rule", () => {
  it("reports the placeholder origin in a page", async () => {
    const files = clean();
    files["about/index.html"] = page(
      `<a href="http://sveltekit-prerender/contact">c</a>`,
    );
    const r = scan(await tree(files));
    expect(r.offenders).toContainEqual({
      file: join("about", "index.html"),
      url: expect.stringContaining("sveltekit-prerender"),
    });
  });

  it("reports https://null/sitemap.xml in robots.txt, naming file and URL", async () => {
    const files = clean();
    files["robots.txt"] = robots("https://null/sitemap.xml");
    const r = scan(await tree(files));
    expect(r.offenders).toContainEqual({
      file: "robots.txt",
      url: "https://null/sitemap.xml",
    });
  });

  it("reports an http://localhost:4173 link in an html file", async () => {
    const files = clean();
    files["contact/index.html"] = page(
      `<a href="http://localhost:4173/contact">c</a>`,
    );
    const r = scan(await tree(files));
    expect(r.offenders).toContainEqual({
      file: join("contact", "index.html"),
      url: "http://localhost:4173/contact",
    });
  });

  it("reports a 127.0.0.1 or [::1] host", async () => {
    const files = clean();
    files["about/index.html"] = page(
      `<a href="http://127.0.0.1/a">a</a><a href="http://[::1]:4173/b">b</a>`,
    );
    const urls = scan(await tree(files)).offenders.map((o) => o.url);
    expect(urls).toContain("http://127.0.0.1/a");
    expect(urls).toContain("http://[::1]:4173/b");
  });

  it("reports the percent-encoded https%3A%2F%2Fnull form", async () => {
    const files = clean();
    files["robots.txt"] = robots();
    files["about/index.html"] = page(
      `<a href="/redirect?to=https%3A%2F%2Fnull%2Fsitemap.xml">r</a>`,
    );
    const urls = scan(await tree(files)).offenders.map((o) => o.url);
    expect(urls.some((u) => u.includes("null/sitemap.xml"))).toBe(true);
  });
});

describe("scan: other spellings, and links an editor may type", () => {
  const urlsIn = async (body: string) => {
    const files = clean();
    files["about/index.html"] = page(body);
    return scan(await tree(files)).offenders.map((o) => o.url);
  };

  for (const bad of [
    "HTTP://LOCALHOST:4173/x",
    "http:\\/\\/localhost:4173\\/x",
    "http://localhost.",
    "&quot;http://127.0.0.1&quot;",
    "https://undefined/x",
    "https://NaN/x",
    "http%3A%2F%2F%5B%3A%3A1%5D%3A4173%2Fx",
  ])
    it(`reports ${bad}`, async () => {
      expect(await urlsIn(`<p>${bad}</p>`)).toHaveLength(1);
    });

  for (const fine of [
    "https://facebook",
    "http://192.168.1.4/x",
    "https://localhost.example.com/",
    "https://null-island.com/",
    "https://${host}/x",
  ])
    it(`leaves ${fine} to the editor or the script`, async () => {
      expect(await urlsIn(`<a href="${fine}">x</a>`)).toEqual([]);
    });
});

describe("scan: production-origin rules (robots, sitemap, canonical, og:url)", () => {
  it("reports a Sitemap: URL in robots.txt whose origin is not production", async () => {
    const files = clean();
    files["robots.txt"] = robots("https://example.org/sitemap.xml");
    expect(scan(await tree(files)).offenders).toContainEqual({
      file: "robots.txt",
      url: "https://example.org/sitemap.xml",
    });
  });

  it("reports a wrong-origin <loc> in sitemap.xml", async () => {
    const files = clean();
    files["sitemap.xml"] = sitemap(
      `${PRODUCTION}/`,
      "https://example.org/about",
    );
    expect(scan(await tree(files)).offenders).toContainEqual({
      file: "sitemap.xml",
      url: "https://example.org/about",
    });
  });

  it("reports a wrong canonical href", async () => {
    const files = clean();
    files["contact/index.html"] = `<!doctype html><html><head>
      <link rel="canonical" href="https://beachfrontdentistry.net/contact">
      <meta property="og:url" content="${PRODUCTION}/contact">
      </head><body></body></html>`;
    expect(scan(await tree(files)).offenders).toContainEqual({
      file: join("contact", "index.html"),
      url: "https://beachfrontdentistry.net/contact",
    });
  });

  it("reports a canonical, og:url and <loc> that are not absolute URLs", async () => {
    const files = clean();
    files["contact/index.html"] =
      `<link rel="canonical" href="undefined/contact">` +
      `<meta property="og:url" content="null/contact">`;
    files["sitemap.xml"] = sitemap(`${PRODUCTION}/`, "undefined/about");
    expect(
      scan(await tree(files))
        .offenders.map((o) => o.url)
        .sort(),
    ).toEqual(["null/contact", "undefined/about", "undefined/contact"]);
  });

  it("reports a wrong og:url content", async () => {
    const files = clean();
    files["contact/index.html"] = `<!doctype html><html><head>
      <link rel="canonical" href="${PRODUCTION}/contact">
      <meta property="og:url" content="http://beachfrontdentistry.com/contact">
      </head><body></body></html>`;
    expect(scan(await tree(files)).offenders).toContainEqual({
      file: join("contact", "index.html"),
      url: "http://beachfrontdentistry.com/contact",
    });
  });
});

describe("control: the build must carry production in index, robots and sitemap", () => {
  it("passes a tree with only three pages", async () => {
    const root = await tree({
      "index.html": page("<h1>Home</h1>"),
      "about/index.html": page(),
      "contact/index.html": page(),
      "robots.txt": robots(),
      "sitemap.xml": sitemap(`${PRODUCTION}/`),
    });
    expect(control(root).ok).toBe(true);
    expect(control(root).problems).toEqual([]);
  });

  it("fails a tree without robots.txt, and names it", async () => {
    const files = clean();
    delete (files as Record<string, string | undefined>)["robots.txt"];
    expect(control(await tree(files)).problems.join("\n")).toMatch(
      /robots\.txt/,
    );
  });

  it("fails a tree without sitemap.xml, and names it", async () => {
    const files = clean();
    delete (files as Record<string, string | undefined>)["sitemap.xml"];
    const c = control(await tree(files));
    expect(c.ok).toBe(false);
    expect(c.problems.join("\n")).toMatch(/sitemap\.xml/);
  });

  it("fails when index.html does not carry the production origin", async () => {
    const files = clean();
    files["index.html"] = page().replaceAll(
      PRODUCTION,
      "http://sveltekit-prerender",
    );
    const c = control(await tree(files));
    expect(c.ok).toBe(false);
    expect(c.problems.join("\n")).toMatch(/index\.html/);
  });
});

describe("the production origin is exact", () => {
  it("is the production host with https", () => {
    expect(PRODUCTION).toBe("https://beachfrontdentistry.com");
  });
});
