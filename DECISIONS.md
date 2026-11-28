# DECISIONS

One line per choice: what, why, licence. A decision that replaces an older one says so:
"D7 (replaces D3)". Append only at the end of your own section.

A choice that is hard to reverse, would surprise a teammate, or gives something up gets the

    D<nr> <title> (date, who decided)
    Context: the situation and the criteria that mattered, in order.
    Options: A, B, C with the one fact that decided each.
    Decision: the option taken.
    Gives up: what we lose, and the sign that tells us to revisit it.

## Licence policy

Default for product dependencies: MIT, Apache-2.0 or BSD. Check the event rules in the first
hour and correct this line if they say otherwise. Check decoders and system packages in the
Docker image too, not only requirements.txt and package.json (AGPL hides in PDF and image
decoders).

## Timeout chain

(only if there is an LLM or a slow external API: proxy -> API -> model -> retries, each limit
in seconds, and the sum against the demo time budget)

## Dependencies

| What                          | Why                               | Licence    |
| ----------------------------- | --------------------------------- | ---------- |
| react, react-dom 19.3         | UI                                | MIT        |
| vite 8, @vitejs/plugin-react  | dev server and build              | MIT        |
| tailwindcss 4, @tailwindcss/vite | styling with tokens in index.css | MIT       |
| typescript 7                  | type check in the gate            | Apache-2.0 |
| oxlint                        | lint in the gate                  | MIT        |
| vitest 5                      | unit tests                        | MIT        |
| @playwright/test 1.65         | e2e tests, test-only              | Apache-2.0 |
| @axe-core/playwright 4.14     | accessibility checks, test-only   | MPL-2.0    |
| fastapi 0.165, uvicorn 0.54   | API                               | MIT, BSD   |
| pytest, httpx, ruff           | backend tests and lint, test-only | MIT, BSD   |

Three MPL-2.0 packages are installed, none of them modified and none of them our source:

| Package                          | Comes from                    | Role                         |
| -------------------------------- | ----------------------------- | ---------------------------- |
| @axe-core/playwright, axe-core   | direct, test-only             | accessibility checks in e2e  |
| lightningcss                     | vite 8 and @tailwindcss/vite  | CSS build tool, not shipped  |
| certifi                          | httpx (httpcore)              | CA certificate bundle        |

Every other installed frontend package is MIT, Apache-2.0, BSD, ISC, 0BSD or BlueOak. If the
task rules require every dependency to be MIT, Apache or BSD, ask a mentor before submission.
Do not add a fourth exception.

Claude Code version used: (write `claude --version` here on the day)

## Event: data

(data sources, pipeline dependencies and choices go here)

The pipeline runs offline before the demo; none of its packages ships in the product.

- osmium 4.3.2 (2026-11-28, T-03): reads the Geofabrik .osm.pbf extract with node locations.
  BSD-2-Clause; the wheel bundles libosmium (Boost Software License 1.0) and protozero (BSD-2).
- Road classes of the basemap (2026-11-28, T-03): motorway to living_street, with links. Tracks,
  service roads and paths are left out: their state after the flood is unknown and they would
  give detours a car cannot drive. Revisit if a mentor says forest tracks were used as detours.
- numpy 2.5.5, pyproj 3.8.0, rasterio 1.5.2, shapely 2.2.0 (2026-11-28, T-05): arrays, CRS
  transforms, reading the GHSL GeoTIFF, geometry. BSD-3-Clause, MIT, BSD-3-Clause,
  BSD-3-Clause. The rasterio and shapely wheels bundle GEOS (LGPL-2.1) as an unmodified shared
  library, and rasterio bundles GDAL (MIT) with its codecs. Offline tool only; ask a mentor if
  the rules count pipeline tools as product dependencies.
- The valley is gmina Stronie Slaskie and gmina Ladek-Zdroj (2026-11-28, T-05): the two
  municipalities of the assessed areas, boundaries from OSM. Residents of a GHSL cell start
  from the nearest OSM place node (town, village, hamlet). Place names are shown without
  diacritics, as in the English UI.
- networkx 3.7 (2026-11-28, T-06): road graph and shortest drive time. BSD-3-Clause.
- Speed table, an assumption (2026-11-28, T-06), km/h: motorway 100, trunk 70, primary 60,
  secondary 50, tertiary 40, unclassified 30, residential 25, living_street 10, links 25 to 40.
  Roads are driven in both directions and junctions cost nothing. A first table 10 km/h faster
  per class gave drive times 28 to 34% shorter than the OSRM demo router on 3 calibration places;
  this table gives 13 to 16% shorter on them, and 5 to 16% shorter on 3 held-out places that
  were not used to choose it (data/fixtures/reference_drive_times.json; the test checks the
  held-out ones). Revisit if a local mentor knows the real drive times.
- Access points (2026-11-28, T-06, after review): a place reaches the road network at every
  node within 150 m of its OSM point, and always at the nearest node, with the leg to the node
  driven at 20 km/h; its drive time is the best of these. With one node only, a village whose
  centre node lies on a destroyed road counted as cut off although its other streets were not.
- geopandas 1.2.0, pandas 3.1.1, pyogrio 0.13.0 (2026-11-28, T-04): reading the EMS shapefiles
  and reprojecting them. BSD-3-Clause, BSD-3-Clause, MIT; the pyogrio wheel bundles GDAL (MIT).
- Sections (2026-11-28, T-04): Destroyed segments of one product within 1 m of each other are
  one section; the EMS lines are digitised, so touching ends can be centimetres apart. AOI19
  uses its monitoring grading of 25 September (GeoEye-1), not the first one of 23 September.
- Closing edges (2026-11-28, T-07, after review): a graph edge is closed by a Destroyed section
  when it runs within 30 degrees of the section's direction and either at least half of the
  edge lies within 8 m of the section or at least half of the section lies within 8 m of the
  edge (a short break on a long edge). The 8 m zones have flat ends, so a road that only
  crosses a section or continues past its end stays open. The straight leg from a place to an
  access point is closed when it crosses a closed section. Sections that tie on score are
  ordered by restored residents, then by id (SPEC sets no tie order).
- Section names (2026-11-28, T-04): nearest place, then the most important road type of the
  section (bridge, also from an OSM bridge along it; main road; local road; track) or its
  street name, then distance and direction from the place when it is more than 400 m away.
- Czech border (2026-11-28, after PR #3): the graph keeps the Czech roads of the Lower Silesia
  extract (40.5 km near the border) and no more. data/interim/border.json and its tests show that
  removing them, or linking all 7 border gates by straight roads at 70 km/h, changes no drive
  minute. Revisit if the target moves or a place near the border joins the scenario.
- Lines too short to draw (2026-11-28, after PR #3): a warning whose line collapses to one point
  at the output precision (6 decimals, about 0.1 m) is dropped: two AOI19 lines of 3 mm.
- Section geometry (2026-11-28, proposal for the integrator and web): a section whose run of
  Destroyed segments branches is one MultiLineString (9 of 38); splitting it would change the
  SPEC rule "a section is a run of touching Destroyed segments". Warnings and the unobserved
  road are LineString. The web parser accepts only LineString today; see PROGRESS.data.md.
- Coverage of the result (2026-11-28, after mentoring): uncertainty is stated by cause and
  scope, with no confidence score. data/interim/coverage.geojson measures how much of the
  routes after the flood Copernicus assessed, how much lies in "Not Analysed" parts of the
  areas and how much outside them, and how many residents drive along a Damaged or Possibly
  damaged line. scenario.json is unchanged: whether the map labels more than the Ladek-Zdroj
  to Klodzko road "no observation" is for the integrator (PROGRESS.data.md).

## Event: web

(frontend dependencies and choices go here)

- maplibre-gl 6 (2026-11-28): draws the valley map from the two API documents as GeoJSON
  sources, so there are no online tiles; the style is written in the code with no `glyphs` and
  no `sprite`, and every label is an HTML marker, so the map asks the network for nothing.
  Chosen over hand-drawn SVG because the real basemap is a whole road network (pan, zoom and
  camera moves come for free). BSD-3-Clause.
- Barlow and Barlow Condensed, @fontsource 5.3.0 (2026-11-28): the lettering of the "Detour
  board" design (DESIGN.md), bundled locally, no network. SIL OFL 1.1: fonts under OFL were
  allowed by the human on 2026-11-28 as the one exception to the MIT/Apache/BSD default.
- Civil support planner (2026-11-28): a static copy of the P1 concept preview in `public/planner/`, served as is at `/planner/index.html`; no new dependency, no React port.
- Help tab (2026-11-28, mentor feedback): the planner's balances as a tab of the app, "Help for cut-off villages". `src/help/model.ts` and `channels.ts` port `public/planner/src/model.js` and `guidance.js` 1:1 to TypeScript; a parity test runs both on a grid of states and expects equal results, so no formula is new. The static page stays as "the full concept planner". No new dependency. Needs the SPEC exception extended (Requests in PROGRESS.md).

## Event: api

(backend dependencies and choices go here)

- RECONNECT_DATA_DIR (2026-11-27): the API returns scenario.json and basemap.geojson from this
  directory byte for byte, default backend/fixtures (hand-written sample data). A relative value
  is read from the repository root, so `RECONNECT_DATA_DIR=data/processed` means the same
  directory whether uvicorn starts in backend/ or frontend/. basemap is served as
  `application/geo+json` (RFC 7946).

## Event: whole project

(scope, contract and demo choices go here)

- @types/node, @types/react, @types/react-dom (2026-11-27): type definitions that the Vite
  react-ts generator adds; used by the type check only. MIT.
- E2E servers use their own ports (2026-11-27): Playwright starts the API on 8100 and Vite on
  5273 and never reuses a running server, so a run tests this checkout even while a dev server
  holds 8000 and 5173. Vite reads the proxy target from API_PROXY_TARGET (default
  http://localhost:8000).
- The `/api` proxy does not rewrite the path (2026-11-27): product endpoints carry the `/api`
  prefix in FastAPI. `/health` stays at the root for the gate and for Playwright.
- ruff.toml at the root (2026-11-27): one lint configuration for backend/ and data/, default
  rules plus import order (`I`).
