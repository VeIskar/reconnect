# T-06 Road graph and drive minutes before the flood

- Owner / area / branch: B / data / `t-06-graph-baseline` in worktree
  `../reconnect-t-06-graph-baseline`
- Goal: a road graph built from shared nodes gives `minutes_before` from every place to the
  hospital. Serves M1 and M3 (the key number).
- In scope: `data/pipeline/` (graph from `basemap.geojson`, speed per `road_class`, shortest
  drive time), `data/tests/`. The speed table goes into DECISIONS.md "Event: data" as an
  assumption. Bridges must not connect to the roads below them (docs/DATA.md).
- Out of scope: closed sections, ranking, writing `scenario.json` (T-07).
- Contract touched: none.
- Done when: `bash scripts/gate.sh data` ends with `GATE PASS`, with tests on a small
  hand-made graph, and a test that `minutes_before` of 3 hand-checked places is within 20% of
  an independent route planner (the 3 reference values and their source noted in
  data/MANIFEST.md).
- Evidence to save: the 3 places with our minutes and the reference minutes, in
  `evidence/LOG.md`.
- Review: second agent (core algorithm)
- Depends on: T-03 and T-05 for the real run. Start now on the hand-made graph.
- Handoff (fill when you stop: state, next step, blocker):
  done on branch `data-track`, gate data green; review by a second agent: CHANGES_REQUIRED,
  findings fixed (access points, held-out reference places, baseline rebuilt inside the test).
  Held-out places within 5 to 16% of the OSRM demo router / next: commit / blocker: none.
  2026-11-28 follow-up: the Czech border check (pipeline/border.py, interim/border.json, tests
  in test_t06_border.py): the graph holds 40.5 km of Czech road in 9 fragments; neither
  removing them nor a straight 70 km/h link between all 7 border gates changes any drive minute.
