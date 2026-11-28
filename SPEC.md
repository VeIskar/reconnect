# SPEC (one page)

## Task and criteria

CASSINI Challenge #2: Space-enabled crisis response and civil resilience. Criteria: relevance
33% (challenge fit, use of Copernicus, Galileo and/or EGNOS), innovativeness 33% (with a
viable business case), quality of the team 33%. Brief: docs/PROJECT.md. Data: docs/DATA.md.

Fit (R1): routing in a disrupted road network after a disaster, one of the scenarios the
challenge names. Scenario: the flood of September 2024 in the Stronie Slaskie and Ladek-Zdroj
valley, Copernicus EMS activation EMSR756. The first screen says so in its heading.

## User, customer and problem

- User: the duty officer of the county crisis management centre (PCZK) in Klodzko, 23 to 26
  September 2024, who has a few repair crews and decides which destroyed road section to
  rebuild first.
- Customer (R4): the voivode, through the Security and Crisis Management Department of the
  voivodeship office. One licence covers every county in the voivodeship; the county is the
  recipient, not the payer.
- Problem: the repair order is set from phone reports and inspection drives, without counting
  how many residents each road gives a shorter drive to the hospital.
- Today and what we add (R3): crisis centres use phone reports and a plain map. ReConnect adds
  a ranking of destroyed sections by longer drive and estimated residents, each with its
  Copernicus evidence.
- Evidence the problem exists: assumed, for the problem, R3 and R4. Confirm with a mentor.

## Demo flow

Three clicks. All text on screen is English.

1. Open the app. The valley map shows the roads and the district hospital in Klodzko. The
   Copernicus layer is off and the list of destroyed sections is empty.
2. Click "Copernicus damage layer". Destroyed sections appear as closed, Damaged and Possibly
   damaged sections as warnings, the road from Ladek-Zdroj to Klodzko as "no observation".
   Three numbers appear: estimated residents with a longer drive, their extra minutes, and
   estimated residents with no road access. The ranked list of destroyed sections appears.
3. Click the first section in the list. The map highlights it and the places behind it. Three
   numbers show what rebuilding this one section gives.
4. Click "Show evidence". A card names the source, activation, area, sensor, acquisition date
   and damage grade of the selected section.

## Must (at most 5, each visible in the demo)

| #   | The user can ...                                        | Answers which part of the problem                 | Accepted when (observable, with a number where possible)                                                                                                                         | Owner |
| --- | ------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| M1  | switch the Copernicus damage layer on and off           | nobody sees at once what the flood changed        | layer off: 0 sections listed; layer on: the 3 numbers on screen equal `summary` in the scenario file, within 1 s of the click                                                    | C     |
| M2  | read the destroyed sections as a ranked list            | repair order follows the loudest phone report     | the list has every section of the file, in `rank` order; a section that restores road access says for how many residents                                                         | B, C  |
| M3  | pick one section and see what rebuilding it gives       | no count of residents and minutes behind one road | within 1 s of the click the 3 numbers equal that section's `if_rebuilt`; the section is highlighted on the map                                                                   | C     |
| M4  | open the evidence behind the selected section           | a result nobody can trace is not trusted (R2)     | the card shows provider, activation, area, sensor, acquisition date and grade from `sources`; the screen says "no observation" for the unassessed road and never says "passable" | A, C  |

An item that answers no part of the problem moves to "Later".

## Later (only if every Must is green)

- The two observation dates of Stronie Slaskie (23 and 25 September) as two states.
- A Sentinel-1 flood extent from Global Flood Monitoring as a second layer.
- A second target (an aid point in the valley). The Nysa scenario.

## Out (said out loud, so nobody builds it)

Power grid module. A language model in the product. Live computation: every number is computed
before the demo and read from a file. Login and accounts. Live satellite processing.

One exception, agreed on 2026-11-28: the Civil Support Planner at `/planner/index.html` is a
concept preview, not a Must. It does demo arithmetic in the browser on values the user sets,
over a snapshot of the real files, and labels every number as observed, estimate, mapped, model,
assumed or calculated. Its screen says "Illustrative planning scenario, not an operational
forecast". Every real number it shows has a row in data/MANIFEST.md.

## Quality targets (3 to 5, each with a number and the way it is checked)

- Clarity: 2 of 2 people outside the team name the top section and its residents within 30 s
  of first seeing the screen. Checked in the rehearsal.
- Key number: every number on screen equals the scenario file (acceptance test). Baseline drive
  times of 3 hand-checked places are within 20% of an independent route planner, noted in
  data/MANIFEST.md (a test in data/tests).
- No network: the demo flow makes 0 requests outside localhost. Checked by the acceptance test
  and by a rehearsal with the network off. The map is drawn from local files, not online tiles.
- Speed: map and numbers change within 1 s of each click. Checked by the acceptance test.

## API contract

The backend only reads the files of "Data contract"; it computes nothing.

- `GET /api/scenario`, no parameters: 200 with the document of "Field contract".
- `GET /api/basemap`, no parameters: 200 with a GeoJSON FeatureCollection of the valley roads,
  for example `{"type":"FeatureCollection","features":[{"type":"Feature","properties":
  {"road_class":"secondary","name":"392"},"geometry":{"type":"LineString","coordinates":
  [[16.874,50.343],[16.861,50.351]]}}]}`.

## Field contract

Numbers and names below are illustrative until the pipeline has run. The two sources are real.

```json
{
  "scenario": { "id": "klodzko-valley-2024-09", "title": "Flood, Klodzko valley, September 2024" },
  "target": { "id": "hospital-klodzko", "name": "District hospital, Klodzko", "lon": 16.66, "lat": 50.43 },
  "sources": [
    { "id": "ems-aoi19-gra-monit01", "provider": "Copernicus Emergency Management Service",
      "activation": "EMSR756", "area": "AOI19 Stronie Slaskie", "product": "Grading, monitoring 1",
      "sensor": "GeoEye-1", "acquired": "2024-09-25T09:59:00",
      "attribution": "Copernicus Emergency Management Service (© 2024 European Union), [EMSR756] Stronie Slaskie: Grading" },
    { "id": "ems-aoi18-gra", "provider": "Copernicus Emergency Management Service",
      "activation": "EMSR756", "area": "AOI18 Ladek Zdroj", "product": "Grading",
      "sensor": "GeoEye-1", "acquired": "2024-09-25T09:59:00",
      "attribution": "Copernicus Emergency Management Service (© 2024 European Union), [EMSR756] Ladek Zdroj: Grading" }
  ],
  "summary": { "residents_longer_drive": 2140, "extra_minutes_mean": 14, "residents_no_road_access": 310 },
  "places": [
    { "id": "p-017", "name": "Stara Morawa", "residents": 180, "lon": 16.87, "lat": 50.26,
      "minutes_before": 41, "minutes_after": 58, "access": "longer" },
    { "id": "p-021", "name": "Kletno", "residents": 60, "lon": 16.85, "lat": 50.25,
      "minutes_before": 46, "minutes_after": null, "access": "none" }
  ],
  "sections": [
    { "id": "s-01", "rank": 1, "name": "Stronie Slaskie, road to Stara Morawa", "grade": "Destroyed",
      "length_m": 140, "source_id": "ems-aoi19-gra-monit01", "place_ids": ["p-017", "p-021"],
      "if_rebuilt": { "residents_shorter_drive": 620, "minutes_saved_mean": 14, "residents_access_restored": 60 },
      "geometry": { "type": "LineString", "coordinates": [[16.874, 50.272], [16.873, 50.271]] } }
  ],
  "warnings": [
    { "id": "w-01", "grade": "Damaged", "source_id": "ems-aoi18-gra",
      "geometry": { "type": "LineString", "coordinates": [[16.879, 50.343], [16.878, 50.344]] } }
  ],
  "unobserved": [
    { "id": "u-01", "name": "Ladek-Zdroj to Klodzko", "label": "no observation",
      "geometry": { "type": "LineString", "coordinates": [[16.86, 50.35], [16.66, 50.43]] } }
  ],
  "repair_plans": {
    "all_sections": { "repairs": 1, "length_m": 140,
      "effect": { "residents_shorter_drive": 620, "minutes_saved_mean": 14, "residents_access_restored": 60 } },
    "plans": [
      { "repairs": 1, "section_ids": ["s-01"], "length_m": 140, "place_ids": ["p-017", "p-021"],
        "effect": { "residents_shorter_drive": 620, "minutes_saved_mean": 14, "residents_access_restored": 60 } }
    ]
  }
}
```

A section's `geometry` is a LineString, or a MultiLineString where its run of Destroyed
segments branches. Warnings and unobserved roads are LineStrings.

## Data contract

The data area writes two files in data/processed; each gets a row in data/MANIFEST.md.

- `scenario.json`: the document above. `basemap.geojson`: the road network for drawing.
- Coordinates are EPSG:4326 (lon, lat). Lengths and drive times are measured in EPSG:2180.
- Units: `minutes_*` whole minutes of driving to the target; `residents*` estimated residents
  from GHSL, rounded to 10; `length_m` metres; `acquired` as given by the EMS product list.
- `access` is `unchanged`, `longer` or `none`. `rank` starts at 1 and has no gaps.

Rules of the computation, fixed here so the number can be defended:

- Destroyed sections are closed. Damaged and Possibly damaged sections stay open and are shown
  as warnings. Roads without an assessment are routed as open and labelled "no observation".
- Before: the OpenStreetMap network dated before the flood. After: the same with Destroyed
  sections closed. A section is a run of touching Destroyed segments.
- A place with no route after the flood has `access` `none` and `minutes_after` null. It
  stays on the map and in the lists, and it is left out of every minutes figure shown on
  screen (`extra_minutes_mean`, `minutes_saved_mean`).
- `extra_minutes_mean` and `minutes_saved_mean` are means per resident: each place weighs as
  much as its `residents` value in the file. A mean is rounded half up to whole minutes (12.5
  gives 13), and it is 0 when no place qualifies.
  - `extra_minutes_mean` = (Σ `residents` × (`minutes_after` − `minutes_before`)) /
    (Σ `residents`), both sums over the places with `access` `longer`.
  - In one section's `if_rebuilt`, a place saves its `minutes_after` minus its drive time in
    whole minutes with that one section reopened. `minutes_saved_mean` is the same mean of the
    minutes saved, over the places with `access` `longer` that save at least 1 minute, and
    `residents_shorter_drive` is the sum of `residents` over those same places.
- `if_rebuilt` reopens that one section and keeps every other Destroyed section closed.
- `rank` orders sections by score, largest first. A resident whose road access is restored
  counts as 60 saved minutes: score = `residents_shorter_drive` × `minutes_saved_mean` +
  `residents_access_restored` × 60. For `s-01` above: 620 × 14 + 60 × 60 = 12,280.
- A repair plan answers "with k repairs, which sections together give the most". Plan k is the
  set of k Destroyed sections whose joint reopening, with every other Destroyed section kept
  closed, has the largest score (the formula of `rank`). It is searched over every combination
  of the sections that close at least one road of the graph; a tie goes to the shorter total
  `length_m`, then to the lower section ids. Plans are listed for k = 1, 2, … up to the first
  k whose effect equals reopening every section, at most 5. `effect` follows the rules of
  `if_rebuilt` with the whole set reopened; `all_sections` reopens every section.
- Plans are independent answers, not an order of work: plan 2 need not contain plan 1. They
  say nothing about crews, cost or duration. `if_rebuilt` and `rank` keep the effect of one
  section alone.

## Real and mocked

Real: Copernicus EMS grading for AOI18 and AOI19, the GHSL population grid and OpenStreetMap
roads, combined by data/pipeline before the demo. The target hospital is curated by hand.
Mocked: nothing is computed live. Until the pipeline delivers, frontend and backend work on a
hand-written fixture of the same shape, and tests always read a fixture.

## Acceptance test

frontend/tests/e2e/acceptance.spec.ts walks the demo flow and checks the "Accepted when" of
every Must item it can reach. It is locked after review. The labels and test ids the screen
must carry are listed at the top of that file. It cannot see the map highlight of M3; that is
checked on the screenshot and in the rehearsal.
