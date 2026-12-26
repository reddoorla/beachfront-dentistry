import { defineConfig } from "@playwright/test";
import base from "@reddoorla/maintenance/configs/playwright-a11y";

// The server and its port are the shared base's. It takes REDDOOR_SMOKE_PORT
// from the central `smoke` audit or allocates a free port, passes it with
// --strictPort, never reuses a running server, and serves the production build
// when `reddoor.gateServer` / REDDOOR_GATE_SERVER says "preview". This file
// used to replace `webServer` on every run, which reused stale local servers
// and made the preview gate unreachable (#73); do not add one back.
// scripts/vite-dev-invocation.test.ts checks the resolved config.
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
  },
});
