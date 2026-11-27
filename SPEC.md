# SPEC (one page)

## Task and criteria

CASSINI Challenge #2: Space-enabled crisis response and civil resilience. Criteria: relevance
33% (challenge fit, use of Copernicus, Galileo and/or EGNOS), innovativeness 33% (with a
viable business case), quality of the team 33%. Brief: docs/PROJECT.md. Data: docs/DATA.md.

## User, customer and problem

- User: (one person in one role, the one who clicks in the demo)
- Customer: (who decides and pays, if not the user)
- Problem: (one sentence of pain, and what it costs today)
- Evidence the problem exists: (a source, a number, a quote from a mentor; or "assumed")

## Demo flow

(numbered clicks from the first screen to the result)

## Must (at most 5, each visible in the demo)

| #   | The user can ... | Answers which part of the problem | Accepted when (observable, with a number where possible) | Owner |
| --- | ---------------- | --------------------------------- | -------------------------------------------------------- | ----- |
| M1  |                  |                                   |                                                          |       |

An item that answers no part of the problem moves to "Later".

## Later (only if every Must is green)

## Out (said out loud, so nobody builds it)

## Quality targets (3 to 5, each with a number and the way it is checked)

(for example: "the ranking appears within 2 s of the click, checked by the acceptance test";
"the demo runs with the network off, checked in the rehearsal")

## API contract

(every endpoint the demo flow needs: method, path, one example request, one example response.
Frontend builds against these examples while backend implements them.)

## Field contract

(only if the task has structured data: one JSON example shared by frontend and backend)

## Data contract

(only if a data pipeline feeds the product: every file in data/processed with its format, CRS,
fields with units, and one example record. The data area writes these files, the backend only
reads them.)

## Real and mocked

(what really works, what is a fixture)

## Acceptance test

frontend/tests/e2e/acceptance.spec.ts walks the demo flow and checks the "Accepted when" of
every Must item it can reach. It is locked after review.
