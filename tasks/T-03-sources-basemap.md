# T-03 Sources in, basemap out

- Owner / area / branch: A / data / `t-03-sources-basemap` in worktree
  `../reconnect-t-03-sources-basemap`
- Goal: the raw sources are fetched and recorded, and `data/processed/basemap.geojson` holds
  the real roads of the valley and the road to the hospital in Klodzko. Serves M1 (the map).
- In scope: `data/pipeline/`, `data/tests/`, `data/raw/` (not committed), `data/MANIFEST.md`
  (one row per file: URL, fetch time, licence, sha256), `data/requirements.txt`. Sources as in
  docs/DATA.md: EMS EMSR756 AOI18 GRA_PRODUCT and AOI19 GRA_MONIT01, OpenStreetMap
  dolnoslaskie dated 240101. New packages get one line each in DECISIONS.md "Event: data".
- Out of scope: damage grades, population, drive times, GHSL (T-05).
- Contract touched: none (writes `basemap.geojson` as in SPEC "Data contract").
- Done when: `bash scripts/gate.sh data` ends with `GATE PASS`, with a test that every feature
  is a LineString in EPSG:4326 with `road_class`, and that one connected set of roads joins
  Stronie Slaskie, Ladek-Zdroj and Klodzko.
- Evidence to save: feature count and file size, one line in `evidence/LOG.md`.
- Review: gate only
- Depends on: none.
- Handoff (fill when you stop: state, next step, blocker):
  done on branch `data-track` (worktree `../reconnect-data`, replaces the branch named above),
  gate data green; basemap.geojson has 4,749 roads, 2.1 MB / next: commit; T-04 and T-06 read the
  basemap / blocker: none.
