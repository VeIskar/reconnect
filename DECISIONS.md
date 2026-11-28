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

## Event: web

(frontend dependencies and choices go here)

- maplibre-gl 6 (2026-11-28): draws the valley map from the two API documents as GeoJSON
  sources, so there are no online tiles; the style is written in the code with no `glyphs` and
  no `sprite`, and every label is an HTML marker, so the map asks the network for nothing.
  Chosen over hand-drawn SVG because the real basemap is a whole road network (pan, zoom and
  camera moves come for free). BSD-3-Clause.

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
