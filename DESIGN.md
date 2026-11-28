# DESIGN (read before any UI work)

Tokens live in frontend/src/index.css (`@theme`). Reference profiles: docs/design-profiles/.

## Direction (chosen before the first screen; changing it later costs a rebuild)

- Name: Quiet command.
- Feeling the jury should have in the first 10 seconds: this is a working tool of a crisis
  centre, one dark calm map, and the damage is the only thing on it that shouts.
- Reference: no files in docs/inspiration/. Taken from control-room and "whole picture on one
  map" interfaces: the map as the stage, few solid panels, one accent. Left out on purpose:
  copied code, made-up sensor read-outs, coordinate tickers, scan lines, military ornament.
  Every mark on the screen is a field of the scenario file or a label for one.
- Palette: page `#070c14`, map ground `#0a111c`, surface `#0f1724`, text `#f2f6fb`; action
  and focus `#7cc0ff`; the accent of the wow moment is the damage itself, closed `#ff5d55`,
  warning `#ffb224`, no observation `#a5a9f2`; the picked section and what rebuilding it
  gives use one more, `#2ee6c5`; sample data is marked `#ffcf5c`.
- Type: the system UI family (Segoe UI on the demo laptop), no font file, so nothing to
  licence and nothing to fetch. Numbers are set with tabular figures.
- Motion: the damage fades in over about 0.3 s, the unobserved road first and the closed
  sections last; the camera eases to the picked section in about 1 s; the evidence card
  enters in 0.2 s. Nothing loops. With `prefers-reduced-motion` the map jumps and the fades
  are instant.

## Wow moment

The second click. The valley is grey and calm; "Copernicus damage layer" is switched on and,
without the camera moving, numbered red closures, amber warnings and one long dashed road
marked "no observation" appear on the same roads, while three numbers and the ranked list
fill the panel beside the map. Under half a second. It feels real because the frame does not
change: the only difference between before and after is what the satellite saw.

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

- Dark, for a projector. A projector lifts black to grey and flattens small differences, so
  the screen relies on large ones: every text pair measures 6:1 or more (most above 9:1), the
  faintest road is 5:1 against the ground, and no line is thinner than 2 px. The damage
  colours measure 6:1 to 10:1 on the ground. All colours are tokens in `index.css`
  (`mapStyle.ts` holds the copy the canvas needs), so a light variant is a change of values.
- Colour never carries the meaning alone, and one shape means one thing. A closed section is
  a numbered badge, a warning is a triangle (filled for Damaged, an outline for Possibly
  damaged), a dot is always a place (white, amber for a longer drive, a red disc with a bar
  for no road access), an unobserved road is a dashed line with its label; the switch shows
  its state by position and by the words On and Off. Every legend sample is drawn like the
  mark it explains.
- Labels are HTML, lines are WebGL. Names and numbers stay sharp at any projector
  resolution, need no glyph files (nothing to fetch), and can be read by a screen reader.
- The first frame is complete or absent. The screen stays hidden until the map has drawn
  (4 s at most, then it shows itself anyway), so neither the jury nor a screenshot sees a
  half-built map.
- The map may fail alone. Without WebGL the map area says so and the numbers, the list and
  the evidence keep working.
- Sample data says so. A scenario whose title ends in "(sample data)" gets the mark in the
  heading and a note in the evidence card; the screen credits OpenStreetMap and GHSL only as
  the sources of the real files, never as the origin of the hand-written fixture.
- The screen grows with the window. Everything is sized in rem and the root size goes from
  16 px at 1280 px wide to 20 px at 1920 px, in whole pixels (a canvas on a fraction of a
  pixel is resampled and soft). The map multiplies its line widths, signs and camera margins
  by the same factor. Reason: on full HD the first version kept its sizes and only gained
  empty space.
- A badge stands beside its road, on a short lead to the left. Place names run to the right
  of their dots, so the two do not meet, and the destroyed stretch itself stays visible.
- The unobserved road keeps the width of a main road and only becomes dashed. It is assumed
  open, so it must not be the loudest mark of the layer.
- Sample data is marked where it stands: in the heading, on the map, on the summary, on the
  list, on the rebuild strip, and in the evidence card on the part about the section. The
  card lists what Copernicus published and what the file says about the section apart,
  because in a fixture only the first is real.
- The list states its rule ("Ranked by minutes saved; restored road access counts as
  60 min."), since a row with fewer residents can stand above one with more.
- Two strips lie over the map: what rebuilding gives across the top, the legend across the
  bottom. The evidence sheet has the width of the side panel, so it covers the list and
  leaves the map and the strip in view.
- The dotted ties from the picked section to its places say which places it serves. They are
  not routes: the file holds no route and no drive time after a rebuild for a single place,
  and the legend says so.
- Checked by two unprimed reviews of the screenshots (2026-11-28); what they found and what
  was done about it is in PROGRESS.web.md.
