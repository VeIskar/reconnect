# TAIKAI entry: draft and missing material

Draft of 28 Nov. Nothing here has been entered on TAIKAI and nothing was published. Only a
team member with an account can see the real form; this file is built from what the published
documents say and marks what is not confirmed. Rules behind it: docs/product/COMPLIANCE.md.

## Fields

Three levels of evidence, kept apart:

- **Playbook**: the Participant Playbook of this edition shows the step (pages 34 to 39).
- **Rules of Contest**: the linked rules list it as content of the application (section
  3.2.2); how the form of this edition asks for it is not confirmed.
- **Interface text**: the public TAIKAI pages contain the label, as they do for every
  hackathon on the platform. It proves the platform has such a field, not that ours uses it.

| Field or step | Evidence | Must we? | Our draft |
| --- | --- | --- | --- |
| Project name | Playbook; interface text: "Project name is mandatory", with a minimum and a maximum length not shown | yes | "ReConnect" |
| Short description | Playbook: "a short description of what they are planning to build"; interface text: "Project description is mandatory", "descriptive enough to appear in searches" | yes | below |
| Team members | Playbook: all "registered on the TAIKAI platform and registered to the challenge" | yes | OPEN: check on the platform |
| Location tag and country | Playbook: "All projects must have the correct tag (hackathon location)" | yes | Poland |
| Category | Playbook: "select the hackathon challenge you are addressing" | yes | Challenge #2: Space-enabled crisis response and civil resilience |
| Publish | Playbook: "When you are ready publish your project!"; interface text: a draft is seen "only [by] you and your team", and a project needs "at least the following data to be published" (the list is not visible to us) | yes, and the Rules of Contest ask for "marked as completed" by the deadline; whether that is the same step: Q6 | human only |
| Project details or template | Playbook shows a screenshot only; interface text: "Project Template" | unknown: read on the platform | long description below, in sections that can be pasted one by one |
| Video | Rules of Contest: "If available"; interface text: "Video URL" | not by the text; Q6 | not started |
| Cover and logo images | interface text only: cover "Recommended ratio 16:3 (e.g. 1360×255)", logo "1:1 (e.g. 300x300)" | unknown | not started |
| Summary of at most 2 pages | Rules of Contest | by the rules yes; as a file or as text: Q6 | the long description fits two pages |
| Team coordinator | Rules of Contest | by the rules yes | OPEN: nobody named |
| Members and roles | Rules of Contest | by the rules yes | roles below, names OPEN |
| Link with the challenge | Rules of Contest | by the rules yes | below; depends on Q1 |
| Use of space data | Rules of Contest | by the rules yes | below |
| APIs, SDKs, frameworks, libraries | Rules of Contest | by the rules yes | below; pipeline and map libraries pending |
| Unique hardware | Rules of Contest: "if any" | no | none |
| Repository link | Rules of Contest: "Optionally" | no; Q7 | private today |
| Pitch presentation | organiser guide: teams "submit a summary of their project, the prototype they worked on and their pitch presentation" | unknown where; Q6 | deck not built |

OPEN before anything else: does the WIG4 project already exist on TAIKAI, who created it, and
is it a draft or published? The interface says a project must be published before invitations
can be sent, so it may already be public with a placeholder text.

## Texts ready to paste

English. Slots N1 to N9 are defined in PITCH.md "Slots" and are empty until the pipeline
delivers. Do not paste a text with an unfilled slot: cut the sentence instead. If fewer than
three sections give any benefit, "repair queue" becomes "first repair" (PITCH.md, slot N10).
The challenge text below is built from the public wording on cassini.eu, which anyone can
open (docs/product/COMPLIANCE.md, X2).

### Project name

ReConnect

The team lead is considering a positioning line; the research proposes "Plan before.
Prioritise after." (docs/RESEARCH.md 11.4). OPEN: not used in any text below.

### Short description

After a disaster, Copernicus maps which road sections are destroyed. ReConnect turns that map
into a repair queue: which single section gives the most residents their way to the hospital
back, with the satellite evidence one click away.

### Description (the summary, at most two pages)

**The problem.** On 15 September 2024 a dam failed above Stronie Slaskie in south-west Poland.
By the evening no road reached the neighbouring town of Ladek-Zdroj from the Polish side. In the
weeks after, somebody had to decide which destroyed road to rebuild first. Damage lists say what
is broken and what it costs. They do not say how many people each repair brings back within
reach of a hospital.

**What ReConnect does.** It ranks the destroyed road sections by what rebuilding each one
gives back: the estimated residents who get a shorter drive to the district hospital, the
minutes they save, and the residents whose road access returns. One click opens the evidence
behind a section: the Copernicus activation, the area, the satellite, the acquisition date and
the damage grade. Roads that nobody assessed are labelled "no observation"; the screen never
calls a road passable.

**The demo.** The valley of Stronie Slaskie and Ladek-Zdroj after the flood of September 2024.
Switching on the Copernicus damage layer shows N9 destroyed sections and three numbers: an
estimated N1 residents with a longer drive to the hospital in Klodzko, N2 extra minutes on
average, and N3 residents with no route to it in our model. The first section in the queue is N4
metres long; rebuilding it alone gives N5 residents a shorter drive and N6 their road access
back.

**What is real.** The damage grades, the population grid and the road network are real,
published data, combined by a pipeline written during the hackathon. Every number was computed
before the demo and is read from a file; the app runs without a network. Nothing is computed
live, and no result has been validated on the ground.

**Limits we state.** The residents are estimates from a population model for 2020. Sections
graded "Damaged" or "Possibly damaged", and roads nobody assessed, are treated as open. The
road network ends at the national border. The imagery behind the grades was taken eight and
ten days after the dam failed, so this is a tool for the recovery, not for the first night.

**What is new.** Maps of disaster damage exist, and so does routing around damaged areas. We
found no tool that answers the question of a repair crew: what does rebuilding this one
section give back. ReConnect is a new combination of existing open data and a standard routing
method, not a new algorithm.

**Who it is for.** We believe the user is the duty officer of a county crisis management
centre and the customer the crisis management department of the voivodeship office, with one
licence covering all its counties. Both are hypotheses we are testing with mentors. Our first
step costs them nothing: we ask Klodzko county for its 2024 reconstruction list, re-rank it
and compare the result with the order that was used.

**Next.** Copernicus published the same road damage grading after the Derna flood in Libya
in 2023. Between disasters, the same road graph can give planners a view, aggregated by place,
of which places depend on a single road link to the hospital.

### Link with the theme and with Challenge #2

Variant A text (a flood is accepted; other variants in docs/product/CONTINGENCY.md):

Challenge #2 is about conflicts, instability and humanitarian emergencies that disrupt public
services and infrastructure, where timely and trusted information is essential for response and
recovery. It asks for services that use Copernicus and Galileo data to support emergency
response and strengthen civil resilience during crises. ReConnect supports one decision of the
recovery: with few repair crews, which destroyed road section is rebuilt first. It covers two of
the scenarios the organisers give as examples: routing in a disrupted transport network and
tools for planning reconstruction. Our test case is a natural disaster in Poland, because it
could be checked against a real event during the weekend. The method needs only a road network
and damage graded from satellite imagery, whatever caused the damage.

### Use of space data, information, services and signals

- Copernicus Emergency Management Service, Rapid Mapping activation EMSR756 (flood in Poland,
  September 2024), activated on 13 September 2024 by the Polish National Centre for
  Coordination of Rescue Operations and Protection of Population. We use the grading products
  for the areas AOI18 Ladek-Zdroj and AOI19 Stronie Slaskie: road sections graded Destroyed,
  Damaged or Possibly damaged by Copernicus analysts. The imagery behind the grading is very
  high resolution optical imagery acquired for Copernicus by its Contributing Missions (N8:
  sensor and date, copied from the product list).
- GHSL population grid GHS-POP R2023A, epoch 2020, 100 m cells: the exposure data set of the
  Copernicus Emergency Management Service. It gives the estimated residents behind each road.
- Without the Copernicus grading there is no ranking: it is the input that decides which
  sections are closed.
- Galileo and EGNOS are not used in this prototype.
- Not space data: the road network from OpenStreetMap, dated before the flood.

Attribution lines: "Copernicus Emergency Management Service (© 2024 European Union),
[EMSR756] Stronie Slaskie: Grading" and "[EMSR756] Ladek Zdroj: Grading"; GHSL under CC BY
4.0 (Schiavina, Freire, Carioli, MacManus, doi:10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE);
"© OpenStreetMap contributors" (ODbL).

### APIs, SDKs, frameworks and libraries

From DECISIONS.md on 28 Nov. Add the map library and the pipeline libraries from DECISIONS.md
at the code freeze; list nothing that is not in that file.

- Interface: React, Vite, Tailwind CSS, TypeScript (MIT, Apache-2.0).
- API: FastAPI, Uvicorn (MIT, BSD).
- Checks, not shipped: oxlint, Vitest, Playwright, axe-core, pytest, httpx, ruff (MIT,
  Apache-2.0, BSD, MPL-2.0).
- Data: the three sources above, downloaded as files. No external API is called while the app
  runs.
- Hardware: none.

### Team and roles

| Role | Covers | Name and one line |
| --- | --- | --- |
| Data | Copernicus, OpenStreetMap and population data into the result file | OPEN |
| Algorithm and API | road graph, drive times, ranking | OPEN |
| Map and interface | the screen the duty officer uses | OPEN |
| Integration, product and pitch | scope, business case, submission | OPEN |

Coordinator and contact towards the organisers: OPEN. Say in one line each who covers the
business side and who covers design; the third criterion asks for technical, business and
creative skills.

### Links

- Video or screen capture: none yet.
- Repository: https://github.com/VeIskar/reconnect (private; the link is optional by the
  rules; whether to open it is a human decision, Q7).
- Live demo: none; the prototype runs locally and offline by design.

## Material still missing

| # | What | Needed for | Who | Status |
| --- | --- | --- | --- | --- |
| 1 | The real field list, copied from the project form | everything above | a member with a TAIKAI account, Saturday morning | OPEN |
| 2 | Members, Poland tag and Challenge #2 category checked on the project | eligibility (D10) | same | OPEN |
| 3 | The team coordinator | Rules of Contest | the team | OPEN |
| 4 | Names and one line per member; who covers business and design | team description, criterion 3 | each member | OPEN |
| 5 | Numbers N1 to N9 with their rows in data/MANIFEST.md | description, pitch | data area, then product | waits for the pipeline |
| 6 | Sensor and acquisition date as printed in the Copernicus product list | space data text, evidence card | data area | waits for the pipeline |
| 7 | Three screenshots of the demo flow on real data | description, deck | lead (T-11) | waits for integration |
| 8 | Screen capture of the demo, under two minutes | optional video; fallback for the live demo | OPEN | not started; no task covers it |
| 9 | Cover image (about 1360 by 255) and logo (about 300 by 300), no look-alike of an official logo | project page, if the form has the fields | OPEN | not started |
| 10 | Pitch deck as PDF | pitch; possibly the submission | OPEN | plan in PITCH.md |
| 11 | Final library list from DECISIONS.md | libraries text | lead | at code freeze |
| 12 | One quoted sentence from a practitioner or mentor | "Who it is for" | whoever asks Q12 to Q15 | Saturday |
| 13 | Answer to Q1 | challenge text, variant A, B or C | organiser | Saturday 9:00 |
| 14 | Decision: repository public or private | links | the team | OPEN |
| 15 | Does the road graph contain roads across the Czech border? | the last sentence of "Limits we state"; cut it if the graph does | data area | OPEN |

## Sunday, by the clock (human only)

1. 12:00: texts frozen, every slot filled or its sentence cut.
2. 12:30: paste into the form; check tag, category and members again.
3. 13:00: publish, or whatever step Q6 names as "completed".
4. 13:30: open the page from a second account and logged out; save a screenshot with the
   time into evidence/. The official deadline is 15:00.
