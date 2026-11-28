# PROGRESS (area: data, directory data/)

## State

( before sleep, at a usage limit, before switching agents)

Night run started 2026-11-28 00:45. Worktree ../reconnect-data, branch data-track.

2026-11-28 01:35, end of the night run: T-03, T-05, T-06, T-04 done; T-07 code, tests and
scenario.json done, but T-07 hit its stop condition: 37 of 38 sections give zero benefit when
rebuilt alone. data/processed/scenario.json follows the current rules and is NOT accepted for
the demo until the humans decide (see "Stop condition T-07"). Do not change its numbers by hand.
`bash scripts/gate.sh all`: GATE PASS (data 49 tests). `npm run test:e2e`: 2 passed, 1 failed:
acceptance.spec.ts stops at the first screen step (no "Copernicus damage layer" control yet),
the same state as after T-01; this branch changes no file in frontend/ or backend/.
The whole pipeline reruns from data/raw to identical outputs (sha256 checked).

## Morning: what to commit, in this order

Each commit passes `bash scripts/gate.sh data` on its own (later tasks only read earlier files).
The file lists in "Log" below are superseded by this table.

| # | Task | Files | Commit message |
| - | ---- | ----- | -------------- |
| 1 | T-03 | data/pipeline/{common,fetch,basemap}.py, data/tests/test_t03_basemap.py, data/processed/basemap.geojson, data/requirements.txt, DECISIONS.md, tasks/T-03-sources-basemap.md | `feat(data): fetch the sources and build the valley basemap from OSM (T-03)` |
| 2 | T-05 | data/pipeline/places.py, data/tests/test_t05_places.py, data/interim/places.json, data/interim/target.json, tasks/T-05-places-residents.md | `feat(data): estimate residents per place from GHSL and fix the target (T-05)` |
| 3 | T-06 | data/pipeline/graph.py, data/tests/test_t06_graph.py, data/fixtures/reference_drive_times.json, data/interim/baseline.json, tasks/T-06-graph-baseline.md | `feat(data): build the road graph and drive minutes before the flood (T-06)` |
| 4 | T-04 | data/pipeline/damage.py, data/tests/test_t04_damage.py, data/interim/damage.geojson, data/interim/sources.json, tasks/T-04-damage-sections.md | `feat(data): turn the Copernicus grading into sections and warnings (T-04)` |
| 5 | T-07 | data/pipeline/scenario.py, data/tests/test_t07_scenario.py, data/processed/scenario.json, tasks/T-07-ranking-scenario.md | `feat(data): compute access after the flood and rank the sections (T-07)` with the body line "Stop condition hit: 37 of 38 sections give zero benefit alone; scenario.json is not for the demo until the rule is decided." |
| 6 | docs | data/MANIFEST.md, PROGRESS.data.md | `docs(data): record the sources, derived numbers and the night run` |

DECISIONS.md and data/requirements.txt go whole into commit 1: they hold the lines of every
task, and every later commit needs the packages.

## Morning: summary table

| Task | Gate | Second-agent review | Open questions |
| ---- | ---- | ------------------- | -------------- |
| T-03 | GATE PASS | gate only (task says so) | none |
| T-05 | GATE PASS | gate only | is the Klodzko hospital a valid target for 23 to 26 Sept (Requests) |
| T-06 | GATE PASS | CHANGES_REQUIRED, all findings fixed except one-way streets (ignored, in DECISIONS) | real drive times from a local mentor |
| T-04 | GATE PASS | gate only | web must draw MultiLineString sections (Requests) |
| T-07 | GATE PASS | CHANGES_REQUIRED, findings fixed; stop condition stands | rule choice A to D (below) |

Three numbers from the real scenario.json (valid only after the rule decision):
- 410 estimated residents with no road access to the hospital (Nowy Gieraltow 340, Bielice 70):
  data/processed/scenario.json, `summary.residents_no_road_access`.
- 38 destroyed road sections, 4,818 m in total, graded by Copernicus on GeoEye-1 imagery of
  25 September 2024: `sections[].length_m` summed, `sources[].sensor`, `sources[].acquired`.
- 140 estimated residents (Kletno) drive 3 minutes longer, 49 instead of 46:
  `summary.residents_longer_drive`, `summary.extra_minutes_mean`, and `minutes_before`,
  `minutes_after` of place p-009.

## Stop condition T-07 (2026-11-28 01:20)

What happened: under SPEC "Data contract" as written, 1 of 38 Destroyed sections has a
non-zero score when rebuilt alone (s-037, Stara Morawa: 140 residents of Kletno save 3 min).
Summary: 140 residents with a longer drive (+3 min), 410 with no road access (Nowy Gieraltow
340, Bielice 70). Stronie Slaskie and Ladek-Zdroj keep their drive time.

Why (checked on the real data, scripts not kept):
1. 23 of 38 sections close no routable edge: they lie on EMS "Cart Track" or "No Driveway"
   lines, or on streets that are not in the basemap (DECISIONS: road classes).
2. Chain: Nowy Gieraltow and Bielice (410 residents) are cut by two breaks in a row on the
   road through Stary Gieraltow, s-010 and s-013. Either alone restores nobody; both together
   restore 410 (score 24,600). It is the only pair worth more together than apart (pairs of
   the 15 sections that close edges, checked).
3. Of the other 13 sections that close edges (second reviewer's count after the fixes: 12
   plus s-037): 8 cut off dead-end stubs 150 to 830 m from the nearest place point, so their
   residents are pooled into the place and invisible; 4 sit on loops with a detour under
   0.5 min.
Stara Morawa (250) stays "unchanged" although s-037 (an OSM bridge) is 6 m from its point:
the point lies on the hospital side of the break; Kletno behind it drives 3 min longer.

Tried: matching edges by buffer, share and direction (no defect found: 15 sections close
edges, and the gate tests pin the rules on hand-made graphs); access points within 150 m so a
village is not cut off because its centre node sits on a break (this moved Stara Morawa from
"none" to "unchanged"); a test model with one demand point per GHSL cell (2,447 cells) instead
of one per place: 10 of 38 sections then have a benefit alone, so most still give zero.

Recommendation (for the humans; any of these changes SPEC "Data contract"):
- A. Rank repair jobs, not single sections: a job is the set of Destroyed sections on the
  fastest pre-flood route of the same cut-off places. Here: job 1 = s-010 + s-013, 410
  residents regain road access; job 2 = s-037, 140 residents 3 min shorter. Smallest change,
  clear demo sentence. Sections with no effect go in one line: "no effect on the drive to the
  hospital (tracks and side streets)".
- B. Optional, with A: residents per road node from the GHSL cells instead of per place, so
  side streets in Stronie Slaskie count (10 sections with an effect instead of 1).
- C. Keep the rules and show the list as it is: the demo then has one meaningful section.
- D. Keep single sections but break ties by the residents who lose access when that section
  alone is closed: s-010 and s-013 (410 each) move to ranks 2 and 3 with if_rebuilt still 0,
  which needs a sentence on screen ("rebuild together with ...").
I recommend A. Also open: whether the Klodzko hospital admitted patients on 23 to 26
September (see Requests).

## Plan

Night run on branch `data-track`, worktree `../reconnect-data` (replaces the per-task branches
named in the task files). Goal: real data/processed/scenario.json and basemap.geojson.

1. One writer (the orchestrator) in this worktree, tasks in order T-03, T-05, T-06, T-04, T-07.
   No parallel writers, so file sets never overlap. T-06 runs before T-04 because the
   "no observation" road of T-04 is a shortest path on the T-06 graph; no rule depends on it.
2. Files: T-03 pipeline/{common,fetch,basemap}.py; T-05 pipeline/places.py, interim/{places,
   target}.json; T-06 pipeline/graph.py, interim/baseline.json, fixtures/reference_drive_times
   .json; T-04 pipeline/damage.py, interim/{damage.geojson,sources.json}; T-07 pipeline/
   scenario.py, processed/scenario.json. Each task adds its tests/test_<task>.py.
3. Gate per task: `bash scripts/gate.sh data`. Every new test is run red first (missing output
   or wrong value), then green.
4. Review: a fresh read-only reviewer after T-06 and after T-07, given SPEC "Data contract"
   and the diff; findings fixed before the next task.
5. Heavy jobs one at a time: downloads (EMS AOI18 GRA_PRODUCT, AOI19 GRA_MONIT01, Geofabrik
   dolnoslaskie-240101, GHS-POP R4_C20), then each full pipeline run.
6. Stop: gate red twice on the same error; a source cannot be downloaded; in T-07 most
   sections give zero benefit when rebuilt alone. Then write error, attempts and
   recommendation here and continue only with tasks that do not depend on it.
7. Evidence lines for evidence/LOG.md are kept below under "Evidence" (outside the data area).

## Requests

(one line per change you need from another area: who asks, what, why)

- data -> lead (SPEC.md, target): is the district hospital in Klodzko a valid target for 23 to
  26 September 2024? Web search summaries conflict and no article page could be read: one
  summary said water entered the SOR of the district hospital in Klodzko; a PAP headline says
  "Szpital w Nysie jedyny w calosci ewakuowany, placowka w Klodzku dziala w normalnym trybie"
  (https://www.pap.pl/aktualnosci/szpital-w-nysie-jedyny-w-calosci-ewakuowany-placowka-w-klodzku-dziala-w-normalnym).
  Confirm with a mentor. The pipeline takes the target from data/interim/target.json.
- data -> lead (pitch): a PAP headline says sections of the road from Klodzko to Stronie
  Slaskie were being reopened after the flood
  (https://www.pap.pl/aktualnosci/kolej-przywracane-sa-do-ruchu-fragmenty-drogi-z-klodzka-do-stronia-slaskiego).
  Part of that road lies outside the assessed areas ("no observation" in the product), which
  supports saying "no observation", never "passable". Page not read.
- data -> lead (DECISIONS.md licence policy): pipeline wheels bundle GEOS (LGPL-2.1). Offline
  tool, not shipped; ask a mentor whether the rules care.
- data -> web (map): 9 of 38 section geometries are MultiLineString (a run of Destroyed
  segments that branches); the sample fixture has only LineString. Draw both types.

## Evidence

(lines for evidence/LOG.md; the lead copies them, the data area does not edit evidence/)

- 2026-11-28 T-03: data/processed/basemap.geojson, 4,749 OSM roads (state 2024-01-01), 2.1 MB.
- 2026-11-28 T-05: 32 places, 15,970 estimated residents (GHSL 2020) in gminas Stronie Slaskie
  and Ladek-Zdroj; assessed areas 14,070 against the Copernicus estimate 14,800.
- 2026-11-28 T-06: drive minutes before the flood, ours vs OSRM demo router on places not used
  to choose the speeds: Skrzynka 26 vs 27.3, Orlowiec 37 vs 43.2, Konradow 31 vs 37.0
  (data/fixtures/reference_drive_times.json).
- 2026-11-28 T-04: 38 destroyed sections (4.8 km), 234 Damaged and 482 Possibly damaged
  warning lines, Copernicus EMS EMSR756, GeoEye-1, 25 September 2024.

## Log

(one line per step: done / next / blocker)

- 2026-11-28 00:55 T-03 done: sources fetched (5 files, sha256 in MANIFEST), basemap built,
  gate data green / next: T-05 / blocker: none.
  Files: data/pipeline/{common,fetch,basemap}.py, data/tests/test_t03_basemap.py,
  data/processed/basemap.geojson, data/requirements.txt (osmium), MANIFEST rows (4 sources,
  basemap), DECISIONS "Event: data" (osmium, road classes), tasks/T-03 Handoff.
  Commit: `feat(data): fetch the sources and build the valley basemap from OSM (T-03)`
- 2026-11-28 01:00 T-05 done: places and target built, gate data green / next: T-06 /
  blocker: none (open question on the target, see Requests).
  Files: data/pipeline/places.py, data/tests/test_t05_places.py, data/interim/places.json,
  data/interim/target.json, data/requirements.txt (numpy, pyproj, rasterio, shapely),
  MANIFEST rows (GHSL tile, places, target), DECISIONS "Event: data" (2 lines), T-05 Handoff.
  Commit: `feat(data): estimate residents per place from GHSL and fix the target (T-05)`
- 2026-11-28 01:05 T-06 done: graph and baseline, gate data green; reference test seen red
  with the first speed table, then green / next: review by a second agent / blocker: none.
  Files: data/pipeline/graph.py, data/tests/test_t06_graph.py, data/fixtures/
  reference_drive_times.json, data/interim/baseline.json, data/requirements.txt (networkx),
  MANIFEST row (baseline), DECISIONS "Event: data" (networkx, speed table), T-06 Handoff.
  Commit: `feat(data): build the road graph and drive minutes before the flood (T-06)`
- 2026-11-28 01:08 T-04 done: sections, warnings, unobserved road and sources, gate data
  green / next: T-07 / blocker: none.
  Files: data/pipeline/damage.py, data/tests/test_t04_damage.py, data/interim/damage.geojson,
  data/interim/sources.json, data/requirements.txt (geopandas, pandas, pyogrio), MANIFEST rows
  (damage, sources), DECISIONS "Event: data" (2 lines), T-04 Handoff.
  Commit: `feat(data): turn the Copernicus grading into sections and warnings (T-04)`
- 2026-11-28 01:12 T-06 review (second agent): CHANGES_REQUIRED, fixed: access points within
  150 m and an access leg at 20 km/h (a place on a destroyed road was cut off by its centre
  node), test rebuilds the baseline from the basemap, speeds checked on 3 held-out places
  instead of the 3 used to choose them, bridges keep their flag on graph edges, unreachable
  nodes return None, bridge inner vertices checked on the real basemap, hand-worked minutes
  in the unit test. Explained the 3 km gap to OSRM (route through Klodzko town). Not fixed:
  one-way streets stay ignored (DECISIONS). T-04 section names now take an OSM road name only
  when the road runs along the section (a parallel road 392 had named a track).
- 2026-11-28 01:20 T-07 stopped at its stop condition (see above); code, tests and
  scenario.json exist, gate data green / next: humans choose A, B or C; review by a second
  agent of the T-07 code is running / blocker: rule decision.
- 2026-11-28 01:26 T-07 review (second agent, fresh): CHANGES_REQUIRED; fixed: flat-ended
  match zones, a short break on a long edge closes the edge, access legs that cross a closed
  section are not used, every other section stays closed in if_rebuilt even when two sections
  close one edge, tests now pin each rule (9 injected faults, all caught), section names
  (bridge from OSM, road type by importance, distance and direction instead of "(11)"). The
  stop condition stands (37 of 38 zero alone) / next: humans choose A to D / blocker: rule.
