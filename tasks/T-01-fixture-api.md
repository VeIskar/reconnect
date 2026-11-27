# T-01 Fixture of the Field contract and the two endpoints

- Owner / area / branch: B / api / `t-01-fixture-api` in worktree `../reconnect-t-01-fixture-api`
- Goal: `GET /api/scenario` and `GET /api/basemap` answer 200 with a hand-written fixture that
  has the shape of SPEC "Field contract", so the frontend can build now. Serves M1 to M4.
- In scope: `backend/fixtures/scenario.json` (at least 3 sections, one of them restoring road
  access; 5 places, one with `access` `none`; one Damaged and one Possibly damaged warning; one
  unobserved road; `rank` following the score rule; title ending "(sample data)"),
  `backend/fixtures/basemap.geojson` (about 10 hand-drawn roads), `backend/app/`,
  `backend/tests/`. The directory read by the API comes from one setting, `RECONNECT_DATA_DIR`,
  default `backend/fixtures`.
- Out of scope: any computation, real data, the frontend, data/processed.
- Contract touched: none (implements SPEC "API contract" and "Field contract" as written).
- Done when: `bash scripts/gate.sh api` ends with `GATE PASS`, with tests for both endpoints
  and one test that the fixture's `rank` order equals the score order; and
  `cd frontend && npx playwright test tests/e2e/acceptance.spec.ts` no longer fails on
  `GET /api/scenario` but on the first screen step.
- Evidence to save: none.
- Review: gate only
- Depends on: none. Lands on main first; T-02 and T-08 to T-10 build on it.
- Handoff (fill when you stop: state, next step, blocker): done on branch `t-01-fixture-api`,
  gate api green, acceptance.spec.ts now fails on the first screen step / next: commit, merge to
  main, then T-02 and T-08 to T-10 read the fixture / blocker: none.
