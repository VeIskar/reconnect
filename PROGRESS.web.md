# PROGRESS (area: web, directory frontend/)

## State

( before sleep, at a usage limit, before switching agents)

State 2026-11-28, end of the night run. T-02, T-08, T-09 and T-10 are done and not committed,
in `../reconnect-web` on `web-track`; two unprimed screenshot reviews were read and acted on.
Last runs on this tree: `bash scripts/gate.sh web` GATE PASS (88 tests), `npm run test:e2e`
3 passed, `npm run shots:demo` 2 passed (axe clean on four states at two sizes), `npm run
build` passes. The four pictures in `evidence/` are from that tree. One patch per task and
one for the review fixes are in `~/code/_handoffs/reconnect-web-track-2026-11-28/`. Next for
the lead: commit, merge, T-11. Open points are the Requests below and the last Log line.

## Plan

(at most 10 lines for the current step)

Night run 2026-11-28, tasks T-02, T-08, T-09, T-10 in one worktree (`../reconnect-web`, branch
`web-track`, as the human asked; the per-task worktrees named in the contracts are not used):

1. T-02: Field contract types, one loader with a boundary check (unit test on the SPEC
   example), the valley map drawn by MapLibre GL JS from `/api/basemap` with no tiles, glyphs
   or sprite, the hospital, loading and error states, the scenario title as `<h1>`.
2. T-08: the "Copernicus damage layer" switch, the damage on the map, the three summary numbers.
3. T-09: "Destroyed road sections" in `rank` order, pick one, highlight it and its places,
   the three `if_rebuilt` numbers.
4. T-10: the evidence card as a modal dialog, focus in and back.
5. After each task `bash scripts/gate.sh web` and the acceptance spec up to the step the
   contract names; after T-10 `npm run test:e2e`, the screenshot critique and the fixes.
6. Proof of states the locked specs do not capture: `tests/demo` (own Playwright config, not
   part of `npm run test:e2e`) walks the flow, saves one PNG per step and runs axe on each.

## Requests

(one line per change you need from another area: who asks, what, why)

- web -> lead (frontend/playwright.config.ts): add `--bypass-lock` to the Vite command of the
  web server (`npm run dev -- --port ${webPort} --strictPort --bypass-lock`). Vite 8 refuses a
  second dev server for the same project, so with `npm run dev` running in this checkout
  `npm run test:e2e` stops with "Found another Vite dev process for this project" before any
  test starts (seen 2026-11-28 with a dev server on port 5374). DECISIONS.md "E2E servers use
  their own ports" promises the opposite. Until then: stop the dev server before e2e.
- web -> lead (SPEC.md "Field contract"): consider one explicit field that marks a fixture
  (for example `scenario.sample: true`). The screen now reads it from the title ending in
  "(sample data)" (tasks/T-01, T-11), which works but hangs a warning on a naming habit.
- web -> data (data/processed/scenario.json, when it exists): `unobserved` may hold many
  pieces of one road. The map labels the three longest names; say if the real file has a
  better field to choose by. Place names are all drawn: more than about thirty places will
  need a rule for which ones get a label.
- web -> lead and data (SPEC.md "Field contract"): two fields would let the screen show what
  both reviews asked for. `sections[].score`, so the list can print the number it is ranked
  by (rows now read 17, 10, 13 minutes and only the stated rule explains the order; the
  browser may not compute it). And per place the drive time with one section rebuilt, or
  the restored route as a geometry, so click 3 can draw an "after" state instead of three
  numbers over the present one.

## Log

(one line per step: done / next / blocker)

- 2026-11-28 step 1 done: T-02, the valley map from `/api/basemap` and the hospital and places
  from `/api/scenario`, drawn by MapLibre GL JS with no tiles, glyphs or sprite; the scenario
  title is the `<h1>`, a fixture gets a "Sample data" mark in it; loading, failed-load and
  no-WebGL states. Gate web green (31 tests, each seen red once), `npx playwright test
  screenshots axe` 2 passed, `npm run build` passes / next: T-08 / blocker: none.
- 2026-11-28 step 2 done: T-08, the "Copernicus damage layer" switch, the closed sections,
  warnings and the "no observation" road on the map, the three summary numbers; `npm run
  shots:demo` walks the flow and saves one picture per click at 1280x720 and 1920x1080, with
  axe on each state (2 passed). Gate web green (51 tests, the 20 new ones each seen red once);
  acceptance.spec.ts passes both M1 steps and fails in M2 as the contract says / next: T-09 /
  blocker: none.
- 2026-11-28 step 3 done: T-09, "Destroyed road sections" in `rank` order with one
  `aria-pressed` button each; picking one eases the camera to it, rings it and the places
  behind it and shows the three `if_rebuilt` numbers in a panel over the map. The legend became
  a strip under the map and the masthead got a fixed height, so the list of three fits at
  1280x720. Gate web green (66 tests, the 18 new or changed ones each seen red once);
  acceptance.spec.ts passes M1 to M3 and fails in M4 as the contract says / next: T-10 /
  blocker: none.
- 2026-11-28 note, not a product defect as far as measured: at 1280x720 a full-window headless
  screenshot dropped the last 60 px of the "no observation" line beside the hospital, while
  the WebGL buffer read with `gl.readPixels` held the whole line and 1920x1080 or a pixel
  ratio of 2 showed it. It was the same with a solid line, without the label halo, with the
  line reversed and with the canvas on a whole pixel; it went away once the hospital sat more
  than 90 px below the top edge of the canvas. Cause not established (headless presentation
  suspected). The overview now keeps 120 px above the hospital. To do in the rehearsal: look at
  that end of the dashed road on the real screen at the projector's resolution.
- 2026-11-28 step 4 done: T-10, "Show evidence" opens a modal sheet with provider, activation,
  area, product, sensor, acquisition time, grade, length and the attribution line of the
  section's source, the road and population sources, and how unassessed roads are treated; a
  fixture's card says the section was written by hand. Focus goes to "Close" and returns to
  "Show evidence" (asserted in `npm run shots:demo`). Gate web green (79 tests, the 13 new
  ones each seen red once); `npm run test:e2e` 3 passed; `npm run shots:demo` 2 passed with
  axe clean on all four states at both sizes; `npm run build` passes / next: screenshot
  critique, then the lead's T-11 / blocker: none.
- 2026-11-28 step 5 done: two screenshot reviews by an agent that saw only the pictures
  (8 full screenshots and 10 enlarged crops each time), read after my own inspection; the
  receipts check flagged no measured claim in either. Done after the first: the interface
  scales with the window (16 px root at 1280, 22 px at 1920; map lines, signs and margins
  follow), warnings are triangles and dots are only places, badges stand beside the road on
  a lead, the unobserved road keeps a road's width, sample marks on every block and on the
  map, the ranking rule under the list heading, minutes in every row, evidence split into
  "Copernicus product" and "This section", a scale bar, the legend's place marks, figures
  aligned. Done after the second: sample marks in their own colour (amber stays for
  warnings), a letter halo instead of a plate under map names (the plate cut the road),
  the ties from section to places removed (read as misdrawn roads), "modelled on" in a
  fixture's masthead, "no observation, assumed open" on the map, the sample mark of the map
  visible in every state, "Show evidence" as the primary button. Found by a pixel diff on
  the way: after a pick and unpick, place names were drawn softer although position, colour
  and opacity were unchanged; markers now stay in the document when their level changes
  (difference 0 pixels after the same cycle). Gate web green (88 tests, 29 new or changed
  since step 4, each seen red once); e2e 3 passed; shots:demo 2 passed; build passes.
  The fixes after the second review were checked by me only, not by a third unprimed pass.
  Left open from the reviews: the unobserved road is still the largest change of click 2;
  click 3 shows no "after" state on the map and the list shows no score (both need the
  fields asked for under Requests); the three badges of the fixture crowd its southern end
  and the lead of badge 2 crosses the main road; red marks both a destroyed section and a
  place with no road access; nothing tells a first-time viewer that a row can be picked.
  / next: lead commits, merges, T-11 / blocker: none.
