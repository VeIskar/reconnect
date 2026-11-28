# T-13-1 P0 wording, section numbers, plan headlines, source line

Plan: `tasks/T-13-plan.md`. Design: `tasks/T-13-help-tab-design.md`.

- Owner / area / branch: agent A / web / `web-p0` in `../hackaton.worktrees/web-p0`
- Goal (one sentence a teammate can check) and the SPEC "Must" it serves (M1..M5, or "none"): Annex A wording, no rank numbers on zero-effect rows and plan lists, plan headlines of ANALIZA 4.2, source line under the summary; Must: M1, M2.
- In scope (files or directories): screen/AnswerBar.tsx, SummaryNumbers.tsx, PlanPanel.tsx, SectionList.tsx, index.css (their rules), DemoScreen.test.tsx
- Out of scope: pitchSteps, map, view/*
- Contract touched (SPEC.md section, or "none"): none
- Done when (command and the output that proves it): `npx vitest run src/screen/DemoScreen.test.tsx` → PASS; lead: gate all + test:e2e + test:real
- Evidence to save (screenshot, number, file under `evidence/`): screenshot of plan 3 band
- Review: gate only
- Depends on (task numbers, or "none"): none
- Handoff (fill when you stop: state, next step, blocker):
