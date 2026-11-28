# T-13-4 The planner's arithmetic in TypeScript, use cases, area facts

Plan: `tasks/T-13-plan.md`. Design: `tasks/T-13-help-tab-design.md`.

- Owner / area / branch: agent D / web / `help-tab`
- Goal (one sentence a teammate can check) and the SPEC "Must" it serves (M1..M5, or "none"): `compute`, `delta`, `rankChannels` equal to the originals (parity test), 3 use cases, OSM facts only on real data, needs per place; Must: none.
- In scope (files or directories): frontend/src/help/{model,channels,useCases,areaFacts,view}.ts, originals.d.ts, their tests
- Out of scope: UI, map, public/planner
- Contract touched (SPEC.md section, or "none"): none
- Done when (command and the output that proves it): `npx vitest run src/help` → PASS (WOT: 410, gap 22, 43,050 L; valley-wide: 219 / 193,055 L / 360)
- Evidence to save (screenshot, number, file under `evidence/`): test output
- Review: second agent (core arithmetic)
- Depends on (task numbers, or "none"): T-13-0
- Handoff (fill when you stop: state, next step, blocker):
