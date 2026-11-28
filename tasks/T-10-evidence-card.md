# T-10 Evidence card

- Owner / area / branch: C / web / `t-10-evidence-card` in worktree
  `../reconnect-t-10-evidence-card`
- Goal: "Show evidence" opens a card for the picked section with provider, activation, area,
  sensor, acquisition date, damage grade and the attribution line. Serves M4 (and R2).
- In scope: `frontend/src/`. The card reads the entry of `sources` named by the section's
  `source_id`; it also names the population and road sources ("© OpenStreetMap contributors").
  Focus moves into the card and returns to the button when it closes.
- Out of scope: any new field in the Field contract, editing any spec file.
- Contract touched: none.
- Done when: `bash scripts/gate.sh web` ends with `GATE PASS`, and the e2e run shows
  `3 passed` (acceptance, screenshots, axe): `cd frontend && npm run test:e2e`.
- Evidence to save: `evidence/t-10-evidence-card.png`.
- Review: gate only
- Depends on: T-09.
- Handoff (fill when you stop: state, next step, blocker): done 2026-11-28 in worktree
  `../reconnect-web` on branch `web-track`, gate web green, `npm run test:e2e` shows
  `3 passed`, not committed / next: lead merges and runs T-11 / blocker: none.
