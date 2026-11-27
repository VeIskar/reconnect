# T-11 Real files behind the API and the rehearsal with the network off

- Owner / area / branch: D / lead / `t-11-integration-rehearsal` in worktree
  `../reconnect-t-11-integration-rehearsal`
- Goal: the demo runs on the real `data/processed` files, not on the fixture, with the network
  off, in three clicks. Serves M1 to M4 and the quality targets of SPEC.
- In scope: merges of T-01 to T-10 at the agreed hours; the run command with
  `RECONNECT_DATA_DIR` pointing at `data/processed`; README "Run"; ARCHITECTURE.md; the
  rehearsal. Tests and e2e keep reading the fixture.
- Out of scope: new features; changes inside frontend/, backend/ or data/ beyond the merge
  (those go back to the owner as a request).
- Contract touched: none.
- Done when: on main `bash scripts/gate.sh all` ends with `GATE PASS` and the e2e run
  (`cd frontend && npm run test:e2e`) shows `3 passed`; on the real files the screen title no
  longer says "(sample data)"; the demo
  flow works with the network switched off; 2 of 2 people outside the team name the top
  section and its residents within 30 s; main is tagged `demo-ok-1`.
- Evidence to save: screenshots of the three demo steps on real data and the rehearsal result,
  in `evidence/LOG.md`.
- Review: gate only
- Depends on: T-07 and T-10.
- Handoff (fill when you stop: state, next step, blocker):
