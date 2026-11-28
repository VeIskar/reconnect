# Handoff: co wygrywało CASSINI i jak wypada nasz branch

Stan na 2026-11-28. Branch: `ap/new-app-client`. Krótko i po ludzku, żeby każdy w 5 minut
wiedział, z kim się mierzymy i co jeszcze możemy poprawić.

Źródła: strony EUSPA i Taikai (linki na dole). Demo zwycięzców oglądaliśmy 2026-11-28.
Uwaga: mało zwycięzców publikuje swoje UI, więc porównanie opiera się na kilku projektach.
To, co jest naszą oceną, a nie faktem ze źródła, jest oznaczone jako "(ocena)".

---

## 1. Overall

### Kto wygrywał (projekty najbliższe naszemu tematowi)

| Projekt | Edycja | Miejsce | O co chodziło |
|---|---|---|---|
| Viadrus AI (PL) | CASSINI 11, 2026, Space for Water | 1. | "Cyfrowy strażnik Odry": mapa raportów o rzece, dane Sentinel-1/2, robione z ekspertami MPWiK Wrocław |
| Avalanche Detectors (BG) | CASSINI 10, 2025 | 1. | Ryzyko lawin na szlakach, aplikacja dla turystów, cennik w pitchu (Free, 4,99 €/mies., 3000 €/rok) |
| Hiris Guider (CY) | CASSINI 5, 2023 | 1. | Ocena ryzyka planów ewakuacji na scenariuszach, Copernicus land cover + gęstość zaludnienia |
| FireWatch (IT) | CASSINI 5, 2023 | 2. | Symulacja pożaru: jaka infrastruktura, ilu ludzi i kiedy jest zagrożonych |
| FoodSafe (EE) | CASSINI 6, 2023 | 2. | Alerty satelitarne dla magazynów żywności, rozmowy z World Food Programme |
| NumantIA (ES) | CASSINI 8, 2024 | 4. | **Najbliżej nas:** graf sieci po powodzi w Walencji 2024, ranking co odbudować najpierw |
| Water Stellar (HU) | CASSINI 11, 2026 | finalista | Monitoring wody, klienci: ubezpieczyciele i banki, potem administracja |

Spoza CASSINI, dla kontekstu: NASA Space Apps 2024 (TerraTales za storytelling, I.O. G.R.O.W.
za czytelne dane o pożarach), IBM Call for Code 2019 (Prometeo, status strażaków
zielony/żółty/czerwony), HackNation 2025 (WiWav, zadanie PSP, bez publicznego UI).

### Na co patrzy jury CASSINI

- Jedna wspólna macierz ocen we wszystkich lokalizacjach. Duży nacisk na to, czy zespół
  chce dalej rozwijać pomysł w start-up.
- W zespole musi być co najmniej jedna osoba biznesowa.
- Demo Day to pitch 3 minuty plus pytania.
- Temat 12. edycji (wstępnie): "Defence & Security: EU Space for peace and resilience". Wprost
  wymienia planowanie odbudowy i ochronę ludności, czyli nasz temat.

### Co mieli zwycięzcy, czego warto się nauczyć

1. **Nazwany kupiec i następny krok.** NumantIA: obrona cywilna i ERCC. Water Stellar:
   ubezpieczyciele. Avalanche: cennik. My mamy kupca (wojewoda), ale trzeba go powiedzieć
   na głos.
2. **Partner z branży.** Viadrus robił to z MPWiK Wrocław. My nie mamy partnera. Nie
   wymyślamy go; jeśli ktoś z nas zna kogoś z PCZK albo urzędu wojewódzkiego, warto
   zapytać.
3. **Hak "ludzie + czas".** FireWatch: ilu ludzi i kiedy. U nas: "60 osób traci drogę do
   szpitala, 750 jedzie dłużej".
4. **Działające demo w dniu oceny.** Trzy z czterech publicznych dem zwycięzców już nie
   działa (404, błąd aplikacji, brak klucza do kafelków mapy). Nasze działa offline, ale
   i tak nagrajmy zapasowe wideo.

### Gdzie my jesteśmy (krótko)

- Mocne: odpowiadamy na pytanie "którą drogę odbudować najpierw" jednym zdaniem z liczbami;
  przy każdej liczbie jest źródło (Copernicus EMS); mamy prowadzony pitch w samej aplikacji.
- Słabe: mapa w demie jest ręcznie narysowana (10 dróg), więc wygląda pusto; nie ma
  prawdziwej geografii, którą miał np. Viadrus. To naprawią dopiero prawdziwe dane (T-11).
- Uwaga: na GitHubie są niewygrane projekty, które też rankują naprawy dróg po dostępie do
  szpitala (RescueMesh, FloodWatch Space). Nasza różnica: oceny zniszczeń z Copernicus EMS
  i ślad dowodów do źródła. To trzeba powiedzieć w pitchu.

---

## 2. Frontend

### Jak wyglądało UI zwycięzców

| Projekt | UI |
|---|---|
| Viadrus AI | Ciemny ekran, mapa regionu na cały ekran z prawdziwymi nazwami miejscowości, panel "Layers & Data" z przełącznikami, świecące czerwone i błękitne kropki. Typowy neonowy dashboard. Nie mówi, co zrobić. |
| Avalanche Detectors | Aplikacja w Streamlit plus makieta telefonu zrobiona w v0: karty szlaków ze zdjęciem i etykietą "Risk: Moderate". Wygląda jak szablon. Źródła danych nie widać. |
| Water Stellar | Streamlit, jasny motyw, pasek boczny z obszarem. Kafelki mapy dziś pokazują "API KEY REQUIRED". |
| NumantIA | Brak aplikacji. Tylko wykresy, nakładka powodzi z EMS, lista priorytetów i logo wygenerowane przez AI. |
| Hiris Guider, FireWatch, FoodSafe | UI tylko w wideo z pitchu albo wcale. |

Wniosek (ocena): poprzeczka UI u zwycięzców jest niska. Nikt nie wygrał samym UI, ale dobre
UI mocno pomaga w 3-minutowym pitchu.

### Co ma nasz branch (`ap/new-app-client`)

- **Styl "Detour board"**: żółta tablica objazdu, czarne litery (fonty Barlow, lokalnie,
  licencja OFL), mapa w kolorze asfaltu. Zniszczony odcinek to znak zakazu wjazdu z numerem,
  ostrzeżenie to trójkąt, odbudowa to znak "koniec zakazów" i żółta tymczasowa droga.
- **Hierarchia**: w panelu jedyny czarny blok to odcinek nr 1, czyli odpowiedź na pytanie
  "którą drogę najpierw". Nad listą podpowiedź "Pick a section to simulate its rebuild".
- **Choreografia mapy**: znaki zniszczeń "lądują" po kolei (3, 2, 1), odcięte miejscowości
  mrugają na czerwono, przy odbudowie rysuje się żółta droga i na mapie pojawia się duże
  "+60 residents get road access back".
- **Porównanie przed/po**: przełącznik "After the flood / Compare / Rebuilt, simulated".
  W trybie Compare na mapie jest suwak: lewa strona po powodzi, prawa po odbudowie
  (symulacja).
- **Tryb pitchu**: przycisk "Present" w nagłówku albo adres `?pitch`. Strzałka w prawo
  prowadzi przez 8 kroków: plansza otwierająca ("Which road do you rebuild first?"),
  dolina, zniszczenia, ranking, odbudowa, porównanie, dowody, plansza końcowa (dla kogo, kto
  płaci, jakie dane UE). Duże napisy czytelne z końca sali. Aplikacja sama klika za
  prezentera.
- **Uczciwość**: dane przykładowe oznaczone na każdym bloku pasami jak barierka drogowa;
  wynik symulacji zawsze podpisany "simulated"; pasek "Copernicus EMS → OSM roads → GHSL
  residents → Ranking" pokazuje, skąd są liczby.
- **Jakość**: e2e (akceptacja, axe, screenshoty) zielone; działa przy 1280×720, 1440×900
  i 1920×1080; szanuje ograniczenie ruchu w systemie.

### Porównanie wprost

| Cecha | Zwycięzcy | Nasz branch |
|---|---|---|
| Odpowiedź na ekranie ("co zrobić") | brak, tylko mapa i etykiety | tak, jedno zdanie z liczbami |
| Własny styl | szablony (neon, v0, logo z AI) | własny, związany z tematem dróg |
| Źródło danych w UI | brak | przy każdej liczbie, plus karta dowodów |
| Przed/po | brak | przełącznik i suwak na mapie |
| Prowadzony pitch w aplikacji | brak | tryb pitchu, 8 kroków |
| Prawdziwa geografia | tak (Viadrus) | nie, demo ma 10 ręcznych dróg |
| Działa w dniu oceny | 3 z 4 dem dziś nie działa | offline, bez zewnętrznych usług |

---

## 3. Backend i dane

### Co mieli zwycięzcy

| Projekt | Silnik i dane |
|---|---|
| Viadrus AI | "Engine READY, Data SENTINEL-1/2"; mapa raportów; szczegóły silnika niepubliczne |
| Avalanche Detectors | Streamlit, mapa cieplna ryzyka; źródeł nie pokazuje |
| Water Stellar | Streamlit, zewnętrzne kafelki mapy z kluczem API (dziś nie działa) |
| NumantIA | Graf sieci (węzły i krawędzie), model w Excel Solver, nakładka powodzi z EMS Global Flood Monitoring |
| Hiris Guider | Copernicus land cover + gęstość zaludnienia, ocena scenariuszy na żądanie |
| FireWatch | Symulacja rozprzestrzeniania pożaru |

### Co mamy my

- Backend FastAPI tylko czyta gotowe pliki (`/api/scenario`, `/api/basemap`). Nic nie
  liczy na żywo, więc demo nie padnie od zewnętrznego API.
- Pipeline w `data/` łączy prawdziwe dane: oceny zniszczeń Copernicus EMS (EMSR756, AOI18
  i AOI19), drogi OpenStreetMap sprzed powodzi i siatkę ludności GHSL. Wynik jest w
  `data/processed/`: 4749 odcinków dróg, 38 zniszczonych odcinków, 32 miejscowości.
- Demo i testy chodzą na ręcznie napisanym fixture (`backend/fixtures`), oznaczonym jako
  dane przykładowe.

### Co blokuje prawdziwe dane w UI (T-11)

- Po podpięciu `data/processed` frontend pokazuje błąd: `sections[5].geometry: expected a
  LineString of at least two [lon, lat] points`. Najpewniej pipeline zapisuje część odcinków
  jako MultiLineString albo jako linię z jednym punktem.
- Do zrobienia przez osobę od danych albo integracji: albo pipeline zapisuje każdy odcinek
  jako LineString z min. 2 punktami, albo frontend uczy się czytać MultiLineString. To
  decyzja o kontrakcie (SPEC.md "Field contract"), więc ustalcie ją razem.
- Liczby na prawdziwych danych są mniejsze (np. 140 mieszkańców, 3 minuty dla odcinka nr 1).
  Mniej efektowne, ale prawdziwe. Pitch trzeba będzie do nich dopasować.

### Porównanie wprost

| Cecha | Zwycięzcy | My |
|---|---|---|
| Dane z kosmosu UE | Sentinel, EMS GFM, land cover | Copernicus EMS (oceny zniszczeń), GHSL (JRC) |
| Liczenie | często na żywo albo w arkuszu | wszystko policzone wcześniej, z testami |
| Odporność na awarię | zewnętrzne API, klucze, Streamlit Cloud | lokalnie, zero zapytań poza localhost |
| Prawdziwe dane w demie | tak | jeszcze nie (fixture), czeka na T-11 |

---

## Co robimy dalej (propozycja)

1. Dane: naprawić geometrię odcinków (T-11), żeby demo pokazało prawdziwą dolinę.
2. Pitch: próba 3 minut z trybem pitchu (`?pitch`), plus nagranie zapasowe.
3. Biznes: jeden slajd "kto płaci i co dalej", bez wymyślonych cen i pilotaży.
4. Pytania jury: przygotować odpowiedź "czym różnimy się od RescueMesh / FloodWatch Space".

## Linki

- Viadrus AI: https://taikai.network/cassinihackathons/hackathons/space-for-water/projects/cmlwprgvd02j7fj8e5y5kcw08/idea ,
  https://defence-industry-space.ec.europa.eu/orbit-water-tap-11th-cassini-hackathon-2026-05-08_en
- Avalanche Detectors: https://taikai.network/cassinihackathons/hackathons/eu-space-consumer-experience/projects/cmgxj9dn202vu12kkg9knefef/idea ,
  https://www.euspa.europa.eu/newsroom-events/news/meet-10th-cassini-hackathon-winners
- Water Stellar: https://taikai.network/cassinihackathons/hackathons/space-for-water/projects/cmobvorvv008lbkuc0wjflwym/idea
- NumantIA: https://taikai.network/cassinihackathons/hackathons/euspace-defence-security/projects/cm3hswqwv013dt4bmba1a8f7l/idea ,
  https://www.euspa.europa.eu/newsroom-events/news/8-cassini-hackathon-winners
- Hiris Guider, FireWatch: https://www.euspa.europa.eu/newsroom-events/news/hacking-towards-more-secure-europe ,
  https://cyprus-mail.com/2023/04/14/cypriot-team-wins-first-place-in-european-space-technology-competition
- FoodSafe: https://hackathons.cassini.eu/6th-CASSINI-Hackathon-winners
- NASA Space Apps 2024: https://www.nasa.gov/ (zwycięzcy 2024), kryteria:
  https://www.spaceappschallenge.org/resources/judging-awards-guide
- Prometeo: https://techcrunch.com/2019/10/12/ai-based-firefighter-safety-startup-prometeo-wins-ibm-call-for-code-challenge/
- HackNation 2025, PSP: https://www.gov.pl/web/kgpsp/panstwowa-straz-pozarna-na-hacknation-2025
- Zasady CASSINI 2026 (Application Guide): https://www.cassini.eu/hackathons/
