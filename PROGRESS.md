# PROGRESS (lead: whole repository, integration)

## State

( before sleep, at a usage limit, before switching agents)

## Plan

(at most 10 lines for the current step)

Step 1, project setup:

1. frontend/: Vite react-ts, Tailwind, oxlint, vitest, Playwright + axe; one `<main>` + `<h1>`.
2. backend/: venv, pinned requirements, GET /health, one test.
3. data/: requirements.txt, pytest.ini, pipeline/, tests/, fixtures/.
4. scripts/gate.sh (web, api, data, all; .bk-area); prove FAIL then PASS.
5. e2e: playwright.config.ts starts API + dev server; screens.ts, screenshot spec, axe spec.
6. `bash scripts/gate.sh all` and `npm run test:e2e` green; human commits.

## Requests

(one line per change you need from another area: who asks, what, why)
- Artur -> Mikołaj (SPEC.md "One exception"): extend the planner exception to the Help tab (branch help-tab, tasks/T-13-help-tab-design.md); mentors asked for the planner as a tab. Blocks only the merge of help-tab.
- Artur -> Miłosz (data, public/planner/data/snapshot.js generator): the three label fixes of ANALIZA Annex A (hospitals without an emergency department, picnic and hiking shelters, railway water tower) were made by hand in snapshot.js; the generator needs them too or the next rebuild reverts them.

## Log

(one line per step: done / next / blocker)

- 2026-11-27 step 1 done: project setup (frontend, backend, data area,
  scripts/gate.sh, e2e); gate all and e2e green after a fresh install / next: SPEC / blocker: none.
- 2026-11-27 step 2 done: SPEC.md filled (Klodzko valley scenario, 4 Must, contracts) and
  frontend/tests/e2e/acceptance.spec.ts written, failing on GET /api/scenario 404 as intended /
  next: human reviews SPEC.md and locks the test, then architecture / blocker: none. `npm run
  test:e2e` stays red until the demo flow is built.
- 2026-11-27 step 3 done: Must items split into tasks/T-01 to T-12 (A data, B algorithm and
  API, C map and UI, D integration and pitch) / next: B starts T-01, C starts T-02, A starts
  T-03 and T-05 / blocker: none.
