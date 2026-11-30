# ReConnect: project brief

Team WIG4, 12th CASSINI Hackathon, Warsaw, 27-29 Nov 2026.
Challenge #2: Space-enabled crisis response and civil resilience.

## The challenge, as published

Three wordings exist. The TAIKAI Overview sends readers to cassini.eu "for full challenge
descriptions", so the public texts are the base and the TAIKAI text is support.

Broadest: the Categories page of this edition on TAIKAI, visible after login. A team member
pasted it on 28 Nov 2026; the public view shows only the three challenge names, so it cannot
be re-read.

"Armed conflicts, geopolitical instability, and humanitarian emergencies can severely disrupt
public services, critical infrastructure, and the safety of affected populations. Humanitarian
organizations, first responders, and civil authorities depend on timely, accurate, and trusted
information to coordinate operations, allocate resources, and respond effectively to rapidly
evolving situations. Strengthening preparedness and resilience is essential to protect
communities and support recovery efforts.

This challenge invites participants to develop products, devices, or services that leverage
European space data, information, and signals from Copernicus and Galileo to improve
situational awareness, support emergency response operations, enhance civil resilience, and
enable informed decision-making during crises and humanitarian emergencies."

The longer public description of the edition (https://www.cassini.eu/hackathons/node/105,
copy of 28 Nov 2026):

"Conflicts, geopolitical instability, and humanitarian emergencies can disrupt public
services, infrastructure, and community safety. Timely and trusted information is essential
for effective response and recovery. This challenge invites participants to develop products,
devices, or services using Copernicus and Galileo data, information, and signals to improve
situational awareness, support emergency response, and strengthen civil resilience during
crises."

The home page of cassini.eu words it more narrowly:

"War and instability threaten safety, infrastructure, and basic services. Humanitarian actors,
first responders, and civil authorities rely on real-time, trusted information to act
effectively. This challenge invites participants to develop products, devices, or services
that leverage European space data, information, and signals from Copernicus and Galileo to map
conflict damage using Earth observation data, support the creation of routes for goods and
people using Galileo, and develop solutions that enhance the safety and resilience of civilian
infrastructure." (https://www.cassini.eu/hackathons/, read 28 Nov 2026)

Example scenarios, word for word (Participant Playbook, page 8; "provided only as examples"):

- "Map conflict damage and population displacement with Copernicus EO"
- "Use Galileo for routing and navigation in disrupted transport networks"
- "Build apps that direct civilians to water, shelter, and aid points"
- "Provide EO-based tools to plan the reconstruction of hospitals, schools, and housing"
- "Track environmental risks (e.g. damaged pipelines, nuclear sites) in conflict zones"

What this means for us: the longer public description and the TAIKAI wording cover crises
and humanitarian emergencies; the home page is written around conflict and names Galileo for
routing. Our case is a flood and uses no Galileo signal. The pitch ties the flood to the
public words ("response and recovery", "civil resilience during crises"), and says plainly
that Galileo is not used. Whether a flood is accepted and whether Copernicus alone is
enough stay open until the organiser answers Q1 and Q2 in QUESTIONS.md. The plan for each
answer is in docs/product/CONTINGENCY.md.

## How we are judged (TAIKAI, Overview, section 6)

| Criterion | Weight | What we must show |
| --- | --- | --- |
| Relevance | 33% | addresses Challenge #2; uses Copernicus, Galileo and/or EGNOS data and signals |
| Innovativeness | 33% | new compared to what is on the market; a viable business case |
| Quality of the team | 33% | technical, business and creative skills match the project |

Rules that bind us: all code is created by the team during the weekend; public or openly
licensed libraries and any development tools are allowed; team of 3 to 8; submission on TAIKAI
by Sunday 29 Nov, 15:00; local pitch of 3 minutes.

## Requirements checklist (what CASSINI needs from us)

Confirmed by the organisers' pages or e-mail. Each line names where we answer it. The audit
with quotes, conditions kept apart from scored criteria, and our status per line:
docs/product/COMPLIANCE.md. The submission texts moved to docs/product/TAIKAI-SUBMISSION.md;
PITCH.md "Submission texts" points there.

| # | Requirement | Source | Where we answer it |
| --- | --- | --- | --- |
| R1 | The project addresses one of the three challenges | TAIKAI, criterion Relevance | SPEC.md "Task and criteria"; pitch, first 20 seconds |
| R2 | It uses Copernicus, Galileo and/or EGNOS data and signals | TAIKAI, criterion Relevance | data/MANIFEST.md; source and date visible on screen; one pitch sentence: which satellite saw what, when |
| R3 | It is innovative compared to what is on the market | TAIKAI, criterion Innovativeness | PITCH.md: what crisis centres use today and what we add |
| R4 | There is potential for a viable business case | TAIKAI, criterion Innovativeness | SPEC.md "User, customer and problem"; PITCH.md "who pays, for what" |
| R5 | Technical, business and creative skills of the team match the project | TAIKAI, criterion Quality of the team | PITCH.md team line; TAIKAI team roles |
| R6 | All code created by the team during the weekend; only public or openly licensed libraries | TAIKAI, Rules | git history; DECISIONS.md lists every dependency with its licence |
| R7 | Team of 3 to 8, all registered on TAIKAI for the Poland location | TAIKAI, Rules; Playbook p. 36-37 | TAIKAI project page |
| R8 | TAIKAI project: title, short description, team members, tag Poland, category Challenge #2, published | Playbook p. 34-39 | PITCH.md "Submission texts" |
| R9 | Submission closed by Sunday 29 Nov, 15:00 (our own deadline: 13:30) | Warsaw agenda, organiser e-mail | integrator |
| R10 | Local pitch of at most 3 minutes | organiser e-mail | PITCH.md "Spoken pitch" (380 words at most) |

Likely needed, not yet confirmed for this edition (prepare anyway, ask on site). "Older Rules
of Contest" is the file of 2024-09 that the TAIKAI pages of this edition link as "the full set
of rules"; its schedule ends with the 10th edition:

| # | Item | Source | Where |
| --- | --- | --- | --- |
| P1 | Everything in English: summary, prototype, pitch deck | organiser guide | all submission texts and the UI in English |
| P2 | Project summary of at most 2 pages | older Rules of Contest | PITCH.md "Submission texts" |
| P3 | Written explanation of how space data is used | older Rules of Contest | PITCH.md "Submission texts" |
| P4 | List of APIs, SDKs, frameworks and libraries used | older Rules of Contest | DECISIONS.md |
| P5 | Link to a video or screen capture of the prototype, link to the repository | older Rules of Contest, "if available" | pitch film; repository link |
| P6 | One closing line on what the team does in the next six months | organiser guide: "commitment to move forward" | PITCH.md last beat |

SPEC.md must cover R1 to R4 inside the product itself: the challenge fit, the visible use of
Copernicus data, what is new, and who the customer is.

## The idea in one paragraph

After a flood, roads and aid points change at the same time. A duty officer in a county crisis
centre has few crews and must decide which access road to check or reopen first. ReConnect
combines a satellite observation of the flood (Copernicus Emergency Management Service) with
the road network (OpenStreetMap) and a population grid (GHSL, also a Copernicus EMS product)
to show which places lost or lengthened their access to an active aid point, and which single
road restores access for the most people. Every result on screen shows its source and date.

## Not in the first version

- Power grid module.
- A language model inside the product.
- Live satellite processing: we use published Copernicus products.

## Decision 1, to take first: the demo scenario

Both use Copernicus EMS activation EMSR756 (flood in south-west Poland, September 2024).

| | A. Nysa | B. Klodzko valley (Stronie Slaskie, Ladek-Zdroj) |
| --- | --- | --- |
| Satellite input | flood extent polygons, 15 Sep (Sentinel-1) and 18 Sep (Sentinel-2) | road segments graded Destroyed, Damaged, Possibly damaged by Copernicus analysts |
| Story | hospital evacuated, field hospital at Hala Nysa from 19 Sep; county road reports exist | villages cut off by destroyed roads and bridges |
| Target | field hospital at Hala Nysa | district hospital in Klodzko |
| Manual work | mark the roads named in the county report by hand (no road numbers in OSM) | curate the list of real emergency facilities by hand |
| Risk | flood extent only says "potentially impassable" | imagery behind grading is commercial very high resolution imagery tasked by Copernicus, not Sentinel |

Test before choosing: compute the result with and without the Copernicus layer. If the
decision on screen does not change, the scenario or the question is wrong.

## Decision 2: who does what

| Role | Area | First result |
| --- | --- | --- |
| A | data: Copernicus, OSM, population into data/processed | one real sample in the agreed format, with source and date |
| B | algorithm and API: road graph, access, ranking | access to the target with and without blocked roads, for three places |
| C | map and UI | one clickable flow on a shared example response |
| D | integration, product, pitch | SPEC.md filled, mentor questions asked, TAIKAI fields collected |

## First steps

1. D with everyone: fill SPEC.md (user, decision, one demo flow, at most five Must items).
2. Integrator: application skeleton, gate and tests on main; then everyone branches.
3. A and B: the with/without test above on the chosen scenario.
4. C: map screen on a fixture that matches the API example in SPEC.md.

## Questions for organisers and mentors

The first five, as written on 27 Nov. The full list in asking order, with what each answer
changes, is in QUESTIONS.md.

1. Is a flood in Poland an acceptable case for Challenge #2, or is a conflict example expected?
2. Pitch format: slides, live demo or film; whose laptop; language; questions from the jury?
3. Which fields does the TAIKAI project form have; is a video required?
4. Must the use of AI coding assistants be disclosed?
5. Are Copernicus EMS products and GHSL enough as space data without Galileo?
