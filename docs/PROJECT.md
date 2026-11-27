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
