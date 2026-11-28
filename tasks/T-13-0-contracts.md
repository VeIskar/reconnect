# T-13-0 Contracts on help-tab, worktrees and servers

Plan: `tasks/T-13-plan.md`. Design: `tasks/T-13-help-tab-design.md`.

- Owner / area / branch: Artur's lead session / lead / `help-tab` in `../hackaton.worktrees/help-tab`
- Goal (one sentence a teammate can check) and the SPEC "Must" it serves (M1..M5, or "none"): Shared types, `initialTab`, 4th tab with placeholders, `ValleyMap.help` prop, `/?tab=help` in screens.ts; Must: none (SPEC planner exception).
- In scope (files or directories): frontend/src/help/{types,limits}.ts, placeholders HelpTab/HelpBand, help.css; screen/tabs.ts(+test); DemoScreen.tsx, Masthead.tsx, ValleyMap.tsx (prop only); tests/e2e/screens.ts (add only)
- Out of scope: Any arithmetic, UI of the tab, map rendering
- Contract touched (SPEC.md section, or "none"): none (SPEC change requested in T-13-7)
- Done when (command and the output that proves it): `bash scripts/gate.sh web` → GATE PASS; `npm run test:e2e` → all passed
- Evidence to save (screenshot, number, file under `evidence/`): none
- Review: gate only
- Depends on (task numbers, or "none"): none
- Handoff (fill when you stop: state, next step, blocker):
