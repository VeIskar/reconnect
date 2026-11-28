# T-13-7 Wire the tab, verify, review, rebase, Present help steps

Plan: `tasks/T-13-plan.md`. Design: `tasks/T-13-help-tab-design.md`.

- Owner / area / branch: Artur's lead session / lead / `help-tab`
- Goal (one sentence a teammate can check) and the SPEC "Must" it serves (M1..M5, or "none"): Tab shows real numbers, two Present steps after evidence (WOT; no power), all checks green; Must: none.
- In scope (files or directories): DemoScreen.tsx, pitchSteps.ts(+tests), PitchMode.tsx, DECISIONS.md (one line), PROGRESS.md (Requests line)
- Out of scope: everything else
- Contract touched (SPEC.md section, or "none"): SPEC.md "One exception": extend to the Help tab — Mikołaj decides
- Done when (command and the output that proves it): gate all → GATE PASS; test:e2e, test:real, shots:real → all passed
- Evidence to save (screenshot, number, file under `evidence/`): evidence/ screenshots of the tab and Present
- Review: second agent on T-13-4
- Depends on (task numbers, or "none"): T-13-1..6; rebase after web-p0 merged
- Handoff (fill when you stop: state, next step, blocker):
