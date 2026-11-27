# PROGRESS (area: api, directory backend/)

## State

( before sleep, at a usage limit, before switching agents)

## Plan

(at most 10 lines for the current step)

Step 1, T-01 (tasks/T-01-fixture-api.md), fixture and the two endpoints:

1. backend/fixtures/scenario.json: hand-written, shape of SPEC "Field contract"; 3 sections (one
   restores access), 5 places (one `none`), Damaged and Possibly damaged warnings, 1 unobserved
   road, title ending "(sample data)", `rank` by the score rule. basemap.geojson: 10 roads.
2. backend/app/main.py: GET /api/scenario and /api/basemap return the files as written, from
   RECONNECT_DATA_DIR (relative to the repository root, default backend/fixtures).
3. backend/tests: both endpoints, the setting, rank equals score order, the demo cases.
4. Proof: `bash scripts/gate.sh api` GATE PASS; acceptance.spec.ts fails on the first screen
   step, not on GET /api/scenario.

## Requests

(one line per change you need from another area: who asks, what, why)

- api -> lead (frontend/playwright.config.ts): set `RECONNECT_DATA_DIR: 'backend/fixtures'` in
  the API webServer env, so e2e keeps reading the fixture (T-11) even when the shell exports the
  real directory; Playwright passes the shell environment on to uvicorn. Agreed and done
  2026-11-27, step 2.
- api -> lead (SPEC.md "Data contract"): say whether `extra_minutes_mean` and
  `minutes_saved_mean` are means per resident or per place. The fixture gives 14 either way;
  the pipeline (T-07) has to pick one. Decided 2026-11-27: both per resident, weighted by
  `residents`, rounded half up, 0 when no place qualifies; a place counts in
  `minutes_saved_mean` and `residents_shorter_drive` when it saves at least 1 whole minute.
  Written into SPEC "Data contract" in step 2.

## Log

(one line per step: done / next / blocker)

- 2026-11-27 step 1 done: T-01, sample fixture (3 sections, 5 places) and GET /api/scenario,
  GET /api/basemap read from RECONNECT_DATA_DIR; gate api green (8 tests), acceptance.spec.ts
  now fails on the first screen step / next: commit, merge to main, then T-02 and T-08 to T-10
  / blocker: none.
- 2026-11-27 step 2 done: e2e pins RECONNECT_DATA_DIR to backend/fixtures (with the variable
  exported, acceptance.spec.ts failed on GET /api/scenario 500 before and reaches the first
  screen step after); SPEC "Data contract" defines both minute means per resident; the fixture
  now tells that apart from a mean per place (12 against 13) and a test checks it; gate all
  green / next: commit steps 1 and 2, merge to main / blocker: none.
