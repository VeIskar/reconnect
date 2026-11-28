# T-08 Copernicus damage layer and the three summary numbers

- Owner / area / branch: C / web / `t-08-damage-layer-summary` in worktree
  `../reconnect-t-08-damage-layer-summary`
- Goal: one control, "Copernicus damage layer", switches the damage on and off: closed
  sections, warnings and the "no observation" road on the map, and the three summary numbers.
  Serves M1.
- In scope: `frontend/src/`. Labels and test ids as listed at the top of
  `frontend/tests/e2e/acceptance.spec.ts`. The word "passable" appears nowhere on screen; the
  resident numbers are called "estimated residents".
- Out of scope: the list of sections (T-09), the evidence card (T-10), editing any spec file.
- Contract touched: none.
- Done when: `bash scripts/gate.sh web` ends with `GATE PASS`, and
  `cd frontend && npx playwright test tests/e2e/acceptance.spec.ts` passes both "M1" steps (it
  then fails in the "M2" step).
- Evidence to save: `evidence/t-08-layer-on.png`, a screenshot with the layer on.
- Review: gate only
- Depends on: T-01, T-02.
- Handoff (fill when you stop: state, next step, blocker): done 2026-11-28 in worktree
  `../reconnect-web` on branch `web-track`, gate web green, acceptance.spec.ts passes both M1
  steps and fails in M2, not committed / next: T-09 / blocker: none.
