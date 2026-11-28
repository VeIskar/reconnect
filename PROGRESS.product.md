# PROGRESS (track: product, research and submission; documents only)

Branch `product-track`, worktree `../reconnect-product-track`, base `c7e1f17` (main and
origin/main on 28 Nov, 02:20). This track covers the scope of tasks/T-12 and adds the rules
audit, the business case, the submission draft and the contingency plan. It writes no code and
does not touch SPEC.md, the contracts, tasks/, frontend/, backend/ or data/.

## State

28 Nov, night: the review pack is written and waits for the human. Start at
docs/product/README.md. Nothing is committed. Nothing was published on TAIKAI.

## Plan

1. Take stock: repository state, the two uncommitted documents, the night research.
2. docs/RESEARCH.md: every finding with its status; computed, checked and assumed kept apart.
3. docs/product/COMPLIANCE.md: rules audit from TAIKAI and the linked Rules of Contest.
4. QUESTIONS.md: morning questions for the organiser and the mentors, in priority order.
5. PITCH.md: spoken pitch, slide plan, first 30 seconds, slots for pipeline numbers.
6. docs/product/BUSINESS-CASE.md, TAIKAI-SUBMISSION.md, CONTINGENCY.md.
7. Two independent reviews (rules audit, jury simulation); fix what they find.
8. Context summary for the team, kept outside the repository.

## Files of this track

docs/RESEARCH.md, docs/PROJECT.md, docs/product/*, QUESTIONS.md, PITCH.md, PROGRESS.product.md.

## Requests

(one line per change needed from another area: who asks, what, why)

- product -> lead (SPEC.md "User, customer and problem"): "phone reports and a plain map" as
  today's process is an assumption; the notes point to damage commission protocols instead
  (docs/RESEARCH.md section 4). Change only after a mentor answers Q12. Humans agree first.
- product -> lead (DESIGN.md "Wow moment"): empty; PITCH.md "Opening" proposes the moment and
  two alternatives. The human picks one, then the web area writes it into DESIGN.md.
- product -> data (data/MANIFEST.md "Derived layers and numbers"): the pitch needs the rows
  listed in PITCH.md "Slots", each with its "May be said" sentence, as soon as
  scenario.json exists. One more count, no new field: how many sections have a non-zero
  `if_rebuilt` (slot N10).
- product -> data: one check on the real scenario.json, no new field: is the section with the
  largest `length_m` also `rank` 1? PITCH.md beat B6 uses the answer either way.
- product -> data: does the road graph contain the roads across the Czech border? On the
  evening of 15 September the only way into Ladek-Zdroj led through the Czech Republic
  (PITCH.md, fact F2). If the extract stops at the border, say so in data/MANIFEST.md
  "Limits"; the pitch and the TAIKAI text already state it as a limit and need the answer.
- product -> lead (SPEC.md "Later"): the research recommends one extension, a planning view
  "Preparedness" aggregated by place, as a new "Later" item with its own data file; the gate
  is in docs/product/CONTINGENCY.md. The integrator decides on Saturday at about 14:00.
- product -> web: the product name should be readable on the first screen from second 0; the
  pitch opens on the app and names the product only at second 17 (PITCH.md "Opening").
- product -> lead (tasks/): no task covers the pitch film or the TAIKAI entry, and no team
  coordinator is named (docs/product/TAIKAI-SUBMISSION.md, "Open").

## Decisions taken tonight (small ones, with the reason)

- Branch from `c7e1f17`: local main equals origin/main, and it is the last merge the lead made.
- No new file in tasks/: the brief limits this track to documents and forbids changes to
  tasks. The contract of this track is the header and the plan above.
- Own progress file instead of PROGRESS.md: the lead session edits PROGRESS.md on main; a
  separate file cannot conflict.
- Decisions of this track stay here, not in DECISIONS.md: the lead appends to the same section
  of DECISIONS.md on main. Move them at the merge if they should live there.
- docs/PROJECT.md (uncommitted edit) and docs/RESEARCH.md (untracked) in the main checkout
  were written by the research session of the same team lead. It handed both over on 28 Nov,
  about 02:30; the copies taken here were byte-identical to the main checkout versions.
- The TAIKAI entry lives in one place, docs/product/TAIKAI-SUBMISSION.md. PITCH.md
  "Submission texts" points to it, so there is one text to paste, not two.
- Repository documents are in English, like the rest of the repository and the submission.
- Slots instead of numbers: the pipeline has delivered nothing yet. Trial figures from the
  research are listed in docs/RESEARCH.md and never appear in the pitch text.
- The limit relayed by the research session as the team lead's decision (no ranking of how
  vulnerable real bridges are, no list of infrastructure whose loss would do the most harm)
  is applied in every text: it only narrows what we show. The human confirms it in the
  morning (docs/product/README.md).
- The fit sentence is built from the public challenge wording on cassini.eu, not from the
  text behind the TAIKAI login: the organisers point to the website for the full
  descriptions, and a juror can open it.
- Findings of the two independent reads were applied without asking: each was checked at the
  cited source line first. None changes scope.

## Log

(one line per step: done / next / blocker)

- 2026-11-28 step 1 done: worktree and branch from `c7e1f17`; the two uncommitted documents
  taken over from the research session, byte-identical; docs/RESEARCH.md extended with the
  night findings / next: rules audit / blocker: none.
- 2026-11-28 step 2 done: docs/product/COMPLIANCE.md, QUESTIONS.md (19 questions), PITCH.md
  (first draft, 289 words), BUSINESS-CASE.md, TAIKAI-SUBMISSION.md, CONTINGENCY.md, README.md
  / next: independent reads / blocker: TAIKAI behind the login cannot be read.
- 2026-11-28 step 3 done: second reader on the rules audit (12 findings, applied); jury
  simulation on the pitch (scores 3, 3, 2 of 5; pitch rewritten, 306 words); second research
  note on extensions folded in (one extension, Preparedness; limit on vulnerability
  rankings) / next: the human reviews the pack and asks Q1 to Q8 at 9:00 / blocker: every
  number waits for the pipeline; Q1 decides the variant.
