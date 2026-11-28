# T-13-6 The map in help mode

Plan: `tasks/T-13-plan.md`. Design: `tasks/T-13-help-tab-design.md`.

- Owner / area / branch: agent F / web / `help-tab`
- Goal (one sentence a teammate can check) and the SPEC "Must" it serves (M1..M5, or "none"): Places in scope ringed and labelled with residents and water per day (calculated), others muted, camera on them; Must: none.
- In scope (files or directories): frontend/src/map/helpLayer.ts(+test), ValleyMap.tsx (help-mode block), valleyMap.css ([data-help='on'])
- Out of scope: screen/*, help/*
- Contract touched (SPEC.md section, or "none"): none
- Done when (command and the output that proves it): `npx vitest run src/map/helpLayer.test.ts` → PASS
- Evidence to save (screenshot, number, file under `evidence/`): map screenshots 1280 and 1920
- Review: gate only
- Depends on (task numbers, or "none"): T-13-0
- Handoff (fill when you stop: state, next step, blocker):
