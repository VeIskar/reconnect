---
name: ReConnect
description: The detour board that says which flood closure lifts first.
colors: { sign: "#ffc800", sign-deep: "#f0b900", ink: "#111111", ink-soft: "#3d3100", plate: "#ffffff",
  plate-soft: "#3f4349", plate-mute: "#5b6068", plate-rule: "#d9dce1", asphalt: "#2b2f36", asphalt-deep: "#1f2228",
  on-asphalt-soft: "#d9dce1", closed: "#d52b1e", longer: "#ff8a00", provisional: "#ffc800",
  map-road-major: "#dfe1e5", map-road-mid: "#a3a8b0", map-road-minor: "#8b919a", unobserved: "#c9cdd3" }
typography:
  display: { fontFamily: "Barlow Condensed, Barlow, Segoe UI, sans-serif", fontSize: "3.25rem", fontWeight: 800, lineHeight: 0.95, letterSpacing: "-0.01em", fontFeature: "tnum" }
  headline: { fontFamily: "Barlow Condensed, Barlow, Segoe UI, sans-serif", fontSize: "2rem", fontWeight: 800, lineHeight: 1 }
  title: { fontFamily: "Barlow Condensed, Barlow, Segoe UI, sans-serif", fontSize: "1.75rem", fontWeight: 700, lineHeight: 1.1 }
  label: { fontFamily: "Barlow Condensed, Barlow, Segoe UI, sans-serif", fontSize: "1rem", fontWeight: 700, lineHeight: 1.2, letterSpacing: "0.06em" }
  body: { fontFamily: "Barlow, Segoe UI, sans-serif", fontSize: "0.9375rem", fontWeight: 400, lineHeight: 1.5 }
  small: { fontFamily: "Barlow, Segoe UI, sans-serif", fontSize: "0.8125rem", fontWeight: 500, lineHeight: 1.35 }
rounded: { tag: "0.1875rem", plate: "0.25rem", sheet: "0.375rem", track: "999px" }
spacing: { xs: "0.25rem", sm: "0.5rem", md: "0.75rem", lg: "1rem", xl: "1.25rem" }
components:
  button-primary: { backgroundColor: "{colors.ink}", textColor: "{colors.sign}", rounded: "{rounded.plate}", padding: "0 1.125rem", height: "2.75rem" }
  button-primary-hover: { backgroundColor: "#2a2a2a" }
  button-quiet: { backgroundColor: "{colors.plate}", textColor: "{colors.ink}", rounded: "{rounded.plate}", padding: "0 1rem", height: "2.75rem" }
  layer-switch: { backgroundColor: "{colors.sign}", textColor: "{colors.ink}", rounded: "{rounded.plate}", padding: "0.5rem 0.75rem", height: "3.25rem" }
  board-row: { backgroundColor: "{colors.sign}", textColor: "{colors.ink}", padding: "0.625rem 0.5rem", height: "2.75rem" }
  board-row-first: { backgroundColor: "{colors.ink}", textColor: "{colors.sign}", padding: "0.875rem 0.625rem" }
  answer-band: { backgroundColor: "{colors.ink}", textColor: "{colors.plate}", padding: "0.875rem 1.25rem", height: "5rem" }
  evidence-sheet: { backgroundColor: "{colors.plate}", textColor: "{colors.ink}", padding: "1rem 1.125rem", width: "24rem" }
---

# DESIGN (read before any UI work)

Tokens live in frontend/src/index.css (`@theme`); the canvas keeps a copy in
frontend/src/map/mapStyle.ts, the map marks one in valleyMap.css. Change all three together.

## Overview

**Creative North Star: "The Detour Board"**

Every destroyed road is a roadworks closure; the panel is the detour board that says which
closure lifts first. Yellow shell, black ink, a plain asphalt map where every mark is a road
sign and a field of the scenario file. Refused: the dark GIS dashboard, neon, KPI cards.

One screen, one answer (2026-11-28, after 5-second tests with fresh viewers): a black answer
band across the top of the map asks the question, then gives the answer ("Rebuild <first
section> first"), then says what the simulated rebuild gives. The map shows only the story;
everything else is one click deeper. Wow moment: closure signs land with the layer; "Simulate
the rebuild" repaints the closure as a yellow provisional road and a "+N residents" callout appears; an
After the flood / Rebuilt toggle compares.

**Key Characteristics:**
- Yellow shell, asphalt stage (about 72 % of the width), white plates, black 2 to 3 px borders.

## Colors

- **Signal yellow** (sign, sign-deep on hover): the masthead and board ground.
- **Sign black** (ink): text and borders; ground of row 1, the picked row, the primary button.
- **Board brown** (ink-soft): secondary text on yellow, from the hue, never a grey.
- **Plate white** (plate-*): recovery plate and sheet. **Asphalt** (asphalt-*): the map.
- **Closure red** (closed): closure ring and line, no-access disc, "Rebuild first" tag.
  **Detour orange** (longer): a place with a longer drive.
- **Provisional yellow**: the rebuilt lane, rings of places behind the pick, the "Simulated"
  pill. Warnings share the yellow, as triangles and short stretches.

**The Yellow Shell Rule.** Yellow is the ground, not an accent. On the board the only black
block is the line that answers "which road first", and the row you picked.

## Typography

**Display Font:** Barlow Condensed. **Body Font:** Barlow. Bundled from @fontsource, SIL OFL
1.1 (DECISIONS.md), fallback Segoe UI; nothing is fetched.

- **Display** (800, 3.25rem): the hero number. **Headline** (800, 2rem): row 1's name.
  **Title** (700, 1.75rem): the h1; plate and sheet titles 1.625rem/800.
- **Label** (700, 1rem, 0.06em, capitals): block headings (the h2/h3 itself), tags, legend.
- **Body** (400 to 600, 0.9375rem, 1.5): sentences; the plate's sentence 1.1875rem/600.
- **Small** (500, 0.8125rem): figure labels, captions; nothing below 0.75rem.

**The Sign Lettering Rule.** What a road sign would letter (numbers, names, headings, buttons,
tags) is condensed; what you read as a sentence is Barlow. Numbers are tabular.

## Layout

Under a 4.25rem masthead: the map stage, then the 24rem board (blocks 1.25rem apart); plates
float 1rem from the map's edges. Scope: desktop and projector; a phone layout is not built.

## Elevation & Depth

Flat: depth is a black border or a hard zero-blur ring (1.5 to 6.5 px). **The No-Glow Rule.**
No blur, glow, soft gradient or scrim; hard-edged stripes draw signs and the sample mark.

## Shapes

Square plates (radii 0.1875 to 0.375rem); circles only for signs, place dots and the switch.

## Components

- **Buttons:** primary black/yellow, quiet white with black border; 2.75rem, condensed 700.
- **Board rows:** closure disc, name and gain, chevron, 2 px black rules. Row 1 inverts with a
  4rem disc; the picked row holds a yellow frame in a black one.
- **Answer band** (AnswerBar.tsx): black, across the top of the map, marked
  `data-map-cover="top"` so the camera keeps clear of it. Three states: the question with the
  layer switch; the answer with "Simulate the rebuild"; the simulated gain in one sentence with
  After the flood / Rebuilt and "Show evidence". Numbers count from 0 (700 ms) while the lane
  draws (900 ms). Reduced motion: 200 ms fades, nothing counts or draws.
- **Map key** (Legend.tsx): one "Map key and sources" control at the bottom left; the legend,
  the data sources and the ranking rule open above it. The map labels its own story.

## Do's and Don'ts

### Do:
- **Do** draw every legend sample like the mark it explains.

### Don't:
- **Don't** add drop shadows, glow, soft gradients or a dark dashboard look.
- **Don't** put a label above a heading; a block heading is the h2 itself.
- **Don't** give a colour a second meaning without its own shape.

## Order of work

1. Grey screens with a working flow first. State and tests before colour.
2. Then layout, typography and spacing. Then colour. Then the wow moment.
3. Polish only what exists. No redesign in the last three hours.

## Non-negotiable (checked by e2e)

- Every interactive element: at least 44 by 44 px, a visible focus ring (never remove the
  `:focus-visible` rule), an accessible name. A shadow alone is not a focus ring.
- Every screen has one visible `<h1>` that names it.
- Text contrast at least 4.5:1, measured; large text 3:1.
- Forms: visible `<label>` for every field, errors say how to fix, focus moves to the error.
- Never lose what the user typed.

## Text

- Language: English, for the UI and every submission text. Short sentences, no jargon.
- Buttons say what happens. Real names of things, no filler text.

## Limits

- No logos or look-alikes of real organisations, agencies or official services.

## Reasons (web track, 2026-11-28)

- For a projector, which flattens small differences: every text pair measures 5:1 or more
  (black on yellow 12:1, white on closure red 5:1, muted map names 5.7:1), every road line
  3:1 or more on asphalt, and no line is thinner than 2 px.
- Colour never carries the meaning alone; one shape means one thing. Closed: white disc, red
  ring, rank. Warning: triangle, red rim (yellow Damaged, white Possibly). A dot is a place
  (white; orange, longer drive; red disc with white bar, no access). Rebuilt: the end-of-
  restrictions disc, tagged "Simulated". Unobserved: a dashed line with its label. The switch:
  thumb position and the words On and Off.
- Labels are HTML, lines are WebGL: sharp at any resolution, no glyph files, screen-readable.
- The first frame is complete or absent (hidden until the map draws, 4 s at most). The map
  may fail alone: without WebGL it says so, the rest works.
- Sample data is marked once, explicitly: the "Sample data" badge in the h1 and one line in the
  masthead ("Written by hand to test this screen, not from a satellite or a survey."). Testers
  stopped trusting a screen that said "sample" seven times. The evidence sheet says the section
  is hand-written and keeps Copernicus apart from the file.
- The screen grows with the window: all in rem, root 16 px at 1280 px to 22 px at 1920 px, in
  whole pixels. The map scales line widths, signs and camera margins by the same factor.
- A closure sign stands left of its road on a short lead; place names run right of their dots.
- The unobserved road is a local road's width, only dashed: assumed open, never the loudest.
- The map key states the ranking rule (residents × minutes saved, +60 min per resident whose
  access is restored): a row with fewer residents can stand above one with more.
- Over the map lie only the answer band (top) and the map key (bottom left). Only the story
  section is saturated; other sections, warnings and untouched places are muted. The evidence
  sheet starts under the masthead, as wide as the board: it covers the board only.
- Places behind the picked section wear a yellow ring; no line runs to them, because the
  file holds no route and no drive time after a rebuild for a single place.
