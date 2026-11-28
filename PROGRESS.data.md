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

2026-11-28 12:55, after PR #3 was merged (team plan of 28 November, role B, backend and data):
branch data-track at main d93b74a plus the changes below, not committed. Real files checked
behind the API; Czech border checked and pinned by tests; two empty warning lines fixed; slot
values for the pitch below ("Report for the team"). The T-07 rule question stays with the
integrator; scenario.json follows the SPEC rules as written. `bash scripts/gate.sh all`: GATE
PASS (data 56 tests). `npm run test:e2e`: 2 passed, 1 failed, unchanged: main has no damage
layer control until PR #2 is merged.

2026-11-28 13:50, after the mentoring handoff (role B): PR #4 open with the checks above. New on
data-track, not committed: how much of the roads behind the results Copernicus assessed
(pipeline/coverage.py, interim/coverage.geojson, 5 tests) and the report "After mentoring"
below: uncertainty by cause and scope, the grade rule, data for the P1 and P2 concepts.
scenario.json, the ranking and the contracts are unchanged. Gate data: 61 passed.

## Night run commits (done: committed by hand, merged to main in PR #3)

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

## After mentoring (2026-11-28 13:50)

What the mentoring changes for the data track:

- Krzysztof (one complete real case, other ideas as researched concepts): the pipeline stays on
  the Klodzko valley; no second scenario and no new large download in the pipeline.
- Dariusz (use Copernicus for real, add Sentinel only where it fills a gap, justify the grade
  rule, name the cause and scope of uncertainty, no confidence score without a method): the grade
  rule is justified below; uncertainty is stated by cause and scope; data/interim/coverage.geojson
  measures the coverage gap. No extra imagery is processed now. If one gap were worth an extra
  observation, it is the Ladek-Zdroj to Klodzko road outside the areas (on the route of all
  15,560 residents with a route) or the two not analysed stretches near Trzebieszowice (1.0 and
  0.7 km, on the routes of 13,630 and 14,720 residents).

The grade rule, in one defensible sentence: only Destroyed sections are closed, so these are the
mildest numbers the Copernicus grading allows. Closing more roads (Damaged, Possibly damaged or
unassessed) can only lengthen drives or cut off more residents, never the reverse. The ranking
itself is not monotone in this way. A variant that also closes Damaged sections is a proposal
only: a separate file next to scenario.json, never served by the API, about 30 minutes of work,
only after the integrator says yes. It would not change the base ranking.

Uncertainty, by cause and scope (all numbers from data/interim/coverage.geojson,
data/processed/scenario.json and data/MANIFEST.md):

| Cause | Scope | Kind |
| ----- | ----- | ---- |
| Coverage: roads outside the two areas of interest | 56.9 of the 114.2 km of road behind the results; the map labels 14.4 km (Ladek-Zdroj to Klodzko) "no observation" | real gap, routed as open by SPEC |
| Coverage: parts of the areas the EMS product marks "Not Analysed" | 10.5 of 73.4 km2 of the areas; 7.5 km of the routes; 15,160 of 15,560 residents with a route cross such a part | real gap, routed as open |
| Grade versus passability | Damaged (233) and Possibly damaged (481) lines are routed as open; 7,370 residents drive along at least one of them (6.0 km) | model rule (SPEC), not validated by a mentor |
| Time of observation | both gradings rest on one GeoEye-1 image of 25 September 2024, 09:59; the scenario is 23 to 26 September; repairs after the image are not seen; the AOI19 grading of 23 September (WorldView-3) is not used | real, one date |
| Road network | OSM of 1 January 2024; tracks and forest roads not routed; one-way streets ignored; drive times 5 to 16% shorter than the OSRM demo router; Czech roads checked, no effect | model |
| Population | GHSL 2020, 100 m, residents only (no visitors of the spa towns), nearest place, rounded to 10; -4.9% against the Copernicus estimate for the areas | model |
| Target | the hospital's state on 23 to 26 September is not confirmed | open question |

Text for the evidence card, if the web track has room (short, English, from the data):
- "Destroyed roads are closed. Damaged and Possibly damaged roads are routed as open."
- "No observation: outside the assessed areas or not analysed. Routed as open, not known to be passable."
- "Estimated residents: GHSL 2020 population model, 100 m grid."
- "Copernicus assessed about 50 of the 114 km of road behind these results."

"No observation" on the map, for the integrator (scenario.json unchanged until then):
- Option 1 (recommended for now): keep u-01 only, and say the coverage sentence above on the
  evidence card or in the pitch. No change for T-11.
- Option 2 (after T-11 is green): replace `unobserved` with the 49 unassessed pieces of
  coverage.geojson, each a LineString with its cause and nearest place. The contract is
  unchanged, but the map shows more dashed roads.

Data for the P1 planner and the P2 concepts (what exists, what is model, what is missing):

| Data | Kind | Could feed | Limit |
| ---- | ---- | ---------- | ----- |
| EMS building points (builtUpP): AOI19 52 Destroyed and 488 Damaged, AOI18 438 Possibly damaged | real, observed | Shelter and Relocation: buildings graded per place | points only; no residents or capacity per building |
| EMS facilities (facilitiesA, AOI19): 8, sport grounds and one dam | real, observed | Area Profile | AOI19 only |
| EMS observed event (observedEventA): flood traces and flooded areas (AOI18 126 and 5 mass movements, AOI19 99) | real, observed | Multi-hazard and Change Detection: the after state of one date | one observation date, no before image in the package |
| EMS not analysed parts (imageFootprintA) | real | the uncertainty above | |
| Estimated residents per place (interim/places.json) | model | "Affected people" preset of the planner | GHSL 2020; not a count of affected people |
| OSM objects in the two municipalities (state 1 January 2024): 62 guest houses, 20 hotels, 8 fire stations, 5 schools, 3 kindergartens, 5 doctors, 5 pharmacies, 2 hospitals, 2 town halls, 1 water works, 1 water tower, 1 wastewater plant, 38 "shelter" | real, volunteered | Area Profile, Citizen Guidance channels | presence is not readiness, capacity, power or connection; OSM "shelter" is mostly a hiking or weather shelter; the 2 hospitals were not checked for emergency care |
| Shelter capacity, readiness, water stocks, norms per person, vulnerable groups | missing | P1 sliders | must be labelled assumptions in an illustrative scenario |

Not done: no P1 code (needs the integrator's GO and an owner); no new data downloaded.

## Report for the team (2026-11-28 12:55)

What was asked of the data track, and the answer:

| Check | Result | Evidence |
| ----- | ------ | -------- |
| T-03 to T-07 complete, one pipeline | yes; no second implementation. T-07 rule question open (options A to D) | PR #3, "Stop condition T-07" |
| real files behind the API | `RECONNECT_DATA_DIR=data/processed`: `/api/scenario` 200 `application/json`, `/api/basemap` 200 `application/geo+json`, both byte for byte the files (sha256 8663f0acea54, f51e58a6b5a6) | run on port 8231, 2026-11-28 |
| roads through Czechia | the graph holds 40.5 km of Czech-side road in 9 fragments, cut where the extract ends; one fragment (Bila Voda, 4.0 km, 7 km from the valley) joins Polish roads at 3 gates. Without any Czech road, and with straight 70 km/h links between all 7 gates, no drive minute changes; a link would need more than 90 km/h in a straight line to change one. Nowy Gieraltow and Bielice sit on an 11 km road island with no road to the border | `python -m pipeline.border`, data/interim/border.json, tests/test_t06_border.py |
| geometry and names on real data | sections: 29 LineString, 9 MultiLineString (branching runs, cannot be one line without changing the SPEC section rule); warnings and the unobserved road: LineString; every name non-empty. The web-track parser stops at `sections[5].geometry` (s-005, MultiLineString). Two warnings had empty coordinates (3 mm EMS lines): fixed, 714 warnings now | sample records below; tests in test_t04 and test_t07 |
| model assumptions of SPEC | Destroyed closed; Damaged and Possibly damaged open and shown as warnings; unassessed roads open and labelled "no observation"; residents are GHSL estimates | DECISIONS.md "Event: data" |
| ranking formula | score = `residents_shorter_drive` x `minutes_saved_mean` + `residents_access_restored` x 60, as in SPEC (the team plan calls the last field `residents_regained_access`; SPEC and the file say `residents_access_restored`). The 60 is a weight, not a travel time. 1 of 38 sections scores above 0 (s-037, 140 x 3 = 420); the other 37 tie at 0 and are ordered by id. s-010 and s-013 are a double cut: each alone restores nobody, both together restore 410 | tests/test_t07_scenario.py |

Sections with a benefit when rebuilt alone (N10): 1. So the pitch says "first repair", not
"repair queue", and does not promise that every repair helps.

Slot values for PITCH.md (PR #1), all from data/processed/scenario.json unless said otherwise:

| Slot | Value | Field | How to say it |
| ---- | ----- | ----- | ------------- |
| N1 | 140 | `summary.residents_longer_drive` | "an estimated 140 residents" (Kletno) |
| N2 | 3 | `summary.extra_minutes_mean` | "3 minutes longer" (46 to 49); small, so lead with N3 |
| N3 | 410 | `summary.residents_no_road_access` | "an estimated 410 residents had no road route to the hospital" (Nowy Gieraltow 340, Bielice 70); a model result: only Destroyed sections are closed. The Czech roads near the valley are in the graph and change nothing, so "on the Polish side" is not needed |
| N4 | 52 | `sections[0].length_m` (s-037 "Stara Morawa, bridge") | "52 metres of road" |
| N5 | 140 | `sections[0].if_rebuilt.residents_shorter_drive` | |
| N6 | 0 | `sections[0].if_rebuilt.residents_access_restored` | 0, so say minutes: "140 residents drive 3 minutes less" (`minutes_saved_mean` 3) |
| N7 | 22 | rank of s-021 (1,512 m, the longest) | do not say it: rank 22 only reflects the id order among 37 sections tied at 0. True sentence instead: "the longest destroyed section, 1.5 km in Stronie Slaskie, gives no shorter drive when rebuilt alone" |
| N8 | GeoEye-1, 25 September 2024, 09:59 | `sources[ems-aoi19-gra-monit01].sensor`, `.acquired` | both products use the same image date |
| N9 | 38 | length of `sections` | 4,818 m in total |
| N10 | 1 | sections with a non-zero `if_rebuilt` | below 3: "first repair" wording |
| V1 | 5 to 16% shorter than the OSRM demo router on 3 held-out places | data/fixtures/reference_drive_times.json | Skrzynka 26 vs 27.3, Orlowiec 37 vs 43.2, Konradow 31 vs 37.0 min |

Not in the file, so not a slot: "rebuilding s-010 and s-013 together gives 410 residents their
road back" comes from the pair check of "Stop condition T-07" and needs rule A to be on screen.

Limits to say when asked: OSM network of 1 January 2024; tracks, service roads and forest roads
are not routed; one-way streets ignored; average speeds per road class; GHSL 2020 is a model;
Copernicus grading covers AOI18 and AOI19 only; the target hospital's state on 23 to 26
September is not confirmed (Requests).

Sample records for web (real, from scenario.json):

```json
{"id": "s-037", "rank": 1, "name": "Stara Morawa, bridge", "grade": "Destroyed", "length_m": 52, "source_id": "ems-aoi19-gra-monit01", "place_ids": ["p-009"], "if_rebuilt": {"residents_shorter_drive": 140, "minutes_saved_mean": 3, "residents_access_restored": 0}, "geometry": {"type": "LineString", "coordinates": [[16.890149, 50.271623], [16.890142, 50.271607], [16.890108, 50.271574], [16.890068, 50.271553], [16.890028, 50.27154], [16.889991, 50.271531], [16.88994, 50.271526], [16.8899, 50.271528], [16.889803, 50.271541], [16.889512, 50.271616]]}}
{"id": "s-009", "rank": 10, "name": "Stary Gieraltow, local road 0.7 km south-east", "grade": "Destroyed", "length_m": 56, "source_id": "ems-aoi19-gra-monit01", "place_ids": [], "if_rebuilt": {"residents_shorter_drive": 0, "minutes_saved_mean": 0, "residents_access_restored": 0}, "geometry": {"type": "MultiLineString", "coordinates": [[[16.935644, 50.307142], [16.935548, 50.307258], [16.935524, 50.307298]], [[16.935644, 50.307142], [16.935597, 50.30713]], [[16.935936, 50.306908], [16.935837, 50.306983], [16.935644, 50.307142]]]}}
```

MultiLineString sections: s-005, s-009, s-010, s-013, s-017, s-021 (89 parts), s-028, s-030,
s-032. The overview of the real files has 60,227 points (basemap 60,194 plus scenario places).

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
- data -> web, lead (frontend/src/data/parse.ts on web-track, 2026-11-28): the parser rejects the
  real scenario at `sections[5].geometry` (s-005, MultiLineString). Proposal: accept LineString
  and MultiLineString for sections (GeoJSON allows both; contract.ts already types basemap
  MultiLineString), draw every part, and take the map focus from all parts. The data side cannot
  give one LineString for a branching run without changing the SPEC section rule. Needs the
  integrator's yes; the data test that pins the format is in tests/test_t07_scenario.py. Sample
  records: "Report for the team".
- data -> web (frontend/src/map/mapData.ts boundsOf, 2026-11-28): the overview of the real files
  has 60,227 points; boundsOf spreads them into Math.min and Math.max. It ran in Node 24, but
  that is close to the argument limit of some browsers; the planned fix stands.
- data -> lead, business (PITCH.md slots, 2026-11-28): values and wording in "Report for the
  team". N10 = 1, so "first repair"; do not say N7 (an artefact of the tie order).
- data -> lead (scenario.json `unobserved`, 2026-11-28): label only Ladek-Zdroj to Klodzko "no
  observation" (option 1) or all 49 unassessed pieces of the routes (option 2); see "After
  mentoring". Option 1 needs nothing from web.
- data -> web (evidence card, 2026-11-28): four short assumption lines in "After mentoring", if
  the card has room; no new field is needed, they are fixed text.
- data -> lead (P1, 2026-11-28): the data the planner could use and what is missing are in
  "After mentoring"; the data track can write the planner's pure calculation functions with
  tests if the integrator gives GO and an owner.

## Evidence

(lines for evidence/LOG.md; the lead copies them, the data area does not edit evidence/)

- 2026-11-28 T-03: data/processed/basemap.geojson, 4,749 OSM roads (state 2024-01-01), 2.1 MB.
- 2026-11-28 T-05: 32 places, 15,970 estimated residents (GHSL 2020) in gminas Stronie Slaskie
  and Ladek-Zdroj; assessed areas 14,070 against the Copernicus estimate 14,800.
- 2026-11-28 T-06: drive minutes before the flood, ours vs OSRM demo router on places not used
  to choose the speeds: Skrzynka 26 vs 27.3, Orlowiec 37 vs 43.2, Konradow 31 vs 37.0
  (data/fixtures/reference_drive_times.json).
- 2026-11-28 T-04: 38 destroyed sections (4.8 km), 233 Damaged and 481 Possibly damaged
  warning lines, Copernicus EMS EMSR756, GeoEye-1, 25 September 2024.
- 2026-11-28 border check: the road graph includes 40.5 km of Czech road near the valley; with
  no Czech road and with straight 70 km/h links between all 7 border gates, no drive minute
  changes (data/interim/border.json).
- 2026-11-28 coverage: Copernicus assessed 49.8 of the 114.2 km of road behind the results;
  56.9 km lie outside the areas and 7.5 km in not analysed parts (data/interim/coverage.geojson).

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
- 2026-11-28 12:55 after the PR #3 merge (team plan, role B): API checked on the real files;
  Czech border check added (pipeline/border.py, interim/border.json, 3 tests, seen red first);
  two empty warning lines dropped (3 tests, seen red first; 714 warnings, sections and summary
  unchanged); slot values and sample records written / next: the integrator decides the
  section geometry contract and the T-07 rule; T-11 with web / blocker: none for data.
- 2026-11-28 13:50 after the mentoring handoff (role B): coverage of the routes added
  (pipeline/coverage.py, interim/coverage.geojson, 5 tests; 4 seen red first, the warning
  matching unit test written after its function); scenario.after_the_flood shared by border and
  coverage; report "After mentoring" written / next: the integrator decides option 1 or 2 for
  "no observation", the Damaged variant, P1 GO; T-11 with web / blocker: none for data.
- 2026-11-28 16:50 repair plans (team plan 28.11, role B, branch repair-plans): `repair_plans`
  added to scenario.json by SPEC (c3793c1); real data: 1 = s-037 (52 m, 140 x 3 min),
  2 = s-010 + s-013 (397 m, 410 restored), 3 = all three (449 m) = all 38 (4,818 m); file
  byte-identical without the new field; 10 tests, each seen red (stub, then 11 injected faults,
  all caught); second agent review APPROVED. MANIFEST rows: repair plans, EMS graded buildings,
  OSM places to stay, services and shelters, the Damaged-closed sensitivity (not served) /
  next: the lead merges; A reads `repair_plans` / blocker: none. Open for the humans: a section
  that closes no graph edge but crosses an access leg is not a plan candidate by SPEC (none in
  the real data; s-037 is crossed and closes edges).
