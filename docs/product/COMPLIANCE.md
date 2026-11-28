# Rules audit: ReConnect against the 12th CASSINI Hackathon

Written 28 Nov 2026, night. Checked once by a second reader against the source texts; its
corrections are in. Three groups, kept apart on purpose:

- **D: conditions.** Breaking one can remove the team or the application, whatever the score.
- **S: scored criteria.** What the jury gives points for.
- **R: recommendations and options.** Nobody is excluded or marked down by rule for skipping
  them.

Status of our project per line: **PASS** (met, with evidence), **OPEN** (a human or the
organiser has to confirm), **RISK** (met only if we act or if an answer goes our way).

## The five lines that matter most

1. D1: the TAIKAI entry is submitted with its required content and marked as completed before
   Sunday 15:00. OPEN.
2. D12: a flood is accepted as a Challenge #2 case. RISK until the organiser answers Q1, in
   writing if possible.
3. D10: every member is registered for Poland and the project carries the Poland tag and the
   Challenge #2 category. OPEN, check on the platform.
4. D6: a team coordinator is named. OPEN, nobody is named anywhere in the repository.
5. D4: nothing written before Friday 18:00 enters the repository. PASS today, stays a habit.

## Sources read

| Id | Source | State | Read |
| --- | --- | --- | --- |
| T-OV | TAIKAI, Overview tab of this edition | last edited 16 Nov 2026 | text of 28 Nov, 01:00; edit date from the page on 28 Nov, 02:20 |
| T-RU | TAIKAI, Rules tab | last edited 28 Sep 2026 | same |
| T-CA | TAIKAI, Categories tab | the public view shows the three challenge names only | public view on 28 Nov; the text behind the login was pasted by a team member on 28 Nov and cannot be re-read |
| T-TL | TAIKAI, Timeline tab (Europe/Warsaw) | | 28 Nov |
| T-FAQ, T-PR | TAIKAI, Faqs and Prizes tabs | last edited 13 Jul 2026 | 28 Nov |
| W-HOME | cassini.eu/hackathons, home page with the three challenges | | copy of 28 Nov, 00:47 |
| W-105 | cassini.eu/hackathons/node/105, the longer description of the edition | | copy of 28 Nov, 01:01 |
| RoC | "Rules of Contest for the Cassini Hackathons Prize Contest, After Corrigendum 1", the document T-OV and T-RU link as "the full set of rules" | file of 2024-09; its text speaks of "four Cassini Hackathons" and its schedule lists editions 7 to 10 only | full text, 28 Nov |
| PB | Participant Playbook, 12th edition | file of 2026-10 | full text |
| PL | Warsaw page, cassini.eu/hackathons/poland | | copy of 26 Nov |
| GD | Application Guide for local organisers, update of 2 Dec 2025 | written for organisers, not for participants | relevant passages |
| BDP | Business Design Playbook | file of 2024-11, not specific to this edition | pitch pages |
| MAIL | E-mail of the local organiser | known only as retold by the team lead | not seen |

Addresses: https://taikai.network/cassinihackathons/hackathons/space-for-peace-resilience
(tabs `/rules`, `/categories`, `/timeline`) and
https://www.cassini.eu/hackathons/sites/default/files/2024-09/Rules%20of%20Contest%20-%20Cassini%20Hackathons%20Prize%20after%20Corrigendum%201.pdf

Not read: TAIKAI behind the login (the project form), Discord, any corrigendum published
after these copies were taken.

## D. Conditions: what can remove us

| # | Condition | Source, quoted | Our status |
| --- | --- | --- | --- |
| D1 | Submitted on the platform, before the deadline, marked as completed, with the required content | RoC 3.2.2: "Only applications submitted by the deadline ... and marked as completed on the dedicated platform by the established deadline, will be considered as eligible and evaluated". The platform "shall be the only admissible means for submission". Deadline: 29 Nov, 15:00 (T-TL, PL, PB p27). The content is listed under "Required content" below. | OPEN. What "completed" means on TAIKAI (published, or a separate step) is not known: Q6. Own deadline 13:30; RoC: "Teams are encouraged to submit their applications before the deadline in case any IT issues arise". |
| D2 | Every member is eligible | T-RU: "You must hold a nationality in the European Union (any country) or in a non-EU country associated with Horizon Europe (or in ongoing negotiations for an association) and be 18 years or older". RoC 4.1: natural persons qualify when "they are nationals of one of this country", and "must be at least of 18 years of age by the date of submission of the application". | OPEN: each member confirms. The guide for organisers speaks of residence instead (X8). |
| D3 | Team of 3 to 8, formed in time | T-RU: "All teams must have at least 3 team members and can go up to a maximum of 8 members." T-OV: "Teams have to be built before the start of the Hackathon Weekend (27 November 2026)." | PASS on the count (four people), if all four are on the TAIKAI project (D10). OPEN if anyone joined after Friday 18:00 (X9). |
| D4 | Fresh code | T-RU: "all code must be created by the team, during the Hackathon Weekend. But you are permitted to use publicly available or openly licensed APIs, SDKs, frameworks and other software libraries ... Any software development tools and/or programming language can be used." | PASS: the first commit is 27 Nov, 19:03 CET, after the 18:00 start (`git log --reverse`). Dependencies and licences are in DECISIONS.md. Keep it so: the trial scripts of the research (docs/RESEARCH.md sections 8 and 11.1) stay outside the repository and are not copied in; the pipeline is written here. One point of interpretation of this rule is raised with the organiser in person and tracked outside the repository. |
| D5 | One application per participant, one team per person | RoC 3.2.2: "Each participant (team/individual) can submit only one solution and each participant can be part of only one team." | OPEN: each member confirms they are on no other project. |
| D6 | A team coordinator is named | RoC 4.1: "Each team must appoint a team coordinator to serve as the point of contact and referent to represent the team towards EUSPA." RoC 3.2.3: a prize "will be paid to the team member whose information is provided in the Financial Identification Form", which carries "the information of the team coordinator". | OPEN: decide who, knowing that a prize would be paid to that person's account; write the name on the TAIKAI page. |
| D7 | Conduct | T-RU: "Activities promoting or related to alcohol, tobacco, religion, politics, intolerance, violence, firearms, pornography, obscenity, gambling, or illegal drugs are not accepted at the hackathon. Participants engaging with any alike, will be explicitly excluded from the hackathon. Sexual language and imagery are not appropriate on our platforms." | PASS for the flood. RISK for any conflict scenario: humanitarian and reconstruction wording only, no blame, no military language, no weapons imagery (docs/product/CONTINGENCY.md, variant C). |
| D8 | No member falls under the exclusion criteria | RoC 4.2: situations of Articles 136 and 141 of the EU Financial Regulation; "employees of EUSPA, EUSPA contractors and their employees providing services to the EUSPA, employees of European Commission ... and European Space Agency ..., EC and ESA contractors and their employees working in the EGNSS and Copernicus space sector and/or immediate family members"; "beneficiaries of other European Union funding for the same action"; persons under EU restrictive measures. | OPEN: each member checks their employer and family against the list. It applies from the day of submission. It is verified by a Declaration of Honour for the first five teams of the European final, and EUSPA may check "more participants, when and if necessary" (RoC 4.3). |
| D9 | Not security-sensitive | RoC 8.8: "Applications that are to security-sensitive cannot be awarded a Prize." | PASS: public data only, and the ranking covers sections already destroyed. For the preparedness extension the team lead set a limit: no ranking of how vulnerable real bridges are and no list of infrastructure whose loss would do the most harm; aggregates by place only (docs/RESEARCH.md 11.1). Where the line is: Q14. |
| D10 | Registered, same location, right tag and category | T-OV: registration closed on 20 Nov, 14:00 CET, "this applies to both you AND your teammates". PB p36-38: "All team members need to be registered on the TAIKAI platform and registered to the challenge"; "All team members must be registered to the same hackathon location. All projects must have the correct tag (hackathon location)"; "select the hackathon challenge you are addressing". | OPEN: open the project on TAIKAI and check four members, tag Poland, category "Challenge #2: Space-enabled crisis response and civil resilience". |
| D11 | English | RoC 3.2.2: "The language of the platform is English." GD: "The project summaries, prototypes, and pitch presentations that the teams submit must be in English as well." | PASS: the screen and every text are English (DESIGN.md "Text"). The language of the spoken local pitch is not stated: Q4. |
| D12 | The project tackles one of the challenges | GD, a document for local organisers: "Only teams that consist of at least three participants, with at least one business and one technical profile, and tackle a problem within one of the challenges can take part in the hackathon." T-OV and RoC 4.5 treat fit as a scored criterion, not as a gate. | RISK: a local organiser may read challenge fit as a condition. Our case is a flood; the home page wording is written around conflict (X2). An answer to Q1 settles it for the local round only, so get it in writing (Discord or e-mail). The formal route of the rules, a written request to EUSPA "six (6) working days before the deadline" (RoC 6), has passed. The same sentence asks for a business profile in the team: OPEN, name who that is (S3). |
| D13 | No false information | RoC 8.5: the prize may be withdrawn if "false information, fraud or corruption was used to obtain it". | PASS by method: no number goes into the pitch or the TAIKAI page without a row in data/MANIFEST.md; trial figures and sample data are labelled as such. |
| D14 | The solution uses data or services of the EU space programmes | RoC 2: "The proposed solutions shall make use of the services and data from the EU space programs (i.e. Galileo, Copernicus, Govsatcom etc.) and promote synergies among them." | PASS through Copernicus. "Synergies among them" is not met and not claimed: Q2. |

Not a condition anywhere, although the wording could suggest it: using Galileo or EGNOS in
addition to Copernicus (S1), a video (R2), a public repository (R3).

## Required content of the application

RoC 3.2.2 lists what "shall be part of the project page on the platform and shall be submitted
as part of each application". Treat the unconditional items as part of D1. How the TAIKAI form
of this edition asks for each one is not confirmed (Q6). RoC 4.3 lets EUSPA ask for missing
documents, but that is EUSPA after the finals, not the local jury on Sunday: do not count on
it. Drafts are in docs/product/TAIKAI-SUBMISSION.md.

| Item | Wording | Our draft |
| --- | --- | --- |
| Summary | RoC: "A short summary of the project (max 2 pages)" | ready, numbers pending |
| Coordinator | RoC: "Identification of the team coordinator" | OPEN |
| Team | RoC: "Description of all team members with brief information and their roles in the team" | roles ready, names and one line each OPEN |
| Challenge link | RoC: "Explanation of the link with the theme of the Local Hackathon and with (at least) one of the challenges" | ready, depends on Q1 |
| Space data | RoC: "The explanation of the use of Space data, information, services and signals" | ready |
| Libraries | RoC: "Any APIs, SDKs, frameworks or other software libraries used in the project" | ready from DECISIONS.md, pipeline libraries pending |
| Video | RoC: "If available, a link to a video or screen capture representing the prototype" | conditional by the text; not started |
| Hardware | RoC: "Any unique hardware used in the project, if any" | none |
| Repository | RoC: "Optionally, a link to the GitHub repository with the open-source code" | optional; the repository is private: OPEN |
| Prototype and pitch presentation | GD only: "all teams are required to submit a summary of their project, the prototype they worked on and their pitch presentation" | OPEN: where and in which form is not known (Q6). With no video and a private repository the page would show no prototype at all, so the screen capture is worth making (R2) |

## S. Scored criteria: what earns points

T-OV, section 6: "Both at the local level and the European level your solutions will be judged
against three simple criteria." RoC 4.5 scores each from 0 to 5, 15 points at most; a tie is
broken by Relevance, then by Innovativeness. RoC 4.3: "The documents submitted as part of the
applications will be evaluated", so the TAIKAI page is judged material, not a formality.

| # | Criterion | Wording | Where we stand | Gap to close |
| --- | --- | --- | --- | --- |
| S1 | Relevance, 33% | T-OV: "Does the project address one of the hackathon's three challenges? Does the project make use of Copernicus, Galileo and/or EGNOS data and signals?" RoC: "Relevance of the prototype and business idea to the hackathon theme/challenge". | Second question: strong. The decision on screen cannot be made without the Copernicus EMS grading; GHSL is the exposure data set of the same service; the evidence card names sensor and date. First question: arguable. Routing in a disrupted road network and planning reconstruction are named scenarios; the trigger here is a flood, not a war. | One sentence early in the pitch that ties the flood to words of the public challenge text (W-105: "humanitarian emergencies", "response and recovery", "civil resilience during crises"). The answer to Q1. A prepared answer on imagery from Contributing Missions (Q3) and on Galileo (Q2, Q10). |
| S2 | Innovativeness, 33% | T-OV: "How innovative is the idea compared to products/services that are already on the market? Is there potential for a viable business case?" RoC: "Innovativeness of the prototype and value created for future users and customers". | A new combination, not a first: the counterfactual "what rebuilding this one section gives", per resident and minute, with the evidence one click away. Existing tools stop at damage extent or at detours (docs/RESEARCH.md sections 1 and 10). | The business half is the weak one: user, customer and price are assumptions (docs/product/BUSINESS-CASE.md). One sentence from a practitioner would turn an assumption into evidence (Q12, Q13, Q15). Never say "first" or "only". |
| S3 | Quality of the team, 33% | T-OV: "Do the technical, business and creative expertise of the team members match the needs of the project?" | Four roles: data, algorithm and API, map and interface, integration and product. | Say who covers business and who covers design, by name, in the pitch and on TAIKAI. One line per person on why they fit this project. OPEN: the human writes it. |

## R. Recommendations and options

| # | Item | Source | Our choice |
| --- | --- | --- | --- |
| R1 | The five example scenarios of Challenge #2 | PB p8: "These scenarios are provided only as examples" | We match two of them in substance (routing in disrupted networks, reconstruction planning). |
| R2 | Video of the prototype | RoC 3.2.2: "If available" | Make a short screen capture: it is the only way the page shows the prototype, and it is the fallback for a failed live demo. |
| R3 | Public repository | RoC 3.2.2: "Optionally"; PB p16: "Hackers are invited to share their code" | Human decision; the repository is private today. |
| R4 | Galileo or EGNOS in the product | T-OV: "and/or" | Not in the pipeline. Say so plainly; one roadmap sentence at most (docs/RESEARCH.md sections 2 and 11.3). |
| R5 | Business Design Playbook, its worksheets, the 10 slide deck | PB p16 links it; BDP sets no rule | We take its five-part pitch (Problem, Promise, Proof, Profit, Passion; BDP p30). |
| R6 | Copernicus Data Space Ecosystem, ESA APEx, FlyPix | PB p15-24: offered tools | Not needed: we use published Copernicus EMS products. |
| R7 | Slides in a CASSINI template | GD lists branded templates among examples of what organisers "may include"; nothing asks teams | Ask (Q4). |
| R8 | Showing commitment to continue | GD: "A scoring matrix is defined to assist the local evaluators ... There will be an important focus on teams' commitment to move forward with their idea following the event." It is not one of the three criteria, but it may weigh inside the matrix. | A closing line of the pitch on the next six months (pilot proposal in docs/product/BUSINESS-CASE.md). Only if the team means it. |

## Obligations that come with taking part and with winning

- By registering, participants accept the Rules of Contest (RoC 8). RoC 8.9: "the applicant
  shall be liable in the event of a claim relating to the activities carried out in the
  framework of the contest". Intellectual property stays with the participants (RoC 4.6).
- If we win the local round: the European final is "a live pitching challenge to be held in
  English", online, on 2 Dec at 18:00 (RoC 3.2.3, T-TL).
- The first five teams of the final send, within five working days, a Declaration of Honour
  and a Legal Entity Form with an identity document for each member, and one Financial
  Identification Form for the coordinator (RoC 3.2.3).
- Winners accept checks and audits by EUSPA, OLAF and the Court of Auditors, and the
  publication of their name, locality and prize amount; EUSPA may publish the team name and a
  description of the application (RoC 8.1). They show Galileo, Copernicus or EUSPA branding in
  marketing material (RoC 4.6).

## Where the sources disagree

| # | Topic | Version A | Version B | What we do |
| --- | --- | --- | --- | --- |
| X1 | Start of the local pitch | 15:05 CET (PL, PB p27) | 16:00 "Local Pitch Contest and Awards Show" (T-TL) | Be ready at 15:05. Ask: Q5. |
| X2 | Challenge wording | W-HOME: "War and instability ... map conflict damage ... creation of routes for goods and people using Galileo" | W-105: "Conflicts, geopolitical instability, and humanitarian emergencies ... to improve situational awareness, support emergency response, and strengthen civil resilience during crises". T-CA behind the login is a longer text of the same kind (pasted, not re-read) | T-OV sends readers to cassini.eu "for full challenge descriptions", and RoC 3.2.1 says the challenges are published there. So build the fit sentence from W-105, which anyone can open, and use the TAIKAI text as support only. Ask Q1 anyway. |
| X3 | Space data | W-HOME and W-105: "Copernicus and Galileo" | T-OV criterion: "Copernicus, Galileo and/or EGNOS" | The criterion is what is scored. Ask Q2. |
| X4 | Which edition the Rules of Contest cover | Its schedule ends with the 10th edition | T-RU of the 12th edition calls it "the full set of rules" | Treat it as binding. No newer file was found. |
| X5 | Minimum age | "18 years old or older at the start of the Hackathon" (T-OV) | "at least of 18 years of age by the date of submission" (RoC 4.1) | No effect on adults. |
| X6 | Team profile | "at least one business and one technical profile" (GD) | no such rule on TAIKAI | Name the business profile anyway (S3). |
| X7 | Results | 18:00 "Winners Announcement" (PL, PB p27) | part of the 16:00 step (T-TL) | Follows X1. |
| X8 | Nationality or residence | nationality (T-RU, RoC 4.1) | GD: participants "must reside either in the European Union ... or in the non-EU country associated with Horizon Europe" | Each member checks both. |
| X9 | When teams are formed | "before the start of the Hackathon Weekend" (T-OV) | "form teams before and during the event" (T-FAQ, about matchmaking by local organisers) | Matters only if someone joined after Friday 18:00; then ask. |
| X10 | Individuals | RoC speaks of "team/individual" participants | at least 3 members (T-RU) | No effect on a team of four. |
| X11 | Fresh code | "created by the team, during the Hackathon Weekend" (T-RU) | "all code must be written at the hackathon or publicly available" (GD) | Follow the stricter T-RU. |
| X12 | Demo Day hour | 18:00 Europe/Warsaw (T-TL) | "18:00 (CEST)" (PB p42) | In December Warsaw is on CET; confirm only if we qualify. |

## What a human has to confirm on Saturday morning

1. On TAIKAI: four members on the project, tag Poland, category Challenge #2 (D10, D3).
2. In the team: nationality, residence and age (D2, X8), no second team (D5), employer and
   family against the exclusion list (D8), the coordinator (D6), who is the business profile
   (D12, S3).
3. With the organiser: Q1 to Q8 in QUESTIONS.md; the answer to Q1 in writing.
