# T-04 Damage sections, warnings and sources from Copernicus

- Owner / area / branch: A / data / `t-04-damage-sections` in worktree
  `../reconnect-t-04-damage-sections`
- Goal: the Copernicus grading becomes sections the product can list: Destroyed segments that
  touch are merged into sections, Damaged and Possibly damaged become warnings, the road from
  Ladek-Zdroj to Klodzko outside the assessed areas becomes "no observation". Serves M2 and M4.
- In scope: `data/pipeline/`, `data/tests/`, `data/interim/damage.geojson` (sections with `id`,
  `name`, `grade`, `length_m`, `source_id`; warnings; unobserved) and
  `data/interim/sources.json` (the `sources` block, with sensor and acquisition time taken from
  the EMS product list, not from the shapefiles). One MANIFEST row per derived file.
- Out of scope: matching sections to the road graph (T-07), population, drive times.
- Contract touched: none.
- Done when: `bash scripts/gate.sh data` ends with `GATE PASS`, with tests that no two
  sections touch, that every section and warning has a `source_id` present in `sources.json`,
  and that the sections' total length equals the total of the input Destroyed segments within
  1% (about 4.8 km in the two products).
- Evidence to save: counts of sections and warnings per grade, one line in `evidence/LOG.md`.
- Review: gate only
- Depends on: T-03 (the EMS packages in data/raw and the basemap for the unobserved road).
- Handoff (fill when you stop: state, next step, blocker):
  done on branch `data-track`, gate data green; 38 sections (4,818 m against 4,814 m of Destroyed
  input), 714 warnings (Damaged 233, Possibly damaged 481), 1 unobserved road; built after T-06,
  whose graph gives the unobserved road / next: commit; T-07 matches the sections to graph edges /
  blocker: none. 16 sections are tracks only and 9 are MultiLineString (see PROGRESS.data.md
  "Requests"). 2026-11-28 follow-up: two warnings of 3 mm, empty at the output precision, are
  dropped (they stopped the web parser); a test keeps every line at 2 distinct points or more.
  2026-11-28 coverage: pipeline/coverage.py, interim/coverage.geojson, test_t04_coverage.py;
  49.8 of the 114.2 km of road behind the results were assessed (see PROGRESS.data.md).
