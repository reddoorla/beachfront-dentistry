// Every absolute URL a prerendered file carries must be the production origin.
// Kit 3 prerenders with the placeholder origin "http://sveltekit-prerender"
// (paths.origin is deliberately unset: sveltekit.config.js says why), and only
// code that goes through $lib/seo's siteOrigin swaps it for Netlify's URL. A
// read of page.url that skips siteOrigin builds green and ships the
// placeholder; three review rounds on #90 kept finding new spellings of that
// read which a source scan could not see. So this checks the output instead:
// it builds the site exactly as Netlify does, with URL set, and fails on any
// built file that still names the placeholder.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

export const PLACEHOLDER = "http://sveltekit-prerender";
// The bare host, so an encoded (`http%3A%2F%2Fsveltekit-prerender`), host-only
// or protocol-relative form of the placeholder is caught too. A clean build
// names it nowhere outside `_app/immutable`, where $lib/seo's own constant is.
const NEEDLE = "sveltekit-prerender";
export const PRODUCTION = "https://beachfrontdentistry.com";
// The production origin as a whole origin (not a prefix of another host). A
// regex, not `includes`: CodeQL reads a URL literal in `includes` as a host
// check (js/incomplete-url-substring-sanitization).
const CARRIES_PRODUCTION = /https:\/\/beachfrontdentistry\.com(?![\w.-])/;
// Files whose absolute URLs the sitemap and robots protocols make us own.
const ROBOTS = "robots.txt";
const SITEMAP = "sitemap.xml";
// The control: these three must exist and each carry the production origin.
// No page count: how many pages are published is content, not a build fault.
const CONTROL_FILES = ["index.html", ROBOTS, SITEMAP];

export function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const ABSOLUTE_URL = /https?:\/\/[^\s"'<>\\)]+/g;
// The same URLs percent-encoded inside a query or a redirect target.
const ENCODED_URL = /https?%3A%2F%2F[^\s"'<>&]*/gi;

/** The origin of an absolute http(s) URL, or null when it is not one. */
function originOf(url) {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.origin : null;
  } catch {
    return null;
  }
}

/** A host with no dot, or an IP or localhost form: never a site's own host. */
function isLocalHost(url) {
  if (originOf(url) === null) return false;
  const host = new URL(url).hostname;
  return (
    !host.includes(".") ||
    host === "[::1]" ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(host)
  );
}

/** Attribute value of the first matching tag, e.g. href of a canonical link. */
function tagAttrs(text, tagRe, attr) {
  const out = [];
  for (const [tag] of text.matchAll(tagRe)) {
    const m = new RegExp(`\\b${attr}=["']([^"']*)["']`).exec(tag);
    if (m) out.push(m[1]);
  }
  return out;
}

/** Each place a file names an absolute URL that must be the production
 *  origin: robots' Sitemap lines, sitemap <loc>s, and in HTML the canonical
 *  href and og:url content. Relative values are not origins, so they are
 *  not checked. */
function ownedUrls(rel, text) {
  const urls = [];
  if (rel === ROBOTS) {
    for (const m of text.matchAll(/^Sitemap:\s*(\S+)/gim)) urls.push(m[1]);
  }
  if (rel === SITEMAP) {
    for (const m of text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g))
      urls.push(m[1]);
  }
  if (rel.endsWith(".html")) {
    urls.push(
      ...tagAttrs(text, /<link\b[^>]*rel=["']canonical["'][^>]*>/gi, "href"),
      ...tagAttrs(
        text,
        /<meta\b[^>]*property=["']og:url["'][^>]*>/gi,
        "content",
      ),
    );
  }
  return urls.filter((u) => originOf(u) !== null);
}

/** The first token of `text` containing NEEDLE, for naming it in the message. */
function placeholderToken(text) {
  const m = new RegExp(`[^\\s"'<>()]*${NEEDLE}[^\\s"'<>()]*`).exec(text);
  return m ? m[0] : NEEDLE;
}

/** Built files that name the placeholder, a host with no dot or an IP or
 *  localhost form, or an owned URL (robots Sitemap, sitemap <loc>, canonical,
 *  og:url) whose origin is not production. Each offender names the file and
 *  the URL. */
export function scan(root) {
  const files = walk(root).filter(
    (f) => !/[\\/]_app[\\/]immutable[\\/]/.test(f),
  );
  const offenders = [];
  let production = 0;
  for (const file of files) {
    // Every file, whatever its extension (a prerendered endpoint can be named
    // anything); a NUL byte marks a binary (image, font), which cannot carry it.
    const bytes = readFileSync(file);
    if (bytes.includes(0)) continue;
    const text = bytes.toString("utf8");
    const rel = relative(root, file).split(/[\\/]/).join("/");
    const add = (url) => offenders.push({ file: relative(root, file), url });

    if (text.includes(NEEDLE)) add(placeholderToken(text));
    for (const m of text.matchAll(ABSOLUTE_URL)) {
      if (!m[0].includes(NEEDLE) && isLocalHost(m[0])) add(m[0]);
    }
    for (const m of text.matchAll(ENCODED_URL)) {
      let decoded;
      try {
        decoded = decodeURIComponent(m[0]);
      } catch {
        continue;
      }
      if (!decoded.includes(NEEDLE) && isLocalHost(decoded)) add(decoded);
    }
    for (const url of ownedUrls(rel, text)) {
      if (originOf(url) !== PRODUCTION) add(url);
    }
    if (CARRIES_PRODUCTION.test(text)) production++;
  }
  return { files: files.length, offenders, production };
}

/** The control: index.html, robots.txt and sitemap.xml must each exist and
 *  carry the production origin. Returns { ok, problems }; ok is false when
 *  there is any problem, so a build that never took the production URL cannot
 *  pass the placeholder check vacuously. */
export function control(root) {
  const problems = [];
  for (const rel of CONTROL_FILES) {
    const file = join(root, rel);
    let text;
    try {
      if (!statSync(file).isFile()) throw new Error("not a file");
      text = readFileSync(file, "utf8");
    } catch {
      problems.push(`${rel} is missing from the build`);
      continue;
    }
    if (!CARRIES_PRODUCTION.test(text))
      problems.push(`${rel} does not carry ${PRODUCTION}`);
  }
  return { ok: problems.length === 0, problems };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
) {
  const env = { ...process.env, URL: PRODUCTION };
  delete env.VITEST;
  const built = spawnSync("pnpm", ["exec", "vite", "build"], {
    env,
    stdio: "inherit",
  });
  if (built.status !== 0) process.exit(built.status ?? 1);
  // The instrument's control: a build missing index, robots or sitemap, or
  // one that never took the production URL, would pass the check vacuously.
  const c = control("build");
  if (!c.ok) {
    console.error(
      `prerender-origin: expected a full build carrying ${PRODUCTION}:\n  ` +
        c.problems.join("\n  "),
    );
    process.exit(1);
  }
  const { files, offenders, production } = scan("build");
  if (offenders.length > 0) {
    console.error(
      `prerender-origin: ${offenders.length} built URL(s) are not ${PRODUCTION} ` +
        `(the placeholder ${PLACEHOLDER}, a host with no dot, or a wrong origin). ` +
        `Build absolute URLs from page.url through $lib/seo's siteOrigin:\n  ` +
        offenders.map((o) => `${o.file}: ${o.url}`).join("\n  "),
    );
    process.exit(1);
  }
  console.log(
    `prerender-origin: ${files} built files, ${production} carry ${PRODUCTION}, none the placeholder`,
  );
}
