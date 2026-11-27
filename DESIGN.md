# DESIGN (read before any UI work)

Tokens live in frontend/src/index.css (`@theme`). Reference profiles: docs/design-profiles/.

## Direction (chosen before the first screen; changing it later costs a rebuild)

- Name: (one or two words)
- Feeling the jury should have in the first 10 seconds: (one sentence)
- Reference: (2-3 links or screenshots in docs/inspiration/, what to take from each)
- Palette: (background, surface, text, one action colour, one accent for the wow moment)
- Type: (one family for UI, optionally one display face; licence)
- Motion: (where it moves and why; everything respects `prefers-reduced-motion`)

## Wow moment

(the one screen or transition the demo is built around: what the jury sees, how long it
takes, what makes it feel real)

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
