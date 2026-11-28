# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- First audience (confirmed 2026-11-28): the jury of the CASSINI Hackathon, Challenge #2
  (space-enabled crisis response), watching a 3-minute pitch on a projector. The screen must be
  understood and remembered within about 10 seconds.
- The user the product is for: the duty officer of the county crisis management centre (PCZK)
  in Klodzko, 23 to 26 September 2024, with a few repair crews, deciding which destroyed road
  section to rebuild first.
- The customer: the voivode, through the voivodeship's Security and Crisis Management
  Department (one licence per voivodeship; the county is the recipient, not the payer).

## Product Purpose

ReConnect ranks flood-destroyed road sections by how much rebuilding each one shortens drives
to the hospital, for how many estimated residents, and shows the Copernicus evidence behind
each section. It answers: what did the flood change, which road first, what would rebuilding
it give. Success in the pitch: two people outside the team name the top section and its
residents within 30 s of first seeing the screen.

## Positioning

Today the repair order follows phone reports and inspection drives. ReConnect counts the
residents and minutes behind every destroyed section, from Copernicus EMS damage grading,
OpenStreetMap roads and the GHSL population grid, and ties each result to its source.

## Operating Context

Scenario: the September 2024 flood in the Stronie Slaskie and Ladek-Zdroj valley, Copernicus
EMS activation EMSR756. Demo flow, three clicks: switch on the Copernicus damage layer; pick
the first section in the ranked list; open its evidence. Shown full screen on a projector at
1920 x 1080 or 1440 x 900 from a Windows laptop; e2e runs at 1280 x 720.

## Capabilities and Constraints

- Every number is computed before the demo and read from a file (SPEC.md "Field contract");
  nothing is computed live, and the browser computes no score or route.
- The file holds no route geometry and no per-place drive time after a rebuild.
- No network requests in the demo flow; the map is drawn from local files, no online tiles.
- Locked acceptance test (frontend/tests/e2e/acceptance.spec.ts): its labels, roles and test
  ids are fixed. WCAG AA: 44 px targets, visible focus ring, one h1, contrast 4.5:1.
- Fonts under SIL OFL may be bundled locally (confirmed 2026-11-28); other dependencies
  MIT, Apache-2.0 or BSD.

## Brand Commitments

- Name: ReConnect. Nothing else of the earlier look is binding (confirmed 2026-11-28).
- UI language English, short sentences, no jargon. No logos or look-alikes of real
  organisations, agencies or official services.

## Evidence on Hand

- Real: Copernicus EMS grading products for AOI18 and AOI19 of EMSR756 (named in the
  scenario's `sources`), the OpenStreetMap road network and the GHSL population grid, combined
  by data/pipeline.
- The current demo runs on a hand-written fixture marked "(sample data)". It must say so
  wherever it is shown; it must never pass for Copernicus observations.
- No testimonials, customers or benchmarks exist; none may be invented.

## Product Principles

- Every mark on the screen is a field of the scenario file or a label for one.
- A simulated outcome never looks observed; a sample never looks real.
- The answer to "which road first" is the loudest thing on the screen after the damage.
- Traceable: each section leads to the evidence it rests on.

## Accessibility & Inclusion

WCAG AA (DESIGN.md "Non-negotiable"); colour never carries meaning alone; reduced motion
respected; legible on a projector that lifts black to grey.
