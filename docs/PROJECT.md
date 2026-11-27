# ReConnect: project brief

Team WIG4, 12th CASSINI Hackathon, Warsaw, 27-29 Nov 2026.
Challenge #2: Space-enabled crisis response and civil resilience.

## The challenge, as published

"War and instability threaten safety, infrastructure, and basic services. Humanitarian actors,
first responders, and civil authorities rely on real-time, trusted information to act
effectively." Example scenarios include mapping damage with Copernicus Earth observation,
routing in disrupted transport networks, directing civilians to aid points, and planning the
reconstruction of hospitals. (Participant Playbook, page 8; https://www.cassini.eu/hackathons/)

The wider description of the edition also names "humanitarian emergencies" and "emergency
response" (https://www.cassini.eu/hackathons/node/105).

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

Confirmed by the organisers' pages or e-mail. Each line names where we answer it.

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

Likely needed, not yet confirmed for this edition (prepare anyway, ask on site):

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

1. Is a flood in Poland an acceptable case for Challenge #2, or is a conflict example expected?
2. Pitch format: slides, live demo or film; whose laptop; language; questions from the jury?
3. Which fields does the TAIKAI project form have; is a video required?
4. Must the use of AI coding assistants be disclosed?
5. Are Copernicus EMS products and GHSL enough as space data without Galileo?
