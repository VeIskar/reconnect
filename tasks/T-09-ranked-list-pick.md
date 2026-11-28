# T-09 Ranked list of destroyed sections and picking one

- Owner / area / branch: C / web / `t-09-ranked-list-pick` in worktree
  `../reconnect-t-09-ranked-list-pick`
- Goal: with the layer on, a list named "Destroyed road sections" shows every section in
  `rank` order; picking one highlights it and the places behind it on the map and shows the
  three `if_rebuilt` numbers. Serves M2 and M3.
- In scope: `frontend/src/`. Every list item holds one button with `aria-pressed`; a section
  that restores road access says for how many estimated residents; the list is empty while the
  layer is off.
- Out of scope: sorting or computing anything in the browser (the order comes from `rank`),
  the evidence card (T-10), editing any spec file.
- Contract touched: none.
- Done when: `bash scripts/gate.sh web` ends with `GATE PASS`, and
  `cd frontend && npx playwright test tests/e2e/acceptance.spec.ts` passes the "M2" and "M3"
  steps (it then fails in the "M4" step). The highlight is checked by eye on a screenshot.
- Evidence to save: `evidence/t-09-section-picked.png`.
- Review: gate only
- Depends on: T-08.
- Handoff (fill when you stop: state, next step, blocker): done 2026-11-28 in worktree
  `../reconnect-web` on branch `web-track`, gate web green, acceptance.spec.ts passes M1 to M3
  and fails in M4; the highlight was checked on `evidence/t-09-section-picked.png`; not
  committed / next: T-10 / blocker: none.
