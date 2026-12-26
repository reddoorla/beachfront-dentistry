import { expect, test } from "@playwright/test";

// app.html preloads the p.css that the Typekit kit @imports, so the two are
// fetched side by side. That only works while the URLs are byte-identical, and
// the kit's changes whenever it is republished in Adobe, outside this repo
// (#140). It needs the network, so it runs nightly and never blocks a merge.
test("the Typekit preload is the kit's own @import", async ({ request }) => {
  const html = await (await request.get("/")).text();
  const links = (html.match(/<link\b[^>]*>/g) ?? []).map((tag) => {
    const attr = (name: string) =>
      new RegExp(`\\b${name}="([^"]*)"`)
        .exec(tag)?.[1]
        .replaceAll("&amp;", "&") ?? "";
    return { rel: attr("rel"), href: attr("href") };
  });
  const kit = links.find(
    (l) =>
      l.rel === "stylesheet" && l.href.startsWith("https://use.typekit.net/"),
  );
  expect(kit, "the page links a Typekit kit").toBeDefined();

  const res = await request.get(kit!.href);
  expect(res.ok(), `${kit!.href} answered ${res.status()}`).toBe(true);
  const imported = /@import\s+url\(["']?([^"')]+)["']?\)/.exec(
    await res.text(),
  )?.[1];
  expect(imported, "the kit @imports p.css").toBeTruthy();
  expect(
    links.filter((l) => l.rel === "preload").map((l) => l.href),
    "copy the kit's @import URL into src/app.html's preload",
  ).toContain(imported);
});
