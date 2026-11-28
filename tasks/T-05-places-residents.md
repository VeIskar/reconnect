# T-05 Places with estimated residents and the target hospital

- Owner / area / branch: A / data / `t-05-places-residents` in worktree
  `../reconnect-t-05-places-residents`
- Goal: every settled place of the valley has an estimated number of residents from the GHSL
  grid, and the target hospital is fixed by hand. Serves M1 and M3 (the resident numbers).
- In scope: `data/pipeline/`, `data/tests/`, `data/raw/` (GHS-POP R2023A, epoch 2020, tile
  R4_C20), `data/interim/places.json` (`id`, `name`, `residents` rounded to 10, `lon`, `lat`)
  and `data/interim/target.json` (the district hospital in Klodzko, checked by hand that it
  gives emergency care). MANIFEST rows for the tile and both derived files.
- Out of scope: drive times, the damage layer.
- Contract touched: none.
- Done when: `bash scripts/gate.sh data` ends with `GATE PASS`, with tests that no place has
  the GHSL nodata value (-200) counted, that residents are multiples of 10, and that the total
  for the two assessed areas is within 15% of the Copernicus figure (7,500 in AOI18 plus 7,300
  in AOI19).
- Evidence to save: number of places and total residents, one line in `evidence/LOG.md`.
- Review: gate only
- Depends on: none (T-03 only for the shared pipeline layout; can start in parallel).
- Handoff (fill when you stop: state, next step, blocker):
  done on branch `data-track`, gate data green; 32 places, 15,970 estimated residents; the
  assessed areas hold 14,070 (Copernicus 14,800, -4.9%) / next: commit; T-06 routes from these
  places / blocker: none. Open: emergency care at the target on 23 to 26 September 2024 is not
  confirmed (web summaries conflict), see PROGRESS.data.md "Requests".
