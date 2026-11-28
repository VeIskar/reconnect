# T-13 Help tab and P0 fixes: implementation plan

**Goal:** A native "Help for cut-off villages" tab built on the planner's own arithmetic, shown in
Present, plus Miłosz's P0 text and story fixes, delivered as two PRs.

**Architecture:** Wave 0 (lead) lays the contracts: shared types, the tab wiring with placeholder
components, the map prop. Wave 1 runs six agents at once with disjoint files, three per branch
in two shared worktrees. Wave 2 (lead) wires the real data in, runs e2e, and after `web-p0`
lands rebases `help-tab` and adds the two Present steps.

**Tech Stack:** React 19, TypeScript 7, Vite 8, Tailwind 4 tokens in `src/index.css`, MapLibre GL 6
HTML markers, vitest (static render with `react-dom/server`, no DOM), Playwright + axe.

**Spec:** `tasks/T-13-help-tab-design.md` (approved by Artur 2026-11-28). ANALIZA:
`/Users/artur/Downloads/ANALIZA-I-PLAN-UPROSZCZENIA-2026-11-28.md` (Annex A has the exact texts).

## Global Constraints

- AGENTS.md: never `git add`/`commit`/`push`, never touch the index; never edit
  `frontend/tests/e2e/*.spec.ts`; `screens.ts` only gets paths added; no disabled lint, axe or TS
  rule (no `@ts-ignore`, no `@ts-expect-error`, no `eslint-disable`).
- Edit only the files your task lists. Need another file? Stop and write it in your report.
- No new dependency.
- Copy: DESIGN.md "Text". Forbidden words on screen: "optimal", "crews", "cost saving", "safe",
  "passable", "works for any disaster", "repair queue". Residents are always "estimated
  residents"; drive and road access are "modelled".
- The plans are "the best set for that number of repairs in the model, not a work order".
- Every number from sliders carries "calculated from your assumptions"; the tab carries the banner
  "Illustrative planning scenario, not an operational forecast".
- OSM "shelters" are picnic and hiking shelters, none is an emergency shelter; neither hospital
  of the two municipalities has an emergency department; the water tower is a railway one.
- Real data: 410 residents cut off in 2 places (Bielice 70, Nowy Gieraltow 340); Kletno 140, 49 min
  after vs 46 before; plans 52 / 397 / 449 of 4,818 m; 38 sections, 37 with no effect alone.
- Checks while others work in the same worktree: run your own test files
  (`npx vitest run <files>`) and `npx tsc -b`; report other people's errors, don't fix them. The
  lead runs `bash scripts/gate.sh all`, `npm run test:e2e`, `npm run test:real`,
  `npm run shots:real` at the end of each wave.
- Dev servers: one Vite per worktree (Vite locks the folder). The lead keeps one running per
  worktree on real data: `web-p0` at http://localhost:5481, `help-tab` at http://localhost:5482.
  Use those for screenshots (`chromium.launch({ channel: 'chromium' })`); never start your own.

## Review Focus

1. Sample data (`backend/fixtures/scenario.json`, no `repair_plans`, same scenario id as the real
   file): Present and the tab must work, the OSM block must not show. Tests: Task 4
   (`areaFacts` null for sample), Task 2 (fixture steps).
2. Slider at 0 (0 % affected, or 0 litres): a card says "no need in these assumptions", never
   "100 %" or NaN. Tests: Task 4 (parity on a grid with zeros), Task 5 (card for `no-demand`).
3. A scope with no place in it (custom, empty): no map labels, cards show `no-demand`, the band
   still reads. Tests: Task 4 (`placeNeeds` empty), Task 5 (band with 0 places).
4. Everything down and every place cut off: vehicle channels "not usable", foot channels
   "limited", each with its reason in words. Tests: Task 4 (parity of `rankChannels`), Task 5
   (reasons rendered).
5. `?tab=help` or `?tab=plan` in the address with the layer off, or `?tab=plan` on a file without
   plans: the tab opens with the layer on; plan without plans falls back to the damage tab.
   Test: Task 0 (`initialTab`).

---

## Wave 0 (lead, sequential, before any agent)

### Task 0: Contracts on `help-tab`, worktrees and servers

**Files:**
- Create: `frontend/src/help/types.ts`, `frontend/src/help/limits.ts`,
  `frontend/src/help/HelpTab.tsx`, `frontend/src/help/HelpBand.tsx` (placeholders),
  `frontend/src/help/help.css` (empty, imported by `HelpTab.tsx`),
  `frontend/src/screen/tabs.ts`, `frontend/src/screen/tabs.test.ts`
- Modify: `frontend/src/screen/DemoScreen.tsx` (4th tab, `?tab=`), `frontend/src/screen/Masthead.tsx`
  (drop the planner link), `frontend/src/map/ValleyMap.tsx` (prop `help`, typed, unused),
  `frontend/tests/e2e/screens.ts` (add `'/?tab=help'`)

**Interfaces (Produces):** `src/help/types.ts`:

```ts
export type Scope = 'cut-off' | 'longer-or-cut-off' | 'all' | 'custom'
export type HelpState = {
  scope: Scope; customPlaceIds: string[]
  affectedPct: number; shelterPct: number; days: number; waterLitresPerPersonDay: number
  supportPct: number; waterStockLitres: number; waterDeliveryLitresPerDay: number
  supportCapacity: number; placesPublicBuildings: number; placesTouristAccommodation: number
  placesNeighbourTowns: number
}
export type BalanceStatus = 'no-demand' | 'covered' | 'uncovered' | 'partial'
export type Balance = { need: number; available: number; gap: number; surplus: number; coveragePct: number | null; status: BalanceStatus }
export type WaterBalance = Balance & { dailyNeed: number; daysCovered: number | null; days: number }
export type HelpResult = {
  state: HelpState; placeIds: string[]; placesInScope: number; residentsInScope: number
  cutOffPlaces: number; cutOffResidents: number; affected: number
  shelter: Balance; water: WaterBalance; support: Balance; gaps: number
}
export type HelpDelta = { affected: number; shelterGap: number; shelterNeed: number; waterGap: number; waterNeed: number; supportGap: number; supportNeed: number }
export type Conditions = { power: 'on' | 'out'; mobile: 'working' | 'patchy' | 'down'; internet: 'working' | 'down'; phase: 'warning' | 'response' | 'recovery' }
export type ChannelStatus = 'usable' | 'limited' | 'not-usable'
export type RatedChannel = { id: string; name: string; example: string; kind: 'digital' | 'broadcast' | 'physical'; status: ChannelStatus; reasons: string[] }
export type UseCaseId = 'wot-two-villages' | 'no-power' | 'valley-wide'
export type UseCase = { id: UseCaseId; label: string; sentence: string; state: HelpState; conditions: Conditions }
export type PlaceNeed = { placeId: string; name: string; residents: number; access: 'none' | 'longer' | 'unchanged'; lon: number; lat: number; waterLitresPerDay: number }
export type AreaFacts = { couldHost: { label: string; count: number }[]; note: string }
export type HelpView = {
  useCase: UseCaseId | null; result: HelpResult; delta: HelpDelta | null
  channels: RatedChannel[]; places: PlaceNeed[]; area: AreaFacts | null; sample: boolean
}
```

`src/help/limits.ts`: `export const LIMITS` copied verbatim from `public/planner/src/model.js`
(`{ min, max, step }` per `HelpState` number key).
`src/screen/tabs.ts`: `export type Tab = 'damage' | 'plan' | 'help' | 'sources'` and
`export function initialTab(search: string, hasPlans: boolean): Tab`.
Placeholder props, final for Task 5:
`HelpBand({ view, useCases, onUseCase }: { view: HelpView | null; useCases: UseCase[]; onUseCase: (id: UseCaseId) => void })`,
`HelpTab({ view, onStateChange, onConditionsChange }: { view: HelpView | null; onStateChange: (patch: Partial<HelpState>) => void; onConditionsChange: (patch: Partial<Conditions>) => void })`.
`ValleyMap` prop: `help?: { places: PlaceNeed[] } | null` (help mode when non-null).

- [ ] **Step 1: Write the failing test** `tabs.test.ts`:
  `initialTab('?tab=help', false)` → `'help'`; `initialTab('?tab=plan', true)` → `'plan'`;
  `initialTab('?tab=plan', false)` → `'damage'`; `initialTab('', true)` → `'damage'`;
  `initialTab('?tab=nonsense', true)` → `'damage'`.
- [ ] **Step 2:** `npx vitest run src/screen/tabs.test.ts`, expect FAIL (module missing).
- [ ] **Step 3:** Write `tabs.ts`, `types.ts`, `limits.ts`, placeholders (each renders its
  heading and "Coming in this branch" only when `view` is null). `DemoScreen`: state
  `useState<Tab>(() => initialTab(location.search, hasPlans))`; a tab whose initial value is not
  `damage` switches the layer on once on mount; tab strip order damage, plan, help ("Help for
  cut-off villages"), sources; with `tab === 'help'` the band slot renders `HelpBand` instead of
  `AnswerBar` and the panel renders `HelpTab` in `role="tabpanel" id="panel-help"`. Masthead: the
  planner link goes (it returns inside the tab in Task 5).
- [ ] **Step 4:** `bash scripts/gate.sh web` → `GATE PASS`; `npm run test:e2e` → all passed
  (now including axe on `/?tab=help`).
- [ ] **Step 5:** Create worktree `../hackaton.worktrees/web-p0` (branch `web-p0` from
  `origin/main`); `npm ci` in both; start API (`RECONNECT_DATA_DIR=data/processed`, ports 8381
  and 8382) and Vite 5481 / 5482 with `API_PROXY_TARGET`. Wave 1 starts on the uncommitted
  tree; the lead keeps Task 0's file list for the commit text at the end.

---

## Wave 1: six agents at once

Branch `web-p0` (worktree `web-p0`): Tasks 1, 2, 3. Branch `help-tab` (worktree `help-tab`):
Tasks 4, 5, 6. File ownership is disjoint inside each worktree.

### Task 1 (agent A, web-p0): P0 wording, section numbers, plan headlines, source line

**Files:** Modify `frontend/src/screen/AnswerBar.tsx`, `SummaryNumbers.tsx`, `PlanPanel.tsx`,
`SectionList.tsx`, `frontend/src/index.css` (only rules for these four), Test
`frontend/src/screen/DemoScreen.test.tsx`.

**Interfaces:** Consumes `PlanView`, `planView` (`src/view/plans.ts`, unchanged). Produces
nothing for others.

- [ ] **Step 1: Failing tests** in `DemoScreen.test.tsx` (fixture helpers already there), new
  test names and assertions:
  - `'plan headlines say what each plan gives'`: with `withPlans`-style data giving plan 1
    shorter-only, plan 2 restoring all cut-off, plan 3 `sameAsAll`, the band headline reads
    `One repair: 140 estimated residents drive 3 min less`,
    `Two repairs: 410 estimated residents regain a modelled road`,
    `Three repairs, 449 of 4,818 m (9%): the effect of rebuilding all 38` (numbers from the
    test's file; percentage `Math.round(lengthM / totalM * 100)`).
  - `'only sections with an effect carry a rank number'`: zero-effect rows contain no rank
    digits; the restoring section's row still contains "road access" (e2e
    `acceptance.spec.ts:116` needs it).
  - `'the plan panel lists its sections without rank numbers'`.
  - `'the summary says modelled road and names its source'`: text contains
    `estimated residents with no modelled road to the hospital` and, for real (non-sample) data,
    `Copernicus EMS EMSR756 · GeoEye-1 · 25 Sept 2024`; no source line for sample data.
  - Update every existing assertion that quotes the old Annex A wording.
- [ ] **Step 2:** `npx vitest run src/screen/DemoScreen.test.tsx` → the new tests FAIL.
- [ ] **Step 3:** Implement. Annex A wording: "get their road to the hospital back" →
  "regain a modelled road to the hospital"; "reach the hospital … sooner" →
  "modelled drive … min shorter"; "cut off from …" → "have no modelled road to …"; remove the
  sentence "Ranked by people helped…". Headline rule in `planTitle`: `sameAsAll` → size
  sentence with %; else restored > 0 → "regain a modelled road"; else shorter > 0 → "drive N min
  less"; else "{N} repairs, {len} of {total} m". Source line: first entry of `scenario.sources`,
  `acquiredDay(acquired, true)`.
- [ ] **Step 4:** `npx vitest run src/screen/DemoScreen.test.tsx` → PASS; `npx tsc -b` clean
  for your files.
- [ ] **Step 5:** Report changed files; the lead prints the commit text.

### Task 2 (agent B, web-p0): Present from 10 steps to 6 (+ end card)

**Files:** Modify `frontend/src/screen/pitchSteps.ts`, `frontend/src/screen/PitchMode.tsx` (only
if a step kind needs it), Test `pitchSteps.test.ts`, `PitchMode.test.tsx`.

**Interfaces:** Produces `PitchStepId` without `'valley' | 'ranking' | 'planner' | 'compare'` and
with ids `'cold-open' | 'damage' | 'plan-1' | 'plan-2' | 'plan-3' | 'evidence' | 'end'` on files
with plans (the fixture path keeps `'closed' | 'rebuild'`). Task 7 adds `'help-wot' | 'help-no-power'`.

- [ ] **Step 1: Failing tests** (`pitchSteps.test.ts`), on a scenario with three plans shaped
  like the real file:
  - `'a file with plans tells the story in six steps and an end card'`: ids equal
    `['cold-open','damage','plan-1','plan-2','plan-3','evidence','end']`.
  - captions, built from the file:
    1 `410 estimated residents have no modelled road to the district hospital in Klodzko.`
    (cold-open frame row: `estimated residents have no modelled road to the district hospital
    in Klodzko`),
    2 `Copernicus EMS graded 38 road sections destroyed: GeoEye-1, 25 Sep 2024.`,
    3 `Alone, 37 of 38 repairs change nothing. The best one: 140 drive 3 min less.`,
    4 `Two repairs, 397 m: 410 estimated residents regain a modelled road.` (mode `compare`),
    5 `Three repairs, 449 of 4,818 m: the effect of rebuilding all 38.`,
    6 `The damage traces back to Copernicus EMS: EMSR756, GeoEye-1, 25 Sep 2024.`
  - `'the evidence step shows the longest section of the smallest plan that restores access'`:
    with plan 2 = [s-010 176 m, s-013 221 m], the evidence target picks `s-013`.
  - `'a sample keeps its own path and never says Copernicus graded it'` (fixture, unchanged
    behaviour).
  - `gainSentence` assertions move to the new wording ("regain a modelled road",
    "modelled drive … min shorter").
- [ ] **Step 2:** `npx vitest run src/screen/pitchSteps.test.ts src/screen/PitchMode.test.tsx` →
  FAIL.
- [ ] **Step 3:** Implement. "37" = sections whose `if_rebuilt` has no effect; "Sep" date via a
  short form `25 Sep 2024` (add `acquiredDay` variant only inside `pitchSteps.ts`; do not edit
  `view/format.ts`, Task 1's area). No "delivered overnight" (spec section 9).
- [ ] **Step 4:** Same command → PASS; `npx tsc -b`.
- [ ] **Step 5:** Report.

### Task 3 (agent C, web-p0): map wording and plan markers; static planner texts

**Files:** Modify `frontend/src/map/mapData.ts`, `ValleyMap.tsx`, `valleyMap.css`,
`frontend/src/map/mapData.test.ts`; `frontend/public/planner/src/app.js`,
`frontend/public/planner/data/snapshot.js` (texts only).

- [ ] **Step 1: Failing tests** (`mapData.test.ts`): `placeDetail` returns
  `Cut off · 1,240 estimated residents` and `Road back · … estimated residents`; a helper
  `sectionBadge(section, storyIds)` (new, exported from `mapData.ts`) returns `null` for a
  section in the story (plan view shows the check, no rank) and for a section with no effect,
  and the rank otherwise.
- [ ] **Step 2:** `npx vitest run src/map/mapData.test.ts` → FAIL.
- [ ] **Step 3:** Implement; the callout's "residents reach the hospital sooner" becomes
  "estimated residents: modelled drive shorter", "+N residents get road access back" becomes
  "+N estimated residents regain a modelled road". Static planner (ANALIZA Annex A, last three
  rows): hospitals → "Hospitals (no emergency department)" and "Neither has an emergency
  department"; shelters → "mostly picnic and hiking shelters; none is an emergency shelter";
  water tower → "Water tower (railway)". Leave every number unchanged.
- [ ] **Step 4:** `npx vitest run src/map/mapData.test.ts src/data/plannerSnapshot.test.ts` →
  PASS; screenshot plan 3 Rebuilt and the damage tab at 1280×720 from http://localhost:5481;
  `node --test` is not used, the static page is checked by the lead's `npm run test:e2e`.
- [ ] **Step 5:** Report with screenshot paths.

### Task 4 (agent D, help-tab): the planner's arithmetic in TypeScript, use cases, area facts

**Files:** Create `frontend/src/help/model.ts`, `channels.ts`, `useCases.ts`, `areaFacts.ts`,
`view.ts`, `originals.d.ts`, tests `model.test.ts`, `channels.test.ts`, `useCases.test.ts`,
`view.test.ts`.

**Interfaces:**
- Consumes: `src/help/types.ts`, `LIMITS` from `limits.ts`, `Scenario` and `isSampleData`
  (`src/view/sections.ts`).
- Produces:
  - `model.ts`: `sanitize(state: Partial<HelpState>): HelpState`,
    `presetState(name: 'cut-off-villages' | 'valley-wide'): HelpState`,
    `compute(state: HelpState, places: Place[]): HelpResult`,
    `delta(before: HelpResult | null, after: HelpResult): HelpDelta | null`.
  - `channels.ts`: `DEFAULT_CONDITIONS: Conditions`,
    `rankChannels(conditions: Conditions, context: { placesInScope: number; cutOffPlaces: number; supportNeed: number; hasSite: boolean }): RatedChannel[]`.
  - `useCases.ts`: `USE_CASES: UseCase[]` in order wot-two-villages, no-power, valley-wide;
    `useCase(id: UseCaseId): UseCase`.
  - `areaFacts.ts`: `areaFacts(scenario: Scenario): AreaFacts | null`.
  - `view.ts`: `helpView(scenario: Scenario, state: HelpState, conditions: Conditions, previous: HelpResult | null, useCaseId: UseCaseId | null): HelpView`,
    `placeNeeds(scenario: Scenario, state: HelpState): PlaceNeed[]`.
- [ ] **Step 1: Failing parity tests.** Load the originals by side effect
  (`await import('../../public/planner/src/model.js')`, then `globalThis.PlannerModel`; same for
  `guidance.js` → `globalThis.PlannerGuidance`), typed through `originals.d.ts`.
  - `'LIMITS equal the planner's'`.
  - `'compute equals the planner on both presets and a grid of states'`: grid over scope
    (4 values, custom with `[]` and `['p-001']`), affectedPct {0, 30, 100}, waterLitresPerPersonDay
    {1, 15}, days {1, 7}, waterStockLitres {0, 25000}; places = real `data/processed/scenario.json`
    places (`?raw`). `expect(compute(s, places)).toEqual(original.compute(s, places))`.
  - `'delta equals the planner'` on preset → valley-wide.
  - `'rankChannels equals the planner'` on every combination of power × mobile × internet ×
    (all cut off | half cut off | none) × hasSite.
  - `'the WOT use case is the planner preset of two cut-off villages'`: `compute` gives
    `residentsInScope` 410, `support.gap` 22, `water.need` 43,050.
  - `'no-power sets power out and mobile down'`; `'valley-wide is the planner preset'`
    (gaps 219, 193,055 L, 360 as on the static page).
  - `'area facts only for the real file'`: real file → `couldHost` Schools 5, Kindergartens 3,
    Hotels 20, Guest houses 62 and a note containing "capacity unknown"; fixture → `null`.
  - `'needs per place use the same compute on that one place'`: WOT → Bielice 1,050, Nowy
    Gieraltow 5,100 L/day; empty custom scope → `[]`.
- [ ] **Step 2:** `npx vitest run src/help` → FAIL.
- [ ] **Step 3:** Port 1:1 (same rounding: `Math.round`, `Math.ceil`, floored coverage, one
  decimal floored days). Use case sentences (exact copy):
  - wot-two-villages, label `WOT: 2 cut-off villages, 7 days`, sentence
    `What two villages with no modelled road need for a week, before the road is back.`
  - no-power, label `No power, no mobile network`, sentence
    `Which channels still reach people when phones and power are down.`
  - valley-wide, label `Valley-wide flood`, sentence
    `Where people could stay if the whole valley is hit: what exists, capacity unknown.`
  `areaFacts` reads `public/planner/data/snapshot.js?raw` (as `plannerSnapshot.test.ts` does),
  `osm_counts` group `could-host`.
- [ ] **Step 4:** `npx vitest run src/help` → PASS; `npx tsc -b`.
- [ ] **Step 5:** Report. Second-agent review is required (core arithmetic): the lead
  dispatches it in Wave 2.

### Task 5 (agent E, help-tab): the tab's band and panel

**Files:** Modify the placeholders `frontend/src/help/HelpTab.tsx`, `HelpBand.tsx`, `help.css`;
Create `frontend/src/help/AssumptionsDrawer.tsx`, `BalanceCard.tsx`, `ChannelList.tsx`, test
`frontend/src/help/HelpTab.test.tsx`.

**Interfaces:** Consumes the Task 0 prop types and `LIMITS`; builds its own `HelpView` objects in
tests (does not import Task 4's modules, so it can run in parallel).

- [ ] **Step 1: Failing tests** (static render):
  - `'the panel opens with the banner and three cards, one number each'`: text contains
    `Illustrative planning scenario, not an operational forecast`, card titles
    `Places to stay`, `Water`, `Support`, each with `calculated from your assumptions`.
  - `'a card with no need says so'` for status `no-demand`: `no need in these assumptions`, no
    `%`.
  - `'channels show their status and their reason in words'`.
  - `'the drawer is closed and named Change assumptions'`: `<details>` without `open`, summary
    `Change assumptions`, one `input type="range"` per `LIMITS` key with min/max/step from
    `LIMITS` and a visible label with unit.
  - `'the band names the cut-off residents and offers the three use cases'`: buttons with
    `aria-pressed` for the active one; sentence of the active use case.
  - `'area facts appear only when given'`; `'sample data shows the sample mark'`.
  - `'the full concept planner is one link at the end, opening a new tab'`.
- [ ] **Step 2:** `npx vitest run src/help/HelpTab.test.tsx` → FAIL.
- [ ] **Step 3:** Implement in the Detour board look (read DESIGN.md first): white plates on the
  yellow panel, Barlow Condensed numbers, "calculated" tag dashed like the `CONCEPT` badge,
  gap = closure red, partial = longer-drive orange, covered = ink with a check; no new colour,
  no glow, no gradient. The drawer groups sliders: event (scope buttons, affectedPct, days),
  needs (shelterPct, waterLitresPerPersonDay, supportPct), resources (the rest).
  Slider change → `onStateChange({ key: value })`.
- [ ] **Step 4:** PASS; `npx tsc -b`; screenshot `/?tab=help` at 1280×720 from
  http://localhost:5482 once the lead has wired data (else skip and say so).
- [ ] **Step 5:** Report.

### Task 6 (agent F, help-tab): the map in help mode

**Files:** Create `frontend/src/map/helpLayer.ts`, `helpLayer.test.ts`; Modify
`frontend/src/map/ValleyMap.tsx` (render only, inside a block marked `// help mode`),
`valleyMap.css` (rules under `[data-help='on']`).

**Interfaces:** Consumes `PlaceNeed` and the `help` prop from Task 0.
Produces `helpLabel(need: PlaceNeed): { name: string; detail: string }`.

- [ ] **Step 1: Failing test** `helpLabel` for Bielice → name `Bielice`, detail
  `70 estimated residents · 1,050 L water/day, calculated`; for a place with 0 L →
  `… · no water need in these assumptions`.
- [ ] **Step 2:** `npx vitest run src/map/helpLayer.test.ts` → FAIL.
- [ ] **Step 3:** In help mode the map: rings the places of `help.places`, labels them with
  `helpLabel` through the existing collision logic, mutes every other place, hides section
  badges' rank numbers, keeps closures visible, fits the camera to the help places under the
  band (same padding rule as the plan story).
- [ ] **Step 4:** PASS; screenshot at 1280×720 and 1920×1080 once the lead has wired data.
- [ ] **Step 5:** Report.

---

## Wave 2 (lead)

### Task 7: Wire, verify, review, rebase, Present steps

**Files:** `frontend/src/screen/DemoScreen.tsx` (state: `useCaseId` default `wot-two-villages`,
`helpState`, `conditions`, `previous` result; `helpView(...)` passed to `HelpBand`, `HelpTab`,
and `ValleyMap help` when the tab is help), `DECISIONS.md` (one line, Event: web: tab on the
planner's arithmetic, why), `PROGRESS.md` Requests line: `Artur -> Mikołaj (SPEC.md): extend the
planner exception to the Help tab`. After `web-p0` lands: rebase `help-tab`, then
`pitchSteps.ts` + tests: `'help-wot'` and `'help-no-power'` steps after `evidence`, captions
built from `helpView` (`410 estimated residents, 7 days: 43,050 L of water, 22 residents without
assigned support, calculated from our assumptions.` and the number of usable channels); PitchMode
gets `setHelp(useCaseId)`.

- [ ] Step 1: wire, `bash scripts/gate.sh all` → GATE PASS.
- [ ] Step 2: `npm run test:e2e`, `npm run test:real`, `npm run shots:real` → all passed.
- [ ] Step 3: review agent on Task 4 (fresh context, gets the code, not my summary).
- [ ] Step 4: screenshots and the tester list for Artur; commit texts per branch.
- [ ] Step 5: after `web-p0` merges, rebase, Present steps (tests first), full checks again.
