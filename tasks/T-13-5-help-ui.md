# T-13-5 The tab's band and panel

Plan: `tasks/T-13-plan.md`. Design: `tasks/T-13-help-tab-design.md`.

- Owner / area / branch: agent E / web / `help-tab`
- Goal (one sentence a teammate can check) and the SPEC "Must" it serves (M1..M5, or "none"): Banner, three cards with one number each, channels, closed drawer of sliders, use-case buttons, area facts, link to the full concept planner; Must: none.
- In scope (files or directories): frontend/src/help/{HelpTab,HelpBand,AssumptionsDrawer,BalanceCard,ChannelList}.tsx, help.css, HelpTab.test.tsx
- Out of scope: arithmetic (uses HelpView objects), map, DemoScreen
- Contract touched (SPEC.md section, or "none"): none
- Done when (command and the output that proves it): `npx vitest run src/help/HelpTab.test.tsx` → PASS; lead: axe on /?tab=help
- Evidence to save (screenshot, number, file under `evidence/`): screenshot /?tab=help 1280×720
- Review: gate only
- Depends on (task numbers, or "none"): T-13-0
- Handoff (fill when you stop: state, next step, blocker):
