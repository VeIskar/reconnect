# T-13-3 Map wording and plan markers; static planner texts

Plan: `tasks/T-13-plan.md`. Design: `tasks/T-13-help-tab-design.md`.

- Owner / area / branch: agent C / web / `web-p0`
- Goal (one sentence a teammate can check) and the SPEC "Must" it serves (M1..M5, or "none"): `estimated residents` and `modelled` on the map, no rank badge in a plan or on zero-effect sections, three wrong static-planner texts fixed; Must: M2.
- In scope (files or directories): map/mapData.ts(+test), ValleyMap.tsx, valleyMap.css; public/planner/src/app.js, public/planner/data/snapshot.js (texts only)
- Out of scope: screen/*, any number of the planner
- Contract touched (SPEC.md section, or "none"): none
- Done when (command and the output that proves it): `npx vitest run src/map/mapData.test.ts src/data/plannerSnapshot.test.ts` → PASS; lead: test:e2e (planner.spec)
- Evidence to save (screenshot, number, file under `evidence/`): map screenshots plan 3 and damage
- Review: gate only
- Depends on (task numbers, or "none"): none
- Handoff (fill when you stop: state, next step, blocker):
