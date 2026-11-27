# ReConnect

After a flood, which access road should a county crisis centre check first? ReConnect combines
Copernicus flood observations, the road network and a population grid to show who lost access
to an aid point and which road restores it for the most people.

Project brief: docs/PROJECT.md. Data sources: docs/DATA.md. Scope: SPEC.md.

## Run

Once per machine:

```bash
(cd frontend && npm ci && npx playwright install chromium)
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt -r data/requirements.txt
```

Two terminals:

```bash
cd backend && .venv/bin/uvicorn app.main:app --reload --port 8000
```

```bash
cd frontend && npm run dev
```

Checks: `bash scripts/gate.sh all` and `cd frontend && npm run test:e2e`.

## What is real and what is mocked

## Data sources and licences

See data/MANIFEST.md and DECISIONS.md.

## Limitations
