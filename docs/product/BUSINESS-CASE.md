# Business case (draft for the mentors, 28 Nov)

Every line carries its status. **FACT**: a source was opened and read. **REPORTED**: seen in
search results only; open the link in docs/RESEARCH.md before it is said aloud. **ASSUMED**:
our own assumption, nobody outside the team has confirmed it. **HYPOTHESIS**: a proposal to
test, with the test named. Nothing below was confirmed by a customer. No price is known.

## In one paragraph

After a disaster, Copernicus publishes which road sections are destroyed. Nobody turns that
list into an order of work. ReConnect ranks the destroyed sections by what rebuilding each one
gives back: estimated residents with a shorter drive to the hospital, minutes saved, residents
whose road access returns. The county crisis centre uses it; we believe the voivode's office
would pay for it; the first step is to re-rank the real reconstruction list of 2024 and
compare.

## Who is who

| Role | Who | Status | What we do not know |
| --- | --- | --- | --- |
| User | The duty officer of the county crisis management centre in Klodzko, late September 2024, with a few repair crews | ASSUMED (SPEC.md) | Whether this person sets the repair order at all, or the road manager does. One valley has roads of four owners: gmina, county, voivodeship, national (REPORTED). Q12 |
| Decision-maker | The head of the crisis management department in the voivodeship office | ASSUMED. One supporting fact, reported by a research helper: county crisis management plans are drawn up by the starost and approved by the voivode (docs/RESEARCH.md 11.3) | Whether a tool like this is chosen there, by the county, or centrally. Q15 |
| Payer | The voivode's office; one licence covers every county of the voivodeship | ASSUMED (SPEC.md) | The budget line: civil protection programme funds, or post-disaster reconstruction funds (Q15). The act of 5 December 2024 sets funding of no less than 0.3% of GDP a year, with a programme of PLN 16.7 and 17.2 billion for 2025 and 2026: REPORTED (docs/RESEARCH.md 11.3). Whether software is an eligible cost was not confirmed |
| Beneficiary | Residents behind a destroyed road | follows from the product | |
| Possible channel or rival | The national geoportal, which already put the Copernicus data of this flood into its crisis management module | FACT (docs/RESEARCH.md section 1) | Whether it would add a ranking itself, or carry ours. Q15 |

## The process today

Two descriptions exist, and they are about two different moments.

| Moment | How the order is set | Status |
| --- | --- | --- |
| Response, first days | phone reports, inspection drives, a plain map | ASSUMED (SPEC.md); nobody confirmed it |
| Recovery, the following weeks and months | damage commissions write loss protocols (road, section, estimated cost) and grants follow the protocol; no criterion about population access was found in the guidelines | REPORTED (docs/RESEARCH.md section 4) |

Which moment we serve is decided by the data, not by us: the Copernicus grading we use was
made from imagery taken on 23 and 25 September, eight and ten days after the dam failed
(Copernicus product list, read on 28 Nov; docs/RESEARCH.md 8.1). So ReConnect is a
tool for the repair queue of the recovery phase, not for the first night. The pitch says
"rebuild", never "rescue". ASSUMED until Q12: that an order of repairs is still open at that
point.

## Value, and how a pilot would measure it

No value figure exists. These are the measures; a pilot fills them.

| # | Measure | How it is taken | What it needs |
| --- | --- | --- | --- |
| V1 | Resident-days of lost or longer access under the order actually used, against the order ReConnect gives | replay both orders on the same road graph with the real repair dates | the repair dates of 2024 from the county or the voivode's office |
| V2 | Time from the publication of the Copernicus product to a priority list a superior accepts | stopwatch in an exercise, with and without the tool | one crisis exercise |
| V3 | Share of items on the priority list with a traceable source and date | count | the list |
| V4 | Agreement between our top five and the officers' own top five, and the reason for each difference | one workshop | two or three practitioners |
| V5 | Seconds an outsider needs to name the first section and its residents | already a quality target in SPEC.md (2 of 2 people within 30 seconds) | the rehearsal |

V1 is the number a juror would want (Q17). It cannot be produced this weekend: it needs the
real repair dates.

## Pilot proposal

HYPOTHESIS, to put to a mentor (Q18) and, after the event, to the county.

- What: re-rank the 2024 reconstruction list of Klodzko county by restored access and compare
  it with the order that was used. The list is REPORTED as 22 road sections and 55 bridges,
  footbridges and culverts; read the source before quoting the count.
- With whom: the county office in Klodzko as the user, the voivode's crisis management
  department in Wroclaw as the sponsor.
- Their effort: the list with repair dates, one workshop.
- Our output: measures V1, V3 and V4 in a short report, and the ranking on the map.
- Cost to them: none for the first one. It buys us the evidence that the problem exists.
- It succeeds if: an officer says the ranked order would have changed at least one decision,
  or explains convincingly why it would not (then the ranking lacks a criterion they use).
- Second step: the same during one crisis exercise (V2).

## Price and revenue: hypotheses only

No price has been validated with any buyer. Any figure the team has discussed is a guess and
stays out of the pitch and the TAIKAI page until a mentor or a buyer has reacted to it.

| Model | For | Against | Status |
| --- | --- | --- | --- |
| Yearly licence per voivodeship | easy to budget; recurring; one contract covers every county | disasters are rare, so the licence needs a use between them | HYPOTHESIS, the one in the pitch; Q16 |
| Fee per Copernicus activation | paid when the value is obvious | unpredictable for both sides; a purchase in the middle of a crisis is slow | HYPOTHESIS |
| Paid pilot below the tender threshold | the fastest contract with a public office | one-off | HYPOTHESIS; the threshold is PLN 130,000 net in the 2019 procurement act and was reported as raised for 2026: NOT VERIFIED, check before saying it |

- Market size, for scale only: 16 voivodeships, 380 county-level units (REPORTED). It is not
  a revenue estimate: no price exists to multiply by.
- Cost side: the data is free under attribution (Copernicus EMS, GHSL, OpenStreetMap). The
  cost per event is our own work: one pipeline run and the manual choice of the target
  facility. How many hours that takes is unknown; the hours spent on the valley this weekend
  are the first measurement, so write them down.
- The weak point of a licence: a voivodeship may see one event in several years. A use in
  quiet times would carry it: the planning view of docs/RESEARCH.md 11.1 (which places depend
  on a single road link to the hospital, aggregated by place), for the yearly civil
  protection exercise that the act of 5 December 2024 requires (REPORTED). HYPOTHESIS:
  whether a planner would use it is Q13; where the line on sensitivity runs is Q14. Never a
  list of bridges.
- A sentence for a funding juror, REPORTED (docs/RESEARCH.md 11.3): the EU Preparedness Union
  Strategy of March 2025 plans to "foster the use and integration of the Copernicus Emergency
  Management Service (CEMS) on natural hazards into national planning". It is a plan of the
  Commission, not an obligation on any buyer; never say that Poland or the EU requires
  Copernicus data in planning.

## Competition and substitutes

| Who | What it does | Where it stops | Status |
| --- | --- | --- | --- |
| Today's practice | protocols, phone reports, local knowledge | no count of who gets access back | see "The process today" |
| Copernicus EMS Rapid Mapping | grades damage to roads, buildings, facilities | its portfolio lists no accessibility or prioritisation product | FACT; the Risk and Recovery Mapping portfolio was not read, so never say "Copernicus offers no prioritisation at all" |
| National geoportal, crisis management module | shows the Copernicus layers of this flood on the national map | shows layers; a ranking was not seen there | FACT for the layers; ASSUMED for the missing ranking, open it once |
| openrouteservice, HeiGIT Disaster Portal | routes around blocked areas taken from Copernicus EMS | answers "how do I get there now", not "what should be repaired first" | FACT |
| Esri Flood Impact Analysis | impact counts inside a commercial GIS | needs GIS staff; counts exposure, does not rank repairs | FACT |
| ICEYE Flood Insights, Kontur Disaster Ninja | flood extent and affected counts | stop at extent and counts | reported by a research helper, not re-read |
| NumantIA, 8th CASSINI edition | ranks intervention points from Copernicus data, population and a road graph | no "what rebuilding this one section gives", no minutes to a hospital on its page | reported by a research helper; the closest predecessor, read its page before the pitch |
| Research (road criticality for access to health care) | the method exists in papers | not a tool a duty officer can open | partly NOT VERIFIED |

## What sets us apart, and what does not

Holds:

1. The counterfactual per section: residents and minutes gained if this one section is
   rebuilt, with every other closed section kept closed.
2. The evidence one click away: provider, activation, area, sensor, date, grade.
3. Honest unknowns: "no observation" where nobody assessed a road, never "passable".
4. It runs offline on precomputed numbers, which is what a crisis centre needs.
5. No data cost: the inputs are free European and open data.

Does not hold as a defence: the routing method is standard, the data is public, and a GIS
vendor or the geoportal could add the same ranking. What a newcomer cannot copy quickly is a
working relationship with the offices and a record across several events. Say "a new
combination", never "first" or "only".

## What would break the case

- The repair order is set by cost protocols and local politics, and nobody wants a ranking
  (Q12, Q13).
- The grading arrives too late for any open decision (see "The process today").
- The ranking is wrong where it matters: roads nobody assessed, a population model of 2020,
  detours across the border that the road graph does not contain (PITCH.md, hard question 3).
- Damage comes in chains, so rebuilding one section alone gives nothing (stop rule in
  PITCH.md).
- Nobody owns the decision across four road owners, so there is nobody to sell to.

## Beyond Poland

Humanitarian organisations use Copernicus EMS and UNOSAT maps after disasters, and Copernicus
has graded road damage in countries affected by conflict (docs/RESEARCH.md 8.4 and 8.5).
Who would pay there is unknown. It is a direction for the last third of the pitch, not part
of the business case.

## What to bring back from the mentors

One quoted sentence each, with name and time, for Q12 (who decides), Q13 (would they use it),
Q15 (who pays), Q16 (which model) and Q17 (which number). Then:

- replace "ASSUMED" by the quote in the table "Who is who";
- change pitch beat B10 and slide 4 if the payer or the model changes;
- ask the lead to update SPEC.md "User, customer and problem" (request in
  PROGRESS.product.md); this track does not edit SPEC.md.
