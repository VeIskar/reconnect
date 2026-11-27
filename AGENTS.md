# AGENTS.md (keep under 80 lines; every rule traces to a real failure)

## Mission
Read SPEC.md first. Build ONLY what SPEC.md lists under "Must".
Ship one working vertical slice before adding features. The demo flow is the product.

## Layout (fixed names; the gate depends on them)
- frontend/  Vite + React + TS. Unit tests in frontend/src, e2e in frontend/tests/e2e.
- backend/   FastAPI in backend/app/main.py (GET /health returns 200).
             Tests in backend/tests. Virtualenv in backend/.venv.
- data/      offline data pipeline (data/pipeline, data/tests, data/fixtures). data/raw is
             git-ignored. Every file the product relies on has a row in data/MANIFEST.md.
- materials/ organiser files. Git-ignored. Never commit, never copy elsewhere.
- tasks/     one short contract per task (tasks/TEMPLATE.md). evidence/ pitch material.

## Commands (the only blessed ones)
- setup: (cd frontend && npm ci && npx playwright install chromium) &&
         python3 -m venv backend/.venv && backend/.venv/bin/pip install
         -r backend/requirements.txt -r data/requirements.txt
- up:    README.md "Uruchomienie" (two terminals; Docker is optional)
- gate:  bash scripts/gate.sh                 (your area from .bk-area; without it, all)
         bash scripts/gate.sh all             (lint + tsc + vitest, ruff + pytest twice)
         bash scripts/gate.sh web|api|data [args]  (one part; args go to vitest or pytest)
- e2e:   cd frontend && npm run test:e2e      (Playwright + axe; writes frontend/shots/)

## Definition of done (evidence, not claims)
Paste the last lines of gate.sh and test:e2e output in your final message.
Before a merge to main: 0 skipped tests, and the gate passes on a fresh install.

## Hard rules
- Never run git commit. After a green gate, stop and print "step N: ...". Humans commit.
- Never edit frontend/tests/e2e/*.spec.ts to make a test pass. Ask the human.
  You may only ADD paths to frontend/tests/e2e/screens.ts, never remove one.
- Never disable lint rules, axe rules or TypeScript checks.
- A new dependency goes in the same change as the code that imports it, with one line in
  DECISIONS.md (why, licence). Allowed licences: see DECISIONS.md "Licence policy".
- UI language and tone: DESIGN.md "Text". Demo data lives in one generator file; identifiers
  with a checksum (national IDs, IBAN, IMO, MMSI) must pass it. No real personal data.
- Secrets only in .env files outside your context: never read them, never print them.
  A call that costs money (paid API, LLM credits) needs the human's yes first.
- The LLM is called only from backend/app/llm.py (LLM_BASE_URL, LLM_MODEL, LLM_API_KEY).
  Tests and e2e never call it: they read fixtures. The timeout chain (proxy, API, model,
  retries) is written once in DECISIONS.md and fits the demo time budget.
- Organiser rule changed? Record it in QUESTIONS.md with the date, grep the old wording and
  fix every place it appears (env.example, prompts, README, UI text).

## Team (several people, one repository)
- A file .bk-area (never committed) holding `web`, `api` or `data` names your area. With it:
  edit only frontend/, backend/ or data/, the gate checks only that part, and your progress
  file is PROGRESS.<area>.md. Without it you are the lead: integration, e2e, pitch.
- One task = one file in tasks/ = one branch = one worktree. Fill the contract before coding.
- Need a change outside your area? Do not make it. Add one line under "Requests" in your
  progress file: "who -> who (file): what, why". Tell the human.
- SPEC.md "API contract" and "Field contract" change only when the humans agree.
  Contracts and data models land on main before parallel work starts.
- Shared files (DECISIONS.md, QUESTIONS.md): append only at the end of your own section.
- Worktrees only at ../<repo>-<task>, never in /tmp. The main checkout stays on main.
- Integration: only the lead merges, at agreed hours. After a merge the lead runs gate all and
  e2e on main and tags it demo-ok-N. Main red? Go back to the last demo-ok tag, then fix.
- Review by a second agent (a different one than the author) is required for the core
  algorithm and for contract changes. Everything else: the gate is enough.

## Workflow
1. Plan in plan mode. Write the plan into your progress file (max 10 lines).
2. Implement one step, run gate, stop, print the commit message.
3. Append one line to your progress file: done / next / blocker.

## Where to look
SPEC.md (scope, contracts) · DESIGN.md (look; read before UI work) · DECISIONS.md (choices,
licences, timeouts) · QUESTIONS.md (organiser answers) · PROGRESS*.md (state, requests) ·
PITCH.md (demo story) · ARCHITECTURE.md (diagram for the jury)

## Learned rules
(date + what went wrong; delete if not violated in 2 sessions)
