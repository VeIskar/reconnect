# T-02 Valley map screen

- Owner / area / branch: C / web / `t-02-valley-map` in worktree `../reconnect-t-02-valley-map`
- Goal: the first screen draws the valley roads from `GET /api/basemap` and marks the target
  hospital from `GET /api/scenario`, with a heading that names the scenario. Demo step 1; the
  base of M1 to M4.
- In scope: `frontend/src/` (types of the Field contract, one loader for both endpoints, the
  map, loading and error states). Choose how the map is drawn; it must work with no network,
  so no online tiles. A new package gets one line in DECISIONS.md "Event: web" with its licence.
- Out of scope: the damage layer, the numbers, the list, the evidence card, colour and polish
  (DESIGN.md "Order of work": grey screens first).
- Contract touched: none.
- Done when: `bash scripts/gate.sh web` ends with `GATE PASS`, with a unit test of the loader
  on the SPEC example; the screenshot and axe specs pass (`2 passed`) when run with
  `cd frontend && npx playwright test screenshots axe`;
  `frontend/shots/home.png` shows the roads and the hospital.
- Evidence to save: `evidence/t-02-valley-map.png` (copy of the screenshot).
- Review: gate only
- Depends on: T-01 for the check in the browser. Start now: types and the loader test need
  only the example in SPEC "Field contract".
- Handoff (fill when you stop: state, next step, blocker): done 2026-11-28 in worktree
  `../reconnect-web` on branch `web-track` (one worktree for T-02 and T-08 to T-10, as the
  human asked), gate web green, screenshots and axe `2 passed`, not committed / next: T-08 /
  blocker: none.
