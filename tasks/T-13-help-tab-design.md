# T-13 Design: the "Help for cut-off villages" tab, and the P0 text fixes

Status: draft for the humans (Artur, then Mikołaj). Date: 2026-11-28. Branch `help-tab`.

## 1. Why

The mentors liked the core (damage → repair plan) as it is: add nothing to it. They liked the
sliders of the Civil Support Planner (how much water, places to stay and support, where, and how
it changes) and asked to **simplify the planner and bring it in as its own tab**, with concrete
use cases: a WOT (territorial defence) unit after the flood asks what happens to the people who
are cut off and how to help them; schools as places to stay, weak infrastructure, alerts.

The pitch is 3 minutes: the video shows only the core. The tab is for the jury's questions and
the demo booth. Today the planner is a separate dark page at `/planner/index.html` that looks
like another product (Miłosz, ANALIZA 2.3).

Miłosz's ANALIZA (19:30) also lists P0 fixes for the main app assigned to Artur. They go in the
same plan, because they touch the same files and must not collide with the tab.

## 2. Goals

1. A fourth tab **"Help for cut-off villages"** in the same app, design (Detour board) and map,
   answering one question: *how do we help the people who are cut off, until the road is back?*
2. Top of the tab: three balance cards (places to stay, water, support), **one big number each**,
   marked "calculated from your assumptions". Details on unfold.
3. **Three use cases** as one-click presets, each with one sentence of what it shows:
   - "WOT: supply the 2 cut-off villages for 7 days" (default)
   - "No power, no mobile network: how do we reach them?"
   - "Valley-wide flood: where can people stay?"
4. Sliders in a drawer **"Change assumptions"**, closed by default; changing one updates the
   cards within 1 s, with the change since the last step.
5. "How to reach them": the 3–4 channels that work under the chosen conditions (power, mobile,
   internet), with the reason when one does not.
6. The map shows the places in scope and, for each, its residents and what it needs (water
   per day, decided by Artur), computed by running the same `compute` on a scope of that one
   place (`scope: 'custom'`), so no new formula. Map labels carry the "calculated" mark. With
   less than 100 % affected the places may not add up exactly to the card (rounding per place);
   the drawer says so in one line.
7. Present shows the tab (decided by Artur: "if we don't show it, why build it"): after the
   evidence step and before the end card, two steps: the WOT use case (cards and the needs per
   village on the map), then "no power, no mobile network" (which channels still work). The
   presenter may stop before them; the end card follows them.
8. P0 text and story fixes from ANALIZA (section 8 below).

## 3. Non-goals

- No new formulas: the arithmetic is the planner's (`public/planner/src/model.js`,
  `guidance.js`), ported 1:1 and proven equal by a test.
- No change to the static planner page `/planner/` beyond the five wrong texts of ANALIZA
  Annex A (hospitals without an emergency department, picnic and hiking shelters, the railway
  water tower), fixed on `web-p0` (decided by Artur); `planner.spec.ts` stays green.
- No new API endpoint, no change to the Field contract or `scenario.json`.
- Not ANALIZA P1 (panel simplification 4.2, map labels only for plan places, shared theme of the
  static planner) and not the docs (README, PITCH, ARCHITECTURE).

## 4. Anti-goals (fails even if it works)

- A number from the sliders that looks like observed data (e.g. "193,055 L" without "calculated
  from your assumptions").
- Any instruction to residents, any building named as a shelter, "safe", "passable", "optimal",
  "crews", "repair queue", "works for any disaster".
- OpenStreetMap "shelters" shown as shelters (they are picnic and hiking shelters); hospitals of
  the two municipalities shown as emergency care (neither has an emergency department); the
  railway water tower shown as drinking-water supply.
- OSM counts of the real valley shown over the hand-written fixture.
- A tab that breaks the locked e2e (`acceptance.spec.ts`, `planner.spec.ts`) or axe.

## 5. Constraints

- AGENTS.md hard rules: no `git commit`, no edits of `tests/e2e/*.spec.ts`, only add paths to
  `screens.ts`, no disabled lint/axe/TS rules, every dependency with a DECISIONS line (none
  planned).
- SPEC "One exception" covers the planner only at `/planner/index.html`. The tab extends that
  exception: one sentence in SPEC, which **Mikołaj must agree to** (contract change). Miłosz's
  ANALIZA says "no React rewrite of the planner"; the mentors' request supersedes it only with
  Mikołaj's yes. Until then the branch is not proposed for merge.
- The tab is concept material under the same labels as the planner: the banner "Illustrative
  planning scenario, not an operational forecast" stays at the top of the tab.
- Gate: `bash scripts/gate.sh all`, `npm run test:e2e`, `npm run test:real`, `npm run shots:real`.

## 6. Approaches (picked: B)

- **A. The static page in a frame, restyled** (ANALIZA 4.3/4.4). Least new code, e2e untouched.
  But it stays a second page with its own map and theme inside a frame, and its work sits in two
  files (`app.js`, `styles.css`), so only 2–3 agents could work at once.
- **B. Native tab on the same arithmetic (picked by Artur).** One product, our map and design;
  `model.js`/`guidance.js` ported to TypeScript with a parity test against the originals; the
  static page stays as the "full concept" link. Splits into six independent pieces.
- **C. Both.** Rejected: double work, and the jury would see two planners.

## 7. The tab (decided parts and builder calls)

```
[1 The damage] [2 Repair plan] [3 Help for cut-off villages] [4 Sources and method]
┌ band over the map ─────────────────────────────────────────────────────────────┐
│ 410 estimated residents in 2 places with no modelled road. How do we help them │
│ until the road is back?          [WOT: 2 villages, 7 days] [No power…] [Valley…]│
└────────────────────────────────────────────────────────────────────────────────┘
 map: places in scope ringed,            │ panel:
 label "Bielice · 70 · 1,050 L/day"      │ ILLUSTRATIVE PLANNING SCENARIO, NOT A FORECAST
                                          │ [Places to stay] [Water] [Support]  ← 1 number each
                                          │   "calculated from your assumptions"
                                          │ How to reach them: 3–4 channels, usable/limited/no
                                          │ ▸ Change assumptions (drawer, closed)
                                          │ ▸ What exists in the area (OSM counts, real data only)
                                          │ Open the full concept planner ↗
```

- Tab order and name: as above. The tab is always offered (it needs only the places' `access`
  from `scenario.json`, not `repair_plans`). Opening it switches the layer on, as the plan tab
  does.
- Data: places, residents and access from `/api/scenario` (the app's scenario). OSM counts and
  EMS building counts from the planner snapshot (`public/planner/data/snapshot.js`, bundled via
  `?raw` like `plannerSnapshot.test.ts` does), shown **only when the scenario is not sample data
  (`isSampleData`) and `scenario.scenario.id` equals the snapshot's**. The id alone is not
  enough: the fixture `backend/fixtures/scenario.json` carries the same id.
- Arithmetic: `src/help/model.ts` and `src/help/channels.ts` are TypeScript ports of `model.js`
  and `guidance.js` (`compute`, `delta`, `presetState`, `rankChannels`, `CHANNELS`); a parity
  test runs the original UMD files (loaded `?raw`) and the ports on every preset and on a grid
  of slider states and expects equal results.
- Use cases: `src/help/useCases.ts`, each `{ id, label, sentence, state, conditions }`. The WOT
  case is the planner's "Two cut-off villages" preset (so the support gap reads 22, as on the
  static page). The other two are built from the planner's presets plus conditions; their
  numbers are whatever the model gives, never typed in.
- URL: `?tab=help` (and `?tab=plan`, `?tab=sources`) opens that tab, so `screens.ts` can **add**
  `/?tab=help` for axe and screenshots.
- Masthead: the "Planner (concept)" link moves into the tab as "Open the full concept planner"
  (builder may keep a small masthead link if the e2e needs it; it does not).
- Fixture (`backend/fixtures/scenario.json`): the tab works on the fixture's places, with the sample mark; no
  OSM block.

Left to the builder: exact copy within DESIGN.md "Text"; card layout details; map label format;
which slider subset sits in the drawer (all planner sliders, grouped: event / needs / resources).

## 8. P0 fixes from ANALIZA (Annex A, 4.1), on main `c73e798`

1. Wording "modelled road" and "estimated" everywhere in Annex A: `SummaryNumbers.tsx`,
   `AnswerBar.tsx`, `pitchSteps.ts`, `PlanPanel.tsx`, `map/mapData.ts`, `map/ValleyMap.tsx`.
2. Section numbers: no ranking numbers 2–38 for sections without effect (`SectionList.tsx`);
   plan lists and plan markers numbered 1–2–3 in plan order, not rank 1/11/14
   (`PlanPanel.tsx`, map markers).
3. Plan headlines (ANALIZA 4.2): 1 "One repair: 140 estimated residents drive 3 min less";
   2 "Two repairs: 410 estimated residents regain a modelled road"; 3 "Three repairs, 449 of
   4,818 m (9%): the effect of rebuilding all 38". Built from the file's numbers.
4. Present from 10 steps to 6 (ANALIZA 4.1), end card kept, no planner step (the two help steps
   of goal 7 are added on `help-tab`, after `web-p0` lands). The evidence step
   shows the Stary Gieraltow bridge (decided by Artur), picked from the file by a rule, not a
   name: the longest section of the smallest plan that restores road access (on real data s-013,
   221 m).
5. One line of source and date under the first-screen numbers (P2, cheap).
6. The static planner's wrong texts (ANALIZA Annex A, last three rows): `public/planner/src/app.js`
   and `public/planner/data/snapshot.js`.

## 9. Calls made after the builder check

- **Two branches, two PRs.** The P0 fixes (section 8) go first on their own branch `web-p0`
  from main, PR without waiting for the SPEC decision; ANALIZA wants them before the timed
  rehearsal and asks for one PR per change. The tab stays on `help-tab` and is rebased on main
  after `web-p0` lands. To let both be built at once, the tab does not touch `AnswerBar.tsx`,
  `PlanPanel.tsx`, `SectionList.tsx`, `SummaryNumbers.tsx` or `pitchSteps.ts`: it has its own band
  component, and `DemoScreen.tsx` gets only the tab wiring.
- **"delivered overnight" is left out** of Present step 2 until B adds the MANIFEST row with the
  Copernicus delivery times; then it is one string to add.

## 10. Open for the humans

- Mikołaj: yes to extending the SPEC exception to the tab (blocks the merge, not the work).
- C (words): the six Present sentences are ANALIZA 4.1 as written unless C sends changes.
