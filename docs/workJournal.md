# Beachfront Dentistry — Work Journal

Running log of build work: what was done, why, and where it landed.
Chronological — newest entry at the bottom. [CLAUDE.md](../CLAUDE.md) holds the
rules; this is the history of working under them.

The convention is in [CLAUDE.md](../CLAUDE.md) under "The work journal". In
short: every working session appends a dated entry, prose over bullets, why
over what, and history is never edited to be right — a later entry corrects an
earlier one and says so.

---

## 2026-09-05 — Journal opened, and 203 commits of history summarised rather than reconstructed (`chore/work-journal`)

The journal starts today, so this first entry is a **backfill**: a deliberately
coarse summary of what came before, written from the commit log rather than
from memory. Detail below this line is trustworthy; detail above it is not, and
nothing here should be cited as though someone wrote it down at the time. The
commit log, `matching/LEDGER.md` and `matching/SPEC.md` remain the record for
anything before 2026-09-05.

**What this repo is.** A pixel-match rebuild of the existing Webflow site at
`beachfrontdentistry.com` — a dental practice — in SvelteKit 2 / Svelte 5 /
Tailwind v4 / Prismic on Netlify, forked from the reddoor-starter and wired to
Prismic repo `48bb12d1`. The README is still the starter's and describes the
template, not this site; `CLAUDE.md` is the real orientation. "Pixel-match" is
meant literally: `matching/` holds a scored harness — a per-page census and
spec, `gate.sh` diffing our render against live's at 1440/834/390,
`strikes.mjs` for regions that have stopped improving, `next.mjs` to name the
next action.

**The eras.** 203 commits from `Initial commit` on 2026-07-28 to here, and the
distribution is lopsided: **10 in July, 187 in August, 6 in September.** July is
four days of bootstrap — chrome, slices, detail routes, then seeding the five
page assemblies. August is everything else, in two interleaved tracks: the
matching campaign roughly the 3rd to the 13th, whose commit subjects carry their
own scores (`rebuild the exam section from live's composition — 16/24 ->
20/24`), and the review work beside it — Tim's MarkUp pins in lettered rounds,
an a11y pass that found real AA failures on the cyan wash, SEO, LCP, and
repeated repairs to the Prismic round-trip. Mid-August turns to infrastructure
(CI delivering Prismic model changes, GA4, Search Console). September is six
commits: srcset caps, one more MarkUp round, the team slider.

**The five rules in `CLAUDE.md` were written mid-campaign, not up front** — four
on 2026-08-05 (`f8774f0`), the fifth (`cf4ae14`) the same day. Each is a drift
that had already happened: geometry applied from a probed number instead of a
stylesheet line, a page touched before its spec existed, a stalled region
attempted a fourth time. Worth knowing before anyone decides a rule looks
excessive.

**Matching is PAUSED, deliberately, since 2026-09-01.** `matching/PAUSED`
records the state: 109/153 regions passing, 24 open failures, 18 declared
floors, 1 operator-accepted failure, worst page `our-team`. Every open region
was long-stalled — out of strikes, needing a new model or a decision rather than
another attempt. The switch is an exit code because rule 5 ("a commit is a
checkpoint, not a stopping point") would otherwise overrule a prose instruction
to stop. Resuming is the operator's call.

**State as of this entry.** `chore/work-journal` off `origin/main` at `3cee232`,
tree clean, nothing in flight. The `fix/team-carousel` branch left in the
checkout is PR #42, squash-merged 2026-09-04 — its four commits are
content-identical to main and only look unmerged. This branch was cut from
`origin/main` for that reason: based on the checkout, its PR would have shown
ten already-merged files and 1,243 lines it did not touch.

**What changed today.** `CLAUDE.md` gained "The work journal", and this file
exists. The gap is visible in this entry: six weeks of a scored, phase-gated
campaign left its numbers in `LEDGER.md` and its conclusions in `CLAUDE.md`, but
had nowhere chronological to say why a round went the way it did — so that
reasoning survives only where someone happened to write a good commit subject.

## 2026-09-09 — The page table becomes data, and the gate learns to refuse (`chore/matching-harness-consolidation`)

The harness had many copies of one table, and they had drifted. On 2026-08-10
only `gate.sh` was repointed at the Webflow staging host; every other script
kept `www.beachfrontdentistry.com`, which by then served our own Netlify build.
So the style census, the hover sweep, the states gate, the walkthrough and the
anchor-parity probe had spent four weeks comparing the candidate with itself and
reporting clean. `probe-anchor-parity.mjs:84` was also still cutting `contact`
on "Book Appointment" — its comment said "must mirror gate.sh exactly", and that
promise is what a comment is worth.

**What is here now.** `matching/harness.json` holds the nine pages plus the
hosts, matrix, thresholds and fingerprints; `matching/harness.mjs` is the only
reader, exporting `REF`/`CAND`/`MATRIX`/`THRESHOLD`/`PAGES`/`byKey`/`TOTALS` and
a CLI (`--env`, `--table`, `--check-ref`) so the two bash gates hold no second
copy. TOTALS are derived — `(anchors + 1) × 3` — and the derived map equals the
old hand-typed one exactly, which is how we know the derivation is the right
one. `--table` prints the nine deleted `run` lines byte-identically; that
byte-identity was the invariant every task on this branch re-proved, each time
with a one-byte negative control to show the check could fail.

**The belief this corrects.** The 08-10 note in `gate.sh` said the Webflow
original "is still published at its staging domain; that is the reference now."
It is not. Measured today by the gate's own preflight:
`GET https://beachfront-dentistry.webflow.io/ → HTTP 404`. There is no live
reference in either direction. The only surviving capture is
`matching/pages/*.live.html` + `matching/spec/`, both git-ignored, both on one
machine. That is why the preflight is fail-closed and requires a positive
fingerprint rather than a 200: a 200 is exactly what both dead hosts produce for
the wrong reasons.

**Numbers, measured.** 247 tracked files under `matching/` before, 234 after: 16
`sweep*.sh` deleted (checked before deleting, not assumed — all 16 set
`REF="https://www.beachfrontdentistry.com"`, all 16 pass `--viewports 1440,390`
against a 1440/834/390 matrix, and all 16 are round-scoped copies of the same
`page-diff` invocation `gate.sh` now drives), three added. 215 of the 234 are
now `.prettierignore`d so the recipe can byte-compare them on upgrade; the 16
`.md` files and `states/*.mjs` were deliberately left in scope, because the
fleet has already been bitten once by `prettier --check .` silently covering
nothing, and exempting the directory wholesale would repeat it on the records.

**A census that was wrong twice before it was measured.** `harness.mjs` claimed
"the nine-row page table: 5 copies", naming `gate.sh`. That was true when
written and false one commit later, when the table left `gate.sh` — and it had
never named `states/index.mjs` or `probe-chrome-count.mjs`, both nine-row
carriers at the time. A second recount during this work also got it wrong, by
grepping key tokens anywhere in a file instead of counting table rows, which
inflates `probe-anchors.mjs` (5 rows) and `hover-sweep.mjs` (6) into nine-row
tables and still misses `probe-chrome-count.mjs`, whose array-of-pairs shape no
`key:` pattern matches. The measured figure is **6 before, 1 after**. The
comment now carries its own method so it can be re-run rather than recalled.
A census is a claim about code; it has to be measured against the tree.

**Report schema.** Every report now carries `meta.schemaVersion`, `page-diff
--version` prints it, and `gate.sh` compares before spending a run. Honest
accounting: this makes `next.mjs` exit 2 on this repo's entire corpus, because
every historical report predates the field — 377 run directories, every one
holding a `report.json`, zero carrying `schemaVersion`. That is correct and it
is also inert: matching has been PAUSED since 09-01 and `next.mjs` exits at the
pause switch first. `strikes.mjs` still reads the legacy history, because it
needs only `mismatchFraction` and `pass`, and all 6379 regions across those 377
reports carry both.

**One page vocabulary.** `strikes.mjs` derived a page name from the report's ref
URL, which disagreed with the gate key on exactly six of the nine pages
(`team`, `svc`, `qa`, `yfv`, `atd`, `contact`). It now asks the table. The
practical effect is that `strikes.mjs yfv` matches 63 runs where it used to
match 58 — the five it was missing are hand-named probe directories whose ref is
`/your-first-visit`.

**`/dev/match` shipped with every build.** The route renders seed assemblies,
reads `cookies` and queries Prismic, and a production build served it 200. Worse
than the pages: its own not-found branch returned
`no matching assembly for "…" (have: home, your-first-visit, our-team,
services, ask-the-doctor)` to anonymous traffic, disclosing the page inventory.
`if (!dev) error(404)` is now the first statement of `load`. Verified on a real
build with `/dev/a11y-fixtures` as the 200 control, and separately shown to
still serve 200 under `vite dev` — a guard proven only to refuse is not proven.

**Two traps worth writing down.** The plan's test bound `pnpm preview` to port
4173; that port was held by an orphaned `vite preview` from an unrelated repo
that had been running since 09-06, so the literal command would have measured a
three-day-old build from another project. And `pnpm vite:dev -- --port N`
silently binds 5173 — pnpm inserts a `--` that vite treats as end-of-options, so
`--port` _and the `--strictPort` that would have made the failure loud_ are both
discarded. Both are the same shape: a measurement pointed at something other
than the thing under test.

**Found, not fixed, filed.** #47 (four sites resolve their own directory with
`URL#pathname`, which `harness.mjs` documents as wrong — the `strikes.mjs` one
resolves `PAUSED`, so the pause switch fails _open_ under a percent-encoding
path), #48 (`strikes.mjs`'s "known pages" list offers a retired vocabulary and
15 probe-dir names as if they were pages), #49 (`SPEC.md` is stale against its
own generator — the next `build-spec.mjs` run silently deletes 37 lines that
were hand-written into the generated file and never into its source section),
#50 (the shared heading predicate interpolates the page key into a pattern
unescaped), #51 (12 probes still point `REF` at a host serving our own build),
#52 (the `vite:dev` port trap above), #53 (five `/dev` fixture pages still ship
as public static HTML; the blanket fix would destroy the 200 control that makes
the guard test meaningful).

## 2026-09-09 — The template would have shipped the client's name to every future site (`fix/harness-template-generic`)

A follow-on to the entry above, found while starting the recipe that consumes
this work. The `match-harness` generator copies seven files out of `matching/`
**verbatim** into a template installed on every future site, and its acceptance
check is `grep -ci beachfront` over the generated template — expected `0`.

`harness.mjs` returned `4`.

The consolidation had been careful about exactly this: `gate.sh`, `census.sh`
and `build-spec.mjs` were emptied of site prose, and the acceptance block in #54
greps those three and gets `0`. But the copied set is seven files, not three,
and `harness.mjs` — the file the whole consolidation was built around — was
never in the grep. It carried the client's hostnames in two comments: the census
block, and the `checkRef` doc explaining why the preflight is fail-closed.

**The check was right and its scope was wrong**, which is a harder failure to
see than a check that is simply absent: #54's acceptance printed a truthful `0`
about three files while a fourth, more important one, was never asked.

The `checkRef` prose was worth keeping, so it moved to a dated `LEDGER.md`
record rather than being deleted — it is the argument for the whole fail-closed
design (both candidate hosts return a status a naive check reads as success, for
opposite reasons). Moving it also caught a stale number inside it: it claimed
"33 of this site's scripts still point REF at the former", which was true when
written and went false the moment #54 deleted 16 sweeps and converted four
probes. Measured on merged main: **12**. A count in a doc comment has no way to
know when it stopped being true; a dated record does not pretend to.

## 2026-09-09 — The corrections lived in the copy, not the original (`fix/harness-comments-match-recipe`)

Adversarial review of the recipe PR caught this, and it is the sharpest version
of tonight's recurring defect. Three false comments were found in
`reddoor-maintenance`'s generated `template.ts` and corrected there — the claim
that the `match-harness` recipe "does not exist yet" (in `harness.mjs` and
`gate.sh`), and `gate.sh`'s pre-consolidation census of "33 of its 230 top-level
matching scripts".

But `template.ts` is **generated** from this repo. Its own header says `Do NOT
hand-edit — regenerate`. So the corrections survived exactly until someone ran
the generator, at which point all three reverted to the false text — and the
file's instructions actively tell you to run it.

Reproduced before fixing: regenerating produced `8 insertions, 15 deletions`,
every line of it a correction being undone.

**Why this shape is worth naming.** A fix applied to a derived artifact reads as
done, passes review, and is undone by the documented workflow. It is the same
class as reading a cached response as state, or a glob as a population — the
thing you edited was not the thing that decides. The distinguishing symptom is
that the artifact's own header tells you how to destroy your work.

The fix is here rather than there: `matching/harness.mjs` and `matching/gate.sh`
now carry the corrected text at source, so regeneration is a no-op instead of a
reversion. `census.sh`, `next.mjs`, `strikes.mjs`, `build-spec.mjs` and
`census-count.mjs` were already byte-identical and untouched.

`--table` is still byte-identical to the frozen copy (`cmp` exit 0), which is
the check that these were comment-only edits and not a behaviour change. The
hyphen guard still refuses at exit 2, the reference preflight still refuses at
exit 2, and `next.mjs` still exits 0 at the pause switch.

## 2026-09-09 — census.sh granted a green from a census that never ran (`fix/census-sh-vacuous-clean`)

> Superseded in part by 2026-09-09 — The guard read the count line and threw the number away.

Phase 3's gate reported CLEAN without measuring anything. Point
`MATCHING_SKILL_DIR` at a directory with no `style-census.mjs` and
`bash matching/census.sh` prints

```
page          1440     834     390
home             0       0       0

Phase 3 CLEAN — 0 undeclared type mismatches (0 declared, 0 ambiguous).
```

and exits 0. Every run died on module resolution; `census-count.mjs` read each
crash log as `0 0 0`, because it counts `^  y=` rows and a stack trace has none
(`census-count.mjs:35-56`); and census.sh summed three zeroes into a green. No
rows was reported as no mismatches. Nine pages × three viewports is 27 such
runs, and the operator sees one word.

**The belief this corrects.** The finding arrived naming the missing-file case,
and the missing file is not the likely one — nobody deletes the skill. The
likely one is the candidate host being down, and I measured that it is
byte-identical: with `style-census.mjs` present and every run throwing
`page.goto: net::ERR_CONNECTION_REFUSED`, census.sh prints the same table and
the same CLEAN. So the obvious repair — check the exit status — could never
have worked. `style-census.mjs:187` exits 1 when it finds mismatches, and node's
uncaught-exception exit code is also 1 (measured: `node -e 'throw new
Error("boom")'` → 1). The one number available to the caller means "there is a
finding" and "I died before I looked" with equal weight, and a gate cannot
divide by it.

**Enumerating the class rather than fixing the instance** turned one reported
case into seven, each of which printed CLEAN and exited 0 on `main`:
`style-census.mjs` absent; present but crashing; present but silent (writes an
empty log and exits 0); both pages rendering zero text runs, which agree
perfectly and mean nothing; a typo'd page argument (`bash matching/census.sh
hom`); an empty `pages` table in `harness.json`; and `census-count.mjs` itself
failing to import `census-deviations.mjs`, where node's own stack trace went to
stderr, `read -r n a d` bound nothing, and bash's arithmetic read the empty `$n`
as zero. That last one's only visible symptom on `main` was a blank cell in the
table — whitespace, in a column of zeroes.

**What was tried and abandoned.** The natural shape was `gate.sh:37-42`, which
preflights `node "$PD" --version` and compares field 4 with the harness's
`REPORT_SCHEMA` before spending a run. It does not transfer: `style-census.mjs`
has no `--version` at all (`page-diff.mjs:191-195` defines one; nothing in
style-census writes one), and adding one would move this file's correctness into
the `matching-a-page` skill's release cycle, in a different repository. The
substitute is style-census's own usage banner (`style-census.mjs:151-157`),
demanded by running it with no arguments. That is better than it first looks:
`import { chromium } from "playwright"` is at `style-census.mjs:19` and runs
before the banner, so a skill checkout with no browser dependency installed
fails once, here, cheaply — instead of writing 27 crash logs that every reader
downstream counts as zero.

The three guards are GUARD 1 (the tool exists and answers its banner), GUARD 2
(each run leaves the header and the counts line that `style-census.mjs:166-169`
writes together, only after walking both pages, with `ref runs`/`cand runs` both
non-zero) and GUARD 3 (at least one page was censused — the empty table and the
unmatched page name distinguished, the latter being the refusal
`strikes.mjs:147-156` already had). GUARD 2b rejects a `census-count.mjs` run
that did not return three integers. Everything refused exits 2 and names which
guard refused. The loop still reads `done < <(pages)` and not a pipe: a pipe
runs it in a subshell, every counter would still read 0 at the bottom, and the
fix would reproduce the bug it fixes — `gate.sh:123-125` records the same trap
for `FAILED_PREFLIGHT`.

**Honest accounting: the guards were proved to GRANT, not only to refuse.** A
refusal-only proof is worthless here, because refusing everything also refuses
every crash. Against a stub that produces a real completed census, census.sh
still reports CLEAN and exits 0 and now says what the green is made of —
`(3 censused run(s) over 1 page(s), each one counted.)` — and against the same
stub emitting one 11px/cyan mismatch row it still exits 1 with
`3 type mismatch(es) remain`. Mutating the per-run evidence check to `if false`
returns the crash case to `Phase 3 CLEAN` exit 0; mutating `done < <(pages)`
into a pipe reddens the GRANT case, which is the whole reason that case exists.

`matching/*.sh` and `matching/*.mjs` are in `.prettierignore` and `matching/` is
in `eslint.config.js:52`'s ignores, so neither tool touches either file — the
bytes have to survive verbatim into the `match-harness` recipe's `template.ts`,
which is regenerated from this checkout rather than hand-edited.

**Found here, not fixed here.** census.sh honours no `matching/PAUSED` switch.
`next.mjs:25-30` and `strikes.mjs:36-42` both exit 0 on it as their first act;
census.sh reads it never. This repo has been PAUSED since 2026-09-01, so
`bash matching/census.sh` today would spend 27 browser-pair runs against a live
reference during a declared pause. It is a real asymmetry in the same
three-gate family, it is not in this change, and it is tracked as an issue
against reddoor-maintenance — census.sh is recipe-owned, so any fix has to go
through the same source-then-regenerate path this one did.

## 2026-09-09 — The guard read the count line and threw the number away (`fix/census-sh-vacuous-clean`, GUARD 2c)

Corrects the entry above, which claimed the vacuous-CLEAN class was closed. It
was not. Adversarial verification of the fix found the same defect one step
along, and I reproduced it before writing a line of this: a **complete** census
— header present, counts line present, `ref runs: 12 cand runs: 12
mismatches: 3 ambiguous: 0` — whose `y=` rows carried one leading space instead
of two printed

```
page          1440
home             0

Phase 3 CLEAN — 0 undeclared type mismatches (0 declared, 0 ambiguous).
```

and exited 0, over a log that says on its own second line that there are three.

The mechanism is the reason the shape survived. GUARD 2 matched the counts line
with `grep -qE`, which answers _is it there_, and then threw the numbers away;
the count actually reported came from `census-count.mjs`'s row parse, and
**nothing compared the two**. Two readers of the same artefact, no cross-check.
They also version in different repositories — the printer is
`style-census.mjs` in the matching-a-page skill, the parser is
`census-count.mjs`, copied byte-for-byte into every site the recipe installs —
so drift needs nobody to touch either repo. One space is enough:
`census-count.mjs:39` matches `/^ {2}y=/`.

GUARD 2c compares them. For mismatches the identity is exact, because
style-census prints at most 100 rows and states the remainder on its own line
(`style-census.mjs:175-177`): parsed + remainder == reported. For ambiguous
rows the cap is the same (`:184`) but **the remainder is not stated**, so only a
floor is checkable there — any is not none, and the parse may never exceed the
report. That asymmetry is not a preference; it is what the printer actually
does, read out of the installed skill rather than assumed.

**The truncation case is why the exact form matters, and it is a GRANT test.** A
census with 137 mismatches prints 100 rows and `… and 37 more (truncated print,
all counted)`. A naive equality check would call that drift and refuse a count
it can honestly report. Dropping `+ ${more:-0}` from the arithmetic reddens
`census.sh counts a truncated print rather than calling it drift`, and nothing
else — that mutation is the only evidence that the guard grants for the right
reason.

**Honest accounting on the previous entry's evidence.** It said the guards were
proved to grant and not only to refuse, and that was true. What it did not say
is that three of the seven enumerated class members shipped with a comment
asserting a behaviour and no test that could go red for it: GUARD 2's
viewport-header half (deleting it left all eight census tests green), GUARD 2b,
and GUARD 3's empty-page-table arm. All three worked when driven by hand, so
this was missing evidence rather than broken code — but by this project's own
rule a claim about what the tests cover is a claim about code, and that claim
was unbacked. Six cases now cover them, each mutation-proven at source: the
mutation goes into `matching/census.sh` here, `template.ts` is regenerated, and
exactly one test reddens **by name**. Six mutations, six single reds, no
collateral.

The first mutation is the one that matters: with the identity leg disabled the
drift case returns to `Phase 3 CLEAN` exit 0, which is the defect, measured
again at the end rather than predicted at the start.

## 2026-09-09 — next.mjs refuses to score a page with no anchors (reddoorla/reddoor-maintenance#751)

`next.mjs` computed every page's denominator as `TOTALS[page]`, which
`harness.mjs` derived as `(anchors.length + 1) * MATRIX.length`. That identity
holds only for an ANCHORED run. `splitRegions` (page-diff.mjs:103-110) cuts by
anchor only when there are anchors; with none it falls back to the page's own
`<section>` boxes, and with none of those to an even four-row grid
(lib/regions.mjs:27-35, `gridRows = 4`). So on the shape every new site starts
in — `anchors: []` — the numerator counted real grid regions and the
denominator counted an imaginary anchor cut.

Measured on a seed harness with a matrix of 3: page-diff produced 12 grid
regions, all passing, and `next.mjs` printed `SCORE 12/3 regions passing`,
then `No open geometry failures` and `Backlog is empty — Phases 5 (states) and
6 (adversarial review) are what is left`, exit 0. On a matrix of 4 the same
seed prints `SCORE 16/4`. The absurd fraction is the harmless half: someone
would question `12/3`. Nobody questions "Backlog is empty", and it prints from
the same run, so a fresh site whose page-diff produced a grid nobody specced
reads as a finished Phase 4.

Two things were worse than the report said. First the RANKING, not just the
printed number: `scored` sorted by `pass / total`, and an unanchored page's
ratio is not bounded by 1. A passing one scored `16/4 = 4.0` and sorted LAST,
i.e. best, so `const worst = scored[0].p` could never name the one page whose
Phase 1 was not done. A failing one scored `0/4 = 0.0`, sorted FIRST, and
printed `NEXT: about — worst page` with an agenda of `grid-0-0`, `grid-1-0` …
— an instruction to fix geometry against regions page-diff invented. Both
measured before the fix.

The fix is to REFUSE, not to relabel. `harness.mjs` now exports
`scorable(key)` and gives an unanchored page `TOTALS[key] = null` instead of a
plausible-looking integer; `next.mjs` filters those out of `scored`, prints the
run's OWN region count as evidence for the refusal (`home  12 region(s)  NOT
SCORABLE — no anchors`), and exits 2. The pass FRACTION is deliberately not
printed: it is the number with no referent and the number that gets quoted.
With nothing scorable it prints `NO SCORE — 0 of N page(s) have anchors` rather
than `SCORE 0/0`, which is a third lie and the one that reads best.

The reasoning was not invented here — it was LIFTED from `checkRun`, twenty
lines below the broken denominator. Its `if (secs.length)` guard already
declines to assert a region count without anchors and already writes down why,
dated 2026-09-09, citing the same fallback and the same measurement. That fix
was applied to the VALIDATOR and never carried to the DENOMINATOR. Choosing
anything else now would have been answering one question two ways in one file,
which is the drift `harness.mjs`'s own schema comment exists to warn about.

Rejected: scoring against the run's own regions and labelling it. "12 of 12
grid rows passed" is arithmetically honest and semantically empty — the grid
rows are quarters of a screenshot. The label is prose beside a figure, and the
figure is what gets quoted into a status line. Where a genuine pre-Phase-1
baseline read is wanted the harness already has `SPEC_OPTIONAL=1`, which prints
"Do NOT apply geometry fixes off this run."; a baseline score belongs behind an
explicit opt-in next to that one, not in the default path.

Honest limit, on the record: `null` does not poison arithmetic. `a + null` is
`a`, so a future consumer that sums `TOTALS` without asking `scorable()` still
gets a too-small denominator — flattering, the exact direction the comment
above `TOTALS` warns about. `null` is a SIGNAL, chosen for loud printing and
JSON-representability. The barrier is the predicate and the exit-2 guard.

## 2026-09-15 — Four harness-hygiene issues and four recipe behaviours, in the source the recipe is cut from (#47, #48, #50, #52; reddoorla/reddoor-maintenance#732, #735, #756, #772)

Every edit here is to a file `scripts/gen-match-harness-template.mjs` copies
byte-for-byte into `@reddoorla/maintenance`'s `match-harness` recipe, so the
fix lands here first and the recipe regenerates from it; hand-editing the
template would be overwritten and flagged. The branch sits on
`fix/p751-unanchored-score` (`b53d1bc`, `69430d8`), which was never pushed: the
0.95.1 recipe already ships THOSE bodies, so regenerating from `main` alone
would have silently un-shipped #751. Those two commits ride in this PR verbatim.

**Measured before touching anything.** `scripts/matching-harness.test.ts` was written
first and run against the unpatched scripts: 9 of 12 cases failed, each on its
own defect, and the 3 that passed are the GRANT controls (a real key still
resolves; the real `harness.json` still loads; `vite:dev` still carries
`--host`). A guard proven only to refuse is not proven, which is why the
controls exist.

- **#47.** Under `<tmp>/with space/matching/`, `strikes.mjs`, `next.mjs` and
  `build-spec.mjs` all died with `ENOENT … scandir …/with%20space/matching/`,
  and with `PAUSED` present `strikes.mjs` never printed `MATCHING PAUSED` — the
  switch failed open, as the issue predicted. `harness.mjs` now exports its
  `fileURLToPath`'d `DIR` and the other three import it; the class is gone,
  not patched four times.
- **#48.** `strikes.mjs nosuchpage` over a corpus of `out-t1-home` plus a probe
  dir `out-t1-r1` listed `home, r1`. It now lists `PAGES`' nine keys, and
  `strikes.mjs r1` still resolves — `keyOf` stays as the lookup fallback.
- **#50.** Keys are validated once at load in `harness.mjs` against
  `/^[a-z0-9-]+$/`, throwing with the key's name; `gate.sh` reads keys only
  through `--table`, so the one check guards both consumers. A fixture with key
  `a.c` loaded fine before; now `--table` exits non-zero naming `"a.c"`.
- **#52.** Measured live: `pnpm vite:dev -- --port 5399 --strictPort` printed
  `Local: http://localhost:5173/`; `pnpm exec vite dev --port 5399 --strictPort`
  printed `:5399`. `lighthouserc.json` and `playwright.config.ts` now use the
  latter; the `vite:dev` script keeps `--host` for `pnpm dev`.
  `scripts/vite-dev-invocation.test.ts` pins the shape.
- **reddoor-maintenance#732/#767.** `next.mjs` no longer tells the operator to
  run `probe-anchor-parity.mjs`, which the recipe never installs.
- **#735.** `census.sh` takes the same `PAUSED` early exit as its two siblings.
- **#756.** The region-count identity moved out of `checkRun` into an exported
  `regionCountWhy(page, report)`; `checkRun` calls it after its own matrix and
  anchor arms, and `next.mjs` calls it per scored page and exits 2 naming the
  page and count BEFORE the `!rows.length` branch — a short report used to
  print "Backlog is empty" and exit 0.
- **#772.** `strikes.mjs` imports `ACCEPTED` beside `FLOORS`, skips both, and
  prints `N region(s) skipped as operator-accepted` so the skip is visible.

The four recipe behaviours are tested in `reddoorla/reddoor-maintenance`
against the installed copies (same bytes); the four beachfront issues are
tested here, under `scripts/` — the first draft sat in `matching/`, and
`git add` refused it: the recipe's `.gitignore` block ignores `matching/*` and
whitelists only what it installs, so a test there is invisible to git and to
vitest's include alike. A test that only ran by hand would not gate a PR.

Verified: `pnpm lint`, `pnpm check` (0 errors), `pnpm test:unit` 803/803.

## 2026-09-15 — The anchor-parity probe modelled the cut two ways, and both were not the gate's (`fix/probe-anchor-parity`, reddoorla/reddoor-maintenance#767 Part 2)

`matching/probe-anchor-parity.mjs` is the first thing a failing round is told to
run, and its verdict decides whether every region score below an anchor is
believed. It was auditing a cut the gate does not make, in two independent
ways, and both were visible from the source it claims to mirror:

- It resolved anchors over `document.querySelectorAll("body *")`. `capture.mjs:341`
  — which does the real cutting — uses a fixed tag list,
  `h1,h2,h3,h4,h5,h6,p,a,li,span,div,section,button`, that does **not** contain
  `main`. This build wraps every section in a `<main>` landmark; a Webflow
  reference has no equivalent. So `body *` resolved the first anchor of a page
  to `<main>` — the whole document's height — while the gate resolved it to the
  section wrapper.
- It flagged on the matched elements' **height ratio**. `regionsFromAnchors`
  (`regions.mjs:47-64`) cuts on the anchor's top **Y** and nothing else: a
  region runs from one anchor's y to the next one's, and the cut element's box
  never enters the arithmetic.

Together those produce a confident false positive on the **first anchor of
every page of every site rebuilt this way** — systematic, not incidental. It
had already fired on 29-navy, where it reported `Creative Lofts` as a 4.6×
MISMATCH (`<div class="section-2">` h=900 against `<main class="flex-1">`
h=4106) and declared every score below it suspect. Both sides were at y=68, so
the cut was identical and the region was failing for an unrelated reason — a
carousel resting on a different slide. The probe sent that round looking for a
cutting artefact that did not exist.

The probe now uses capture.mjs's exact selector and flags on y divergence with
a **4px** tolerance — the same gap `regionsFromAnchors` drops as degenerate, so
anything at or under it provably cannot move a cut — with the height ratio
demoted to context: a pair that cuts at the same y with 4.6× boxes now prints
`ok (cut aligned; boxes differ 4.6x)` instead of a mismatch.

**The part that is new here, rather than ported.** The remedy itself came from
reddoorla/29-navy#20, which landed both changes with no test — the defect was
found by reading `capture.mjs`, and nothing stops it coming back. The two
halves that decide a verdict (`readAnchors`, `verdict`) now live in
`matching/anchor-parity.mjs`, which imports nothing, and `scripts/anchor-parity.test.js`
drives them over a jsdom fixture of both page shapes. Each refusal sits beside
the grant it must not swallow: the real 220px `.qa-text` skew from
ask-the-doctor still flags, an anchor missing on one side still flags, 4px
passes and 5px does not, and an anchor no landmark wraps resolves identically
under both selectors — without that last one, dropping `main` from the tag list
could have been hiding hits rather than choosing the right one.

Measured red before the fix, on exactly this test: **4 failed, 5 passed** —
`expected 'main' not to be 'main'`, `verdict({y:68,h:900},{y:68,h:4106}).bad`
expected false, received true, `expected '!! MISMATCH 4.0x' to match /220/`, and
the 5px case expected true, received false. The five that passed red are the
grant side, which is what says the test is measuring something.

**The split was forced, not chosen.** The first draft imported the probe
directly and failed to load at all: `harness.mjs:48` calls
`fileURLToPath(import.meta.url)`, and under vitest's transform that URL is not
a `file:` scheme — `TypeError: The URL must be of scheme file`. That is why
`scripts/matching-harness.test.ts` shells out with `execFile` instead of
importing. A dependency-free module is the version of the fix a test can reach,
and it also keeps `page.evaluate` serialization honest: the selector has to stay
inline in the function, because a module-scope constant would be a
`ReferenceError` inside the browser.

**Not verified:** the probe has not been run against live pages. It drives
Playwright, matching is PAUSED, and no local browser was opened for this
session. What is proven is the logic, not a round.

Verified: `pnpm lint`, `pnpm check` (0 errors, 4673 files), `pnpm test:unit`
812/812.

## 2026-09-16 — Twelve probes that could not fail, and the census shape that missed five more (closes #51)

`www.beachfrontdentistry.com` has served our own Netlify build since the
2026-08-07 qafix0807 cutover, and both of its hostnames are listed in
`harness.json`'s `selfHosts`. Twelve probes under `matching/` still opened with
`const REF = "https://[www.]beachfrontdentistry.com"` next to
`const CAND = "http://localhost:5173"`, so each was comparing the candidate
with itself. That is the worst shape a measurement can take: the arithmetic is
real, it is simply over the wrong pair of pages, so the output is
indistinguishable from a clean result until someone asks which host was read.
A further eight carried a hand-typed copy of the page table. The two sets
overlap in `probe-chrome-count.mjs`, which was both the last full nine-row copy
and one of the twelve.

All 19 now import from a new `matching/probe-ref.mjs`, which re-exports the
harness and adds `assertRef()`. It is site-local rather than folded into
`harness.mjs` because that file is recipe-owned — its sha256 is pinned in
`scripts/match-harness-bodies.sha256` over in the maintenance repo, so a hand
edit here is flagged on the next `match-harness` run. `assertRef()` is not a
second opinion either: it spends `harness.mjs`'s own `checkRef`, the same
preflight `gate.sh` runs before every gated round, because a question asked
twice in two implementations drifts — which is exactly the failure
`harness.mjs`'s schema comment already records between style-census's printer
and census-count's parser. Seventeen probes call it and exit 2 before a browser
launches; `probe-content-verify` and `probe-detail-routes` are CAND-only, make
no comparison, and so took the table without a guard.

**The first belief corrected: `const REF =` is not the class.** Five of the
eight table carriers navigate to a selfHost by a different syntactic shape and
were therefore invisible to the census that produced the figure 12 —
`probe-anchors.mjs` via an inline template literal, `probe-body-desktop.mjs`
and `probe-detail-styles.mjs` via `const O = …`, `probe-detail-md.mjs` and
`probe-shared.mjs` via a literal inside a sides array. The issue that filed
this warned "count rows, not token occurrences"; this is the same error
inverted, a pattern narrow enough to miss real members. A plain token grep for
the host over tracked `.mjs`/`.sh` under `matching/` returns **160 files**. That
number is written down here only so it is never quoted as a class: it is a
token count, it has not been measured, and the remainder belongs to
reddoor-maintenance#728, which is the operator's call.

**The proof, control first.** A guard that has only ever refused is an untested
assertion — it would refuse just as convincingly if `checkRef` were
`return {ok:false}`, and `harness.json`'s reference 404s today, so refusal is
all this one could do in situ. `matching/probe-ref.test.mjs` therefore serves a
real reference over loopback, built from harness.json's own `refMark` /
`candMark` so the fixture cannot silently decouple from what the guard looks
for. 25/25 in 2.25s; the first test is the PASS (`REF OK`, 185ms), and only
then the six refusal arms and all 17 guarded probes exiting 2.

**The real-difference measurement.** Two loopback fixtures of
`/services/dental-exams`: 8081 the reference (260px footer columns, 60px gap,
420px map), 8082 our build (200px columns, 32px gap, 300px map). Same probe,
same command shape, only REF moves. With both sides pointed at one host — what
production and localhost both being our build amounted to — `probe-footer-cols`
printed all 21 rows identical across 768/834/991: zero difference, exit 0.
Repointed, it separates everywhere: "Want to learn more" x=60→24 and w=176→200;
OFFICE HOURS x=296→256 @768, 318→256 @834, 370→256 @991; "Redondo Beach, CA"
x=532→488, 576→488, 681→488; MAP w=420→300 at every viewport; y 1833→1830. The
largest single delta is **193px** — `Redondo Beach, CA` @991 — and in the old
configuration that number was 0. `probe-chrome-count` now walks all nine
harness.json rows in table order and counts 13 interactive chrome elements per
page on the reference; pointed at our own build it refuses,
`served 200 but WITHOUT refMark`, exit 2.

**Two instruments caught lying, both mine, both cheap to have checked.** The
first draft of the test used `spawnSync` to run the child that fetches the
fixture — but the fixture server runs in the test process, and `spawnSync`
blocks that process's event loop until the child exits, so the child's request
could never be answered. Each affected test took **301,284 ms** and ended in
`fetch failed`. It presents as a slow test, not a broken one, which is why it
is worth the line in `probe-ref.test.mjs`. The second: I concluded "the fixture
servers aren't up" from an `lsof` that had only ever returned empty, on a
machine where `ps` is denied outright by the sandbox. Running `lsof` against a
port I had just bound printed the row, so the reading was sound — but it was
sound by luck, and an instrument that has only ever returned nothing is not
evidence of nothing.

**Honest accounting.** Nothing here re-derives any number these probes printed
historically; those remain unverified and this change does not make them
trustworthy. It establishes only that the probes can now see a difference and
refuse when they cannot. Against committed `harness.json` all 17 guarded probes
refuse today, because `beachfront-dentistry.webflow.io` still 404s and there is
no live reference to point at — the same answer `gate.sh` already gives.
Matching remains PAUSED; no round was run and no local browser was opened
against live pages.

## 2026-09-29 — 101 matching scripts that could only compare our build with itself, deleted (reddoorla/reddoor-maintenance#728)

The operator decided on 2026-09-29 that the matching scripts with no live
reference go, rather than being routed through the read layer. This is that
deletion, and the count is not the one the issue carried.

**The class, measured on `5221c02`.** #728 said 33 scripts pointed REF at our
own hosts. The class measured here is every tracked top-level `matching/*.mjs`
or `*.sh` that writes a literal `https://[www.]beachfrontdentistry.com` or
`beachfront-dentistry.webflow.io` URL: **147 files**. Of those, **101** were
deleted: each also loads a candidate (localhost / `BASE` / `CAND`), none calls
`assertRef`/`checkRef`, and nothing outside `matching/LEDGER.md` names them.
98 carry an own-host URL and 3 the webflow host (`probe-markup-align`,
`probe-markup-i2-z`, `probe-markup-i2-z2`). The guard grep was checked against
`probe-cut.mjs`, a known-guarded probe, before its empty result on the 101 was
believed. 33 is not reproducible from this tree; as with the 12-vs-33 record in
LEDGER 2026-09-09, the number depends on the grep shape, so the shape is
written above.

**Re-probed today.** `beachfront-dentistry.webflow.io/` → 404, 906 bytes,
`server: cloudflare`. `www.beachfrontdentistry.com/` → 301 to the apex,
`server: Netlify`. The apex → 200, 349,529 bytes, `server: Netlify`, and it
carries harness.json's `candMark` (`_app/immutable`) 29 times, so it is our
build by fingerprint, not by inference.

**Kept, and why.** The harness the recipe owns (`gate.sh`, `census.sh`,
`harness.mjs`, `next.mjs`, `strikes.mjs`, `build-spec.mjs`, `census-count.mjs`,
and the site records `floors.mjs`, `census-deviations.mjs`, `harness.json`):
this repo is the source `gen-match-harness-template.mjs` is cut from, and
CLAUDE.md tells every session to run `gate.sh`, `strikes.mjs` and `next.mjs`.
`gate.sh` was on the brief's delete list because #728 described its REF as the
dead webflow host; it now reads REF from harness.json and refuses through
`--check-ref` rather than comparing, so it is not the class. The 17 probes
guarded in #65, `probe-ref.mjs` and `probe-ref.test.mjs`, which names them: they
refuse loudly, which is the opposite of the silent always-match #728 is about.
Config-driven tools that take REF from harness.json (`walk.mjs`,
`hover-sweep.mjs`, `states.mjs`, `probe-anchor-parity.mjs`) hard-code no host
and would work against a live reference if harness.json had one. 37 scripts
that read only the reference host and load no candidate (`probe-atd.mjs`,
`probe-services*.mjs`, `shot-details-live.mjs`, …): they measure, they do not
compare, so they cannot report a false match; what they measure today is our
own build. Seven literal-host scripts named from outside the directory
(`probe-body-dom`, `probe-content-capture2`, `probe-contact`, `probe-qa2`,
`probe-team`, `-team2`, `-team3`, cited from `src/`, `gen-entities.mjs` or
`SPEC.md`). And `probe-markup-i2-z3`/`-z4`/`-z5`: the brief's
`probe-markup-i2-z*` glob covered them, but they are before/after shots of
localhost only, with no reference at all.

Nothing outside `matching/` referenced a deleted file: `package.json`, the
three workflows, `vite.config.ts` (vitest reads `src/` and `scripts/` only),
the ESLint and Prettier ignores, and every source comment were checked. The
directory goes from 226 entries to 125. Matching remains PAUSED; no probe was
run.

## 2026-10-04 — Off Slice Machine, onto the Prismic CLI (reddoor-maintenance#1090, `a3e5718`)

Phase 4 of the fleet migration (reddoor-maintenance
`docs/prismic-migration-plan-2026-10.md` §9), following espada's port of
reddoor-starter#166. Slice Machine is deprecated by Prismic since 2026-09-18;
models are now edited in the Type Builder and the generated files come from
`pnpm prismic:gen`. Matching stays PAUSED; nothing under `matching/` was
touched, and eslint still ignores that directory wholesale.

**`scripts/regen-prismic-types.mjs` is gone, and so is the reason it existed.**
It drove `@slicemachine/manager`'s write hook to regenerate the types without
the UI, because on 2026-08-12 the committed file was missing 39 types. It
resolved the manager through `slice-machine-ui`, which this change removes, so
it could not have kept running. The CLI regenerates both generated files from
the models on disk, headlessly, and the new `prismic-codegen` job fails a PR
whose generated files are stale.

**Regenerating found one stale model.** The new types add
`FormRepliesDocument`, `FormRepliesDocumentData` and
`FormRepliesDocumentDataRepliesItem` (147 exported names before, 149 after):
`customtypes/form_replies` arrived with the shared forms work and the old
generator was never re-run after it. Nothing else changed: the slice index maps
the same 30 slices to the same components. `reply-copy.ts`'s comment, which
described exactly that gap, now says it is closed.

**Six modules import the types by relative path, so no `app.d.ts` import was
needed.** `site-settings.ts`, the two `blux-catalog/page-doc` files and the
three detail routes' `+page.server.ts` now reach the root file one level
further up. svelte-check reported 0 errors before (4846 files, at `b0e14c9`)
and after (4832). A probe file assigning `"nope"` to
`Content.PageDocument["type"]` turned it red with 1 error, so the augmentation
is in the program and the 0 is not an empty check.

**`/slice-simulator` could not be framed by Prismic in production, for a
different reason than the dev server suggests.** The root layout's
`prerender = "auto"` made it a static file (`slice-simulator.html` in the
prerender output at `b0e14c9`), so Netlify served it with netlify.toml's `/*`
`X-Frame-Options: SAMEORIGIN` and its CSP only as a `<meta>` tag, which
cannot carry frame-ancestors. Measured on beachfrontdentistry.com on 2026-10-04
21:57 UTC: `/slice-simulator` and `/` both `X-Frame-Options: SAMEORIGIN`
with no CSP header, `/contact-us` (server-rendered) `SAMEORIGIN` plus
`frame-ancestors 'self'`. `vite preview` showed neither header on the
prerendered pages, because it does not apply netlify.toml. The route is now
`prerender = false`, and the hook (which set SAMEORIGIN on every response)
drops X-Frame-Options and widens frame-ancestors to
`'self' http://localhost:* https://*.prismic.io https://prismic.io` on that
route only, via the starter's `cms-framing.ts`. Re-measured from `vite
preview`: `/slice-simulator` carries no X-Frame-Options and exactly one
frame-ancestors, the widened one; `/`, `/our-team` (prerendered, no headers),
`/contact-us` and `/health` (SAMEORIGIN, plus `frame-ancestors 'self'` on
`/contact-us`) are unchanged. Netlify's static headers not reaching a
server-rendered response is caltex-landing's measurement, not this site's: here
every SSR response gets SAMEORIGIN from the hook anyway, so the live site
cannot tell the two sources apart. The first deploy is where to confirm it.

**What the tests prove, by mutation.** `src/hooks.server.test.ts` (ported from
the starter, 5 tests; the unit suite is 817 tests in 115 files) went red when
the hook ignored the route, when it kept X-Frame-Options there, when it framed
every route, when the widening kept the old frame-ancestors, and when a
trailing slash stopped matching. Setting `prerender = true` back on the route
turned nothing red: the build quietly emits `slice-simulator.html` again. The
codegen gate went red for a field added to a slice model, a field added to a
custom type, and a new slice folder, and green again after each was restored.

**Left alone on purpose.** Five slices (`Carousel`, `CollectionList`,
`QuestionList`, `SectionGrid`, `ServiceCategoryBand`) widen their types locally
with comments saying regenerating "needs a wired Slice Machine session". Those
comments are now wrong, and the widenings may be removable, but that is a code
change for its own PR. The tracked `scratchpad/regen-types.mjs` and the
`docs/superpowers/` plans describe the old generator as history. The generated
files are now raw CLI output and listed in `.prettierignore`, which reverses
this repo's earlier rule of formatting the types file: CI's gate compares
against the generator's own output, so it cannot also be prettier's.

The nightly drift sweep read this site's 39 models as matching Prismic at
`b0e14c9`, the base of this change, so nothing was owed to Prismic first.

## 2026-10-04 — The simulator leaves every public page's bundle; an encoded path gets the simulator's framing (`fix/simulator-chunk-and-encoded-framing`)

Ported from reddoor-starter#168, following caltex-landing#70 and vida-legacy-foundation#90; the starter's entry records the bundle fixes that failed before this one. `/slice-simulator` imports `SliceSimulator` from the `@prismicio/svelte` barrel, which re-exports it statically, so Rolldown put the simulator into the barrel's shared chunk (`DELQHYgd.js` on `main`), and every node that renders a `SliceZone` loaded it. `scripts/prismic-barrel.ts` declares that re-export-only module side-effect-free, and `SliceZone` is then bound directly.

Measured from the build manifest as each client node's static-import closure, gzipped, `main` → branch. Home went 83,431 → 79,067, `[uid]` 97,247 → 92,879, `/contact-us` 43,815 → 39,108, `/questions/[slug]` 42,888 → 38,178, `/services/[slug]` 43,212 → 38,503 and `/team-members/[slug]` 42,875 → 38,165. The `/dev` fixture and match routes dropped by the same ~4.4 KB. Every one of them reached the simulator chunk before, and none does after. `/slice-simulator` went 81,002 → 81,192 and carries the code in its own node. The root layout (61,820 → 61,816) never reached it.

The hook asked `isCmsFramedRoute(event.url.pathname)`, the raw path, while SvelteKit routes on the decoded one. From `vite preview` of `main`, `/slice%2Dsimulator` and `/slice%2dsimulator` rendered the simulator with `X-Frame-Options: SAMEORIGIN` and `frame-ancestors 'self'`. That failed closed, but it was the wrong route test. The hook now asks `event.route.id`, and both encoded paths answer like `/slice-simulator`.

The plugin and its test are the starter's, rewrapped by this repo's Prettier width. The bundle check lives in vitest (`scripts/` is already in `include`), so the smoke spec carries only the framing tests, with `/contact-us` as the 200 control. `vite.config.ts` imports the plugin without an extension, because this tsconfig does not set `allowImportingTsExtensions`. Against a `main` build, with the plugin file present but unregistered so that the test file could import it, vitest failed 4 of 16 (the bundle check, the encoded path, the null route and the exact match), and the smoke spec failed 2 of 4 (both encoded paths). On the branch, everything passes. With the plugin removed and the site rebuilt, the bundle check fails on the first `/dev` node. With the hook back on the pathname, the encoded-path and null-route tests fail.

## 2026-10-05 — Tests build; they don't freeze: the match's pins leave the gate while matching stays paused (#84)

Matching has been paused since 2026-09-01, but the specs written during it still ran inside `ci / ci`. About 45% of the Playwright assertions pinned px, colours, durations or counts left over from the Webflow match and Tim's MarkUp rounds. A taller hero, a moved footer wave, a ninth nav link or a new hover colour each turned the gate red without a bug. The model is reddoorla/roalson-interests#256, which the native template now ships as reddoor-starter#180.

**What a red now means.**

- **The gate.** 86 of 254 Playwright tests are tagged `@smoke`, and vitest has had its pins removed:
  - Gone: class lists and the WaveDivider knot path.
  - Containment checks now: the nav's `toHaveLength(9)` and "Make a Payment last", the ServiceCategoryBand link lists, and the review badge track.
- **Nightly.** `test:nightly` runs nine motion and timing files: page transitions, the review mask, the team slider loop, hero video, the reveal, accordion timing and the nav menu. It blocks nothing.
- **Scaffold.** `test:scaffold` holds the rest. No test was deleted.
- **Hook.** The pre-commit prettier hook from reddoor-starter#169 is in.
- **Matching.** `matching/` is untouched and `matching/PAUSED` stays.

**Measured.** On `main` the full suite was 254 tests in 13.1 min locally, with 5 red under load: three qa-expand runs and two reveal-first-paint runs. `ci / ci` on this branch passed in 3 min 32 s. Locally, vitest passes 810 and svelte-check reports 0 errors.

**Tailwind scans test files.** Deleting `hover:bg-[#0e7799]` from Nav.test.ts drops one utility from the CSS bundle. It appears in no non-test source, so no page changes.

**Comments.** One comment that cited a removed assertion was retargeted (QuestionCard → qa-expand's `not.toBeInViewport()`). Three that were already wrong were corrected: site-settings, appointment-modal and SectionGrid.

**Found and filed.**

- #74: the menu overlay never renders a dropdown's children.
- #75: no browser test covers the Turnstile reservation.
- #76: no browser test covers the map's focus ring.
- #77: the Blux gutter copies are synced by comment only.
- #78: overlay captions on touch and focus are unmeasured.
- #79: the modal's wheel scroll-lock check is gone.
- #80: prove the re-tiered `@smoke` specs in a browser.
- #81: footer and menu links drop to 2.70:1 and 2.87:1 on hover.
- #82: menu-wash-contrast assumes white links.
- #83: the cyan pill's ink swap is untested.

## 2026-10-05 — The freeze round: designer edits stay green, real bugs go red (#84)

The tiers entry above claimed the gate no longer freezes design. This entry is that claim tested. Each edit below was made to the site source, run through the whole gate (vitest and the `@smoke` tier), and then reverted.

**Designer edits.** Four were applied together:

- a tenth menu row, "Invisalign";
- the teal pill hover border and the menu-pill hover ink moved to other AA-passing colours;
- the modal field focus ramp changed from 150ms to 200ms, with the ring moved to #0b6180;
- the review card raised from 400px to 440px.

On main the four turned 8 tests red: 3 in vitest (the site-config link count, the Footer hover border, the Nav hover ink) and 5 in Playwright (`rows toHaveLength(9)`, the 1354×930 fit twice, the `0.15s` ramp, `card.h` 400).

On this branch, one red was left. `src/lib/blux/site-config.test.ts` still pinned `toHaveLength(5)` and the exact href list. It now asserts that the five core destinations are among the menu links, plus a new property: every internal nav link points at a page this site serves. The served set is built from the seeded pages, services, people and questions, plus the static route directories. After that rewrite, the gate was green. In vitest, the rewritten file passed 6/6 and the other 115 files passed in the same run. The `@smoke` tier passed 86/86.

**Real bugs.** Each one was applied alone:

- Removing the Name field's `autofocus` went red in `AppointmentModal.test.ts` and in the `@smoke` "opens onto the Name field".
- Putting the menu wash back to brand cyan #129ecc (about 2.9:1) went red in the Nav pill AA unit test and in menu-wash-contrast at 390 and 1440.
- Pointing "Meet Our Team" at `/our-teams` went red in both new site-config checks.

A probe with a new menu item to a dead target, the core links intact, turned only the link-target check red.

**Honest accounting.** The `@smoke` tier never follows a menu link. The broken-link bug was caught only by the unit test, and the full `@smoke` run stayed 86/86 green under it. The link-target check knows a page exists only from the seed module, so a nav link to a page published in Prismic but missing from `beachfront-pages.js` also goes red. Its failure message names the file to update.

Two `@smoke` tests use `boundingBox`: "the ✕ is a real touch target" and the 24×24 targets block. They stay in the gate deliberately. A WCAG 2.5.8 minimum is a contract, not a design value, so they are an exception to the letter of the `@smoke` rule.

## 2026-10-19 — SvelteKit 3 and adapter-netlify 7: config in the sveltekit() plugin, env vars declared (replaces Renovate #87 and #88)

Renovate opened `@sveltejs/kit` 3 (#87) and `@sveltejs/adapter-netlify` 7 (#88) as two red PRs. Neither can land alone: adapter 7 peers kit `^3`, and kit 3 refuses to start beside `svelte.config.js` (`config_file_unsupported`). This is one hand port of reddoor-starter#187 and #188, onto `staging`, done as reddoor-maintenance P1-53. The installed versions are kit 3.1.0 and adapter 7.0.1. `@reddoorla/maintenance` stays on 0.97.0, the starter's version: its peer range still says kit `^2`, but the peer is optional and pnpm installs without a warning. A 3-way apply of the starter's patch conflicted heavily here, because this site has drifted far from the starter. It has a Maps-gated CSP, a frozen-Blux prerender policy, prerendered robots.txt and sitemap.xml, and JSON-LD for the practice.

**What kit 3 forced.** The config moved to `sveltekit.config.js` with no `kit` key, and `vite.config.ts` passes it to `sveltekit(kitConfig)`. `eslint.config.js` imports the same object. Kit no longer provides `$lib`, so it is in `alias` now. That earns a deprecation warning in every build until the site moves to `#lib`. The `preview` matcher moved into `src/params.ts` and returns the value or `undefined`. A boolean `false` would count as a match in kit 3. `Handle` comes from `@sveltejs/kit/hooks`, and the navigation types come from `$app/navigation`. `$app/environment` became `$app/env` in four files. The eight `error(404, { message })` calls became `error(404, message)`. The three env readers moved to `$app/env/*`: the contact action, the Turnstile widget and `/health`. `src/env.ts` declares the three variables they read, `FORMS_INGEST_URL`, `FORMS_INGEST_TOKEN` and `PUBLIC_TURNSTILE_SITE_KEY`. Those are the only `$env` reads in `src/`. Everything else comes through `import.meta.env.VITE_*`, which kit's list does not filter. A production build served by `vite preview` with all three variables set answered `/health` with `{"ok":true,"prismic":"ok","forms":{"ingestUrl":true,"ingestToken":true,"turnstile":true,"testMode":true}}`. A contact POST from the server's own host reached the action, which then failed on the fake ingest URL (502). The same POST from a foreign `Origin` got 403. `tsconfig.json` now extends `$app/tsconfig` with its own `include`. That put `sveltekit.config.js` under svelte-check for the first time, because kit 2's generated include never listed `svelte.config.js`. Five CSP spreads failed to type, since a widened `string[]` is not a kit `Csp.Source`. They are now `@type {const}` casts. The policy itself is byte-identical: the old `kit.csp` and the new `csp` give the same JSON in production and dev, with and without `VITE_GOOGLE_MAPS_KEY`.

**The origin, which is where this site differed from the starter.** Kit 3 removed `prerender.origin`. Its replacement, `paths.origin`, is also the only origin kit 3's CSRF check accepts, so it is not set. A form POST from the netlify.app mirror or a later custom domain would get 403. Instead we use the starter's `productionOrigin`, passed as the `__REDDOOR_SITE_ORIGIN__` define, and `$lib/seo`'s `siteOrigin`. The starter feeds only canonical, og:url and og:image through it. Here, five more prerendered reads of the origin had to follow. The layout's `Dentist` JSON-LD read `page.url.origin`. robots.txt and sitemap.xml are both still prerendered here (the starter made them per-request in its #140). `ProductDetail`'s share links read `page.url.href`, though no product page is prerendered today. robots.txt and sitemap.xml stay prerendered, because changing that is not something kit 3 forces. The measurement: `URL=https://www.beachfrontdentistry.com pnpm build` on `staging` and on this branch each produced 82 `.html/.xml/.txt` files. Zero of them contained `sveltekit-prerender` on either side. The 402 production-origin URLs baked into them sort to the same md5 on both sides. robots.txt is identical, and sitemap.xml is identical except for `lastmod`. The negative control is the same branch built with no `URL`: all 82 files then carried the placeholder, so the grep can see it.

**A belief corrected.** `scripts/lib/body-links.mjs` says absolute `beachfrontdentistry.com` links would become crawlable, and could break the build, once `prerender.origin` named the real domain. With no prerender origin at all in kit 3, the crawler's origin is always the placeholder, so that hazard is gone for good. The comment now says so. Separately, `staging` already builds green with the production `URL` (82 files), so the "fails today" note there is out of date too.

**Preview end (starter #188).** The layout renders `PrismicPreview`. `@prismicio/svelte` 2.2.2 ends a preview with `goto(url, { invalidateAll, noScroll })`. Kit 3 rejects that in dev (`goto_options_removed`) and resets scroll in production. The starter's local copy passing `{ refreshAll: true, reset: false }` is ported as written. Its test goes red against the upstream component: `expected { invalidateAll: true, noScroll: true } to match object { reset: false, refreshAll: true }`. Here it also needs the layout's `siteImages` and a mocked `$app/env/public`, because the layout mounts the appointment modal's Turnstile widget.

**The gate.** `scripts/kit-config.test.ts` is the starter's, unchanged, and runs in vitest. It passed (14/14) on the migrated tree before any mutation was run. Each mutation then went red. Restoring `svelte.config.js` stopped vitest itself with `config_file_unsupported` (exit 1). An `$app/stores` import in `ProductDetail.svelte` failed one test, and so did `paths: { origin }` in the config and dropping `FORMS_INGEST_TOKEN` from `src/env.ts`. `scripts/prismic-barrel.test.ts` now reads kit 3's `.svelte-kit/generated/build/client-optimized/app.js`. Checks on this tree: prettier clean, eslint clean, svelte-check 0 errors and 0 warnings (staging is also 0/0), vitest 119 files, with 834 passed and 1 skipped. Staging gave 116 files, 810 passed and 4 skipped. Its run had no build present, so the barrel test's three built-output cases skipped. The Playwright `@smoke` tier was not run locally, because the container's Chromium does not match. CI runs it.

**Review rounds 1 to 3 kept finding the same gap in a new place.** After the port, kit 3 prerenders with `http://sveltekit-prerender` as `page.url`'s origin, and only reads that go through `$lib/seo`'s `siteOrigin` get the production URL. Round 1 found nothing tested that. Round 2 found the first test pinned call sites, so rewriting the sitemap's `<loc>` as `new URL(path, url).href` slipped past. Round 3 found that the layout's JSON-LD could do the same with `${page.url.protocol}//${page.url.host}`. Each of these built green and shipped the placeholder into 80 pages or the whole sitemap. A source scan cannot list every spelling, so `scripts/prerender-origin.mjs` (run first in `pnpm test`, which CI runs) checks the output instead. It builds with `URL=https://beachfrontdentistry.com`, as Netlify does, and fails on any built file that still names the placeholder. Its control requires at least 50 files that do carry the production URL; today's build has 163 files, 82 of them carrying it. Each of the rewrites above makes it fail. It costs one more build, about 22 s. No product page is prerendered today (the catalog is empty), so ProductDetail's share links never reach this check. The source scan in `src/routes/prerender-origin.test.ts` still pins them to `siteOrigin`.

**Round 4 found that the output check matched only the literal `http://sveltekit-prerender`.** A share link built from `encodeURIComponent(page.url.href)` put `http%3A%2F%2Fsveltekit-prerender%2F` into 80 pages, and the check passed. It now matches the bare host `sveltekit-prerender`. A clean build names that host nowhere outside `_app/immutable`, where `$lib/seo`'s own constant lives. It also scans every built file, not only five extensions, and skips binaries by their NUL byte. Its main-module guard now resolves symlinks; before, a symlinked path built nothing and passed vacuously. An earlier sentence in this entry said a `page.url.href` share would start failing the day a product page is prerendered. That was wrong for the check as it stood, and it is true only from this change on.

## 2026-10-24 — The Q&A toggle's visible number is now in its name; lock-file maintenance lands (#104, #91, #105)

Lock-file maintenance #91 had been red since 2026-10-23 9:15am PT. Two `@smoke` axe specs failed, "home" and "ask the doctor", with `label-content-name-mismatch` on the Q&A card toggles. svelte-check found 0 errors, so this was not P1-64's `@types/node`. The lockfile moved `axe-core` and `@axe-core/playwright` from 4.13.0 to 4.14.0. Diffing the rule definition in the two published builds explains the failure. In 4.13 the rule's tags end in `experimental`, and in 4.14 they do not; its other tags are unchanged (`wcag21a`, `wcag253`, ACT `2ee8b8`). `tests/a11y/pages.spec.ts` selects rules by `withTags(["wcag2a", …, "wcag21a", …])`, and axe skips experimental rules unless asked for them, so the rule had never run here. No markup changed. The instrument changed, and it found a violation that had always been there.

**It is a real WCAG 2.5.3 (Label in Name) failure, not a false positive.** Each numbered card's toggle shows only its circled number ("01"), while its `aria-label` was "Expand: <title>". A voice-control user saying "click 01" reached nothing. The featured cards on home have no number and no visible text, so the rule does not apply to them (`label-content-name-mismatch-matches` returns false on empty visible text). That is why the failure lists only numbered cards. The name now leads with the number, "01. Expand: <title>", in #104. The change is to `aria-label` only, so nothing a visitor sees changed, and no screenshot sign-off was needed. Leading with the number follows WCAG's advice to start the name with the visible label. axe only needs it contained: its `isStringContained` lowercases both strings and strips punctuation before comparing.

**These are not P1-53's failures.** P1-53's journal (maintenance, 2026-10-19) records accessibility checks failing on Beachfront's live site when run from a container, while they were green in CI. #91's failures were in CI against the PR's own build, with `staging` green on axe 4.13 at `e222aa5`. They are new, and the rule change is their whole cause.

**Proof.** On #91's head (axe 4.14), the nine-page axe spec ran locally: home and ask-the-doctor were red without the fix, and 9/9 passed with it. A unit test checks the property the rule checks, the same way `CollectionList.test.ts` does for 2.5.3. Each toggle's trimmed visible text must be contained in its `aria-label`, on the teaser and numbered variations, collapsed and after a click. Putting `QuestionCard.svelte` back to `staging`'s copy turns both cases red. The first version of that test recomputed "01" and asserted `startsWith`. The one review round called that a pin on the number format that covered only one state, and it was rewritten before merge. That round's other findings were two nits, both left as they are, with the reasons in #104. One nit predates this change: the name says "Expand"/"Collapse" while `aria-expanded` already announces that state. `aria-labelledby` pointing at the number and the `<h3>` would be cleaner, but it is larger than this fix needed.

**Honest accounting.** #104's own CI could not prove the fix. It still ran axe 4.13, which skips the rule, so it would have passed with or without the change. The proof against 4.14 was the local run until Renovate rebased #91 onto `staging` at 15:06Z. #91's `ci / ci` then installed `@axe-core/playwright 4.14.0` and passed 86/86 `@smoke`. #91 was landed by hand, green, at `82be36a`.

**Promotion prep.** `main` held squashed copies of #101 (the last promotion) and #102 (vite 8.3.3, fast-tracked). The two branches conflicted only on `pnpm-lock.yaml`. #105 merges `main` into `staging` and keeps `staging`'s lock, since #91's vite 8.3.5 already satisfies #102. `pnpm install` left that lock unchanged. #105 landed as a merge commit, so the promotion PR has `main` as an ancestor.

## 2026-10-27 — Fleet test audit: design-value pins leave the unit tests, two real catches stay (#113)

The fleet test audit (`reddoorla/reddoor-workspace` `audits/2026-10-26-fleet-test-audit/report.md`) read every test on this site against "Tests build; they don't freeze" and flagged 97; 13 broke the rule. This PR is batch B for this site: the audited diff loosens or drops those 13 across twelve files, and before it was written a reviewer wrote 21 mutants against the code those lines guarded, to find which deletions would lose a real catch. Eleven were still caught by lines the diff keeps. Two were real losses (below). None was a design value a visitor could see, and eight were invisible: the code they guard reaches no deployed page. ScreenWidthMedia and VimeoBanner are imported only by `/dev/a11y-fixtures`, so their poster-hold, hard-cap and watchdog timings now advance to the next timer instead of naming a millisecond count. No published document uses the gallery or split_feature slices (Prismic query, 2026-10-27), and the carousel caption's `txt-role-text5` is the starter's empty placeholder rule. What left the tests is the class lists (`txt-role-text12`, `txt-role-text5`), the exact `calc(50% - gutter)` cell bases (now "contains 50%"), and the `.qa-item` count of six. The team-card spec's pointer test now asks only whether the point under each part's centre is inside the link. It no longer requires `cursor: pointer`, a computed style.

**Four removals that were not design values (review 1).** The first draft also dropped TitleBand's background `rgb(1, 2, 3)`, Hero band's `minHeight: 80vh`, SplitFeature's 60/40 `--cell-basis` and the captioned gallery's two absent-attribute checks, and this entry called the first three design-value pins. They are not: each value is one the test puts in its own fixture `presentation.bands[n]`, and the assertion checks that the slice passes the manifest band through to the `<section>` or the cell. The reviewer reproduced the loss: `<SectionBand band={null}>` in TitleBand, and a Hero band with its style emptied, both passed the trimmed suites. All four are back, the first three now read from the fixture instead of a literal (`${ratio}%` and `${100 - ratio}%` for the split). The ScreenWidthMedia soft-cap test, which advanced to the next timer, also passed with the soft cap deleted, because the next timer was then the hard cap, which reveals too. It now asserts that acceptance starts a timer and that once it fires no timer is left pending, which holds only if the soft cap fired first and cleared the hard cap.

**The two catches kept.** The diff had replaced ProductListing's `toHaveLength(3)` and `links[0]` check with "every product's href is among the links". That loses two defects the reviewer reproduced. A tile split into an image link and a title link gives each product two tab stops and two announcements, and `items.unshift` reverses the owner's order inside a sub-category while the sub-headings stay in order. Both are back as assertions that pin no count a designer controls. One asserts exactly one link per product href. The other asserts that within each sub-category section the product hrefs appear in the order the products were passed in. Each was proved by its reviewer mutant through maintenance's `scripts/mutate.mjs --in-place`, and both came back red (2 of 2), each failing only its own new test.

**What surprised me.** Two things in this container, neither from this change. `src/routes/layout-preview-end.test.ts` fails 2 of its cases on unmodified `main` too (a 60 s timeout, then a leftover `/about` URL), and `scripts/kit-config.test.ts` timed out once at 5 s under the full parallel run while passing alone. svelte-check reported 35 `./$types` errors in the worktree, which were also an artifact of the setup: kit 3 writes its tsconfig into `node_modules/$app`, and a symlinked `node_modules` resolves its `rootDirs` to the other checkout. With `rootDirs` pointed at the worktree it reports 0 errors. And the brief said to branch from `main`, but `main-gate.yml` admits only `staging` or a Renovate patch, so the branch was rebased onto `staging`. The two differ only in `.nvmrc` and the lockfile.

## 2026-10-27 — Inherit the starters' test-pin fixes (#114)

Batch C of the fleet test audit (`reddoorla/reddoor-workspace` `audits/2026-10-26-fleet-test-audit/report.md`) fixed design-value and exact-count pins in the starters, and this site carries the starters' copies of those tests, so the same fixes are ported here. The hunks applied cleanly; the intent is the starters' own, with no design value, no source read as text and no exact list.

`src/lib/actions/animateIn.test.ts` "honors a custom delayMax" pinned `transitionDelay` to exactly `400ms` at `delayMax: 800`, a duration, which this repo's "Tests build; they don't freeze" keeps out of the gate. It now takes the starter's three relations: `delayMax: 0` reveals with no delay, `delayMax: 100` keeps the delay at or under 100 even at the right edge (`left: 999` of 1000, where the delay is largest), and an element at `left: 800` reveals later than one at `left: 200`. The last relation is the one that still notices a stagger that ignores position or reads the wrong edge; without it the first two hold even when every delay is 0. This site's `ScreenWidthMedia.test.ts` was already rewritten in #113, so only `animateIn` is taken.

Every kept assertion was proved by mutation, with the starter PRs' mutants plus one per new relation and a negative control: 6 mutants, 4 red as expected and 2 surviving as expected. Review 1 added the fourth red: with the bounded element at the midpoint, a delay of twice `delayMax` (`2 * cfg.delayMax *`) still passed `<= 100`; at the right edge it gives 199.8ms and fails. The survivors are the ones the starters already named: a `delayMax` clamped to 400ms only shortens a stagger (design value), and the negative control, the delay's position ratio written as `left * (1 / innerWidth)`, stays green as it must.

## 2026-10-27 — The slice simulator takes a children snippet, so Renovate's @prismicio/svelte 3 PR could land (#112, `77cee7f`)

Renovate's `@prismicio/svelte` 2.x → 3.0.0 major (published that morning) failed `ci / ci` on one line of `svelte-check`: `'$$_rotalumiSecilS0.$$slot_def' is of type 'unknown'` at `<SliceSimulator let:slices>` in `src/routes/slice-simulator/+page.svelte`. In v3, `SliceSimulator` is a Svelte 5 component that takes `children: Snippet<[{ slices }]>`. In v2 it was a legacy `<slot {slices} />`. The fix is the snippet form, `{#snippet children({ slices })}`. It could not land ahead of the bump: on v2 the same snippet fails `svelte-check` with `Binding element 'slices' implicitly has an 'any' type`. So it rode as a commit on Renovate's own branch, and the PR merged into `staging`. It is in `staging` only: promoting it to `main` is the operator's call.

This was a migration to a major, so it went to the operator as reddoor-workspace `decisions/2026-10-27-1336-p1-80-prismic-svelte-3-major.md`. He chose "Take v3 + queue starters". The same change for `reddoor-starter` and `reddoor-starter-blux` is queued as its own task, so later sites stop getting the same red v3 PR.

Not proven: no test renders `/slice-simulator` inside Prismic's builder. The evidence that it works on v3 is the type check, the build, and a review that read v3's component (it renders `children?.({ slices })` inside its root, and with no simulator message yet it shows only the empty white overlay).

Backlog: P1-80.

## 2026-11-01 — /services stops scrolling sideways from 992 to 1279, and a mobile-overflow spec (P1-90, `fix/p1-90-services-grid`)

P1-90's census (reddoorla/reddoor-maintenance#1876) read `/services` as 1132px wide at 1024. The census tested only up to 1024, but the overflow runs from 992 to 1279. The cause is ServiceCategoryBand's two 640px tracks, which are wider than the content column below 1280. The reference does it too: its `1fr` track resolves to 512 at 992 and its grid overflows by 128px (§B.4.1). The operator picked one centred 640px column from 992 to 1279 (option 1 of three). Before it was built, it was injected on production: no overflow at 992, 1024, 1100 or 1279, and the cards kept their 600×640 with nothing cut. On a production build of this branch, the same holds at every width from 390 to 1440, and 1280 and up are unchanged. The LEDGER carries the deviation.

`tests/smoke/mobile-overflow.spec.ts` is ported from williamson-construction-co#46. Its `measure()` went through four rounds of adversarial review there, and the same function sits in the-tower-burbank#40 and the-pointe-burbank#56. It covers one route per template (the list `tests/a11y/pages.spec.ts` uses, since `tests/smoke/routes.ts` holds only `/`) at 320, 390, 768, 820, 1024, 1100 and 1280. It is untagged: `measure()` reads layout rects, which "`@smoke` is earned" keeps out of the gate, and `mobile-ux.spec.ts`'s `@smoke` sideways check already covers 360–430. Reduced motion is set with `page.emulateMedia`, which `playwright.config.ts` records as the form that takes effect here.

With the grid change reverted, the spec fails `/services` at 1024 and 1100, on both of two runs.

**It also fails `/your-first-visit` at 768 and 820, and this PR does not fix that (#119).** The spec measures at `load` with no settle wait. Before hydration, the team Slider is laid out for desktop at every width, so at 768 "Dr. Robert Quan" runs from 472 to 948. Without JS it stays that way, with cards overflowing their 383px cells. After hydration, the peeking slide is `inert` and wholly off-screen. The test is left red rather than skipped. The section clips on x, so the page does not scroll sideways.

**Beliefs corrected.**

- The first full run failed `/your-first-visit` from 768 to 1280 on the team Slider's next card. Above 991 that card sits under the operator-directed edge fade, and below that it is a bare peek. Either way it is designed. The Slider marks every slide not on view `inert`, so the shared `measure()` now skips inert text.
- Inside Playwright's test runner, the page is measured before hydration more often than in a standalone script. The two disagreed about the same card at 768 until the no-JS render showed why.

**Correction, after review round 1 (P1-90e, same day).** Two things above were wrong.

- **The range.** The old layout scrolled sideways from 992 to 1239, not to 1279. Re-measured on a production build with the grid reverted: the page is 1239 wide at 1238 and 1240 at 1239, and it fits from 1240 on. From 1240 to 1279 the two cards fitted only by spilling into the section's 60px side padding, flush with the screen (0–600 and 640–1240 at 1240, 20–620 and 660–1260 at 1279). The content column is narrower than two 640px tracks at every width up to 1399, and at 1280 the cards still sit 20px from each edge. The injection "no overflow at 1279" proved nothing, because the old layout passed there too: it was no negative control. The operator kept the band at 992–1279 (reddoor-workspace `decisions/2026-11-01-2148-p1-90d-measure-review-limit-and-beachfront-band.md`, "Keep 992–1279"), so from 1240 to 1279 a layout that did not scroll now becomes one centred column. That is his choice; it is not a fix. The spec now also measures 992 and 1279. With the grid reverted, it goes red at 992, 1024 and 1100 and stays green at 1279, on both of two runs.
- **The "Beliefs corrected" bullet about the test runner.** The variable was the server, not the runner against a script. Measured at `load`, `/your-first-visit` at 768 and 820 failed 6 of 6 runs on the dev server and 0 of 40 on a preview build. Before hydration, the viewport store reads its server default of 1024 at every width, so the team Slider is laid out for 1024, and on the dev server the measurement often wins the race. The spec now waits for SvelteKit's `history.scrollRestoration = "manual"`, which `_start_router()` sets only after `_hydrate()` returns, and then two frames. On the dev server, the same two tests went 10 of 10 green with that wait, and 6 of 6 red with it removed. The no-JS layout is now its own `javaScriptEnabled: false` block at 768 and 820, marked `test.fail()` against #119. With `test.fail` removed it is red 4 of 4, on cut text (the section clips on x, so the page width holds), and it will report as soon as #119 is fixed.
- **The reduced-motion sentence.** The entry says reduced motion "is set with `page.emulateMedia`, which `playwright.config.ts` records as the form that takes effect here". Since `@reddoorla/maintenance` 0.90.1 (the repo is on 0.97.0), `contextOptions.reducedMotion` takes effect too, and the call is a redundant safeguard. Review round 2 was clean. It also found that without JS `/your-first-visit` cuts text at 480, 600 and 767, besides 768 and 820; the no-JS block tests the two widths in the matrix, and its comment now names all five.

## 2026-11-03 — No Reddoor address in the served HTML (`fix/no-reddoor-address-in-html`)

The operator asked why sales pitches for Beachfront's dentist ("Dr. Hopkins", "Scaling your lead flow at Beachfront Dentistry") were reaching tucker@reddoorla.com when the site has a form. The only email address anywhere in the live HTML was in an HTML comment in `src/app.html`, beside the Search Console verification meta tag: "issued to tucker@reddoorla.com". SvelteKit ships `app.html` comments verbatim, so the address was on every one of the 81 sitemap pages, and an address-harvesting scraper reads raw HTML, comments included. It was not a mailto, JSON-LD, Prismic content or a starter default: a grep of the whole fleet's live pages found no other site carrying a Reddoor address except reddoorla.com's own `info@`.

The comment now says the token was issued to Reddoor's Google account, and that no email address belongs in that file. The meta tag itself is untouched; removing it would un-verify the Search Console owner. Honest accounting: the comment is the one place the scraper could have read the address from this site, but whoever sent the pitches may also have it from elsewhere (a past scrape, a list), so removing it stops new harvesting, not mail already in someone's database.

## 2026-11-04 — vitest 4 → 5 (#111, `85dd932`)

Fleet majors phase 2, group B (the workspace's `briefs/2026-11-04-fleet-majors/`). The dashboard listed this site as a major behind on `vitest`. Renovate's PR landed into `staging` as Renovate opened it: v5 needed no config change. Locally, v4.1.12 and v5.1.0 both ran 120 files, with 839 passed and 4 skipped, and every test had the same status on both. CI's log shows `RUN v5.1.0`, 120 files, 842 passed and 1 skipped, and 86 smoke tests passed. The lockfile moves only the vitest family, so the built site is unchanged. vitest 5 drops the quotes around `%s` arguments in `.each` titles. That is cosmetic: nothing filters on those names.

Because no config changed, there was nothing to revert, so no mutation could go red. Pinning v4 with the same config stays green, as it did on ERP. The proof that v5 is in use is the `RUN v5.1.0` line, not a config difference.

Before the promotion, `main` was brought into `staging` with maintenance's `staging-bring-main.mjs` (#129, `a0c5141`). `main`'s only missing commit was the previous promotion's merge commit, so the merge changed no file and only made `main` a parent. `staging--beachfront-dentistry-rd.netlify.app` at `85dd932` matched `beachfrontdentistry.com` on all 81 sitemap routes, `/health` and a 404, after normalising. The promotion stays the operator's, and the Maintenance report due Sun 11-08 is a reason to time it.

## 2026-11-06 — jsdom 30 → 31, and the style reads now read what a browser reads (P1-102, `claude/p1-102-jsdom-31` into `staging`)

jsdom 31.0.0 replaced its CSS engine, and inline styles now read back the way Chromium reads them. On jsdom 30 this suite failed none of its tests; on 31 it failed 14 of 843, all in `animateIn.test.ts` and `Slider.test.ts`, and every one was a read of an inline style back, not a behaviour change. Chromium 153 gives jsdom 31's value for each of them. The operator chose to rewrite those reads in test files only, with no source change (workspace `decisions/2026-11-06-1745-p1-102-jsdom-31-style-serialisation.md`, answer (a); reddoorla/reddoor-maintenance#1967).

`translateY(0)` reads `translateY(0px)`. The harder one is the transition: `animateIn` writes a `var()` shorthand and then sets `transitionDelay`, and from then on the shorthand reads `""` in jsdom 31 and in a browser. The tests now read the transition the way a browser applies it, through `getComputedStyle`, with the easing token defined on `:root` the way `app.css` defines it. **Belief corrected on contact:** with the token undefined, jsdom 31 computes `transition-property: all` and `0s`, because an unresolved `var()` is invalid at computed-value time, so a computed read is only honest once the token exists. The tests use a sentinel curve for the token, so a match also proves the `var()` reached it. The Slider's infinite-mode `indexOf` parsed the slide index out of `calc(i * (-100% - gap) / n)`, which a browser simplifies to `calc(-500% - 5rem)`; it now reads the percent term over -100 (these tests run at one card per view), and an off-by-one in the source turns four tests red. This site's `animateIn` reads `--transition-out-expo`, not `--transition-fast-slow`. Four reads that still passed had gone vacuous on 31 (`"" === ""`): the viewport `update` no-op check, the reduced-motion check, the `disabled` settle check and the timer release check. They were rewritten too, and are listed in the PR.

The proof: vitest runs 120 files and 843 tests with the same per-file counts as `staging` (recounted with `--reporter=json` on both), nine source mutations each turn a rewritten read red, and `environment: 'node'` turns 534 of 820 tests red.

Review round 1 (one Opus reviewer, three lenses, all six sites at once) found no blocker. Its nits are folded in: the triggered reduced-motion check now reads `style.cssText`, and the list of vacuous reads above names the fourth.

Review round 2 (Opus, three lenses, the six PRs at once) found minors and nits only, so the review closes clean; the nits in this PR's own files are folded in.

## 2026-11-09 — Lighthouse: Turnstile off every page, Typekit unchained, Read More named (#138, `9978a56` into `staging`; promotion #142 open)

The operator asked why Beachfront's Lighthouse performance was the fleet's lowest: 88 on the 11-08 nightly, against 89 to 100 elsewhere. The first correction came from reading the instrument. The fleet nightly (`reddoor-maintenance` `src/audits/lighthouse.ts`, `deployedLighthouse`) scores the **desktop** preset with devtools throttling, 3 runs averaged, against the fleet row's `url`. That url was `https://www.beachfrontdentistry.com/`, which 301s to the apex, so every nightly paid a redirect. The brief had said mobile.

Measured from the cloud container with that exact configuration, 9 runs each: production `www` scored 78 (67–79), the apex 84 (84–85), and `staging` 84 (80–86). The container reads about 3 below the nightly (data-dynamiq: 97 here, 100 there), which makes the apex consistent with 86–88. On `www` the container read lower again, because the egress proxy inflates the redirect to 444 ms. The decisive cost was Speed Index, at 5.3–5.8 s and scored 0.01: the hero flyover cuts between scenes for the whole trace, so the page never settles.

What #138 fixed, none of it visible:

- **Turnstile.** The appointment modal lives in the root layout, and a native `<dialog>` keeps its children mounted while closed. So every page view loaded Cloudflare's api.js and ran a challenge: about 1.9 MB of challenge assets (1,473 + 221 + 220 KB in the trace). In headless Chrome that challenge also threw `TurnstileError 600010`, the only failing best-practices audit. The widget now mounts on the first open. api.js is warmed when a pointer or focus reaches any `#appointment` link, because review round 1 found that a challenge started only at open leaves a fast first submit tokenless. With `require_turnstile` off for this site, that costs screening, not leads. Once mounted, the widget stays mounted: unmounting on close collapsed its 65px box during the dialog's 240ms exit fade.
- **Typekit.** `tao4byj.css` `@import`s `p.typekit.net/p.css`, which could not start until the first sheet landed, adding ~330 ms past the site's own CSS. It is now preloaded in parallel. The old `crossorigin` preconnect to p.typekit.net matched nothing, because p.css is a no-CORS fetch. Drift of the preload URL is #140.
- **SEO.** Six "Read More" links failed link-text (SEO 92). Each now carries its question as sr-only text. `pill-label.spec.ts` counted the sr-only span's rects as painted lines and now walks visible text nodes only; it was not run (no local browser, not in CI).
- **Annotations.** Lossless WebP, 134 KB down to 53 KB. Alpha and every visible pixel are identical as decoded by sharp. The round-1 reviewer counted 9,664 differing RGB pixels with another decoder; a recheck with sharp found zero, and the inline filter zeroes RGB anyway.

After the merge, the `staging` deploy measured, with the same 9 runs: desktop 84 → **88 (87–89)**, best practices 96 → **100**, SEO 92 → **100**. Mobile went from 71 (production apex) to **89**; on mobile, FCP fell from 3.6 s to 2.0 s and TBT from 243 to 66 ms, mostly from not running Cloudflare's challenge.

Tried and abandoned: delaying the flyover until 2.5 s after load (draft #139, closed). It scored 89 (89–91), the same as without the delay. Playback began at 3.5 s, and Lighthouse kept recording until about 12 s in both builds, because a playing video keeps the page from going quiet. Any autoplay inside the first ~12 s costs the same Speed Index, so a delay is not a lever. A first attempt to A/B this from a local static server was discarded: the app never hydrates there, because `/_app/env.js` is served by Netlify, so the video never played and both builds scored 100. Only a deploy preview is a valid instrument for this site.

The operator's decision (`reddoor-workspace` `decisions/2026-11-09-2058-beachfront-hero-video-lighthouse.md`): keep the autoplaying flyover. It is the client's signature, matched to the original site, and it is the written reason for the gap to 95. He also approved moving the fleet row's `url` to the apex, done in Turso at 1:14pm PT. `search_console_property` stays on `www`, because the service account has no access to an apex property. That `www` URL-prefix property returns no position for the brand query, which a Domain property would fix.

Review: two Opus rounds. Round 1: two majors and five minors, all fixed or filed (#140). Round 2: one pre-existing minor (#141, a spent Turnstile token resent after a failed submit) and nits, so it closed clean.

## 2026-11-17 — Monday–Thursday closes at 4pm (#147 into `staging`)

Tim asked in Discord (11-17, 9:39am PT) for Monday–Thursday to read 7am to 4pm instead of 5pm, with Friday and the weekend unchanged. The opening time was already 7am on live, so only the close moved.

Every hours statement on the site comes from two sources in code, and none from Prismic. A fetch of all 81 sitemap pages on live found hours in three renderings only: the footer (`site-config.json`, every page), the info band on `/contact-us` and `/your-first-visit` (`HOURS` in `src/lib/site.ts`), and the JSON-LD `openingHoursSpecification`, which `+layout.svelte` derives from `HOURS`. Both sources changed; the JSON-LD close went from `17:00` to `16:00`. Friday (`7am - 2pm`, `07:00`–`14:00`) and `Saturday - Sunday / Closed` are byte-identical before and after. No meta description states times. The build carries no `7am - 5pm` or `"closes":"17:00"`; vitest ran 847 passed, 1 skipped.

The tests that named 5pm were updated in the same change, per "a human's design change wins": `site.test.ts`'s `16:00`, the contact-us page test, and the Footer fixture. The first two, and the `HOURS`-to-footer drift guard, fail on the old value, so the change is pinned rather than merely tolerated.

One Opus review round, three lenses: clean, one nit (`docs/improvements.md:112` still describes the planned JSON-LD as 07:00–17:00, a backlog note nothing renders; left as is).

Production waits on the operator: this site's `CLAUDE.md` gives an agent no authority to promote `staging` to `main`, so the promotion PR is open for him to merge. It also carries the two lock-file maintenance PRs already on `staging` (#135, #146). Google Business Profile hours are outside the repo; Tim should change them there so Google's panel agrees with the site.

Usage: not readable (`get_session` returned no `external_metadata.usage` at 9:56am PT).

## 2026-11-20 — Unsplash article images unblocked, and an SEO & Metadata tab (#152, `e9d2c82`; #153, `e3c0f50`; both into `staging`)

Tim reported at 1:24pm PT that "the article process is broken": the new article `dental-abscess-warning-signs`, published at 1:10pm PT, showed only its alt text where the hero should be, and the same blank card sat on the homepage. The editor had picked the photo from Prismic's Unsplash tab, which stores an `images.unsplash.com` URL rather than copying the file into the media library, and the SvelteKit `csp` in `sveltekit.config.js` allowed only Prismic's hosts in `img-src`. Nothing in the editor or the publish step warns about this; the image is simply refused in the browser. #152 adds the host, and `imgix()`/`srcset()` in `src/lib/utils/image.ts` now size Unsplash URLs through the same ladder as Prismic's, since Unsplash serves imgix too. The hero drops from 1,545,274 B (the stored JPEG) to 565,435 B as AVIF at w=1920. `scripts/kit-config.test.ts` pins the host, and dropping it turns the test red. On the staging deploy a Playwright load gave the Unsplash `<img>` a `naturalWidth` of 1280 with no CSP errors; the same script on production gave 0, with two requests refused by `csp`. The same gap exists on five other maintained sites (29-navy, williamson-homes, williamson-construction-co, vida-legacy-foundation, roalson-interests), recorded in the workspace's `audits/2026-11-20-unsplash-csp-fleet-gap/report.md` and left for its own card.

At 12:34pm PT Tim asked for Vineyard's "SEO & Metadata" tab (Meta Title, Meta Description, Meta Image 2400×1260), and at 12:35pm PT whether the Meta Image could fall back to the page's main image. #153 adds the tab to `news_article`, `collection_item` and `person`, the three types that render a page and lacked one (`page` already had it). The fallbacks live in `src/lib/detail-meta.ts`: title from the tab, then the article's old `meta_title`, then the page title; description from the tab, then the summary or teaser used whole, then the body cut at 155; image from the tab, then the main image `media`, then `DEFAULT_OG_IMAGE`, which is empty, so the three services with no `media` still have no card image. The og crop for a Prismic asset moved from 1200×630 to 2400×1260 to match the field's constraint; most article images are 1800×1200, so their cards are scaled up, from about 80 KB to 304 KB.

The old `news_article.meta_title` is aliased, not moved. Nine published articles fill it, Prismic does not document that moving a field between tabs keeps its content, and the models diff prints a move as a delete. The new tab's title field is therefore `seo_title`; the old field keeps its id and tab and only its label changed. The models dry-run lists three types with `+ tab SEO & Metadata (new)` and `~ Main.meta_title (changed)`, and no deletes. The models reach Prismic through `prismic-models.yml` on push to `main`, so Tim sees the tab only after the promotion.

Review took two Opus rounds. Round 1 was dirty: a main image's alt leaked into `og:image:alt` (`do-teeth-turn-yellow-as-you-age` read "Dental Exams", because library photos are shared across pages), and authored summaries were cut mid-word (10 of 41 run past 155). Both were fixed in `bc8401f`. Round 2 was clean. Its one "major", the body-text fallback cut mid-word, predates the PR and is pinned by an existing test, so it is filed as #156; a case-sensitive brand-prefix check is filed as #157. The three mutations named in the brief each turned tests red: 7, 6 and 1 in `src/routes/services/slug-load.test.ts`.

On the staging deploy of `e3c0f50`, curled at 2:00pm PT with the tab still empty (models change only on `main`): the yellow-teeth article's `og:image` is its main image at `w=2400&h=1260&fit=crop`, with alt now the page title; the abscess article's is the Unsplash URL, passed through, with its summary as the description; `/services/cerec-crowns` and `/team-members/alicia` carry the 2400×1260 crop, and Alicia's description is now her teaser. Production still shows 1200×630 on all of them.

To get #154 (the promotion) off `behind`, #155 merged `main` into `staging` with a merge commit: Renovate #145 had merged straight to `main`, and a squash would have left `staging` still behind. Promotion is the operator's; #154 waits for him.

The work ran across two sessions; the first handed off at 302k tokens of context.

Usage: first session $10.05, 12,701/90,898 tokens, 23,795,724/620,202 cache; this session $1.46, 557/8,349 tokens, 3,267,856/79,847 cache, rate limit allowed.

## 2026-11-20 — Promoted: the Unsplash fix and the SEO & Metadata tab are live (#154, `f7fdacb`)

The previous entry ended with the promotion waiting on the operator. He chose to merge at about 2:35pm PT, and #154 landed on `main` as a merge commit at 2:35pm PT, pinned to head `5decca2`, the same way #148 and #151 did. A minute later, a Playwright load of the abscess article on production gave its Unsplash hero a `naturalWidth` of 1280, with no CSP errors (0 at 1:49pm PT). On the homepage, all three Unsplash images load once scrolled into view, at 599, 599 and 1280 px. Two of them belong to older articles that also use Unsplash photos, so the fix reached more than the article Tim reported. A first check of production read 0 for all three. They are `loading="lazy"` and the probe had not scrolled, so that was a fault in the instrument, not the site. A header check for the CSP was also wrong: this site sends it as a `<meta http-equiv>` tag, so `curl -I` can never see it. `prismic-models` apply on `f7fdacb` pushed 3 of 3 models, and 36 already matched. Prismic's own `news_article` now has the "SEO & Metadata" tab, and `meta_title` is still on Main, with Tim's article still holding "Dental Abscess Warning Signs You Shouldn't Ignore | Redondo Beach".

Usage: unchanged from the previous entry's reading ($1.46 this session); the worker restarted twice, so the figure may lag the last turns.

## 2026-11-20 — The article hero's "Blog / View All Posts" crumb is a link again (#160, `f69aa62`, into `staging`)

The operator, about 2:40pm PT: "also view all posts on the blog isn't linked". Every `/questions/<uid>` page passed its hero crumb to `DetailHero` as a plain `label`, which rendered a `<p>`, so the crumb looked like navigation and did nothing. The target came from source, not a guess: the captured Webflow markup wraps it in `<a href="/ask-the-doctor">` (`matching/SPEC.md:10308-10313`, from `detail-qa.html:113`), the same grid the homepage's "View All Questions" button and the article's own "Have another question?" pill go to. `DetailHero` now takes an optional `href`, and only the question route passes one. The service crumb was never a link on Webflow (three bare `h3`s, `SPEC.md:9265-9269`), so `/services/<uid>` renders as before, and the review found its markup byte-identical to `staging`. One deliberate departure from live: Webflow dims the link to opacity .61 on hover, and here it underlines instead, because a fade lowers white-on-photo contrast (the reason `OutlineButton` and `Nav` already dropped theirs). The focus ring is white, because the site's teal focus floor can't be seen over the cyan wash.

`tests/smoke/detail-breadcrumb.spec.ts` (`@smoke`) finds the link by its name and checks its `href`. Tab from the top of the page reaches it, a trial click finds it uncovered, Enter lands on the grid, and with JavaScript off the link is still there. Four mutations each turn it red: the crumb as plain text, `href="/blog"`, `tabindex="-1"`, and the wave's box stretched over the hero. The last two came from the one Opus review round, whose two minors (both in the test) were folded in as `c23f6e2`. A belief corrected on contact while folding them: `click({ trial: true })` moves Chromium's sequential-focus start point to the element, so a Tab walk run after it starts past the crumb and never reaches it. The trial click now runs after the walk. On the staging deploy at 3:18pm PT, `/questions/dental-abscess-warning-signs` reached the link on the 4th Tab at 390, 834 and 1440, and Enter and a click both landed on `/ask-the-doctor`.

What is not fixed is the crumb's contrast, which the brief also asked for. I measured white against the pixels in a 2px ring around each letter, with the text hidden. A solid-black control reads 21.00:1, and the probe agreed with what the screenshots show. Every sampled hero is below AA at some width: 12 of 12 articles and 8 of 8 services. The worst is 1.47:1 on `/services/oraverse`, and `/questions/how-to-stop-a-toothache-fast` reads 1.58:1 at 390, where the crumb sits on a white blanket. The reviewer measured it independently at 1.83–1.97:1. It is the original Webflow design, not a regression, and axe can't see it: it reports text over an image as "incomplete", which is why the a11y suite was green. Soft shadows reach only 2.1–3.0:1, and a 1px deep-teal halo 1.9:1, because the photo shows through just outside the halo. Only an opaque backing holds for any photo: white on `#0e7799` is 4.98:1. That would change every detail hero, so it went to the operator as the workspace decision `2026-11-20-2308-beachfront-detail-crumb-contrast.md`, with a solid deep-teal tag as the pick.

Usage: $4.75, 645/42,123 tokens, 11,085,202/248,265 cache, rate limit allowed.

## 2026-11-20 — The detail-hero crumb sits on an opaque deep-teal tag, AA on any photo (#163, `04e274f`, into `staging`); #162 promoted the link

The previous entry ended with the crumb's contrast with the operator. At about 3:25pm PT he chose the solid deep-teal tag, and also merged the link's promotion. #162 landed on `main` at 3:31pm PT as merge commit `074980e`, pinned to `9c22627` (`land-prs.mjs` refuses promotions by design, so it went through the GitHub connector, as #154 did). At 3:32pm PT on production, the 4th Tab reached the crumb at 390, 834 and 1440, and Enter and a click both landed on `/ask-the-doctor`.

#163 gives both crumb variants (the linked article crumb and the plain service crumb) `rounded-md bg-primary-deep px-3 py-1`, and leaves the team-member name alone. White on `#0e7799` is 4.98:1 whatever the photo, and the ring probe now reads 5.10:1 on every ring pixel at 390, 834 and 1440, on the abscess article, the toothache article and `/services/oraverse`. Before, those read 1.47–1.58:1 at their worst. The gate is `src/lib/components/DetailHero.test.ts`. On the `Footer.test.ts` model, it reads the crumb's own fill from `@theme`, then asserts four things: one base fill; that fill and every state variant opaque and at least 4.5:1; no inline background; no `opacity-*` on the crumb or its wrapper. Six mutations each turn it red: the tag removed, `/80`, brand cyan (3.09:1), `hover:bg-primary/40`, `opacity-80` on the wrapper, and a second `bg-white`.

One Opus round, minors only, all folded into `9e4eee3`:

- A long service category at 390 ran the tag to the viewport edge (x 20 to 390). `w-fit` plus a max-width of the viewport less both gutters now wraps it with a 20.0px right gutter.
- The first version of the test read only the first `bg-*` class, so a translucent hover fill, a fade or an inline background would have passed. It now checks all of these.
- The wave-clearance comment was stale. The tag's padding grows upward, so its bottom edge now sits flush on the top of the wave's box (gap 0), still clear of the curve.

The tag is a deliberate departure from the Webflow original, which has no backing. It reaches production only with the next promotion.

Usage: $4.31 since the previous entry, 113/38,946 tokens, 12,153,779/179,238 cache, rate limit allowed (session total $9.06).

## 2026-11-23 — The article crumb reads "Ask the Doctor / View All Questions" (#168, `2008859`, into `staging`); promotion #169 waits on the operator

Tim, Mon 9:41am PT, about the article template: "The "Blog" and "View all Posts" aren't working on that template either. "ask the doctor" is the actually category and "View All Questions" should be the link." The control, read on production at 9:55am PT: `/questions/dental-abscess-warning-signs` rendered one linked crumb, "Blog / View All Posts", pointing at `/ask-the-doctor`, which answers 200 with the title "Beachfront Dentistry | Ask the Doctor". So the link already worked, since #160 and its promotion #162; what Tim saw as broken was the words, copied from Webflow. There is no blog. `/blog` is a 404, and `/ask-the-doctor` is the only questions listing, the one the nav, the homepage's "View All Questions" button and the article's own "Have another question?" pill all reach.

The brief asked for the article's real category if the label came from Prismic. It did not: the string was hard-coded in `src/routes/questions/[slug]/+page.svelte`. A Prismic query of all 41 published `news_article` documents found none with `tags`, and the type has no category field. So the route is the category, and the label stays hard-coded as "Ask the Doctor / View All Questions". A belief corrected on contact, caught by the review: I first wrote "news_article has no category field" as if nothing could hold one. It has a `tags` Text field, the same one the service crumb reads as its category. It is left unread because it is labelled "tags (comma-separated)", so reading it would put a keyword list in the crumb the day an editor fills it. The comment now says that.

Words only. The crumb is still the one deep-teal linked tag from #163, the whole tag a single link. Tim said he would look at existing styles for how these should look, and the operator's Friday typography question is open with him, so whether "Ask the Doctor" should become plain text with only "View All Questions" linked is left to that pass. `matching/SPEC.md` §B.2.5 now carries a note that the words depart from live on purpose, so a future match pass does not set them back.

The gate is `tests/smoke/detail-breadcrumb.spec.ts`, which finds the link by its accessible name. Both mutations named in the brief turned both of its tests red locally: `href="/blog"` fails `toHaveAttribute`, and the label set back to "Blog / View All Posts" leaves the name lookup with nothing to find. Vitest 862 passed, 4 skipped. One Opus review round, clean (one minor, two nits, folded into `a1d95e9`). The local Playwright run needed the preinstalled Chromium (`chromium-1243`) through a throwaway config, because this repo pins a newer Playwright whose browser is not in the image.

The staging deploy showed the new words at 10:13am PT. To get the promotion #169 off `behind`, #170 merged `main` into `staging` as a merge commit (`ad60082`; no file changes), as #155 did on 11-20: `main` held #165's merge commit, which `staging` lacked. Promotion is the operator's. Until he merges #169, production still reads "Blog / View All Posts".

Usage: $5.14, 1,195/31,434 tokens, 14,279,372/227,765 cache, rate limit allowed.

## 2026-11-23 — Ask the Doctor typography: the editorial scale and the split crumb are live (#172, #173)

The operator asked for a design pass on the typography of "the FAQs" (Mon 11-23, about 10:42am PT). The site has no page called FAQ: `/faq` and `/faqs` both 404. The surfaces turned out to be the 41 `/questions/*` articles, the `/ask-the-doctor` listing's 41 expandable cards, and the homepage's six teaser cards. The `Accordion` slice is not used for Q&A anywhere on production.

**What production measured before (11:40am PT, Playwright, line boxes counted from real client rects).** The type was still the Webflow pixel-match's:

- Body copy was 12px/18 at 390.
- Lines ran 104 characters at 834 and 111 at 1440 (`max-w-[1024px]` at 20px).
- The cyan lede (#129ecc on white, 3.09:1) failed AA at 390 and 834, where it is 20px normal-size text. It passes only at 1440, where it is 30px and counts as large text.
- Sub-headings were body-sized (12/16/20), set apart only by bold.
- At 834 list items were 20px/36 beside 16px/24 paragraphs.
- Paragraphs sat a fixed 10px apart, less than one line.
- The title was 100px at 834, the same as desktop, so a question took four lines (about 480px) before the lede.

The axe gate never caught the lede, because it audits at Playwright's default 1280-wide viewport, where the lede is 30px.

**Two directions, mocked on the real pages.** Rather than drawing comps, I injected each direction's CSS (and, for the split crumb, a DOM swap) into the production pages and screenshotted them at 390/834/1440. That kept the real content and real photos in every comparison. The two directions were A "Tighten" (same fonts, same thin cyan title and indented lede, a calmer scale) and B "Editorial". My pick was A. The operator chose B, with the split crumb, at 11:50am PT (workspace `decisions/2026-11-23-1947-beachfront-faq-typography-direction.md`; comparison artifact https://claude.ai/artifact/CYhiA2AHG3QnzHFYA9bw6g).

**What B is.** `DetailIntro` and `DetailBody` take a `variant="editorial"` that only the question route passes; services and team keep live's class strings token for token. The values:

- Title: museo-slab light in deep teal #0e7799 (5.1:1), 36/44 → 56/64 → 72/80.
- Lede: the same deep teal with a 4px cyan rule, no longer indented, 20/32 → 24/36 → 28/42.
- Body and lists: the same size together, 18/30 → 19/32 → 20/34, in a 640px column. That reads 46 / 73 / 73 characters a line, against live's 67 / 104 / 111.
- Sub-headings: slab, deep teal, 22 → 26 → 30, with 40 → 48 → 56px above.
- List numbers: bold deep teal.
- Crumb: `DetailHero` gains `linkLabel`, so "Ask the Doctor /" is text and only "View All Questions" is the underlined link, inside the same opaque #0e7799 tag.
- Question cards: titles move from museo-sans medium to slab light.

The build's computed values matched the mock on all 234 measured values. Staging matched them too (12:24pm PT), and so did production after the promotion (12:52pm PT).

**The defect the mock hid.** The mock was only checked on the listing, whose card text box is 240–320px tall. The homepage teaser's collapsed box is 72px at 390. At the listing's 24px size, "Beyond the Smile: Supporting Your Whole-Body Health" ran to three lines there and was cut by 30px. The teasers therefore step down: 16/22 below 390, 18/26 to 767, 24/30, 30/38. At 320 that title still loses 6px off its top line. Live already lost 30px there before this change, so the 320 clip is old, now smaller. Every listing title keeps at least 108px of headroom from 320 to 1920.

**Tests.** `DetailHero.test.ts` gains a split-crumb case: the tag's ink and the link's ink both reach >= 4.5 on an opaque backing. The breadcrumb smoke test now names the link "View All Questions" and checks that "Ask the Doctor" is text, not a link. Both mutations named in the brief turned a check red, then were reverted:

- The article body set to `#9db3bd`: axe failed with `#9db3bd on #ffffff`.
- The crumb href set to `/services`: the smoke test failed with Expected `/ask-the-doctor`, Received `/services`.

Local runs: vitest 863 passed, `@smoke` 88 passed, and the 218 scaffold specs that touch these pages passed. They ran on the preinstalled Chromium through an uncommitted config, as on #168. One Opus review round came back clean; its minor (a test name claiming the article crumb while it tested the now-unused single-link branch) and two comment nits were folded into `674bf47`.

**Landing.** #172 squash-merged into `staging` (`81404c2`). The promotion #173 read `behind`, because `staging` lacked #169's merge commit. #174 merged `main` into `staging` as a merge commit (`5258ec0`, no file changes). Squashing it would have dropped `main`'s commit from `staging`'s history again, and `land-prs.mjs` squashes wherever the base allows, so #174 went through a direct `merge_method=merge` call pinned to its head. On the operator's word at 12:50pm PT, #173 merged as `91345d4`. Production showed the split crumb 46 seconds later. All 41 articles render the 18px body and the split crumb at 390; `/services/dental-exams` and `/team-members/alicia` keep 12px.

**Beliefs corrected.**

- "The FAQs" was not a page.
- A mock checked on one card variant says nothing about the other: the teaser's fixed 72px box is the binding constraint for card titles on this site.
- A staging check that greps for "View All Questions</a" passes on the old crumb too. The separator `<span aria-hidden="true">/</span>` is the string that proves the new build is live.

Screenshots from the live URLs, before and after at each width, are in the workspace at `briefs/2026-11-23-beachfront-faq-typography/images/`.

The session's main thread passed 300k tokens of context at the last seam. It finished here instead of handing off, because only these journals remained.

Usage: $11.57, 294/88,087 tokens, 32,895,960/447,289 cache, rate limit allowed (read at 12:54pm PT, before this entry and the workspace pointer were written).

## 2026-11-23 — A hidden /type-specimen page lists every text style at 1280, 834 and 390 (#176, `a4c2abb`)

Tim asked in Discord at 12:10pm PT for one page with "all these styles on it", meaning H1, H2, H3, body and the rest, plus their mobile sizes, "because the mobile is super messed up". The site was built pre-Figma, so nobody can name its type scale. The page is at `/type-specimen` and changes no style. Fixing mobile type comes after Tim reviews it, as its own card.

**Read, never typed.** Every value comes from `getComputedStyle`. The page loads itself, and the site's pages, into off-screen same-origin iframes 1280, 834 and 390 wide. A media query or a `vw` clamp only answers for the viewport it is evaluated in, so this is the only way to get three widths on one page. The 834 column is there because live's ladder has a tablet tier (calibrate md at 834, never 768). The page has three parts:

- **Part 1:** the core styles, rendered through the real components (DetailHero's crumb, DetailIntro, DetailBody in both variants, CtaBand, the pills, Field).
- **Part 2:** every top-level page plus one page per nested template, taken from `/sitemap.xml`. Each frame opens the nav menu first, because its links exist only while it is open. The scan folds the elements into 83 distinct styles across 9 pages, in about 20s.
- **Part 3:** every `text-[…]` and `font-size` set inside a component, read from the source at build time with `import.meta.glob(?raw)`. There are 259 of them in 20 files. That count is the finding: nearly every size on this site is a one-off pixel match to Webflow, not a scale.

**Mutations.**

- Changing `app.css`'s h2 clamp maximum from 3.75rem to 3rem moved the specimen's desktop h2 label from 57.44px to 48px.
- Taking `/type-specimen` out of `NOINDEX_PREFIXES` turns three tests red.

**Spot check.** I compared the staging specimen with production at 1280 and 390, six fields per style, and every value was equal:

- the article paragraph: 20/34 at desktop, 18/30 on a phone
- the crumb link: 24/32 at desktop, 16/24 on a phone
- the nav menu link: 40/50 at desktop, 30/40 on a phone

Earlier, the local build had also matched the footer hours and the 140/168 → 56/70 subpage hero h2. The first run of that check reported a false DIFF: my script picked the nav's white "Request Appointment" instead of the footer pill. It agreed once each lookup was scoped to the right region.

**Defects review found** (three Opus rounds; round 3 had minors only):

1. Matching an element across widths by DOM position split SectionGrid's cards into two half-empty styles. SectionGrid renders different phone markup (`isMobile`), so the 30px → 24px card label, exactly what Tim asked to see, never sat on one row. Elements are now keyed by page, context, tag and text, and each frame is read once the DOM has gone 500ms without a change.
2. Tailwind v4 wraps every `hover:` utility in `@media (hover: hover)`, and a frame answers that for the host device. On a laptop the 390 column showed hover colours a phone never shows; on an iPad the desktop column showed none. Hover and pointer queries are now answered for the column.
3. Limiting a parent link's hover to colour dropped `opacity`, the site's commonest hover (16 uses). The FirstVisitToc cards fade to 0.67 again.

**Known limits.**

- Computed styles still answer `[@media(hover:none)]:` for the host device.
- An element whose text changes with width (the slider's "Slides 1 through 3 of 11") appears as one row per width.

**Production.** On the live hostnames the three-width measuring is off, because each framed load would be a GA4 visit. There the page shows this window only and points to staging. The page ships with the next promotion, unlinked, `noindex`, with a robots `Disallow` line and not in the sitemap; the promotion is the operator's.

**For the next card.**

- Links in the editorial article body have the body's colour and no underline.
- The live `DetailBody` is 12px/18px at 390.

Usage: see the workspace pointer entry for this session.

## 2026-11-23 — The Ask the Doctor crumb leaves the photo and sits above the title, in the home "Meet Your Team" eyebrow (#178, `6db8c75`, into `staging`); promotion #180 waits on the operator

> Superseded in part by 2026-11-23 — The article hero drops its lower cyan wash; #178's sixth call was wrong.

Tim, Discord, 2:45–2:46pm PT: "made adjustments to the heading on the blog "Ask the doctor" individual template", "moved it out of the image header and just connected it to the main title", "I used a heading style from the home page". His Figma has no new frame for it. Two text nodes, `503:76` and `503:83`, lie over two screenshots of production, `502:75` and `502:73`, with the crumb painted out of the photo. Neither node carries a named text style or variable. The style therefore came from the code: Museo Slab 500, uppercase, 0.05em tracking, `#365b6d`, 24px on desktop. That is exactly the homepage's "Meet Your Team" eyebrow in `CollectionList`, whose class string comes from live's h6 combo. That string now lives in `src/lib/styles/eyebrow.ts`, used by both places, so they cannot drift. No new size was invented.

On `/questions/<uid>`, `DetailHero` is now the photo, the cyan wash and the wave only. Its `label` is optional, and the split-crumb branch #172 added is gone, since it had no caller left. `DetailIntro` takes a `crumb` and renders "Ask the Doctor / View All Questions" as the h1's previous sibling, with only "View All Questions" linked and underlined. The words are #168's, not the frame's "Ask the doctor / View all", as the brief said.

**Beliefs corrected on contact.**

- The frame's sizes are not real-screen sizes. The phone screenshot is 1:1: its 36px title measures a 26px cap height. There, the crumb is 14px against the home style's 12px, and the home style was used. The desktop screenshot is scaled about 1.5×: a 72px title measures 75 units of cap height. So its "24px" crumb is about 16px on screen, and the shipped 24px reads larger beside the title than in the mock. Both differences are listed in #178 for Tim.
- With the label gone, the hero's cyan wash lost its stated purpose: "so the white label reads over the photo". The review asked whether it should go too. Tim's frame still shows the tinted photo, so it stays, and the comment now says why.

**Tests.** `tests/smoke/detail-breadcrumb.spec.ts` gains a placement test: the link's line is the `main h1`'s previous sibling and is not inside `[data-detail-label]`. The test finds the link by a loose name, so a crumb moved back into the photo fails on where it is, not on what it says. The first version found the link by its exact name. Under the mutation it timed out instead of failing its own assertion, which proved nothing about placement. The new scaffold spec, `tests/interaction/article-crumb-style.spec.ts`, compares the crumb's and the link's computed type with the "Meet Your Team" heading at 1280 and 390, element to element, naming no value.

Both mutations the brief named turned checks red:

- The crumb put back into the hero failed the placement test: Expected true, Received false.
- The class swapped for the home "Step 01" label class, identical apart from weight 400, failed both parity tests on `font-weight` 500 against 400.

Locally: vitest 875 passed (4 skipped), `@smoke` 89 passed, and `tests/a11y` with the wave and nav suites 56 passed. These ran on the preinstalled Chromium (`chromium-1243/chrome-linux64`) through an uncommitted config, as on #168.

**Review.** One Opus round was clean, minors and nits only, folded into `9272324`:

- dropped a smoke assertion on a hook no visitor sees;
- narrowed the h1 query to `main h1`;
- fixed three stale comments.

`land-prs.mjs` refused the first landing until the PR body named the two edited test files under a "Test changes:" heading.

**Checked live.** The deploy preview at 3:03pm PT and `staging` at 3:12pm PT both served the new crumb. At 1280 and 390, `/services/dental-exams` and `/team-members/alicia` kept the same hero label text and class string as production. The screenshots beside Tim's frame are in the workspace at `briefs/2026-11-23-beachfront-atd-heading/images/`.

**Landing.** #179 merged `main` into `staging` as a merge commit (`b8b0779`, pinned to its head, no file changes), because `staging` again lacked a promotion's merge commit (#173's `91345d4`). The promotion #180 is open; merging it is the operator's. Until he does, production still shows the crumb in the photo.

Usage: $7.36, 2,239/54,563 tokens, 19,604,786/337,622 cache, rate limit allowed (read at 3:19pm PT, before this entry).

## 2026-11-23 — The article hero drops its lower cyan wash; #178's sixth call was wrong (#182, `c265cd9`, into `staging`)

> Corrects 2026-11-23 — The Ask the Doctor crumb leaves the photo and sits above the title (#178), on the cyan wash.

Tim did not stop at the three messages the brief quoted. At 2:46pm PT he posted an image of the frame, and at 2:47pm PT he wrote: "That being said, we can remove the lower blue gradient since we moved the text off the image." #178 had kept the wash, reasoning that "Tim's frame shows the tinted photo". That reading came from the frame alone, because the session never read the channel itself. The operator asked at about 9:45pm PT whether I had seen "the other message from Tim". I had not. That is the belief corrected here: a brief's quote of a Discord thread is not the thread. Before building from a designer's message, read the channel from that message to now.

In `DetailHero`, the bottom wash (transparent to cyan over the lower half of the band) now renders only when there is a label. Its sole purpose was to let the white label read over the photo. The top tint stays for the nav. The four callers check out:

- the question route passes no label, so it loses the wash;
- the service route passes "Services…", team passes the person's name, and the specimen passes a sample name, so all three keep it.

The scaffold spec now asserts no lower-wash element on an article and exactly one on `/services/dental-exams`, which serves as the positive control. Forcing the wash on gave `Expected: 0, Received: 1`. One Opus review round was clean, with two nits left as they are: the `data-label-wash` hook is unused, and one comment's first sentence is now loose. At 9:55pm PT on staging, the article served 0 washes and the service page 1.

The promotion #180 now carries this too. Production still shows the crumb in the photo until the operator merges it.

Usage: $2.25 since the previous entry ($9.61 session total), 52/8,748 tokens, 6,962,187/84,178 cache, rate limit allowed.

## 2026-12-03 — The smoke config passes `--bypass-lock` to vite 8.4+ (reddoorla/reddoor-maintenance#2317)

vite 8.4.0 refuses a second `vite dev` for the same project, whatever the port: "Found another Vite dev process for this project ... Pass --bypass-lock". This site's `playwright.config.ts` replaces the shared base's `webServer` whenever `REDDOOR_SMOKE_PORT` is set. That is the central smoke audit's path, and since reddoorla/reddoor-maintenance#613 also any run on a base new enough to set the port itself. So maintenance's fix (reddoorla/reddoor-maintenance#2315, reddoorla/reddoor-maintenance#2316) never reached it. The config now carries the smoke-suite recipe template's inline `viteHasCommandLock()` and appends ` --bypass-lock` only when the site's own `node_modules/vite` is 8.4 or later. vite 8.3 rejects the flag (`CACError: Unknown option --bypassLock`).

Measured here on vite 8.4.0 with the site's own unflagged `vite dev` running: `reddoor-maint audit --only smoke` (maintenance 0.122.0 from source) failed in 5 s before the change and passed after it (114 s). The audit's summary truncates the error, but the 4-to-5-second failure is the lock's signature: on reddoorla/1836dig#76 the same before-run printed the lock message. That PR also carries the mutations: removing `${lockBypass}`, forcing the check false on 8.4, and forcing it true on 8.3.8 each went red. `reuseExistingServer` is left as it was.

## 2026-12-10 — `main` merged into `staging` so the `cross-spawn` fix can be promoted (branch `claude/bring-main-cross-spawn-2026-12-10`)

The 12-10 cockpit flagged this site with one critical and two high advisories, all three in `cross-spawn` (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f; Windows-only command and argument injection), reached only through `eslint` in dev tooling. The card asked for a pnpm override. Measured first, it was not needed: `staging`'s lockfile already resolved `cross-spawn` 7.1.2 (Renovate's 12-01 lock-file maintenance), which clears all three (fixed `>=7.1.1`), and only `main` still had 7.0.6. The staging-flow preset sends lock-file maintenance to `staging`, so a transitive fix reaches `main`, which the nightly audits, only through a promotion. The belief corrected: "still present after the lockfile window" did not mean Renovate had failed. It meant the window's output was waiting on `staging`. The operator chose promotion over an override (reddoor-workspace `decisions/2026-12-10-1817-cross-spawn-fixed-on-staging-awaits-promotion.md`).

This merge is the bring-main step before that promotion: `main` 754cd9b into `staging` 960e07d by maintenance's `scripts/staging-bring-main.mjs` (it checks that no dependency went back a version on either side, and found none). Re-resolving the lockfile also took 45 package versions that neither branch had, newer in-range releases from the registry, among them `@sveltejs/kit@3.5.2`, `rolldown@1.5.0`, `typescript-eslint@8.75.0`, `vite@8.4.2`. They reach production with the promotion, and this PR's CI and the staging deploy are where they are first exercised. From `main` the merge brings `pnpm-lock.yaml`. On the merged tree `cross-spawn` is 7.1.2 only, and neither `pnpm audit` nor `pnpm audit --prod` reports any `cross-spawn` advisory. Three moderates remain in the full audit and are out of this card's scope. The promotion PR to `main` is the operator's to merge.

## 2026-12-24 — `@reddoorla/maintenance` 0.97.0 to 0.126.0, into staging (#199)

The first run of the weekly worker for held bumps (reddoorla/reddoor-workspace `briefs/2026-12-24-review-workers/07b-held-maintenance-bumps-continuation.md`, on the operator's Q12 answer: a site with a `staging` takes the bump there). Renovate's #109 is the same bump into `main`; it stays open and closes itself when `staging` is promoted. Nothing a visitor or the contact form meets changes: `forms`, `forms/prismic` and `images` are the same code in both published packages.

**A belief corrected on contact.** The brief expected a real runtime change here, because the package's baseline CSP loosened in 0.105.0. It does not reach this site: `sveltekit.config.js` writes its own policy and takes only `SVELTE_EVENT_REPLAY_HASH`, which is unchanged. The policy a browser receives, by header or by meta tag, is the same before and after.

**Measured.** The preview against the staging deploy, on home, `/contact-us`, `/our-team`, `/services`, `/questions/loose-tooth` and the 404 page at 1280, 900 and 390: 18 of 18 pixel-identical. Against production, `/contact-us`, `/our-team` and `/services`: 9 of 9. Two loads of the same deploy can differ by up to 67% on home and 8% on `/our-team`, because the page is caught mid-motion, so the check reloads until two loads settle alike and records every try.

The a11y audit in CI is much stricter from 0.102.0 on, and passes with 0 violations. It scans only the two `/dev` fixtures, so that says nothing about the real pages (#200).

Usage: recorded in the home base entry for this session (`journal/`, 2026-12-24, held bumps continued), because one session did five repos.

## 2026-12-26 — Twenty old issues fixed, one left with a question (#203, #205, #206, #207, #208, #209, into `staging`)

The fleet-wide issue cleanup (reddoorla/reddoor-workspace P1-168) gave one session this repo's 21 open agent-filed issues. Twenty are fixed. #81 stays open for one place: the name shown over a team headshot on hover is white on a 65% cyan disc, as low as 2.07:1 over a light photo (computed). A readable disc covers more of the face, so that is the operator's to choose.

**What a visitor meets.** Hovered text no longer fades: the footer links went from 2.70:1 to 4.58:1, and the menu, "Read Reviews" and the first-visit rows change ink too. Without scripts, and before they run, the team slider is drawn at its final size; at 900 it used to cut "Dr. Michael Hopkins" off mid-name. The booking form's submit button no longer moves 7px when the spam check loads. A search description cut from body text ends at a word.

**Two approved shades were wrong over the real photo.** The menu's `#b7d6e0` was computed at 3.33:1 on the flat wash and measured 2.92:1 over the picture at 1440, so it ships as `#c2dce5` (about 3.1). Deep teal on "Read Reviews" was 3.08:1 on the phone's sky, so that is `#0a5975`. A ratio computed on a flat colour does not hold on a photograph.

**The test found the bug its issue did not describe.** #75 asked for a check that the 65px reserved for Turnstile is enough. The iframe is 65px, but it sat on a text line, so the box grew to 72. `leading-0` fixes it.

**Beliefs corrected on contact.**

- A hover test that polls `:hover` and then reads the colour can read the resting one. Reduced motion here leaves a 0.01ms transition, not none, so until a frame passes the old ink is still computed. The first version caught one faded footer link of five and still counted as red. It now waits for the element's animations, and all five go red. A mutation that turns a loop red proves only the link that failed.
- The PR text for #141 said a retried booking was refused. It never was: a spent token is screened as a failed check, and this site does not require the check.
- Removing "Closes #81" from a PR body is not enough. This repo's squash message is built from commit messages, so #204 was replaced by #209.
- The origin check first flagged every dotless or IP host in the build, which includes editors' text, so a typo in a Prismic link would have blocked every merge. It now names the hosts a broken origin turns into, and is strict only about the canonical, `og:url`, sitemap and robots addresses.

**Left alone.** "Read Reviews" at rest is 4.38:1 at its worst pixel on a phone (14px, needs 4.5), as on live. `matching/build-spec.mjs --check` still has to reach the match-harness template in reddoorla/reddoor-maintenance.

Usage: recorded in the home base entry for this session (`journal/`, 2026-12-26, beachfront issues).

## 2026-12-29 — What was left of the issue cleanup: a label's ink, a title off the screen, and #81 written down (#215, #216, into `staging`)

Three small jobs were waiting for #211 to go live (reddoorla/reddoor-workspace P1-168).

**The headshot name disc stays.** The operator chose the match to the old site over a readable disc, so `matching/LEDGER.md` records it as a known AA gap and #81 closes on that record.

**"Read Reviews" at rest** was 4.26:1 at 385 and 4.37:1 at 390 on the closing band's sky. `#335668`, one step darker in the same hue, clears 4.5. It applies at every width: a phone-only class would have needed an `xs:text-…` to undo it, and that outranks `group-hover:text-…`.

**"Full Reconstruction" ran off the screen.** The report named phones. Measuring 83 pages at 10 widths found the same word also cut from 992 to about 1090, where the title jumps to 140px, and "Discoloration" and "Nightguards" cut at 320 to 360. A word cannot wrap, so the title now shrinks to fit its longest one, estimated at 0.53em a letter. On phones, words of 11 to 13 letters shrink only below 390, so no other title moves at 390.

**Beliefs corrected on contact.**

- "Read Reviews" on phones is not only a colour problem. Below 385 the label crosses the island in the photo (as low as 1.07:1 at 375), and at 320 the footer wave covers its first letters. The nightly spec looks at 390, just above where it starts. No ink fixes a position, so that went to the cleanup's lead as a layout question.
- The first heading sweep changed the window size and measured at once, and read 72px titles at 1024, where they are 140. It named a dozen titles that were fine. Wait for `innerWidth` and two frames.
- `naturalWidth` on an image with a `srcset` is the width it is shown at, not the file's: a "has the big photo loaded" check written as `> 1000` failed at 390 and 900 and passed at 1440. Its replacement passed with no photo at all, because the button's own icons satisfied it; the review caught that. It now has to find the photo.

Usage: recorded in the home base entry for this session (`journal/`, 2026-12-29, Beachfront).

## 2026-12-30 — The closing beach photo stops shrinking below 390, so "Read Reviews" can be read (into `staging`)

The question left open on 2026-12-29 is answered: the operator took the taller photo. The band was 70vw tall, down to about 242px where its content held it, while the two buttons on it keep their size, so below 390 "Read Reviews" slid down the picture onto the trees, and at 320 under the footer wave. One value fixes it, `max(70vw,273px)`: a narrower phone gets the picture a 390 one has. The label went from 1.16:1 at 375 to 4.66:1, and the page grows by at most 32px, at 320.

**A test at one phone width is a test of that width.** The contrast check ran at 390, five pixels above where the trouble began. Labels on a photograph now run at 320, 360 and 375 as well, and all three go red on the old height.

**What was tried and dropped:** a white pill behind the label. It reads at 360 and 375, but looks like a second button, and the wave still covers part of it at 320.

Usage: recorded in the home base entry for this session (`journal/`, 2026-12-30, Beachfront).
