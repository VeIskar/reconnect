# Research notes for the pitch and the hard questions

Sections 1 to 6 are the notes of 27 Nov 2026, evening. Sections 7 to 13 add the findings of
the night of 27/28 Nov. Read section 7 first: it says what was computed, what was only checked
at a source and what is an assumption.

Status in sections 1 to 6: **checked** = the page was opened and the text read; **open before
use** = seen only in search results, click the link and read it before it goes on a slide.

Status in sections 7 to 13: **[S]** read at the source by the research session; **[P]** read
again by the product track on 28 Nov; **[A]** reported by a research helper that opened the
page, not re-read; **[N]** not verified (search result or memory); **[U]** text pasted by a
team member from a page only a logged-in participant can see.

## 1. What is new, and what is not (criterion Innovativeness)

Already exists, do not claim it as ours:

- Routing around blocked roads with Copernicus EMS data as avoid areas: openrouteservice and
  the HeiGIT Disaster Portal. checked:
  https://giscience.github.io/openrouteservice-workshop/usecases/disaster_portal.html
- Copernicus EMS flood data on a Polish crisis map: the national geoportal added EMSR756
  data to its "Zarzadzanie Kryzysowe" module through the Copernicus EMS API. checked:
  https://www.geoportal.gov.pl/aktualnosci/biezace-dane-powodziowe-z-programu-copernicus-dostepne-w-module-zarzadzanie-kryzysowe-w-serwisie-www-geoportal-gov-pl/
- Research on lost hospital access after floods and on which roads to restore (Cyclone Idai,
  Pakistan, Delaware, Georgia). open before use:
  https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9559768/ , https://arxiv.org/abs/2202.00292v1
- Flood impact analysis in commercial GIS suites (Esri Flood Impact Analysis). checked:
  https://doc.arcgis.com/en/arcgis-solutions/latest/reference/introduction-to-flood-impact-analysis.htm

What Copernicus EMS itself stops at: the grading product gives damage grades for buildings,
transportation, facilities and land use; the Rapid Mapping portfolio lists no accessibility
or prioritisation product. checked:
https://mapping.emergency.copernicus.eu/about/rapid-mapping-portfolio/
(The Risk and Recovery Mapping portfolio was not read: do not say "EMS offers no
prioritisation at all".)

The sentence we can defend:

> Copernicus tells you which road sections are destroyed. ReConnect turns that list into a
> repair queue: which single section gives the most residents a shorter drive to the
> hospital, and by how many minutes, with the satellite evidence one click away.

Never say: "first", "only", "nobody does accessibility after floods", "routing around
damage is new".

## 2. Is this really Copernicus? (criterion Relevance)

- Copernicus EMS imagery is "provided through Copernicus, encompassing both Sentinel missions
  and the Copernicus Contributing Missions". checked:
  https://mapping.emergency.copernicus.eu/about/using-of-earth-observation-data/
- Contributing Missions include "commercial Very High Resolution (VHR) optical and radar
  mission operators"; the activity "is implemented by ESA as an entrusted entity on behalf of
  the European Commission". checked:
  https://www.esa.int/Applications/Observing_the_Earth/Copernicus/Copernicus_Contributing_Missions
- VHR1 (1 m or finer) is "Ideal for detailed assessments of damage to infrastructure".
  checked: same EMS page as above.
- EMSR756 was activated on 13 September 2024 at 12:50 UTC by the Polish National Centre for
  Coordination of Rescue Operations and Protection of Population. checked: Information
  Bulletin 173,
  https://mapping.emergency.copernicus.eu/news/information-bulletin-173-the-copernicus-emergency-management-service-monitors-floods-in-central-and-eastern-europe/
  (the bulletin says "12 AoIs" in the text and lists 20 in its table: do not quote a count).

- GHSL is part of the service: "The GHSL are the core data set of the Exposure Mapping
  Component under the Copernicus Emergency Management Service." checked on 26 Nov by the
  research session: https://data.jrc.ec.europa.eu/dataset/2ff68a52-5b5b-4a22-8f40-c41da8332cfe

Sentence for the presenter:

> The damage grades come from the Copernicus Emergency Management Service, activated by
> Poland's own rescue coordination centre. Its very high resolution imagery is procured by ESA
> for the European Commission as Copernicus Contributing Missions. The population grid is
> GHSL, also a Copernicus EMS product.

The sensor name and date of each product go on the evidence card, read from the EMS product
list, not from memory.

Galileo, said honestly: "Galileo is not in our pipeline today. A field crew confirming a
repaired section could send an authenticated position with Galileo OSNMA." OSNMA was declared
operational on 24 July 2025 (checked:
https://defence-industry-space.ec.europa.eu/galileos-osnma-authentication-service-now-operational-2025-08-25_en ).
The Galileo Emergency Warning Satellite Service is still under development: do not rely on it.

## 3. Facts of the event (for the opening)

- Klodzko county managed 661.9 km of roads with 307 bridges and 1,879 culverts before the
  flood; about 178 bridges (58%) already needed repair. checked: Sejm interpellation 2574,
  16 April 2024, https://api.sejm.gov.pl/sejm/term10/interpellations/2574/body
- Dolnoslaskie: at least PLN 5 billion in losses (preliminary), several hundred kilometres of
  roads damaged and more than 100 bridges torn away or damaged. checked: PAP via Bankier,
  13 Oct 2024,
  https://www.bankier.pl/wiadomosc/Dolny-Slask-podsumowuje-powodziowe-straty-minimum-5-mld-zlotych-8828167.html
- 15 September 2024: the dam of the dry reservoir in Stronie Slaskie failed; water hit
  Stronie Slaskie, Ladek-Zdroj and Radochow. open before use:
  https://www.rmf24.pl/raporty/raport-powodz-w-polsce-2024/fakty/news-przerwana-tama-w-stroniu-slaskim-starosta-klodzka-pod-lupa-s,nId,7877501
- Ladek-Zdroj: roads impassable and nearly all bridges swept away; Stronie Slaskie cut off
  for several days, meals flown in by helicopter on 17 September. open before use:
  https://forsal.pl/kraj/bezpieczenstwo/artykuly/9605808,kataklizm-w-kotlinie-klodzkiej-stronie-slaskie-i-ladekzdroj-odciete.html
  , https://pck.pl/en/polski-czerwony-krzyz/aktualnosci/2024-09-17-najnowsze-dzialania-pck-w-regionach-dotknietych-powodzia
- Government aid for Klodzko county by May 2025: PLN 135 million, including 55 bridges,
  footbridges and culverts and 22 road sections. open before use:
  https://wartowiedziec.pl/zarzadzanie-przestrzenia/76400-mosty-drogi-kanalizacja-rusza-wielka-odbudowa-dolnego-slaska
- The hospital in Klodzko kept working during the flood (only Nysa was fully evacuated).
  open before use:
  https://www.pap.pl/aktualnosci/szpital-w-nysie-jedyny-w-calosci-ewakuowany-placowka-w-klodzku-dziala-w-normalnym

Not found: an official total of road damage for the county, and how long each village was
cut off. Do not add the figures above together.

## 4. Who decides and who pays (criterion Innovativeness, business case)

- How the repair order is set today: damage commissions write loss protocols (road, section,
  estimated cost) and grants follow the protocol. No population-access criterion was found
  in the guidelines. open before use:
  https://www.gov.pl/web/uw-opolski/usuwanie-skutkow-powodzi-z-wrzesnia-2024-r-w-infrastrukturze-komunalnej
  This replaces the SPEC assumption "phone reports and a plain map": ask a mentor which one
  is closer to practice.
- Road managers differ by road class (gmina, county, voivodeship, national), so one valley
  has several owners and nobody ranks across them. open before use:
  https://www.gov.pl/web/gddkia/kto-jest-kim-na-drogach-krajowych
- Most defensible customer: the voivode's office (crisis management department). It already
  compiles the lists of damaged roads, allocates reserve funds and runs the civil protection
  funding calls. Counties are the users.
- Money: the civil protection act of 5 December 2024 sets funding of at least 0.3% of GDP a
  year; the 2026 call of the civil protection programme had PLN 255.3 million, counties can
  apply through voivode offices. Whether software is an eligible cost was not confirmed.
  open before use: https://www.gov.pl/web/olioc/pytania-i-odpowiedzi
- Market size line: 16 voivodeships, 380 county-level units in Poland. open before use:
  https://stat.gov.pl/statystyka-regionalna/jednostki-terytorialne/podzial-administracyjny-polski/
- Pilot proposal: with the Klodzko county office and the voivode's office, rank the 22 road
  sections and 55 structures of the 2024 reconstruction list by restored access, and compare
  with the order actually used.
- A Supreme Audit Office report on the September 2024 flood (D/25/507) covers the Klodzko
  county office; it could not be read. Open it before quoting anything from it.

## 5. What earlier CASSINI winners looked like

- Crisis-related entries that placed: FoodSafe (6th edition, food storage risk from satellite
  data), NumantIA (8th edition, prioritising intervention nodes for emergency response),
  Avalanche Detectors (10th edition winner, Sentinel-1 and Sentinel-2). checked:
  https://www.euspa.europa.eu/newsroom-events/news/8-cassini-hackathon-winners ,
  https://www.euspa.europa.eu/newsroom-events/news/meet-10th-cassini-hackathon-winners
- A Polish team won the 11th edition. checked:
  https://www.euspa.europa.eu/pressroom/in-the-news/orbit-water-tap-11th-cassini-hackathon
- One participant's account says the jury judged the slides, not the prototype. open before
  use: https://dev.to/adamgazdiev/lessons-beyond-code-my-first-hackathon-experience-at-cassini-2737

## 6. Questions this leaves for a mentor

Now Q12, Q15 and Q3 in QUESTIONS.md, which holds the full list in asking order.

1. Is the repair order after a flood really set by damage protocols, and who ranks across
   road owners?
2. Would a voivode's office buy this, or would it come through the national geoportal?
3. Is the Copernicus Contributing Missions answer enough for the jury, or should a Sentinel-1
   layer be on screen as well?

## 7. Computed, checked or assumed (read this first)

| Kind | What it covers | May it be said to the jury? |
| --- | --- | --- |
| Product output | Nothing yet. On base `c7e1f17` data/processed is empty and data/MANIFEST.md has no rows. Every number in backend/fixtures and in SPEC.md "Field contract" is hand-written sample data. | No number until the pipeline writes it and data/MANIFEST.md carries its row. |
| Trial computation | Section 8: feature counts for the valley, the Kherson test, the Derna test. Section 11.1: the preparedness backtest. Run on 27/28 Nov by the research session with throwaway scripts kept outside this repository, on files it downloaded itself. Not reviewed, not reproduced by the product track, not the pipeline. | Only as "in a trial run" and only after the data area reproduces the figure or the human accepts it. Never on a slide as a product result. |
| Catalogue check | Section 8.3 and 8.5, section 2: what the public Copernicus EMS catalogue lists (activations, products, sensors, dates). Reading a list, no computation. | Yes, with the source named. |
| Source check | Rules, criteria, dates, precedents: sections 9, 10 and docs/product/COMPLIANCE.md. | Yes for [S] and [P]; [A] and [N] lines are opened and read first. |
| Hypothesis | Section 11 (the extensions themselves; nothing is built), the customer and price in docs/product/BUSINESS-CASE.md, "phone reports and a plain map" in SPEC.md. | Only worded as an assumption or a proposal. |

No code from the trial scripts is in this repository, and none may be copied in: the rules
ask for code written by the team during the weekend, and the scripts are exploration, not
product (docs/product/COMPLIANCE.md, D4).

## 8. Scenario checks (night of 27/28 Nov)

### 8.1 Klodzko valley, EMSR756 AOI18 and AOI19: the main scenario, kept

Trial computation [S]: the layer `transportationL` holds 117 features graded Destroyed
(4.8 km), 159 Damaged (10.3 km) and 305 Possibly damaged (18.8 km). These are features of the
EMS layer, not the "sections" of SPEC.md (a section is a run of touching Destroyed features),
so the ranked list will be shorter than 117. The pipeline has to reproduce the counts.

Catalogue check [P]: the grading of AOI19 Stronie Slaskie comes from WorldView-3 imagery of
23 Sep 2024, 09:44, and its first monitoring product from GeoEye-1 imagery of 25 Sep 2024,
09:59; the grading of AOI18 Ladek Zdroj from the same GeoEye-1 pass. The dam failed on 15
Sep, so the grades describe the valley eight and ten days later: the product serves the
repair queue of the recovery phase, not the first night. The activation itself dates from
13 Sep 2024, 12:50 UTC.

### 8.2 Kherson, Kakhovka dam, June 2023: negative

Input: Sentinel-1 flood masks from Global Flood Monitoring, right bank of the Dnipro.

Trial computation [S]:

- 13 June 2023: 2.8 km of roads under the mask; 33 settlements and 17,465 estimated residents
  lose road access.
- The whole effect hangs on one road of 510 m. The other 13 corridors give zero benefit when
  reopened, so there is no ranking to show.
- The radar exclusion mask covers 63% of the road kilometres. Only 4 of the 21 products have
  usable pixels.

Conclusion: a radar flood mask does not see roads in built-up areas, and a flood extent says
"potentially impassable", not "destroyed". The ranking needs road sections graded by analysts,
which is what the Copernicus EMS grading product provides. This is an argument for our data
choice and may be said in one sentence (section 10, "sentences that hold").

Context found earlier and not used: WHO reported interrupted care after the dam was destroyed
and UNOSAT published a Sentinel-2 flood extent (product 3636) [N, links in the team notes of
27 Nov, not re-read].

### 8.3 Ukraine, war damage to roads and bridges: no usable data

- The public Copernicus EMS catalogue lists 1,071 activations. Seven mention Ukraine: floods
  (EMSR444, 2020; EMSR445), fires (EMSR435 Chernobyl, 2020; EMSN075), ground deformation
  (EMSN030, EMSN064) and salt mining (EMSR182). None covers war damage [S][P, the saved
  catalogue file was filtered again on 28 Nov].
- No open data set says which roads and bridges are destroyed, with a location and a date
  [A]. UNOSAT and the ETH Zurich damage map (Sentinel-1, CC BY 4.0) cover buildings [A].
  OpenStreetMap carries two to five "destroyed bridge" tags per oblast, undated [A].
- What would be possible: a hand-made list of five to eight crossings (the Desna bridge in
  Chernihiv, the Irpin bridges, 2022). Its input would be press reports, not a satellite
  observation, so it would not show Copernicus as the source of the decision.
- Not known: whether restricted Copernicus EMS activations exist for Ukraine for authorised
  users (QUESTIONS.md Q11).

Conclusion: a direct war-damage scenario cannot be built on open Copernicus evidence this
weekend. docs/product/CONTINGENCY.md, variant C, says what we do if the organiser asks for one.

### 8.4 Derna, Libya, September 2023, EMSR696 AOI01: conditional

What holds:

- Same product type and layer as the valley: a grading product with `transportationL` and the
  same columns [S]. Image: Pleiades, 13 Sep 2023, 09:13 [S][P]. The activation text says:
  "massive destruction to the buildings and all the bridges on Derna valley" [S][P].
- Trial computation [S]: 89 features Destroyed (19.3 km), 13 of them bridges; 21 Damaged
  (4.1 km); 238 Possibly damaged (51.5 km). 99.8% of the Destroyed kilometres match the
  OpenStreetMap network.
- Trial computation [S]: 69,295 estimated residents in the area (GHSL, epoch 2020); 43,943
  (63%) have no route to the hospital on the east side of the wadi.

Limits, each one a reason not to promise Derna:

1. The result is close to all-or-nothing. Only 4 of 14 sections give any benefit when rebuilt
   alone. Our product is a ranking; here there is almost nothing to rank.
2. The top section, 120 m, restores access for 40,239 people in the trial run, but it lies on
   the crest of the collapsed dam. "Rebuild 120 m" would mean "rebuild the dam". Said on stage
   without that caveat it is a false promise.
3. Which hospital worked after the flood is not verified. The target was assumed.
4. The population grid is a model for 2020. Thousands of people died or left; "estimated
   residents" overstates who was there afterwards.
5. It is a natural disaster in a country affected by conflict, not war damage. It answers
   "humanitarian emergency", not "map conflict damage".
6. No user, customer or pilot partner: the business case stays in Poland.
7. It is a second scenario. SPEC.md has one, and the demo flow, the acceptance test and the
   texts on screen name the valley.

GO and NO-GO criteria: docs/product/CONTINGENCY.md, "Derna".

### 8.5 Other activations in countries affected by conflict (catalogue only, nothing computed)

Grading products exist for EMSR750 Sudan (Arba'at dam collapse, 2024), EMSR753 Nigeria (Borno,
Maiduguri, 2024), EMSR798 Myanmar (earthquake, 2025) and EMSR839 Afghanistan (2025) [S]. Road
layers, matching to OpenStreetMap and targets were not looked at.

## 9. Two rule questions no document settles

Full audit: docs/product/COMPLIANCE.md.

**Is a historical flood acceptable, or must the case be a conflict?** Nowhere decided.

- For: the public description of the edition (cassini.eu/hackathons/node/105) names
  "humanitarian emergencies", "response and recovery" and "civil resilience during crises" [P];
  the longer text on the TAIKAI Categories page says the same [U]. Fit is scored under Relevance
  [P]. The scenarios in the playbook are "provided only as examples" [P].
- Precedent [A]: 5th edition (Defence and Security), European top three: Hiris Guider
  (evacuation, wildfire risk), FireWatch (wildfires), UIS (unexploded ordnance after
  conflict). 8th edition (defence theme): NumantIA on the podium with "disaster scenarios".
- Against: the cassini.eu text opens with "War and instability" and lists "map conflict
  damage" [S]; the playbook speaks of "Ukraine and other conflict-affected regions" [P]; the
  11th edition named floods and the 12th names them nowhere [A]; the local pages of Prague and
  Romania restate the challenge towards conflict [A]; the Warsaw page gives the war and
  airspace violations as its local relevance [P]; the guide for local organisers lets only
  teams "tackle a problem within one of the challenges" take part [P].

**Is Copernicus enough without Galileo and EGNOS?** Very likely yes.

- For: the criterion reads "Copernicus, Galileo and/or EGNOS data and signals" [P]. Precedent
  [A]: Avalanche Detectors (European winner, 10th edition) used Sentinel-1 and Sentinel-2
  only; Hiris Guider used no Galileo.
- Against: the challenge text says "Copernicus and Galileo" [S][U]; the Rules of Contest ask
  to "promote synergies among them" [P].

Only the organiser can settle either one: QUESTIONS.md Q1 and Q2.

## 10. Originality: a new combination, not a first

Verdict [A]: never say "first" or "only".

- Closest predecessor: NumantIA (8th edition, European podium, 2024) ranks intervention points
  after a disaster from Copernicus data (radar and optical), population density and a graph of
  roads, bridges and hospitals, for the military and civil protection. Its project page shows
  no "what rebuilding this one section gives" and no minutes to a hospital [A, page not
  re-read].
- Castopini / Synoptis (11th edition, not a winner) removes roads flooded according to
  Sentinel-1 from routes [A].
- Market: ICEYE Flood Insights and Kontur Disaster Ninja stop at damage extent and counts;
  HeiGIT REER is detour routing at proof-of-concept stage. The helper found no product that
  ranks repairs by population access [A].
- Science: Koks et al. on critical road sections for access to health facilities (Georgia)
  [N], to read before the pitch. The Cyclone Idai study measures criticality without
  population weights [A].
- Pattern among winners, weak evidence [A]: a named institution as the user, one sentence
  about money (Viadrus, Poland, 11th edition, with the Wroclaw waterworks), Copernicus data
  named as the core, a narrow product.

Sentences that hold:

> Copernicus tells you which roads are destroyed. We tell the duty officer which one to
> rebuild first.

> It is not a criticality score. It is a counterfactual: the minutes people gain if this one
> section is rebuilt.

> A radar flood mask cannot do this: in our Kherson test it hid most of the road network. The
> queue needs sections graded by Copernicus analysts. (Only after the human accepts the trial
> run as the basis; say "in a test we ran".)

## 11. Extensions after the Must items: one recommended, the integrator decides

Source: the second research note of 28 Nov, about 03:00. Nothing here is built.

Constraint set by the team lead on 28 Nov, relayed by the research session: no public ranking
of how vulnerable real bridges are, and no list of infrastructure whose loss would do the most
harm. An earlier idea that scored single objects was withdrawn for that reason and must not
return in any text.

### 11.1 Recommendation: Preparedness in a minimal form

One extension only [S]. A planning view "before the crisis": for each place of the existing
list, the class "one road link" or "several routes" to the hospital, with estimated residents
rounded to 10; totals for the valley; and a backtest against the 2024 flood. Aggregated by
place. No value for a single road, bridge or graph edge, no list of objects, never the word
"critical" next to an object.

Why this one: it is the only extension that helps two criteria at once. Relevance, because
the challenge text says "Strengthening preparedness and resilience". Innovativeness, because
it gives the licence a use between disasters (docs/product/BUSINESS-CASE.md).

Trial computation [S]: one throwaway script outside the repository, not product output. The
pipeline has to reproduce it before any of it is said.

| Measure, valley of Stronie Slaskie and Ladek-Zdroj | Trial value |
| --- | --- |
| Estimated residents on the road network (GHSL 2020) | 22,169 |
| Residents with a single road link to the hospital (groups of 100 or more) | 4,420 (20%), 17 groups |
| Residents cut off in 2024 (Destroyed sections closed) | 593 |
| Of those, flagged beforehand by the planning view | 556 (94%) |
| Share of the flagged residents who were in fact cut off | 13% |
| Variant with Destroyed and Damaged closed: cut off; of those flagged | 1,174; 592 (50%) |

Both ratios are said together or not at all: 94% of those cut off were flagged, and only 13%
of the flagged were cut off. It is a planning view, not a forecast.

Caveats of the trial run: the graph contains service roads; "one link" is a graph edge whose
removal splits the network, not a named bridge; the threshold of 100 residents is arbitrary;
the population is a model for 2020; only connection was counted, not minutes.

Shape proposed. It needs a decision of the integrator: a new "Later" item in SPEC.md and a
new data file next to the existing ones; `scenario.json` stays as it is.

- Data, about 1.5 hours: a file `preparedness.json` with the method, the threshold, the
  sources, the label "planning view", the totals, the class per place and the backtest. No
  section geometry and no road identifiers.
- Screen, about 1.5 hours: a switch "Preparedness / Recovery"; places in two colours, three
  numbers, one sentence about the backtest, roads in grey.
- Labels: "Planning view. Aggregated by place. Not a forecast." and "Backtest against
  Copernicus EMS damage grading, EMSR756, September 2024."
- In the pitch: 20 seconds at most. The flow of M1 to M4 does not change.

GO and NO-GO criteria: docs/product/CONTINGENCY.md, "Preparedness".

### 11.2 The three extensions compared [S]

| | Preparedness, minimal | Two observation dates | Derna |
| --- | --- | --- | --- |
| Helps | Relevance and the business case | "rapidly evolving situations"; strong on screen (a slider) | another country and cause, but not a conflict |
| Credibility | medium to high, if the backtest is shown | high: both states are Copernicus data | low to medium: target unverified, ranking degenerate |
| New data | none | one more package (AOI19, monitoring 1) | the EMSR696 package, a source for the hospital |
| Estimate | about 3 hours | 3 to 4 hours and a contract change | 4 to 5 hours and a contract change |
| Main risk | blurs the main demo; sensitive if it leaves aggregates | the difference between the dates may come from the analysed extent, not from the ground | a misleading result (the section on the collapsed dam); thousands of victims |

Two observation dates exist for Stronie Slaskie only: 23 Sep (WorldView-3) and 25 Sep
(GeoEye-1); "affected" local roads 6.7 km and 12.0 km, main roads 0.7 km and 1.0 km [S,
Copernicus EMS catalogue]. Ladek-Zdroj has one date.

Order if Preparedness fails its criteria: two dates, then Derna.

Ideas only, not proposed for this weekend: a field check (a crew confirms a section with the
position from a phone; the screen must say "phone GNSS", not "Galileo", because a browser does
not report the constellation); resilience under random closure of several crossings; an
exercise replaying EMSR756; the JRC flood hazard map (too coarse for a narrow valley) [A].

### 11.3 Policy links for the preparedness direction

Read at the source by a research helper [A], not re-read. Open the link before quoting.

- EU Preparedness Union Strategy, JOIN(2025) 130 final, 26 March 2025, action plan in the
  annex. Action 8 (2026): "Foster the use and integration of the Copernicus Emergency
  Management Service (CEMS) on natural hazards into national planning, monitoring and
  early-warning systems". Action 45: "regular EU-wide comprehensive and cross-sectoral
  preparedness exercises ... to identify structural vulnerabilities". The dates are the
  Commission's indicative timetable, not binding deadlines.
  https://civil-protection-knowledge-network.europa.eu/system/files/2025-03/joint-communication_0.pdf
- Poland, act of 5 December 2024 on civil protection and civil defence (Dz.U. 2024, item
  1907), in force since 1 January 2025: exercises no less than once a year (Article 53(2));
  the risk assessment covers vulnerability to hazards and the estimate of their effects
  (Article 3(2)); funding of no less than 0.3% of GDP a year (Article 155(1)); the programme
  for 2025 and 2026 has PLN 16.7 billion and PLN 17.2 billion (announcement of 28 May 2025).
  The act mentions no maps, GIS or satellite data.
  https://api.sejm.gov.pl/eli/acts/DU/2024/1907/text.html
- Poland, crisis management act (consolidated text, Dz.U. 2026, item 574): the plan contains
  priorities for the protection and the restoration of critical infrastructure (Article
  5(2)(3)(l)); the county plan is drawn up by the starost and approved by the voivode (Article
  17). One provision that covers both preparedness and recovery.
- Sensitivity: the list of critical infrastructure is classified (Article 5b(7)(1) of the
  crisis management act); CER Directive 2022/2557, recital 12: "sensitive information should
  be accessed, exchanged and handled prudently". This is the reason the planning view shows
  aggregates by place only.
- Recovery after conflict: RDNA5 for Ukraine (World Bank, Government of Ukraine, EU, UN,
  February 2026): transport damage USD 40.3 billion, needs USD 96.3 billion for 2026 to 2035;
  local and regional roads are 23% of the damage. The text read does not mention Copernicus
  or remote sensing.
  https://ukraine.un.org/sites/default/files/2026-02/P514499-22f93f3a-4278-42bc-b907-db9553d12069.pdf
- The flood and the act: the government adopted the bill on 16 September 2024 at an
  extraordinary session; the bill had been in preparation before. The flood sped up the
  decision; it did not cause the act.
- Galileo: OSNMA has worked since 24 July 2025 (it confirms that navigation data come from
  Galileo; it does not protect against jamming). The Emergency Warning Satellite Service is
  under construction; early 2027 is a target from a secondary source.

Never say:

- that the flood caused the act;
- that Poland or the EU requires Copernicus data in planning or in ranking roads;
- that the 2026 and 2027 dates of the strategy are binding;
- that RDNA5 uses damage assessment from Copernicus;
- that the product uses a Galileo signal, sends alerts, or that the warning service works in
  Poland;
- that the planning view predicts where a crisis will strike.

### 11.4 Positioning under consideration

The team lead considers "Civil Infrastructure Resilience and Recovery Platform". The research
view [A]: accurate as a direction, but in a three-minute pitch "platform" sounds broad, and
earlier winners had narrow products. Proposal: keep the name ReConnect, the line "Plan before.
Prioritise after.", and the sentence "road access to care for civil protection: who depends on
one road before a crisis, which road to rebuild first after it". Keep "platform" for the
business slide. OPEN: the human decides (docs/product/README.md).

## 12. Visual inspiration, limits

The public repository `bilawalsidhu/gods-eye-view` is MIT-licensed, but copying it would break
the fresh-code rule, and it needs the network (Cesium, Vue) [A]. Ideas only, written from
scratch: a camera flight into the valley, a bar with coordinates, UTC time and the source
line, a before/after slider. Avoid night vision, thermal looks, "classified" banners and
invented sensor parameters. Do not use its name, screenshots or data.

## 13. Not verified

- Discord, and TAIKAI behind the login apart from the pasted challenge text.
- The recordings of the training sessions.
- The format of the local pitch beyond its length.
- Whether a Rules of Contest for the 12th edition exists.
- The NumantIA project page (read by a helper only) and the Koks et al. paper.
- Which hospital in Derna worked after the flood.
- Whether a browser can read Galileo or OSNMA.
- Every "open before use" line of sections 1 to 5.
- All trial computations of sections 8 and 11.1: one session, one run, no second pair of eyes.
- The policy quotes of section 11.3: read by a helper only.
