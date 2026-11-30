# PITCH

Second draft of 28 Nov, night, for review: revised after a jury simulation. English, 3
minutes. No number in it is invented: every figure is a slot that the pipeline fills, see
"Slots". Format questions that are still open (live demo or capture, whose laptop, questions
from the jury): QUESTIONS.md Q4.

## Opening: the first 30 seconds

The pitch starts on the running app, not on a title slide. The first screen is the title: its
heading names the flood and the valley, and the product name should be readable on it from
second 0. If a live app is not allowed, the same 30 seconds play as a screen capture (Q4).

| Second | On screen | Said | Action |
| --- | --- | --- | --- |
| 0-5 | First screen: valley map, roads, the hospital in Klodzko, layer off, list empty | "The fifteenth of September 2024. A dam fails above Stronie Slaskie." | none |
| 5-11 | same, still | "By evening no road from the Polish side reaches the next town, Ladek-Zdroj." | none |
| 11-17 | same; the pointer rests on the layer button | "In the weeks after, somebody has to decide which destroyed road is rebuilt first." | none |
| 17-23 | button pressed; Destroyed sections, warnings and the "no observation" road appear | "This is ReConnect, and this is what Copernicus saw ten days later: every road section its analysts graded as destroyed." | click "Copernicus damage layer" at "this is what" |
| 23-30 | three numbers, then the ranked list | "An estimated N1 residents drove N2 minutes longer to the hospital. N3 had no road to it." | none; let the screen settle |

The wow moment is the click at second 18: a quiet map becomes a damage map, three numbers and
a repair queue in under a second. Cause and effect in one view.

Three candidates were considered. The human picks; the choice goes into DESIGN.md "Wow moment"
(request in PROGRESS.product.md).

| | The juror sees ... and says ... | Real because | Risk and fallback |
| --- | --- | --- | --- |
| A, recommended as the opening | the layer switched on, the numbers and the queue appearing; "so the satellite product became a to-do list" | M1 of SPEC.md; numbers read from the scenario file | none beyond the app itself; capture as fallback |
| B, recommended as the second beat | one section picked, the villages behind it lighting up; "a few hundred metres give that many people their hospital back" | M3; then a second section picked on request shows a different result | if the top section restores nobody, say minutes only (slot N6 rule) |
| C, one spoken line | the longest destroyed section sitting far down the queue; "so the biggest damage is not the first repair" | a comparison of `length_m` and `rank` in the scenario file | true only if the data says so: slot N7; if the longest section is rank 1 or 2, the line is dropped |

## Beat table

| id  | say | show | lands on | source |
| --- | --- | ---- | -------- | ------ |
| B1 | The fifteenth of September 2024. A dam fails above Stronie Slaskie. | app, first screen, layer off | "dam" | fact F1 |
| B2 | By evening no road from the Polish side reaches the next town, Ladek-Zdroj. | same | "Ladek-Zdroj" | fact F2 |
| B3 | In the weeks after, somebody has to decide which destroyed road is rebuilt first. | same, pointer on the layer button | "first" | who that somebody is: Q12 |
| B4 | This is ReConnect, and this is what Copernicus saw ten days later: every road section its analysts graded as destroyed. | click: damage layer on | "saw" | app, M1; fact F3 |
| B5 | An estimated N1 residents drove N2 minutes longer to the hospital. N3 had no road to it. And this is the repair queue. | three numbers, ranked list | "queue" | N1, N2, N3 |
| B6 | Number one is N4 metres of road. Rebuild only this, and N5 residents get a shorter drive and N6 get their road back. The longest destroyed section is only number N7. | click: first section; highlight | "this" | N4 to N7, app, M3 |
| B7 | One click shows why to trust it: the Copernicus activation, the satellite, the date, the damage grade. Where nobody assessed a road, we say "no observation", never "passable". | click: "Show evidence" | "trust" | app, M4; N8 |
| B8 | The grades are a Copernicus Emergency Management Service product; the residents are estimates from its population grid. We wrote the pipeline this weekend. It runs offline. Galileo is not in it yet. | slide 2 | "product" | facts F3, F5; data/MANIFEST.md |
| B9 | Maps of the damage exist. Routing around the damage exists. We found no tool that says what rebuilding one section gives back. | slide 3 | "back" | docs/RESEARCH.md sections 1 and 10; two pages to open first, see "Before the rehearsal" |
| B10 | We believe the user is the county crisis centre and the payer the voivode's crisis department. Our first step costs them nothing: we ask Klodzko county for its 2024 reconstruction list, re-rank it, and compare. | slide 4, with the mentor's sentence M1 | "nothing" | docs/product/BUSINESS-CASE.md; a belief until Q12, Q15 |
| B11 | A flood is our test case, not our limit. Copernicus graded the roads of Derna in Libya the same way after the dam collapse of 2023. | slide 5, left half | "limit" | fact F4 |
| B12 | Next, the same road graph shows planners, before a crisis, which places depend on a single road. | slide 5, right half | "before" | a plan, not a result; replaced by B12-GO if the preparedness extension is built |
| B13 | We are four. T1 built the data pipeline, T2 the routing, T3 the map, T4 product and business. T5. | slide 6 | "four" | the team |
| B14 | Copernicus tells you which roads are destroyed. ReConnect tells you which one to rebuild first. | slide 6, held | "first" | closing line |

B12-GO, only if the preparedness view is built and the pipeline has produced its figures
(docs/product/CONTINGENCY.md, "Preparedness"):

> Before the flood, the planning view flags P1 percent of valley residents as dependent on a
> single road. In 2024, P2 percent of the residents who were cut off came from that group, and
> P3 percent of that group was cut off. A planning view, not a forecast.

Both ratios are said together or not at all. It adds about 30 words: pay for it by cutting the
Derna sentence of B11.

Facts used:

- F1: on 15 September 2024 water from the Morawka stream washed out the earth dam of the dry
  flood reservoir at Stronie Slaskie and flooded Stronie Slaskie, Ladek-Zdroj and Radochow.
  Read on 28 Nov:
  https://www.rmf24.pl/raporty/raport-powodz-w-polsce-2024/fakty/news-przerwana-tama-w-stroniu-slaskim-starosta-klodzka-pod-lupa-s,nId,7877501
  Use the event only; the page is about an investigation and we assign no blame
  (docs/product/COMPLIANCE.md, D7).
- F2: on the evening of 15 September no road reached Ladek-Zdroj from the Polish side;
  reporters of the Polish Press Agency got there from the Czech side, through Javornik. Read
  on 28 Nov:
  https://forsal.pl/kraj/bezpieczenstwo/artykuly/9605808,kataklizm-w-kotlinie-klodzkiej-stronie-slaskie-i-ladekzdroj-odciete.html
  The sentence is about Ladek-Zdroj, not about the whole valley.
- F3: the grading of Ladek-Zdroj comes from GeoEye-1 imagery of 25 September 2024; Stronie
  Slaskie was graded from WorldView-3 imagery of 23 September and again from the GeoEye-1 pass
  of the 25th (Copernicus EMS product list, read on 28 Nov). "Ten days later" holds for the
  25th; if the screen shows the product of the 23rd, say "eight".
- F4: Copernicus EMS activation EMSR696, Derna: a grading product from Pleiades imagery of 13
  September 2023 with the same road layer as ours (docs/RESEARCH.md 8.4). Other activations
  in countries affected by conflict have grading products, but nobody opened their road
  layers: do not name them as "the same".
- F5: "The GHSL are the core data set of the Exposure Mapping Component under the Copernicus
  Emergency Management Service" (docs/RESEARCH.md section 2).

## Slots

Nothing is filled. Numbers come from `data/processed/scenario.json`, written by the pipeline;
each needs its row in data/MANIFEST.md "Derived layers and numbers" with the sentence that may
be said. Sample values in backend/fixtures are not results.

| Slot | Meaning | Field | Rule when said |
| --- | --- | --- | --- |
| N1 | estimated residents with a longer drive | `summary.residents_longer_drive` | always with "estimated" once |
| N2 | their extra minutes, mean per resident | `summary.extra_minutes_mean` | "on average" may be added |
| N3 | estimated residents with no route | `summary.residents_no_road_access` | a model result: only Destroyed sections are closed, roads nobody assessed count as open. If the road graph stops at the border, say "no road to it on the Polish side". If 0, drop the sentence |
| N4 | length of the first section, metres | `sections[rank 1].length_m` | |
| N5 | residents with a shorter drive if it is rebuilt | `sections[rank 1].if_rebuilt.residents_shorter_drive` | |
| N6 | residents whose road access it restores | `sections[rank 1].if_rebuilt.residents_access_restored` | if 0, say the minutes instead: `minutes_saved_mean` |
| N7 | rank of the section with the largest `length_m` | derived by reading the file, no new field | say it only if it is 3 or worse |
| N8 | sensor and acquisition date on the evidence card of the first section | `sources[...].sensor`, `.acquired` | read from the card, not from memory |
| N9 | number of sections in the list | length of `sections` | optional, for questions |
| N10 | number of sections with any benefit when rebuilt alone | count of sections with a non-zero `if_rebuilt` | decides the word "queue", see below; count it by Sunday 10:00 |
| P1, P2, P3 | preparedness: share of residents with one road link; share of the cut off who were flagged; share of the flagged who were cut off | a preparedness file that does not exist yet | only in B12-GO; all three or none |
| T1 to T4 | a name and one concrete credential each | the team | 5 words each |
| T5 | who continues, and the dated next step | the team | 15 words; only if meant |
| M1 | one quoted sentence of a mentor or practitioner, with the role | QUESTIONS.md Q12 to Q15 | on slide 4; spoken only if short |
| V1 | result of the drive-time check for three places against an independent route planner | data/MANIFEST.md, SPEC.md quality target | on slide 2 |

Which slots make or break the pitch, according to the simulation: N10 (few sections with a
benefit means there is no queue to show); N7 at 3 or worse (the proof that the order is not
obvious); N6 above 0; N2 large enough to matter; N8 (its date invites hard question 1); T1 to
T5.

The word "queue". If N10 is below 3, every "queue" becomes "first repair": B5 ends "And this
is the first repair."; slide 3 says "the first repair, by restored access"; the short
description on TAIKAI says "names the repair that gives the most residents their way to the
hospital back". B6, B7 and the closing line stand as they are.

Trial figures from the research (docs/RESEARCH.md sections 8 and 11.1) are not slot values.
If the pipeline disagrees with them, the pipeline is right and the difference is worth one
look.

## Slide plan

Six slides, one message each, no bullet longer than seven words. Slides are built outside this
repository. Captions carry the attribution: "Copernicus Emergency Management Service (© 2024
European Union), [EMSR756]" and "© OpenStreetMap contributors".

| # | Seconds | Title | On the slide | Criterion |
| --- | --- | --- | --- | --- |
| 1 | 0-75 | (the app, live or captured) | the demo flow of SPEC.md: layer on, first section, evidence | Relevance, Innovativeness |
| 2 | 75-90 | What is real today | three sources in a row: Copernicus EMS grading, GHSL population grid, OpenStreetMap roads; "pipeline written this weekend, runs offline"; the drive-time check V1; small: "Galileo: not used yet" | Relevance, Quality of the team |
| 3 | 90-100 | What exists, what we add | three columns: damage maps; detour routing; "repair queue by restored access" | Innovativeness |
| 4 | 100-120 | Who it is for | "We believe": user, county crisis centre; payer, voivode's crisis department. The mentor's sentence M1 in quotation marks. First step: the 2024 list, re-ranked, free | Innovativeness (business case) |
| 5 | 120-140 | Plan before. Prioritise after. | left: Derna, 2023, the same Copernicus road grading (names and year, no numbers). Right: the planning view, as a plan or with P1 to P3 | Relevance (challenge fit) |
| 6 | 140-170 | The team, then the closing line | four names, each with one credential; who covers business and design; the dated next step; the two closing sentences | Quality of the team |

"Plan before. Prioritise after." is a line proposed by the research for the positioning the
team lead is considering (docs/RESEARCH.md 11.4). OPEN: the human decides whether it is used.

Backup slides, shown only on a question: the score formula of SPEC.md; limits (population
model of 2020, Damaged sections and unassessed roads routed as open, the border); data and
licences; the Kherson radar test and the Derna test, both labelled "trial run".

## Spoken pitch

Limit: the live pitch length from the event profile or QUESTIONS.md. Word budget: (seconds
minus 15) times 2.3, so a 3 minute pitch has 380 words. Over the limit means cutting, never
talking faster. On screen during the pitch: the live app for the first 75 seconds, then the
deck; whose laptop is open (Q4).

| Part                                                         | Seconds | Words said |
| ------------------------------------------------------------ | ------- | ---------- |
| Problem: who has it and what it costs them                   | 0-17    | 38         |
| Promise: the product in one sentence, then the flow on screen | 17-75   | 102        |
| Proof: what is real today, where the data comes from          | 75-90   | 32         |
| Profit: who pays, for what                                   | 90-120  | 57         |
| Passion: the team and the next step after the event          | 120-170 | 77 + slots |

The text below is what is said, and nothing else. Count it with:
`sed -n '/^<!-- spoken:start/,/^<!-- spoken:end/p' PITCH.md | grep -v '^<!--' | wc -w`. It
prints 306 for this draft; the limit is 380. A slot counts as one word: numbers said in full,
four names with a credential and the sentence T5 take about 50 more, which leaves about 25 in
reserve.

<!-- spoken:start -->

The fifteenth of September 2024. A dam fails above Stronie Slaskie. By evening no road from
the Polish side reaches the next town, Ladek-Zdroj. In the weeks after, somebody has to decide
which destroyed road is rebuilt first.

This is ReConnect, and this is what Copernicus saw ten days later: every road section its
analysts graded as destroyed. An estimated N1 residents drove N2 minutes longer to the
hospital. N3 had no road to it. And this is the repair queue.

Number one is N4 metres of road. Rebuild only this, and N5 residents get a shorter drive and
N6 get their road back. The longest destroyed section is only number N7.

One click shows why to trust it: the Copernicus activation, the satellite, the date, the
damage grade. Where nobody assessed a road, we say "no observation", never "passable".

The grades are a Copernicus Emergency Management Service product; the residents are estimates
from its population grid. We wrote the pipeline this weekend. It runs offline. Galileo is not
in it yet.

Maps of the damage exist. Routing around the damage exists. We found no tool that says what
rebuilding one section gives back.

We believe the user is the county crisis centre and the payer the voivode's crisis department.
Our first step costs them nothing: we ask Klodzko county for its 2024 reconstruction list,
re-rank it, and compare.

A flood is our test case, not our limit. Copernicus graded the roads of Derna in Libya the
same way after the dam collapse of 2023. Next, the same road graph shows planners, before a
crisis, which places depend on a single road.

We are four. T1 built the data pipeline, T2 the routing, T3 the map, T4 product and business.
T5.

Copernicus tells you which roads are destroyed. ReConnect tells you which one to rebuild
first.

<!-- spoken:end -->

Lines that change with the organiser's answer to Q1 are in docs/product/CONTINGENCY.md.

## Before the rehearsal

1. Fill the slots, or cut the sentence of every slot that stays empty.
2. Count N10 and choose "queue" or "first repair".
3. Open two pages so that "we found no tool" is true when said: the project page of NumantIA
   (8th edition) and the crisis management module of the national geoportal
   (docs/RESEARCH.md sections 1 and 10).
4. Check B10 against the mentor answers (Q12, Q15, Q16). Without a quote, slide 4 keeps "We
   believe" in its title.
5. Write T1 to T5. The simulation scored the team lowest because the first draft gave a third
   of the score one line.
6. Read it aloud twice against a timer.

## Criteria answered

- Relevance, challenge fit: B3 (response and recovery after a humanitarian emergency: the
  words of the public challenge text), B11 and B12 with slide 5, the closing line.
- Relevance, use of Copernicus: B4 to B8; the evidence card on screen; slide 2. Galileo is
  named honestly as not used (B8).
- Innovativeness, against the market: B9 and slide 3.
- Innovativeness, business case: B10 and slide 4.
- Quality of the team: B13 and slide 6; slide 2 says what the team coded and checked.
- Commitment to continue (organiser guide): T5 and the first step in B10; a dated promise
  only if meant.

## Submission texts

One place only: docs/product/TAIKAI-SUBMISSION.md holds the field list (confirmed and not
confirmed), the texts ready to paste and the list of missing material. Nothing is published.

## Hard questions

From a jury simulation on the first draft with the three real criteria: a remote sensing
scientist, a defence professional who expected conflict cases, a funding consultant. Its
scores for that draft, on a scale of 1 to 5: Relevance 3, Innovativeness 3, Quality of the
team 2; mid-field. It is a simulation, not a forecast; this draft answers its main points.
"needs" marks a fact we do not have yet.

The five hardest:

1. **Your imagery is ten days after your opening scene. Which decision was still open?** This
   serves the repair queue of the recovery weeks, not the first night; that is why we say
   rebuild, not rescue. needs: one practitioner's sentence that the order is still open then
   (Q12).
2. **Could this run on Ukraine today?** Not on public data: the public Copernicus EMS
   catalogue lists no activation for war damage in Ukraine. The same road grading exists for
   Derna in Libya, 2023: a humanitarian emergency, not war damage.
3. **Roads nobody assessed count as open and your graph stops at the border. What does "no
   road" mean?** No route in our model, in which only sections graded Destroyed are closed.
   needs: the data area's word on the border (docs/product/README.md, OPEN-13).
4. **The national geoportal already shows these layers. Why would it not add your ranking?**
   It could: the method is standard and the data are public. We claim a new combination and a
   head start with one county, not a moat.
5. **Who continues on Monday, and whom have you spoken to?** needs: names, a dated first
   step, the mentor's sentence (T5, M1).

Certain to come as well:

6. **This is a flood. The challenge is about war and instability.** The challenge text names
   humanitarian emergencies, response and recovery, and civil resilience during crises. The
   method needs a road network and damage graded from space, whatever the cause; we picked a
   case we could check against a real event.
7. **You downloaded a vector layer. Where is your space-data work, and is commercial imagery
   Copernicus at all?** The product is Copernicus: its Emergency Management Service tasked the
   imagery through the Contributing Missions and its analysts graded every section. We build
   the decision layer where that product stops.
8. **Where is Galileo?** Not in the pipeline, and we do not pretend. The criterion says
   Copernicus, Galileo and/or EGNOS. The honest next use is a field crew confirming a rebuilt
   section with an authenticated position.

In reserve:

- **What does a licence pay for between floods?** That is the weak point. Our answer is the
  planning view: which places depend on a single road, for the yearly civil protection
  exercise. needs: a planner who says they would use it (Q13).
- **Why only the hospital, and why 60 minutes for a resident who is cut off?** Both are our
  own choices, written in the spec. needs: the targets and weights a practitioner would use
  (Q13).
- **Who validated the drive times?** needs: V1, and who ran it.
- **A team did this in an earlier edition.** A related one ranked where to intervene. Ours
  answers a narrower question: what does rebuilding this one section give back, in residents
  and minutes, with the evidence one click away. A new combination, not a first.
- **Is it a product or a recording? Everything is precomputed.** The pipeline is code written
  this weekend that reads the published Copernicus package. Computing before the demo is a
  choice: a crisis centre needs it to work without a network.
- **Why not use free Sentinel radar for the damage?** A flood mask says "under water", not
  "destroyed", and it does not see roads between buildings. (Only if the human accepts the
  Kherson trial run: "in a test we ran on Kherson the radar mask hid most of the road
  network.")

Three objections the simulation rated as likely, and the line to take:

- Off-challenge in a defence edition: concede the case, defend the method, add the planning
  view in one sentence (B12).
- No space-data processing by the team: agree, then say what the team built: the decision
  layer, the pipeline, the evidence card.
- A business case made of hypotheses: say so before the jury does, quote one mentor, and
  offer the free comparison on the 2024 list as the test.
