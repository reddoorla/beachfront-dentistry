import { defineConfig } from "@playwright/test";
import { readFileSync } from "node:fs";
import base from "@reddoorla/maintenance/configs/playwright-a11y";

// This file used to claim it emulated reduced motion suite-wide (for instant
// scrollIntoView and instant view transitions, pairing with the
// prefers-reduced-motion gate on scroll-behavior in src/app.css). It never
// did — see the note in `use` below, which also records the resolution: since
// @reddoorla/maintenance 0.90.1 the shared base emulates it correctly, so the
// default here IS reduced and specs that measure motion opt out per page.
//
// R1.1 (health-gate): the central `smoke` audit (reddoor-maintenance
// src/audits/smoke.ts) allocates a free port and passes it as
// REDDOOR_SMOKE_PORT so a zombie vite already squatting the default 5173 can't
// silently hijack the run and green a stale build. When it's set, bind vite to
// exactly that port with --strictPort and aim Playwright's baseURL + readiness
// probe at it. Unset (local `pnpm test:smoke`) → the shared base's fixed 5173.
//
// `pnpm exec vite dev …`, NOT `<runner> run vite:dev -- --port …`: pnpm keeps
// the `--` in the argv it builds, vite treats it as end-of-options, and both
// --port AND --strictPort land in a passthrough array — the server binds 5173
// and the flag that would have made that loud is the one discarded (#52). It
// worked under npm only, which is why it was easy to hit.
const smokePort = process.env.REDDOOR_SMOKE_PORT;
// vite 8.4 refuses a second `vite dev` for one project ("Found another Vite
// dev process ... Pass --bypass-lock"), whatever the port; vite 8.3 rejects
// that flag, so it follows the installed version. Inline rather than imported
// from the shared base, so this file loads with any maintenance version.
// It reads only the site's own node_modules (the base also walks parents).
function viteHasCommandLock(): boolean {
  try {
    const { version } = JSON.parse(
      readFileSync("node_modules/vite/package.json", "utf8"),
    );
    const [major = 0, minor = 0] = String(version).split(".").map(Number);
    return major > 8 || (major === 8 && minor >= 4);
  } catch {
    return false;
  }
}
const lockBypass = viteHasCommandLock() ? " --bypass-lock" : "";

export default defineConfig({
  ...base,
  use: {
    ...base.use,
    // `reducedMotion: "reduce"` used to sit here and DID NOTHING: probed on this
    // Playwright/Chromium, `matchMedia("(prefers-reduced-motion: reduce)")`
    // reports false under the option at config, project and test.use level, and
    // true only after an explicit `page.emulateMedia({ reducedMotion })`. So
    // every spec that believed it ran reduced was running with motion ON — the
    // line asserted a guarantee it never delivered. Removing it changes no
    // runtime behaviour (there was none to change); specs that need reduced
    // motion call emulateMedia themselves, as nav-menu and review-mask do.
    //
    // Resolved upstream: @reddoorla/maintenance 0.90.1 (4c79cfa) sets it where
    // Playwright actually reads it — `use.contextOptions.reducedMotion` — so
    // from that version on the suite default IS reduced. The obligation now
    // runs the other way: a spec whose SUBJECT is motion (the modal's focus
    // ramp, the submit button's states, the Q&A answer's first frame) opts OUT
    // with `page.emulateMedia({ reducedMotion: "no-preference" })`, or it
    // measures app.css's 0.01ms reduced-motion reset instead of the ramp.
    ...(smokePort ? { baseURL: `http://localhost:${smokePort}` } : {}),
  },
  ...(smokePort
    ? {
        webServer: {
          command: `pnpm exec vite dev --port ${smokePort} --strictPort${lockBypass}`,
          url: `http://localhost:${smokePort}/dev/a11y-fixtures`,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      }
    : {}),
});
