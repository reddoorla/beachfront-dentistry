// @vitest-environment node
//
// #52: `pnpm vite:dev -- --port N --strictPort` binds 5173. pnpm keeps the `--`
// in the argv it builds (`vite dev --host -- --port N --strictPort`), vite's
// parser treats `--` as end-of-options, and BOTH flags land in a passthrough
// array — including the one whose whole job was to make the mistake loud. So no
// consumer may reach vite through `pnpm vite:dev` with arguments; each runs
// the binary directly with `pnpm exec vite dev …`, or the script through npm,
// which drops the `--` itself. Playwright's server is the shared base config's,
// so its resolved command is checked, not this repo's text.
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONSUMERS = ["lighthouserc.json"];

describe("#52 — no dev-server consumer routes flags through `vite:dev`", () => {
  for (const file of CONSUMERS) {
    it(`${file} runs vite directly, with --strictPort`, async () => {
      const src = await readFile(join(ROOT, file), "utf8");
      // The invocation shapes that lose their arguments (pnpm) or work only
      // under one runner (npm): neither may be how a config starts vite.
      expect(src).not.toMatch(/\b(pnpm|npm)( run)? vite:dev\b/);
      expect(src).toMatch(/pnpm exec vite dev\b[^\n"`]*--strictPort/);
    });
  }

  it("the `vite:dev` script keeps --host for its own callers", async () => {
    const pkg = JSON.parse(
      await readFile(join(ROOT, "package.json"), "utf8"),
    ) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts["vite:dev"]).toMatch(/\bvite dev\b.*--host/);
  });
});

// #73: playwright.config.ts replaced the base's server on every run. Each case
// loads the config in its own process, because the base reads the environment
// and allocates its port when it is imported.
type Resolved = {
  baseURL: string;
  webServer: { command: string; url: string; reuseExistingServer: boolean };
};
async function resolvedConfig(env: Record<string, string>): Promise<Resolved> {
  const clean = { ...process.env };
  for (const key of ["REDDOOR_SMOKE_PORT", "REDDOOR_GATE_SERVER", "CI"])
    delete clean[key];
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `const { default: c } = await import("./playwright.config.ts");
       console.log(JSON.stringify({ baseURL: c.use.baseURL, webServer: c.webServer }));`,
    ],
    { cwd: ROOT, env: { ...clean, ...env } },
  );
  return JSON.parse(stdout) as Resolved;
}

describe("#73: the Playwright server is the one the suite means to test", () => {
  it("locally, starts its own dev server on the port the suite reads", async () => {
    const { baseURL, webServer } = await resolvedConfig({});
    expect(webServer.reuseExistingServer).toBe(false);
    const { port } = new URL(baseURL);
    expect(new URL(webServer.url).port).toBe(port);
    expect(webServer.command).toContain(`--port ${port} --strictPort`);
    expect(webServer.command).not.toMatch(/\bpnpm( run)? vite:dev\b/);
  });

  it("takes the port the central smoke audit allocates", async () => {
    const { baseURL, webServer } = await resolvedConfig({
      REDDOOR_SMOKE_PORT: "45455",
    });
    expect(new URL(baseURL).port).toBe("45455");
    expect(webServer.command).toContain("--port 45455 --strictPort");
  });

  it("serves the production build when the gate asks for preview", async () => {
    const { webServer } = await resolvedConfig({
      REDDOOR_GATE_SERVER: "preview",
    });
    expect(webServer.command).toMatch(/\bbuild\b.*\bpreview\b/);
    expect(webServer.reuseExistingServer).toBe(false);
  });
});
