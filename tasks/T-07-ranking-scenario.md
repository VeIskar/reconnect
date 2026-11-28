# T-07 After the flood, ranking, and the scenario file

- Owner / area / branch: B / data / `t-07-ranking-scenario` in worktree
  `../reconnect-t-07-ranking-scenario`
- Goal: `data/processed/scenario.json` holds the real result in the shape of SPEC "Field
  contract": drive minutes after the flood, the summary, `if_rebuilt` for every section, and
  `rank` by the score rule of SPEC "Data contract". Serves M2 and M3, and the numbers of M1.
- In scope: `data/pipeline/` (match sections to graph edges and close them, `minutes_after`,
  `access`, `summary`, `if_rebuilt` with one section reopened at a time, score, `rank`, the
  export), `data/tests/`, one MANIFEST row for `scenario.json`.
- Out of scope: any change of the rules or of the Field contract; the API; the frontend.
- Contract touched: none. A rule that turns out wrong goes to the humans, not into the code.
- Done when: `bash scripts/gate.sh data` ends with `GATE PASS`, with tests on a hand-made
  graph for: a place with no route has `access` `none` and null minutes and is in no minutes
  figure; score = residents_shorter_drive × minutes_saved_mean + residents_access_restored ×
  60; `rank` starts at 1, has no gaps and follows the score. And the with/without check from
  docs/PROJECT.md: with no section closed the summary is all zeros.
- Evidence to save: the top 3 sections with their numbers, in `evidence/LOG.md`.
- Review: second agent (core algorithm)
- Depends on: T-04, T-05, T-06.
- Handoff (fill when you stop: state, next step, blocker):
  stopped at the stop condition on branch `data-track`: code, tests (rules on hand-made graphs)
  and scenario.json exist, gate data green, but 37 of 38 sections give zero benefit when rebuilt
  alone (chains and off-network tracks) / next: the humans choose a rule (PROGRESS.data.md "Stop
  condition T-07", options A to D) / blocker: rule decision. PR #3 merged on 2026-11-28 with
  the SPEC rules as written; until the integrator picks a rule, the pitch uses "first repair"
  (N10 = 1).
