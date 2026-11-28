# T-13-2 Present from 10 steps to 6 plus end card

Plan: `tasks/T-13-plan.md`. Design: `tasks/T-13-help-tab-design.md`.

- Owner / area / branch: agent B / web / `web-p0`
- Goal (one sentence a teammate can check) and the SPEC "Must" it serves (M1..M5, or "none"): Six captions of ANALIZA 4.1 built from the file, evidence on the longest section of the smallest restoring plan; Must: none (pitch).
- In scope (files or directories): screen/pitchSteps.ts, PitchMode.tsx (only if needed), pitchSteps.test.ts, PitchMode.test.tsx
- Out of scope: AnswerBar, map, format.ts
- Contract touched (SPEC.md section, or "none"): none
- Done when (command and the output that proves it): `npx vitest run src/screen/pitchSteps.test.ts src/screen/PitchMode.test.tsx` → PASS
- Evidence to save (screenshot, number, file under `evidence/`): Present screenshots 1–7
- Review: gate only
- Depends on (task numbers, or "none"): none
- Handoff (fill when you stop: state, next step, blocker):
