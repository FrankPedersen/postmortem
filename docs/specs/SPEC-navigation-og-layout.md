# SPEC – Navigation og layout på hele www.kontraktbridge.dk

5. december 2026 · skrevet af Claude (rådgiver) efter Franks valg 5. dec. · opgave Ø i `PLAN-aabne-opgaver.md` · fire repoer · Størrelse S (fire dele, 7 sessioner). **Færdig 8. dec. 2026:** alle dele er godkendt og flettet, og specen er kopieret til `docs/specs/` i de fire repoer; del 4 udgives, når Frank pusher. Rettet 5. dec. efter kritikerens fire kommentarer (se Afklaret).

Specen ligger i `Kontraktbridge\` uden for repoerne, fordi den gælder alle fire. Fra et repo hedder den `../SPEC-navigation-og-layout.md`. Hver del bygges i sit eget repo på sin egen gren efter den fælles arbejdsgang i `../CLAUDE.md`. Når en del er udgivet, får repoets `docs/specs/README.md` en linje. Når alle dele er udgivet, kopieres specen til `docs/specs/` i de fire repoer. Det skete 8. dec. 2026, da del 4 var flettet (Franks valg): Fordelingstræneren, Forside, Konventionstræner og Postmortem har hver en kopi og en linje i `docs/specs/README.md`.

## Baggrund

Rådgiveren gennemgik siden 4.–5. dec. 2026 i den indbyggede browser ved 1440 og 375 px: forsiden, ordbogen, Konventionstræneren, Post Mortem og alle Fordelingstrænerens spor og underskærme. Fundene:

1. **Tilbage forlader appen.** Fra Modspil til Indstillinger og så browserens Tilbage: brugeren landede på siden før appen (ordbogen), ikke på Modspil. Underskærmene (session, indstillinger, huskepalads, album, klubaften, kurver og vejledning) har hverken adresse eller post i historikken. Kun `#haandevaluering/hvilken-model` har en. En genindlæsning mister også stedet.
2. **Fem forskellige toplinjer:**
   - Forsiden har menuen inde i det mørke topbånd.
   - Om mig, ordbogen og Scoring i bridge har en sort bjælke med Trænere, Om mig og kontakt og English. Opslag mangler, og der er ingen burger.
   - Konventionstræneren har sine egne punkter Træn, Viden og Mine makkeraftaler.
   - Fordelingstræneren har ingen menu, og sprogknappen står kun på appens forside.
   - Post Mortem har hverken menu eller sprogknap.
3. **Ingen vej på tværs** fra Fordelingstræneren og Post Mortem. Topbjælken er med vilje uden menu (SPEC-forside-spor.md, Topbjælken). Fra Modspil til Konventionstræneren går vejen over appens forside og ned i sidefoden.
4. **Navnet forvirrer.** Forsiden lover "Modspil", men brugeren lander i "Fordelingstræneren", som nu har syv spor.
5. **Bredderne skifter.** Fra 1000 px står Modspil, Håndevaluering, Pointregnskab og Fordeling som en søjle på 480 px med en klemt sidefod (målt ved 1440 px), mens Spilplan og Farvebehandling er brede. Modspils Indstillinger har to kolonner med en tom plads ved siden af Dine data.
6. **Mange ⓘ, de forkerte steder.** Modspils forside har 5 ⓘ på 4 kort, og appens forside har 12. På mobil står ⓘ uden for kortet og ved siden af primærknappen, så begge bliver smallere.
7. **To trykmål i samme hjørne.** Sporkortene på appens forside har → og ⓘ lige ved siden af hinanden.
8. **Huller i menuerne:**
   - Forsidens "Alle trænere" siger fem trænere og viser seks kort, og Modspil og Spilplan er ikke blandt dem.
   - Spilplan står hverken i menuen eller i nogen sidefod.
   - Post Mortem mangler i Fordelingstrænerens og Konventionstrænerens sidefod.
   - Modspil og Spilplan mangler i Post Mortems sidefod.
9. **Sproget følger ikke med.** Forsiden og Konventionstræneren gemmer valget under `lang` i localStorage, mens Fordelingstræneren gemmer det i `settings.language`.

## Franks valg (5. dec. 2026)

1. **Topbjælken** får menu og sprogknap på alle sider. Det afløser "Ingen menu og ingen sprogknap" i SPEC-forside-spor.md.
2. **Navnet:** "Fordelingstræneren" forsvinder fra brugerfladen, og appens forside hedder "Trænere". Adressen `/fordelingstraeneren/`, repoet og lagringsnøglerne er uændrede.
3. **Spilplan** kommer med i menuen, i sidefødderne og i forsidens "Alle trænere".
4. **Højst én ⓘ pr. kort.** Reglen "Nye elementer får et ⓘ" i Fordelingstrænerens `CLAUDE.md` afløses af reglen under "Knapper, kort og ⓘ" nedenfor.

## Målbilledet

### Topbjælken

```
Fra 1000 px:
[7NT] Kontraktbridge / Modspil              Trænere ▾   Opslag ▾   Om mig og kontakt   [English]

Under 1000 px:
[7NT] Kontraktbridge / Modspil                                                          [☰]

Under 600 px:
[7NT] Modspil                                                                            [☰]
```

- **Mål og farver:** som Konventionstrænerens topbjælke i dag (`Konventionstræner/assets/topbar.js`). Det betyder:
  - sort `#1a1a1a` i fuld bredde;
  - 7NT-logo på 36 px (30 px under 600 px);
  - "Kontraktbridge" i Manrope 800;
  - links og knapper som piller med samme padding;
  - fokusring `#ff9f4a`.
- **Venstre side:** logoet og "Kontraktbridge" er ét link til forsiden, derefter "/" og sektionens navn (tabellen nedenfor).
  - På en underskærm er sektionsnavnet et link til sektionens forside. Ellers er det tekst med `aria-current="page"`.
  - Under 600 px skjules ordet "Kontraktbridge" visuelt, men linket beholder det som `aria-label`.
- **Højre side fra 1000 px:** Trænere ▾, Opslag ▾, Om mig og kontakt og sprogknappen. Under 1000 px står kun ☰.
- **Panelerne:** Trænere ▾ og Opslag ▾ åbner hvert sit panel ved klik, Enter eller mellemrum, aldrig ved hover alene.
  - Panelet lukkes med Esc, med klik uden for og med et valg, og fokus vender tilbage til knappen.
  - Knappen har `aria-expanded`.
  - Panelet viser punkterne med undertitel som forsidens menu i dag.
- **Den aktive gruppe og det aktive punkt** er markeret.
  - **Knappen:** står brugeren på en side i gruppen, har gruppens knap i bjælken samme markering som Konventionstrænerens aktive punkt i dag (baggrund `rgba(255,255,255,.12)`) og `aria-current="true"`.
  - **Punktet:** i panelet og i burgerens liste har det aktive punkt samme markering og `aria-current="page"`.
  - **Trænere** er aktiv på Konventionstrænerens sider, på appens forside (punktet "Oversigt med dagens status"), i sporene Fordeling, Pointregnskab, Farvebehandling, Spilplan, Håndevaluering og Modspil og deres underskærme og i Post Mortem.
  - **Opslag** er aktiv på Analyse, ordbogen og Scoring i bridge.
  - **På forsiden** er ingen gruppe aktiv.
  - **Om mig:** her er "Om mig og kontakt" markeret, og ingen gruppe er aktiv.
- **Burgeren:** ☰ åbner menu-dialogen, som den er på forsiden i dag (`#menu` i `Forside/index.html`): begge grupper, Om mig og kontakt og sprogknappen, med fokusfælde, og Esc lukker.
  - Øverste række har logoet, sprogknappen og luk-knappen. Sprogknappen står lige til venstre for luk-knappen og er flyttet fra bunden, hvor kun Om mig og kontakt bliver. Under 600 px står kun logoet til venstre som i bjælken.
  - Sider uden engelsk (Post Mortem) har ingen sprogknap i dialogen.
  - Knapperne har mindst 44 px trykflade, og rækken giver ingen vandret scroll ved 320 px.
- **Sprogknappen** står kun på sider, der findes på engelsk, som i Konventionstræneren (`data-sprog`). Post Mortem har ingen. Valget gemmes under `lang` i localStorage, så det følger med på tværs af sitet.
- **Forsiden** beholder menuen inde i det mørke topbånd (SPEC-ny-forside.md), men med de samme punkter, de samme paneler og den samme burger. Alle andre sider får den sorte bjælke.
- **I en session og i dialoger** står topbjælken ikke, som i dag.
- **Konventionstrænerens egne punkter** (Træn, Viden, Mine makkeraftaler) flytter til en lokal række lige under bjælken: lys baggrund, samme piller og `aria-current` på den aktive side, `<nav aria-label="Konventionstræner">`. Rækken står også på mobil, og den giver ingen vandret scroll ved 320 px.

**Sektionens navn:**

| Side | Dansk | Engelsk |
| --- | --- | --- |
| Forsiden | (intet; kun logo og navn) | – |
| Om mig | Om mig | About me |
| Ordbogen | Bridgeordbog | Bridge dictionary |
| Scoring i bridge | Scoring i bridge | Scoring in bridge |
| Konventionstrænerens sider | Konventionstræner | Convention trainer |
| Appens forside (`/fordelingstraeneren/`) | Trænere | Trainers |
| Et spor og dets underskærme | sporets navn: Fordeling, Pointregnskab, Farvebehandling, Spilplan, Analyse, Modspil, Håndevaluering | Distribution, Point count, Suit combinations, Game plan, Analysis, Defence, Hand evaluation |
| Post Mortem | Post Mortem | – |

### Menuens og sidefodens indhold (én fælles liste)

**Trænere** (i denne rækkefølge, med undertitel):

| Punkt | Undertitel | Adresse |
| --- | --- | --- |
| Konventionstræner / Convention trainer | Meldinger / Bidding | `/konventionstraener/` |
| Fordeling / Distribution | Optælling / Counting | `/fordelingstraeneren/#fordeling` |
| Pointregnskab / Point count | Optælling / Counting | `/fordelingstraeneren/#pointregnskab` |
| Farvebehandling / Suit combinations | Spilføring / Declarer play | `/fordelingstraeneren/#farvebehandling` |
| Spilplan / Game plan | Spilføring / Declarer play | `/fordelingstraeneren/#spilplan` |
| Håndevaluering / Hand evaluation | Vurdering / Hand evaluation | `/fordelingstraeneren/#haandevaluering` |
| Modspil / Defence | Udspil og markeringer / Leads and signals | `/fordelingstraeneren/#modspil` |
| Post Mortem | Analyse / Analysis | `/postmortem/` |

Nederst i panelet og i burgerens gruppe Trænere står linket "Oversigt med dagens status →" / "Overview with today's status →" til `/fordelingstraeneren/`.

**Opslag:** Analyse (`/fordelingstraeneren/#analyse`), Bridgeordbog (`/ordbog/`), Scoring i bridge (`/scoring/`).

Sidefoden har de samme to lister i samme rækkefølge på alle sider. Undertitlerne står ikke i sidefoden.

**Én kilde, kopier i repoerne:**
- **Kilden** er `Forside/tools/topbjaelke.json`. Den rummer punkterne, adresserne, undertitlerne og sektionsnavnene på begge sprog.
- **Kopierne** står i `Konventionstræner/data/topbjaelke.json`, `Fordelingstræneren/src/ui/topbjaelke.json` og `Postmortem/src/topbjaelke.json`.
- **Stilen** står i `Forside/assets/topbjaelke.css` og kopieres uændret til de tre andre repoer.
- **Forsiden og Konventionstræneren** bruger det samme vanilla-script, `topbjaelke.js`. Kilden ligger i `Forside/assets/`, og kopien i `Konventionstræner/assets/` afløser `topbar.js`.
- **De to React-apps** har en `TopBar`-komponent med samme markup og klasser.
- **Kontrollen:** `node tools/tjek_topbjaelke.mjs` i Forside kontrollerer lokalt, at kopierne i `../<repo>/` er byte for byte som kilden. Med `--live` kontrollerer den alle sider på www.kontraktbridge.dk.
  - **Andre repoers sider:** scriptet tager `--sider=<fil>` og `--url=<adresse>`. Hvert repo har sin liste i `tools/topbjaelke-sider.json`: sidens sti, sektionsnavnet, om siden findes på engelsk, den aktive gruppe og det aktive punkt, roden på sitet (`rod`, del 2a) om siden er en underskærm (`under`, valgfrit) og om siden kan tjekkes live (`live`, valgfrit; `false` på sider, der kun kan vises med testdata, fx Post Mortems `?testsvar=`). På en underskærm kræver tjekket sektionsnavnet som link til sektionens forside (`data-under` i `topbjaelke.js`); ellers som tekst med `aria-current="page"`. `under` kom til under 2b (Franks valg 5. dec.).
  - **Lokalt** kører hvert repo scriptet mod sin egen server, fx `node ../Forside/tools/tjek_topbjaelke.mjs --sider=tools/topbjaelke-sider.json --url=http://localhost:5173/`.
  - **Med `--live`** læser scriptet alle repoers lister og kontrollerer siderne på www.kontraktbridge.dk.
  - **Hvor det bygges:** i 2a, så 2b–2d ikke skal ændre Forside-repoet.

### Sidehovedet og Tilbage (Fordelingstræneren)

- På en underskærm står et tekstlink "← <forælder>" over overskriften, fx "← Trænere" over "Modspil" og "← Modspil" over "Indstillinger". Linket afløser de runde ←.
- **Linket fører altid til forælderen** i adressetabellen, uanset hvordan brugeren kom til skærmen. Hver post, appen selv lægger, har skærmens adresse i `history.state`.
  - Er den forrige post forælderen, går linket et skridt tilbage (`history.back()`), så der ikke kommer en dobbelt post.
  - Ellers erstatter linket den aktuelle post med forælderens adresse (`replaceState`). Det gælder fx, når siden er åbnet direkte på en underskærm, eller når den forrige post er en anden skærm i appen.
  - Linket lægger aldrig en ny post. Browserens Tilbage fører derfor bagefter aldrig ind i den skærm, brugeren lige forlod, og appen forlades aldrig af linket.
- Der kommer ingen tredje række med brødkrummer. Bjælken viser, hvor brugeren er, og tekstlinket viser forælderen.

**Adresserne:**

| Skærm | Adresse | Forælder (tekstlinket) |
| --- | --- | --- |
| Appens forside | ingen hash (som i dag) | – |
| Appens indstillinger | `#indstillinger` | Trænere |
| Vejledningen | `#vejledning` | Trænere |
| Klubaften åbnet fra appens forside | `#klubaften` | Trænere |
| Sporets forside | `#<spor>` (som i dag) | Trænere |
| Sporets indstillinger | `#<spor>/indstillinger` | sporets forside |
| Sporets session (hvor sporet har en) | `#<spor>/session` | intet tekstlink. ✕, Afslut og browserens Tilbage ender på sporets forside, også i Fordeling, uanset hvorfra sessionen er startet |
| Fordelings huskepalads, album, klubaften og kurver | `#fordeling/huskepalads`, `#fordeling/album`, `#fordeling/klubaften`, `#fordeling/kurver` | Fordeling |
| Farvebehandlings Palads, Klubaften, Statistik og Dine data (fra fanen Træning) | `#farvebehandling/palads`, `#farvebehandling/klubaften`, `#farvebehandling/statistik`, `#farvebehandling/data` | Farvebehandling med fanen Træning (linket "← Træning") |
| En underskærm åbnet inde fra en session ("Hvilken model?" fra facit, Modspils Indstillinger fra profilmærket) | sin egen adresse | sessionen: ingen topbjælke og den runde ← tilbage til sessionen som før del 1; sessionen fortsætter |
| Hvilken model? | `#haandevaluering/hvilken-model` (som i dag) | Håndevaluerings Indstillinger (`#haandevaluering/indstillinger`), linket "← Indstillinger". Åbnet fra facit i en session fører knappen tilbage til sessionen som i dag |
| Analyse | `#analyse` (som i dag) | Trænere |

Forælderen er den i tabellen. Den udledes ikke af adressen: "Hvilken model?" ligger under `#haandevaluering/` i adressen, men åbnes fra Indstillinger (SPEC-modelvalg.md), så linket fører dertil.

- `<spor>` er `fordeling`, `pointregnskab`, `farvebehandling`, `spilplan`, `modspil` og `haandevaluering`.
- **Sessionen:** browserens Tilbage gør det samme som sessionens egen Afslut, og det gælder også en bekræftelse, hvis sporet beder om den. Fortryder brugeren, lægges posten tilbage.
- **Genindlæsning:** genindlæses en sessionsadresse, åbner sporets forside med `replaceState`, fordi en session ikke kan genoptages.
- **Faner** (fx Farvebehandlings faner) laver ingen post i historikken.

### Layout fra 1000 px (Fordelingstræneren)

- **Rammen:** `src/ui/Ramme.tsx` har topbjælken, `<main>` og sidefoden i en flex-kolonne med `min-height: 100dvh`, så sidefoden står nederst på en kort side.
- **Bred** gælder sporenes forsider: Fordeling, Pointregnskab, Spilplan, Modspil og Håndevaluering.
  - Rammen er den samme som på appens forside (`--home-width` med 32 px sidemargen, 1136 px indhold ved 1280 px), så kortenes yderkanter flugter med sidefoden og med Trænere (ændret 5. dec. efter session 3a; før `--wide-width` som Farvebehandling).
  - Indholdet står i et grid med `minmax(0, 1fr) minmax(0, 1.4fr)` og 24 px mellemrum.
  - Venstre spalte har talfelterne, I dag og Indstillinger. Højre spalte har sporets egne kort, fx Vælg selv og Bogens regel i Spilplan, Metoderne i Modspil og Husketeknikker i Håndevaluering.
  - Claude Code skriver fordelingen pr. spor under Afklaret, før den bygges.
- **Smal** gælder alle sporenes Indstillinger, appens Indstillinger og "Hvilken model?".
  - Siden står i én spalte, højst 70ch bred som vejledningens tekst, og centreret.
  - Kortene stables med 16 px mellemrum som i `.screen`.
- **Under 1000 px** er alt én spalte på 480 px som i dag.
- **Uændret ved alle bredder:** appens forside (SPEC-forside-bred.md), Farvebehandling og Analyse (SPEC-bred-layout.md), vejledningen, sessionerne, huskepaladset, albummet, klubaftenen og kurverne.
- **Sidefoden** er fortsat et afrundet kort som på forsiden, højst `--home-width` bred. Den står i rammens bredde og er ikke længere klemt ind i 480 px.

### Knapper, kort og ⓘ (alle repoer; bygges i Fordelingstræneren)

- **Primærknappen** "Start dagens session" fylder kortets bredde, og intet står ved siden af den.
- **Sekundære handlinger** står som outline-knap (`.btn` som i dag) eller som tekstlink, fx Indstillinger som knap og "Hvilken model?" som link.
- **Eksportér data og Importér data** står side om side (flex, 12 px mellemrum, `flex: 1`). Er der ikke plads til 140 px hver, står de under hinanden.
- **Sporkortene på appens forside** er links i hele deres flade.
  - → er pynt (`aria-hidden`), og kortet har ingen ⓘ.
  - Sporenes hjælpetekster samles i gruppeoverskriftens ⓘ som en liste (`InfoList`, SPEC-design-som-forsiden.md, Del 3).
- **Emnerne i `InfoList`** står med 12 px mellemrum (`.info-list { gap: 12px }`, i dag 8 px), så de sammenlagte forklaringer er lette at skimme på mobil. Det gælder også Analyses ⓘ.
- **ⓘ-reglen** (afløser "Nye elementer får et ⓘ"):
  - Et kort har højst én ⓘ, og den står i kortets overskriftslinje. Sidens titel må også have én.
  - En ⓘ står aldrig ved siden af en knap og aldrig inde i et link eller et kort, der selv er et link.
  - Flere forklaringer i samme kort samles som emner i kortets ⓘ (`InfoList`: fed overskrift og højst to sætninger pr. emne), og intet indhold går tabt.
  - En ny forklaring lægges som et emne i kortets ⓘ.
  - ⓘ åbnes med klik, tryk og tastatur som i dag.
- **Kortoverskrifterne** står med almindelige bogstaver ("I dag", "Vælg selv", "Bogens regel"). Versaler bruges kun i gruppetitlerne på appens forside (OPTÆLLING, SPILFØRING osv.).

## Delene

Én opgave pr. repo ad gangen og højst to grene til gennemgang samtidig (styringens punkt 4). Rækkefølgen er 1 + 2a → 2b + 2d → 2c → 3 → 4.

| Del | Repo | Gren | Indhold | Model | Afhænger af |
| --- | --- | --- | --- | --- | --- |
| 1 | Fordelingstræneren | `adresser-tilbage` | Vagttestens afgrænsning, adresserne, Tilbage og sidehovedets tekstlink | Opus, high | – |
| 2a | Forside | `topbjaelke` | Kilden: `topbjaelke.json`, `.css` og `.js`, de fire sider, panelerne, burgeren på alle fire sider, sproget, `tjek_topbjaelke.mjs`, sidefoden og "Alle trænere" med Modspil og Spilplan | Opus, high | – |
| 2b | Konventionstræner | `topbjaelke` | Kopierne fra 2a i stedet for `topbar.js`, den lokale række og sidefoden | Sonnet, medium | 2a godkendt |
| 2d | Postmortem | `topbjaelke` | `TopBar` i `src/ui/Ramme.tsx` efter 2a (pilen tilbage bliver), kopierne og sidefoden | Sonnet, medium | 2a godkendt |
| 2c | Fordelingstræneren | `topbjaelke` | `TopBar` efter 2a, navnet Trænere, sproget via `lang`, kopierne og sidefoden | Opus, high | 1 og 2a godkendt |
| 3 | Fordelingstræneren | `ramme-bredder` | `Ramme.tsx` og de to skabeloner | Opus, high | 2c udgivet |
| 4 | Fordelingstræneren, tjek i Konventionstræner og Postmortem | `info-og-knapper` | ⓘ-reglen, knapperne, sporkortene og kortoverskrifterne | Opus, high | 3 udgivet |

Hver del tagges før ændringen. Fordelingstræneren bruger næste ledige nummer (`v56-foer-adresser-tilbage` osv.), og de andre repoer `v-foer-topbjaelke`.

## Afgrænsning

| Del | Må ske | Må ikke ske |
| --- | --- | --- |
| 1 | `src/app/App.tsx` og sporenes skærmkomponenter: adresser, historik og sidehovedets tekstlink i stedet for de runde ←. Vagttesten `src/spilplan/skaerme/intet-andet.test.ts` afgrænses til fletningen `f7b0df2`. Testene, `SPEC.md` (navigation) og `CLAUDE.md` | Ændringer i lagringen, i sessionernes indhold og i layoutet ud over sidehovedet |
| 2a | `index.html`, `om-mig/`, `ordbog/` og `scoring/` (også byggescripterne, der skriver siderne), `assets/topbjaelke.*`, `tools/topbjaelke.json`, `tools/tjek_topbjaelke.mjs`, forventningerne i `tools/tjek_ny_forside.mjs` og de andre tjek, der måler bjælken eller sidefoden, `tjek_kun_siden.mjs`' liste `UDGIVET`, `CLAUDE.md` og `../CLAUDE.md` (reglen om topbjælken) | Topbåndets udseende ud over menuen, sidernes indhold ud over "Alle trænere" og topbåndets sætning |
| 2b | `assets/topbjaelke.*` i stedet for `assets/topbar.js` på alle sider, `data/topbjaelke.json`, `assets/footer.js`, `tools/topbjaelke-sider.json`, tjekkene og `CLAUDE.md` | Trænernes, kortenes og `viden/`-sidernes indhold |
| 2c | `src/ui/TopBar.tsx`, `src/ui/Footer.tsx`, `src/ui/topbjaelke.*`, `src/i18n.ts` og lagringen af sproget (`lang` læses og skrives, og `settings.language` skrives fortsat), navnet i `HomeScreen.tsx`, `GuideScreen.tsx`, `index.html` (`<title>`, `og:title`), `vite.config.ts` (manifestet), importens fejlbesked, `tools/topbjaelke-sider.json` og testene | Lagringsnøglerne og adressen `/fordelingstraeneren/` |
| 2d | `src/ui/Ramme.tsx`, `src/tekster.ts` (sidefoden), `src/topbjaelke.*`, `tools/topbjaelke-sider.json` og `tools/tjek_bredde.mjs` | Analysen, API'et og testsvarene |
| 3 | `src/ui/Ramme.tsx`, `src/ui/styles.css`, sporenes css og skærmkomponenter (kun indpakning og klasser) og testene | Alt, der står under "Uændret ved alle bredder" |
| 4 | Fordelingstrænerens skærme (ⓘ, knapper, kort og overskrifter), `src/ui/Info.tsx`, `.info-list` i `src/ui/styles.css` (mellemrummet), sporenes tekstfiler (kun flytning af ⓘ-tekster til `InfoList`), testene og `CLAUDE.md` (ⓘ-reglen). I Konventionstræner og Postmortem kun et tjek | Ny eller omskrevet hjælpetekst, ud over at sammenlægningen kræver en overskrift pr. emne |

Kræver noget uden for afgrænsningen en ændring, stopper Claude Code og spørger. Kan to ⓘ ikke samles uden at miste indhold, stopper Claude Code også og viser teksterne.

## Accepttest (skrives først, røde)

**Del 1 (jsdom i `src/app/`):**
1. **Adressen:** hver underskærm i adressetabellen får sin adresse, når den åbnes fra appen. `history.back()` viser derefter skærmen før (forælderen), aldrig en side uden for appen.
2. **Genindlæsning:** at rendere appen med hver adresse åbner samme skærm. Med en sessionsadresse åbner sporets forside, og adressen erstattes.
3. **Tekstlinket** "← <forælder>" ender altid på forælderen fra adressetabellen, og antallet af poster i historikken vokser aldrig. Tre tilfælde testes for hver underskærm:
   - **Fra forælderen:** Modspil → Indstillinger → "← Modspil" viser Modspil. Browserens Tilbage viser derefter Trænere, ikke Indstillinger.
   - **Åbnet direkte:** appen åbnet på `#modspil/indstillinger` → "← Modspil" viser Modspil. Browserens Tilbage forlader derefter appen, som før linket.
   - **Fra en anden skærm i appen:** den forrige post er ikke forælderen → linket viser forælderen med `replaceState` og ikke den forrige skærm.
4. **Tilbage i en session** gør det samme som Afslut, også med bekræftelsen.
5. **De gamle adresser** virker uændret: `#<spor>`, `#analyse`, `#haandevaluering/hvilken-model` og forsidens links.
6. **De runde ←** er væk fra alle skærme med topbjælke, og der er ingen ny post i historikken ved fanebyt.
7. `npm test` er grøn, og lagringen er uændret (samme nøgler og samme skema).

**Del 2 (2a skriver `tjek_topbjaelke.mjs`; 2b–2d tilføjer deres sider):**
1. **Bjælken:** på alle sider (de fire på forsiden, Konventionstrænerens sider og `viden/`, appens forside, de syv spor og deres underskærme, Post Mortems skærme) ved 1280, 999, 390 og 320 px og på engelsk:
   - samme højde;
   - samme brand og sektionsnavn som i tabellen;
   - fra 1000 px Trænere, Opslag, Om mig og kontakt og sprogknappen, hvor siden findes på engelsk;
   - under 1000 px burgeren.
2. **Panelerne** åbner ved klik, Enter og mellemrum og ikke ved hover alene. De lukker med Esc, klik uden for og et valg, `aria-expanded` følger med, og fokus vender tilbage til knappen.
3. **Burgeren** åbner menu-dialogen med de samme punkter, med fokusfælde, og Esc lukker. Sprogknappen står i øverste række lige til venstre for luk-knappen (ikke i bunden), undtagen i Post Mortem, og rækken giver ingen vandret scroll ved 320 px.
4. **Den aktive markering:** på hver side i listen over den aktive gruppe (Målbilledet) har den rigtige gruppeknap `aria-current="true"` og markeringen, og de andre knapper har den ikke. Det aktive punkt har `aria-current="page"` i panelet og i burgerens liste. På forsiden er ingen gruppe aktiv.
5. **Listerne:** menuen og sidefoden har den fælles liste i samme rækkefølge på alle sider, og kopierne er byte for byte som kilden.
6. **Sproget:** et valg af engelsk på forsiden giver engelsk i Konventionstræneren og i Trænere, og et valg af dansk i Trænere følger med tilbage. Post Mortem har ingen sprogknap.
7. **Ingen vandret scroll** ved 320 px, og knapper og links har mindst 44 px trykflade.
8. **Navnet:** "Fordelingstræneren" står ikke i den synlige tekst i appen på dansk eller engelsk. Testen søger som fagordstesten.
9. **Forsiden:** "Alle trænere" har otte kort med Modspil og Spilplan, og teksten passer til tallet. Topbåndets sætning nævner modspil.
10. **Repoernes tests er grønne:** de eksisterende tests med de nye forventninger, fagordstestene, testene for beskrivende form (de nye knapper står på undtagelseslisten) og `tjek_kun_siden.mjs`.

**Del 3:**
1. **Bred:** fra 1000 px står de fem sporforsider i to spalter inden for `--wide-width` med fordelingen fra Afklaret, og hver spalte har mindst ét kort.
2. **Smal:** Indstillinger og "Hvilken model?" står i én spalte på højst 70ch, centreret (venstre og højre margen ±1 px).
3. **Sidefoden** står nederst: ved 1280 × 900 er dens underkant vinduets underkant på en kort side.
4. **Under 1000 px** er sporforsiderne og Indstillinger pixel for pixel som på tagget før del 3.
5. **Uændret:** alt under "Uændret ved alle bredder" er pixel for pixel som på tagget før del 3 ved 1280 og 390 px.

**Del 4:**
1. **ⓘ på skærmene:** en test over alle skærme og opgavetyper kræver, at hvert `.card` har højst én ⓘ, og at den står i kortets overskriftslinje. Ingen ⓘ står ved siden af en knap eller inde i et link, og sidens titel har højst én.
2. **Intet tabt:** for hver skærm er hjælpeteksterne (alle emner) de samme som på tagget før del 4. Kun overskrifterne pr. emne er nye.
3. **Primærknappen** fylder kortets bredde, og intet står ved siden af den.
4. **Eksportér og Importér** står side om side ved 390 og 1280 px og under hinanden, når der ikke er plads.
5. **Sporkortene** er links i hele fladen, og → er `aria-hidden`.
6. **Overskrifterne:** versaler kun i gruppetitlerne.
7. **De andre repoer:** Konventionstrænerens og Post Mortems skærme overholder ⓘ-reglen. Gør de ikke, skrives fundene under Afklaret og rettes ikke i denne del.
8. **Mellemrummet:** `.info-list` har 12 px mellem emnerne, også i Analyse. Kun ⓘ-vinduerne må ændre sig i pixelsammenligningen.

## Småting, der tages med

| Del | Småting |
| --- | --- |
| 1 | Vagttesten `intet-andet.test.ts` afgrænses til fletningen `f7b0df2` før noget andet (PLAN, småting). |
| 2a | "Alle trænere" får kort til Modspil og Spilplan i samme stil, og teksten bliver "Syv trænere og en analyse af jeres klubaften. Hele kortet er et link." / "Seven trainers and an analysis of your club evening. The whole card is a link." Kortenes billeder foreslås af Claude Code og vises på skærmbilleder. |
| 2a | Topbåndets sætning nævner modspil, og "håndvurdering" bliver "håndevaluering" som sporets navn (dansk, bred og mobil; engelsk "hand evaluation" står allerede). |
| 2a–2d | Sidefoden har den fælles liste overalt: Spilplan i alle fire, Post Mortem i Fordelingstræneren og Konventionstræneren, Modspil og Spilplan i Post Mortem. Det afløser de to linjer om sidefoden under "Småting" i PLAN. |
| 2c, 2d | "Om mig og kontakt" i sidefoden står på én linje ved 320–390 px. I dag brydes den i Fordelingstræneren ved 375 px. |
| 2c | Sprogknappen under titlen på appens forside forsvinder; den står i bjælken. |
| 4 | Modspils Indstillinger: niveaulinjen i Dine data står som almindelig tekst, og dens ⓘ samles med kortets. |
| 4 | Spilplans kortoverskrifter "I DAG", "VÆLG SELV" og "BOGENS REGEL" står med almindelige bogstaver. |
| 4 | `scripts/tjek-bred-layout.mjs` rettes til appen efter del 1 og 2c (tekstlinket i stedet for den runde ←, sprogknappen i topbjælken), så dets 23 gamle fejl forsvinder (rådgiverens svar på del 3b). |

## Afklaret

**Franks valg (5. dec. 2026):** punkt 1–4 ovenfor.

**Rådgiverens valg (kan ændres før fletningen):**
1. **Forsiden** beholder menuen i topbåndet (SPEC-ny-forside.md) med de samme punkter, paneler og burger. Alle andre sider får den sorte bjælke.
2. **Sidefoden** forbliver et afrundet kort som på forsiden. Kritikerens forslag om fuld bredde er fravalgt, fordi forsiden har samme sidefod, og problemet var, at den blev klemt ind i 480 px.
3. **Ingen tredje række med brødkrummer.** På mobil koster en række mere plads, end den giver, og med højst to niveauer er bjælken og tekstlinket nok.
4. **Ingen bundmenu.** Siden består af fire repoer med hver sin teknik. En fælles bjælke kan deles mellem dem, en bundmenu kan ikke uden en stor ombygning.
5. **Brudpunkterne er 1000 og 600 px** som på forsiden og i bred-layoutet. Kritikerens 768 px er fravalgt.
6. **Indstillinger står i én smal spalte**, ikke i to, så der er ingen tomme pladser, og alle Indstillinger ser ens ud.
7. **Navnet i appen:**
   - `<title>`: "Trænere – fordeling, point, spilføring og modspil i bridge" / "Trainers – distribution, points, declarer play and defence in bridge".
   - Manifestet: `name` "Kontraktbridge – Trænere" og `short_name` "Kontraktbridge" (navnet under ikonet på telefonen).
   - Importens fejlbesked: "Filen indeholder ikke data fra trænerne."
   - Vejledningens første sætning skrives om uden appnavnet, og Frank læser den før fletningen.
8. **Spilplans undertitel** i menuen er "Spilføring" / "Declarer play" som Farvebehandlings.
9. **Linket nederst i Trænere-panelet** er "Oversigt med dagens status →".

**Kritikerens kommentarer til specen (5. dec. 2026, rådgiverens vurdering):**
1. **Sprogknappen øverst i burgerens dialog** ved luk-knappen: taget med. Valget ses uden at rulle, og det er der, man leder efter det.
2. **Aktiv markering** på gruppeknappen og det aktive punkt: taget med. Konventionstrænerens markering af det aktive punkt genbruges.
3. **"← <forælder>" direkte til forælderens adresse:** målet er taget med, men ikke midlet.
   - **Målet:** linket ender nu altid på forælderen. Det var et hul i første udgave: åbnes en underskærm fra en anden skærm i appen, kunne `history.back()` vise en anden skærm end den, linket nævner.
   - **Midlet:** at gå til forælderens adresse med en ny post er fravalgt, fordi det lægger en løkke i historikken. Efter Modspil → Indstillinger → Modspil åbner browserens Tilbage Indstillinger igen.
   - **Specens løsning:** linket bruger `history.back()`, når den forrige post er forælderen, og ellers `replaceState`. Det er lige så forudsigeligt og holder historikken ren.
4. **12 px mellem emnerne i `InfoList`:** taget med i del 4 (i dag 8 px).

**Rettet under del 1 (5. dec. 2026):** tabellen havde ingen kolonne for forælderen, så Claude Code udledte den af adressen. Dermed førte "Hvilken model?" åbnet fra Indstillinger til Håndevalueringens forside, og brugeren mistede sin plads midt i valget af model. Desuden ville browserens Tilbage bagefter åbne Indstillinger fra Håndevalueringens forside. Forælderen står nu i tabellen, og for "Hvilken model?" er den Indstillinger, som før del 1.

**Rådgiverens svar på fundene i del 1 (5. dec. 2026):**
1. **"Hvilken model?" fra Indstillinger:** rettes. Forælderen er Indstillinger (tabellen), og testen rettes tilbage.
2. **"Hvilken model?" fra facit:** godkendt.
3. **Farvebehandlings skærme i Træning:** godkendt. Adresserne står nu i tabellen.
4. **Indstillinger uden sporets sidehoved:** godkendt.
5. **Modspils Indstillinger midt i en session:** rettes. En underskærm åbnet inde fra en session fører tilbage til sessionen, og sessionen fortsætter som før del 1 (tabellen). At miste en halv session for at se sine metoder er værre end en knap, der ser anderledes ud.
6. **Sessionen ender på sporets forside:** godkendt, fordi forsiden viser dagens status. Fordelings session gør det samme og ender på Fordeling, også når den er startet fra Trænere, så alle spor opfører sig ens.
7. **En sessionsadresse uden session:** godkendt.
8. **`npm test`:** fire tests ramte tidsgrænsen, fordi andre kørsler gik samtidig. Hele suiten køres igen alene (ingen anden Claude Code-session, Vite eller Chrome samtidig), og alle 1749 skal være grønne eller sprunget over som før.

**Rådgiverens svar på fundene i del 2a (5. dec. 2026):**
1. **Ordet Kontraktbridge på forsiden under 600 px:** godkendt. Det gælder også logoet alene i menu-dialogen.
2. **Piller på 44 px og en bjælke på 60 px:** godkendt. Konventionstrænerens piller følger med i 2b.
3. **Bjælken tegnes af scriptet:** godkendt. Uden JavaScript har sidefoden alle links.
4. **Sproget og `window.LANG`:** godkendt.
5. **Trænere ▾ og Opslag ▾ på forsiden åbner panelerne:** godkendt. "Se alle trænere" fører fortsat til `#traenere`.
6. **Panelet lukker, når tastaturet forlader gruppen:** godkendt.
7. **De to nye kort:** godkendt som forslag. Frank ser billederne igennem før fletningen ("7 + 2 = 9 stik" for Spilplan og ♥7 med "11 − 7 = 4" for Modspil).
8. **De andre tjek med nye forventninger:** godkendt.
9. **`<meta name="description">` og `og:description`:** tages med i 2a før fletningen. De nævner modspil og bruger "håndevaluering" som topbåndets sætning. Det er samme rettelse som topbåndets, så afgrænsningen udvides til de to linjer.

**Rådgiverens tilføjelse til 2a før fletningen (5. dec. 2026):** `tjek_topbjaelke.mjs` får `--sider` og `--url` (se "Kontrollen" under Målbilledet), og forsidens fire sider flyttes til `tools/topbjaelke-sider.json` i samme format. Uden det skulle 2b, 2c og 2d hver have en ekstra gren i Forside for at lægge deres sider i scriptet. 2a's tjek skal give samme resultat som før (959 grønne).

**Rådgiverens svar på fundene i del 2b (5. dec. 2026):** rådgiveren har prøvet grenen lokalt ved 1280 og 390 px. Bjælken, den lokale række med Træn markeret og sektionsnavnet som link på trænersiderne virker, og siden ruller ikke vandret.
1. **Tagget `v-foer-topbjaelke-faelles`:** godkendt.
2. **`viden/konventionskort.html`:** forslaget er godkendt og tages med før fletningen. Siden får `data-sprog` og `"engelsk": true` på listen, så bjælken følger siden på engelsk.
3. **Den lokale række:** godkendt.
4. **Støjgrænsen i `tjek_bred_multi.mjs`:** godkendt.
5. **`tools/uden_bjaelke.py`:** godkendt.
6. **To klik på sprogknappen:** godkendt.
7. **De to røde tjek, der også var røde på `main`** (`tjek_muiderberg.py` punkt 5 og `tjek_skrifttyper.py`): rettes ikke her. De står under Småting i PLAN til næste gren i Konventionstræner.
8. **Det ene tjek, der fejlede én gang** (`markering.html` ved 320 px, 4 px): godkendt som støj, da det ikke kunne genskabes i 80 forsøg.

**Rådgiverens svar på fundene i del 2d (5. dec. 2026):** rådgiveren har prøvet grenen lokalt. Ved 1280 px viser aftenen "Kontraktbridge / Post Mortem" med sektionsnavnet som link og pilen tilbage, Trænere er aktiv, der er ingen sprogknap, og sidefoden har den fælles liste. Ved 390 px stikker intet ud, og "Om mig og kontakt" står på én linje.
1. **`--live` og sider med testdata:** rettes før fletningen, men med et felt i stedet for at lede efter `?testsvar=` i adressen. Sidelisten får det valgfri felt `"live": false`, og `--live` springer de sider over (se "Kontrollen"). Det er en lille gren `topbjaelke-live` i Forside (tag `v-foer-topbjaelke-live`), som Frank godkender sammen med 2d.
2. **Valg af hold og mailen med pil og sektionslink:** godkendt.
3. **"Om mig og kontakt" på egen linje på smalle telefoner:** godkendt; teksten står på én linje.
4. **"Åbn menuen" og "Luk menuen" på undtagelseslisten:** godkendt.
5. **De gamle `.topbar`-regler:** fjernes før fletningen, og `tjek_udskrift.mjs` tjekker, at den nye bjælke er skjult i udskriften.
6. **`--server` i `CLAUDE.md`:** skrives før fletningen.
7. **`meldesamtale.test.tsx` over 5 s i hele suiten:** testen får en tidsgrænse på 30 s som de tunge tests i Fordelingstræneren, så `npm test` er grøn (152 af 152).
   **Tilføjet efter næste kørsel (5. dec. 2026):** to tests mere lå på grænsen (`mail.test.tsx`, "Udskriv lader brugeren vælge spil …", og `tilgaengelighed.test.tsx`, "ingen klikbare div'er"). De får også 30 s, og reglen skrives i Postmortems `CLAUDE.md` som i Fordelingstræneren: tunge jsdom-flows har en tidsgrænse på 30 s. `npm test` skal være grøn tre gange i træk før fletningen.

**Rådgiverens svar på fundene i del 2c (5. dec. 2026):** rådgiveren har prøvet grenen på dev-serveren. Trænere har bjælken og h1 "Trænere"; på Modspils Indstillinger er "Modspil" i bjælken et link, der viser Modspil uden en ny post i historikken; sprogknappen skifter til engelsk og gemmer `lang`, og skiftet tilbage virker; burgeren ved 390 px har logoet, sprogknappen og luk-knappen øverst og Modspil markeret, og intet stikker ud. Teksterne til gennemgang er i beskrivende form og følger husets ord.
1. **`dovent.tsx` i stedet for `React.lazy`:** godkendt.
2. **Farvebehandling og Analyse med hver sin nøgle:** godkendt.
3. **Sprogskiftet tegner skærmen forfra:** godkendt. Sprogskiftet er sjældent og findes ikke i en session.
4. **Almindelige links i menuen og sidefoden:** godkendt. Et valg i menuen er en ny navigation, så en post i historikken er rigtig.
5. **Sikkerhedsmargenen (`safe-area-inset`):** ikke en hindring for fletningen. Alle fire repoer bruger `viewport-fit=cover`, men uden `apple-mobile-web-app-status-bar-style` er margenen øverst 0 i portræt, også i appen på hjemmeskærmen. I liggende format kan logoet komme ind under kanten ved kameraet. Rettelsen hører til i Forsides `topbjaelke.css` (top, venstre og højre) med kopierne i de tre andre repoer og står under Småting i PLAN.
6. **`docs/MODEL.md`:** godkendt uændret.
7. **Testen frosset til `ca50542`:** godkendt.
8. **`forbindelser.test.ts` over 300 s i hele suiten:** godkendt som kendt; den er grøn alene, og løseren er uændret.

**Rådgiverens svar på fordelingen i del 3 (5. dec. 2026, efter session 3a):** fordelingen under "Del 3" i status er godkendt, med én ændring i rammen.
1. **Fordelings Niveau i højre spalte:** godkendt; spalterne bliver næsten lige høje.
2. **Modspils Indstillinger i kortet Metoderne (højre spalte):** godkendt; knappen hører til kortet, der beskriver indstillingen.
3. **Påmindelsen om eksport i venstre spalte under I dag:** godkendt.
4. **Spilplan med skabelonens spaltebredder:** godkendt; alle fem sporforsider er ens.
5. **Farvebehandlings Dine data i to kolonner:** godkendt som undtagelse. Farvebehandling følger SPEC-bred-layout.md og står under "Uændret"; Rådgiverens valg 6 gælder sporenes og appens Indstillinger.
6. **Sidefodens bredde og rammen:** sidefoden har samme bredde på alle skærme, 1136 px ved 1280 px som på Trænere. Sporforsiderne bruger samme ramme som Trænere i stedet for `--wide-width`, så kortenes yderkanter flugter med sidefoden; med `--wide-width` ville sidefoden stikke 8 px ud på hver side. Accepttesten udvides med sidefodens bredde ved 1280 px og med, at sporforsidernes yderkanter flugter med sidefodens (±1 px). Farvebehandling og Analyse beholder `--wide-width`.

**Rådgiverens svar på del 3b (6. dec. 2026):** rådgiveren har gennemgået status og skærmbillederne ved 1280 px af Fordeling, Spilplan, Modspil, Håndevaluering og Modspils Indstillinger (ingen server kørte, så grenen er ikke prøvet i browseren). Kortenes yderkanter flugter med sidefoden på alle fem sporforsider, Indstillinger står i én centreret spalte, og sidefoden står nederst. Fund 1–10 er godkendt. Grenen er klar til Franks godkendelse.
- **Til del 4, ikke del 3:** skærmbillederne viser de ⓘ, del 4 rydder op i (ved Start dagens session, ved Indstillinger og ved Fordelings fire knapper), Spilplans overskrifter med versaler og Eksportér og Importér under hinanden.
- **Småting til del 4:** `scripts/tjek-bred-layout.mjs` har 23 fejl, som også er på `main`, fordi det stadig forventer den runde ← fra før del 1 og sprogknappen på sporets skærm fra før del 2c. Det rettes til den nuværende app på grenen til del 4.

**Rådgiverens svar på del 4 (8. dec. 2026, efter 4a og 4b i ét stræk):** rådgiveren har læst status og set skærmbillederne af Trænere og Fordeling og Spilplan ved 1280 px og Modspil ved 390 px. Siderne er langt roligere: én ⓘ pr. kort, Start dagens session i kortet I dag, sporkortene som links og almindelige overskrifter. Placeringerne og Claude Codes valg 1–8 er godkendt med to rettelser, og teksterne har rådgiverens anbefalinger; Frank vælger.
1. **Indstillingers hjælp i titlens ⓘ** (tekst 3): fjernes fra titlerne. Hjælpen hører til der, hvor indstillingerne er. I Pointregnskab og Håndevaluering står samme tekst allerede ved titlen på deres Indstillinger. På Trænere flytter teksten til titlens ⓘ på appens Indstillinger (`#indstillinger`), og titlen Trænere har så ingen ⓘ. Accepttest 2 tæller teksten på dens nye skærm.
2. **Titlens ⓘ står lige efter titlen** på alle skærme, som i kortene ("I dag ⓘ"). I dag står den efter titlen på Trænere og Fordeling, men yderst til højre på Spilplan og Modspil. Niveaumærket bliver til højre.
3. **Anbefalinger til teksterne** (Frank vælger):
   - **Tekst 1, Modspil på Trænere:** Claude Codes forslag; kun sporets emne bliver stående.
   - **Tekst 2, emner med mere end to sætninger:** Claude Codes forslag, også de tre emner Træning, Selvvalgt og Analyse i Farvebehandlings titel. Håndevaluering får to emner, fordi Indstillinger ikke længere står i titlens ⓘ: "Håndevaluering" (træner at regne din hånd og at vælge niveau ud fra parrets point med hp og støttepoint: hp for begge hænder, og bordet tæller støttepoint, når det har mindst 3 trumf. Under Indstillinger kan Franks P-model vælges i stedet.) og "Niveau" (Niveauet stiger, når over 90 % af de seneste 20 svar er rigtige, og falder under 80 %.). Med P-modellen lægges "Parrets P afgør niveauet." sammen med den første sætning som foreslået.
   - **Tekst 3:** som punkt 1 ovenfor.
**Franks valg (8. dec. 2026):** ja til rådgiverens anbefalinger til teksterne og til de to rettelser.
4. **Efter fletningen:** pixelsammenligningen i `tjek-bred-layout.mjs --modspil` og `--spilplan` sammenlignes med fletningen af del 4 i stedet for `v55-foer-spilplan-skaerme`, så de 8 kendte forskelle fra del 1–4 forsvinder.

**Status (skrives af Claude Code pr. del):**

- Del 1 (Fordelingstræneren, grenen `adresser-tilbage`; `main` (`c7d10f4`) er tagget `v56-foer-adresser-tilbage`): vagttesten afgrænset til `f7b0df2` i `0895d33`, accepttestene røde i `eb8733a` og byggeriet i `476e776`. **Godkendt af Frank og flettet 5. dec. 2026** i `ca50542` (`--no-ff`) med linjen i `docs/specs/README.md` og fletningen i `CLAUDE.md` i `7b29b68`; grenen er slettet. Frank pusher (et push til `main` udgiver), og live-tjekket følger efter udgivelsen.
  - **Accepttestene** står i `src/app/adresser-tilbage/` (176 tests i fire filer). Mod koden ved tagget fejlede 147. De 29, der bestod, vogter det, der skal være uændret: de gamle adresser, sporenes forsider, der allerede havde en adresse, lagringens nøgler og filer, forsiden uden rund ← og fanerne. Efter byggeriet er alle 176 grønne.
  - **`npm test`** (tsc og Vitest, 207 filer og 1749 tests) kørte lokalt på Windows i PowerShell med jsdom: 1743 grønne og 2 sprunget over. Fire tests ramte tidsgrænsen, mens den røde kørsel, Vite og Chrome kørte samtidig: `App.test.tsx` (den legendariske albumplads, 5 s) og tre af løserens tests i Farvebehandling (120–300 s). De fire filer og testene, der læser `styles.css`, er kørt igen alene og er grønne (12 filer, 101 tests). Fagordstesten og testen for beskrivende form er grønne.
  - **De eksisterende tests:** 13 filer klikkede på de runde ← ("Tilbage", "Tilbage til forsiden", "Back", "Back to Training" og andre) og bruger nu tekstlinket. To af dem starter nu på sporets forside, fordi Indstillinger og vejledningen har deres egen adresse.
  - **Skærmbillederne:** otte i `skaermbilleder\adresser-tilbage\` (Trænere, Modspil, Modspils Indstillinger og "Hvilken model?" ved 1280 og 390 px), taget i Chrome uden vindue fra Vites dev-server. Tekstlinket står over overskriften, der er ingen rund ←, og intet stikker ud.
  - **Fundene og Claude Codes valg** (kan ændres før fletningen):
    1. **"Hvilken model?" åbnet fra Indstillinger:** før førte ← tilbage til Indstillinger. Nu fører "← Håndevaluering" til sporets forside, fordi linket altid fører til forælderen i adressetabellen. Testen i `modelvalg-skaerme.test.tsx` er rettet til det.
    2. **"Hvilken model?" åbnet fra facit i sessionen** har ingen topbjælke og beholder sin runde ← tilbage til sessionen. Adressen er `#haandevaluering/hvilken-model` som før.
    3. **Farvebehandlings skærme i Træning** (Paladset, Klubaften, Statistik og Dine data) har fået adresser, som tabellen ikke nævner (`#farvebehandling/palads`, `/klubaften`, `/statistik` og `/data`), og tekstlinket "← Træning" med fanens navn. Fanerne har ingen adresse og lægger ingen post.
    4. **Pointregnskabs og Håndevaluerings Indstillinger** stod under sporets sidehoved. Nu har de kun tekstlinket og "Indstillinger" som h1, som de andre spor.
    5. **Modspils Indstillinger åbnet midt i en session** (mærket med profilen): "← Modspil" viser Modspil, og sessionen slutter, fordi forælderen er sporets forside.
    6. **En session startet fra forsidens I dag** lægger to poster (`#<spor>` og `#<spor>/session`), så Tilbage og ✕ viser sporets forside, og Tilbage igen viser Trænere. Fordelings session startet fra Trænere vender som i dag tilbage til Trænere.
    7. **En sessionsadresse uden session** (fx efter Afslut) erstattes med sporets forside.
    8. **Linkets tilgængelige navn** er "Tilbage til <forælder>" / "Back to <parent>", og pilen er skjult for skærmlæsere.
    9. **Et skridt tilbage, der venter:** linket bruger `history.back()`, og browseren tager skridtet lidt efter. Imens viser skærmen målet, og næste navigation venter, til skridtet er taget, så et hurtigt klik ikke lander på den post, browseren er ved at forlade. Det viste sig i de eksisterende tests, der klikker videre med det samme.
    10. **Mellemrummet efter pilen** forsvandt i linkets flex-boks. Det står nu som `gap: 0.3em` i `.tilbage a`.
  - **Tokenforbrug** (session 1, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit; med læsningen til del 2a i samme session): nye input 424, skrevet til cachen 610 665, læst fra cachen 45 111 642, output 226 492.
  - **Rettet efter rådgiverens svar (5. dec. 2026; testene røde i `a1813a7`, rettelserne i `1646470`; stadig stoppet før fletningen):** fund 1 og 5 ovenfor og den sidste sætning i fund 6 gælder ikke længere.
    - **Svar 1:** forælderen står i adressetabellen (`FORAELDER` i `src/ui/adresse.ts`) og udledes ikke længere af adressen. "Hvilken model?" har Indstillinger som forælder og tekstlinket "← Indstillinger", også åbnet direkte fra adressen.
    - **Svar 5:** Modspils Indstillinger åbnet fra opgavens mærke med profilen står i sessionen uden topbjælke med den runde ← ("Tilbage til sessionen" / "Back to the session"), og sessionen fortsætter på samme opgave.
    - **Svar 6:** ✕, Afslut og browserens Tilbage ender altid på sporets forside: `forladSession` går et skridt tilbage, når den forrige post er sporets forside, og erstatter ellers sessionens post. Fordelings session startet fra Trænere lægger Fordeling før sessionen som de andre spor.
    - **Farvebehandlings fire skærme i Træning** vælger fanen Træning, så "← Træning" viser den, også når skærmen er åbnet fra en anden fane (et bogmærke eller browserens Frem).
    - **SPEC.md og CLAUDE.md** beskriver adressetabellen og rettelserne.
    - **Testene:** de nye står i `src/app/adresser-tilbage/rettelser.test.tsx`: "Hvilken model?" fra Indstillinger og åbnet direkte, Modspils Indstillinger fra profilmærket, Fordelings session fra Trænere med ✕ og med Tilbage, to hurtige klik på tekstlinket og linket fulgt straks af Tilbage samt Farvebehandlings fire skærme. Tre tests, som svarene ændrer, er flyttet fra de gamle filer, og `modelvalg-skaerme.test.tsx` forventer igen Indstillinger. Ved `a1813a7` var 18 af 203 røde. Efter rettelserne er `src/app/adresser-tilbage/` og `modelvalg-skaerme.test.tsx` grønne (6 filer, 203 tests).
    - **`npm test`** (tsc og Vitest) kørte alene lokalt på Windows i PowerShell med jsdom: 208 filer og 1769 tests, 1767 grønne og 2 sprunget over som før, på 560 s. Ingen test ramte tidsgrænsen. Imens kørte ingen anden testkørsel, Vite eller Chrome uden vindue; Franks egen Chrome og en anden Claude Code-session i VS Code var åbne, men uden node-, Vite- eller testprocesser. Fagordstesten og testen for beskrivende form er grønne.
    - **Skærmbillederne:** `hvilken-model-1280.png` og `hvilken-model-390.png` i `skaermbilleder\adresser-tilbage\` er erstattet. Skærmen er åbnet med knappen på Håndevaluerings Indstillinger i Chrome uden vindue fra Vites dev-server. "← Indstillinger" står over overskriften, der er ingen rund ←, og intet stikker ud.
    - **Tokenforbrug** (sessionen, der afsluttede rettelserne, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit; testene og rettelserne blev skrevet i en tidligere session og er ikke talt med; kørt med Opus 5.5, selvom opgaven nævnte Sonnet): nye input 86, skrevet til cachen 89 914, læst fra cachen 3 293 912, output 15 102.
  - **Udgivet og live-tjekket (5. dec. 2026, rådgiveren i den indbyggede browser):** Frank pushede `main` (`7b29b68`) og tagget `v56-foer-adresser-tilbage`. Appen var først den gamle version fra offline-kopien og skiftede efter "Opdatér". Ved 1280 px: Trænere → Modspil → Indstillinger → "← Modspil" → Tilbage ender på Trænere; Håndevaluering → Indstillinger → Hvilken model? → "← Indstillinger" viser modelvalget. Ved 390 px: browserens Tilbage i en Modspil-session viser Modspils forside med topbjælken, og Indstillinger har "← Modspil" over overskriften uden vandret scroll. Alt i orden.
- Del 2a (Forside, grenen `topbjaelke`; `main` (`b5f9b0e`) er tagget `v-foer-topbjaelke`): accepttesten og kilden røde i `1065ad2` og byggeriet i `07fe138`. **Godkendt af Frank og flettet 5. dec. 2026** i `1f08d01` (`--no-ff`, med rettelsen i `263dc0e` og rådgiverens tilføjelse i `337fc0e`). Linjen i `docs/specs/README.md` er skrevet, og fletningen står i `CLAUDE.md` i `89db792`; grenen er slettet. Frank pusher (et push til `main` udgiver), og live-tjekket (`tjek_topbjaelke.mjs --live`) følger efter udgivelsen.
  - **Accepttesten** `tools/tjek_topbjaelke.mjs` dækker punkt 1–7, 9 og 10 for de fire sider ved 1280, 999, 390 og 320 px på dansk og engelsk. Den kører i Chrome uden vindue mod en lille webserver i arbejdsmappen. Mod koden ved tagget fejlede 126 af 137 tjek; testen springer resten af en side over, når bjælken mangler. De 11, der bestod, var sproget, der gemmes under `lang`, og 320 px uden vandret scroll. Efter byggeriet er alle 957 grønne, også punkt 10. Kopierne i de tre andre repoer meldes som "ikke lavet endnu".
  - **Repoets øvrige tjek** er grønne, alle kørt lokalt på Windows:
    - `tjek_ny_forside.mjs` (216), `tjek_kun_siden.mjs` (52), `tjek_om_mig.mjs` (165), `tjek_engelsk_om_mig.mjs` (10) og `tjek_scoring.mjs` (250);
    - `tjek_skrifttyper.mjs` (32), `tjek_bredde.mjs` (6), `tjek_privatliv.mjs` (10) og `tjek_kontakt.mjs` (8);
    - de syv Python-tjek (117 tests), med fagordstesten og testen for beskrivende form.
  - **Skærmbillederne:** 22 i `skaermbilleder\topbjaelke\`:
    - bjælken på de fire sider ved 1280, 390 og 320 px;
    - panelerne Trænere og Opslag ved 1280 px;
    - burgermenuen ved 390 og 320 px;
    - de to nye kort ved 1280, 390 og 320 px;
    - forsiden ved de tre bredder.
  - **Fundene og Claude Codes valg** (kan ændres før fletningen):
    1. **Forsiden beholder ordet Kontraktbridge under 600 px** og topbåndets logo på 40 px (36 px under 1000 px). Specens tabel giver forsiden "kun logo og navn", og topbåndets udseende må ikke ændre sig ud over menuen. Reglen om at skjule ordet under 600 px gælder derfor kun sider med et sektionsnavn, og accepttesten er rettet til det efter den røde commit. Menu-dialogen viser kun logoet under 600 px på alle sider, også på forsiden, for ellers er der ikke plads til sprogknappen ved 320 px.
    2. **Pillerne er 44 px høje** (Konventionstrænerens er 36 px) for trykfladens skyld. Med 8 px luft over og under er bjælken 60 px høj, som Konventionstrænerens (12 + 36 + 12).
    3. **Bjælken tegnes af scriptet.** Uden JavaScript er bjælken tom, som Konventionstrænerens i dag, og sidefoden har alle links.
    4. **Sprogknappen:** `topbjaelke.js` gemmer valget under `lang` og viser siden igen på det andet sprog; sidernes egne scripts oversætter kun. Scriptet læser `window.LANG` først, så Konventionstrænerens `lang.js` kan styre sproget i 2b.
    5. **Forsidens menu** førte før til ankrene `#traenere` og `#opslag` på siden. Nu åbner Trænere ▾ og Opslag ▾ panelerne, og knappen "Se alle trænere" i topbåndet fører stadig til `#traenere`.
    6. **Panelet lukker også, når tastaturet forlader gruppen** (Tab forbi sidste punkt), ud over Esc, klik uden for og et valg.
    7. **De to nye kort** har ingen mærkat. Teksterne er sporenes egne beskrivelser i appen (`src/app/tracks.ts`) i kortets længde. Billederne er Claude Codes forslag:
       - Spilplan: "7 + 2 = 9 stik" (de sikre stik og kilden til det manglende);
       - Modspil: ♥7 og "11 − 7 = 4" (regel 11).
    8. **Andre tjek med nye forventninger:**
       - `tjek_ordbog.py` og `tjek_kontakt.py` forbød alle hentede scripts og tillader nu kun `../assets/topbjaelke.js`.
       - `tjek_engelsk_om_mig.mjs` klikker på `a.tb-brand` og regner ▾ og "Menu" som ens på begge sprog.
       - `tjek_ny_forside.mjs` måler den nye menu og burger, otte kort, den nye ledetekst og sidefoden med Spilplan. Sidefoden må højst være to linjer højere end før Modspil.
       - `tjek_fagord.py` læser også topbjælkens danske tekster i `tools/topbjaelke.json`, og det gør `tjek_bydeform.py` dermed også. "Åbn menuen" og "Luk menuen" stod allerede på undtagelseslisten.
    9. **Uden for afgrænsningen, ikke rettet:** forsidens `<meta name="description">` og `og:description` siger stadig "håndvurdering" og nævner ikke modspil, fordi kun topbåndets sætning måtte ændres.
  - **Tokenforbrug** (session 1 efter del 1, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit; del 1's tal er trukket fra): nye input 222, skrevet til cachen 346 672, læst fra cachen 27 229 541, output 157 280.
  - **Rettet før fletningen (5. dec. 2026, rådgiverens svar punkt 9; `263dc0e`, stadig stoppet før fletningen):** forsidens to beskrivelser nævner nu modspil og siger "håndevaluering" som topbåndets sætning:
    - `<meta name="description">`: "Gratis bridgetrænere til meldinger, fordelinger, pointregnskab, spilføring, modspil og håndevaluering. De kører i browseren, også på mobilen, og kræver intet login."
    - `og:description`: "Træning i konventioner, fordelinger, pointregnskab, farvebehandling, modspil og håndevaluering – lidt hver dag, gratis og uden login."
    - Siden har ingen engelsk udgave af beskrivelserne, så der var ingen engelsk at rette.
    - **Accepttesten** `tjek_topbjaelke.mjs` har fået to tjek under punkt 9, ét for hver beskrivelse. Før rettelsen fejlede de to (2 af 955 med `--hurtig`); efter den er alle 959 grønne, også punkt 10.
    - **`tjek_bydeform.py`** viste, at den læser attributterne, med den gamle beskrivelse som eksempel. Eksemplet er den nye beskrivelse nu.
    - **Kørt lokalt på Windows, alle grønne:** `tjek_ny_forside.mjs`, `tjek_topbjaelke.mjs`, `tjek_kun_siden.mjs`, `tjek_fagord.py` (6 tests) og `tjek_bydeform.py` (5 tests).
    - **Tokenforbrug** (session 2, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit): nye input 30, skrevet til cachen 42 769, læst fra cachen 786 705, output 6 929.
  - **Rådgiverens tilføjelse før fletningen (5. dec. 2026; `337fc0e`, stadig stoppet før fletningen):**
    - **`tools/topbjaelke-sider.json`** har forsidens fire sider og `rod` (`"/"`), dvs. hvor siderne ligger på www.kontraktbridge.dk. Hver side har:
      - `sti`: stien under `rod`;
      - `sektion`: nøglen under `sektioner` i `tools/topbjaelke.json`, som giver sektionsnavnet;
      - `engelsk`: om siden findes på engelsk;
      - `gruppe` og `punkt`: den aktive gruppe og det aktive punkts id, `null` for ingen.
    - **`tjek_topbjaelke.mjs`** tager `--sider=<fil>` (stien regnet fra mappen, scriptet køres i) og `--url=<adresse>`. Uden `--sider` bruger den forsidens liste og sin egen webserver som før. Den aktive gruppe og det aktive punkt kommer nu fra listen og ikke fra `sektioner` i kilden.
    - **Med `--live`** læser scriptet også `tools/topbjaelke-sider.json` i Konventionstræner, Fordelingstræneren og Postmortem og melder hver af dem som "ikke lavet endnu" uden at fejle, når den ikke findes.
    - **Fundene og Claude Codes valg** (kan ændres før fletningen):
      1. **`rod` i listen:** specen nævner kun sidernes felter. Lokalt viser de andre repoer deres sider fra roden af deres egen server, men på www.kontraktbridge.dk ligger de under `/konventionstraener/`, `/fordelingstraeneren/` og `/postmortem/`. Stierne står derfor under `rod`, som kun bruges med `--live`; lokalt står de under `--url`.
      2. **Med et andet repos liste** kører punkt 1–5 og 7 for listens sider, og kopierne sammenlignes som før.
         - Punkt 9 kræver forsiden på listen, og punkt 10 (Forsides egne tjek) kører kun med forsidens liste.
         - Uden forsiden på listen tjekker punkt 6, at siderne følger `English` gemt under `lang`, og at Dansk gemmes samme sted.
         - `--sider` med et andet repos liste stopper med en besked, hvis hverken `--url` eller `--live` er givet, fordi scriptets egen webserver kun viser Forside.
      3. **En sti med `#`** (Fordelingstrænerens skærme) åbnes fra en tom side, så browseren henter siden igen i stedet for kun at skifte `#`. `?lang=` står før `#`.
      4. **En side uden engelsk udgave** (`"engelsk": false`) tjekkes kun på dansk.
      5. **Fokusringen og skærmbillederne af panelerne og burgeren** bruger ordbogen og ellers listens første side efter forsiden.
      6. **Højdetjekket** nævner nu sektionsnavnene fra kilden: "Om mig, Bridgeordbog og Scoring i bridge" (før "Om mig, ordbogen og Scoring i bridge").
      7. **En forkert liste** stopper scriptet med en besked, før browseren starter. Det gælder en ukendt sektion, gruppe eller et ukendt punkt og et felt, der mangler.
    - **Testene, alle kørt lokalt på Windows:**
      - `tjek_topbjaelke.mjs` gav 959 grønne før ændringen og 959 grønne efter den, også punkt 10. Udskrifterne er ens linje for linje bortset fra højdetjekkets otte linjer (fund 6).
      - `--sider` og `--url` mod en anden webserver (Pythons `http.server`) med en prøveliste uden forsiden, med en sti med `#` og en side kun på dansk: 600 grønne.
      - `--live` melder de tre lister som "ikke lavet endnu". 126 af 137 fejler, ligesom den røde kørsel mod tagget, fordi www.kontraktbridge.dk endnu ikke har bjælken.
      - En liste med et ukendt punkt og `--sider` uden `--url` stopper begge med en besked.
      - `tjek_ny_forside.mjs` (216), `tjek_kun_siden.mjs` (52), `tjek_fagord.py` (6 tests) og `tjek_bydeform.py` (5 tests) er grønne.
    - **`CLAUDE.md` og `../SYSTEM.md`** nævner listen og de to tilvalg.
    - **Tokenforbrug** (session 3, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit; kørt med Opus 5.5, selvom opgaven nævnte Sonnet): nye input 60, skrevet til cachen 110 554, læst fra cachen 3 075 502, output 42 155.
  - **Udgivet og live-tjekket (5. dec. 2026, Claude Code):** Frank har pushet. `node tools/tjek_topbjaelke.mjs --live` fra Forside er grøn (3643 tjek) med listerne fra Forside og Konventionstræner; Fordelingstrænerens og Postmortems lister er "ikke lavet endnu".
- Del 2b (Konventionstræner, grenen `topbjaelke`; `main` (`b607d5a`) er tagget `v-foer-topbjaelke-faelles`): listen rød i `c5b40d9`. **Godkendt af Frank og flettet 5. dec. 2026** i `ae8e2f8` (`--no-ff`); Forside i `0e015e7`; grenene er slettet. Frank pusher, og live-tjekket (`tjek_topbjaelke.mjs --live`) følger efter udgivelsen. Med den fulgte grenen `topbjaelke-under` i Forside (`main` (`89db792`) er tagget `v-foer-topbjaelke-under`; `85fe398` og `9ef4d1a`).
  - **Bygget:** `assets/topbjaelke.js`, `.css` og `data/topbjaelke.json` kopieret uændret; `assets/topbar.js` slettet; Træn, Viden og Mine makkeraftaler i den nye `assets/lokalraekke.js`; sidefoden har de fælles lister. 14 sider på listen, alle undtagen forsiden med `under`.
  - **Forside-ændringerne (Franks svar 5. dec. 2026):** sidelisten har det valgfrie felt `under` (sektionsnavnet er så et link til sektionens forside), og på sider med `"engelsk": false` kræver tjekket, at der ingen sprogknap er.
  - **Testene, alle kørt lokalt på Windows:**
    - Listen mod grenen før byggeriet: 899 af 1252 fejlede. Efter byggeriet: 2585 grønne. I ét af kørslerne før den fejlede ét tjek (`markering.html` ved 320 px på engelsk med menuen åben, 4 px); det kunne ikke genskabes i 80 forsøg eller i næste fulde kørsel.
    - `tjek_topbjaelke.mjs` i Forside uden tilvalg: 962 grønne (de 959 og de tre kopier i Konventionstræner, byte for byte). Efter `under` alene, før kopierne fandtes: 959.
    - Grønne: `tjek_sidefod.mjs`, `tjek_viden_320.mjs` (965), `tjek_crowhurst_390.mjs` (712), `tjek_bred_multi.mjs`, `tjek_skrifttyper.mjs`, `tjek_mine_konventioner.py`, `tjek_mine_konventioner_side.mjs`, `tjek_fagord.py`, `tjek_bydeform.py`, `tjek_sprog.py`, `tjek_konventionskort.py`, `tjek_kort_eksempler.py`, `tjek_crowhurst.py`, `tjek_makker2_aftaler.py`, `tjek_makker2_bilag_c.py`, `tjek_makker2_markeringer.py`, `tjek_modspilsaftaler.py`, `tjek_multi_2ru.py` og `node --test` på de tre `*.test.mjs`.
    - **Røde, også på `main` før ændringen, ikke rettet:** `tjek_muiderberg.py` punkt 5 (de syv `ms-*`-poster i `data/konventioner.json`) og `tjek_skrifttyper.py` (tegningerne i `docs/specs/design/mine-konventioner/` henviser til Google Fonts).
  - **Pixelsammenligningerne** ser nu bort fra topbjælken, den lokale række og sidefoden (`tjek_viden_320.mjs`, `tjek_crowhurst_390.mjs` og `tjek_bred_multi.mjs`). Med dem skjult er siderne som før, bortset fra støj; ændringen ligger altså kun i de tre.
  - **Fundene og Claude Codes valg** (kan ændres før fletningen):
    1. **Tagget:** `v-foer-topbjaelke` fandtes allerede (den gamle bjælke, 17. okt.) og er ikke flyttet.
    2. **`viden/konventionskort.html`** har ikke `data-sprog` og står derfor kun på dansk på listen. Med `?lang=en` eller engelsk valgt er siden, den lokale række og sidefoden på engelsk, men bjælken på dansk. Forslag: giv siden `data-sprog` og `"engelsk": true`. **Rettet efter Franks svar før fletningen (`4f2ed01`):** listen er grøn (2705 tjek), og `tjek_viden_320.mjs` er grøn (965).
    3. **Den lokale række** er hvid med en tynd streg under, 53 px høj, med piller på 44 px. På trænersiderne er Træn markeret som før.
    4. **`tjek_bred_multi.mjs`** gav forskelle på ét farvetrin på en pixelrække og har fået samme støjgrænse som de to andre pixeltests (`tools/pixelstoej.mjs`).
    5. **Ældre tjek, der sammenligner med et tag** (`tjek_makker2_markeringer.py`, `tjek_mine_konventioner.py`, `tjek_muiderberg.py`), ser bort fra bjælken og rækken med `tools/uden_bjaelke.py`.
    6. **Sprogknappen** får et klik fra både `topbjaelke.js` og `lang.js`. Begge gemmer samme valg, og punkt 6 er grønt, så `lang.js` er ikke ændret.
  - **Skærmbillederne:** 12 i `skaermbilleder\topbjaelke-konventionstraener\`: forsiden, Træn (`#traen`), Stayman-træneren og `viden/2-over-1.html` ved 1280, 390 og 320 px.
  - **Tokenforbrug** (sessionen, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit; Sonnet 5.5): nye input 80, skrevet til cachen 223 267, læst fra cachen 7 115 541, output 38 460.
  - **Udgivet og live-tjekket (5. dec. 2026, Claude Code):** Frank har pushet. Alt er grønt på www.kontraktbridge.dk: `tjek_topbjaelke.mjs --live` (3643 tjek, forsidens og Konventionstrænerens sider), `tjek_sidefod.mjs --live` (136), `tjek_viden_320.mjs --live` (738; 227 pixeltjek sprunget over) og `tjek_crowhurst_390.mjs --live` (371; 341 pixeltjek sprunget over).
- Del 2d (Postmortem, grenen `topbjaelke`; `main` (`1155461`) er tagget `v-foer-topbjaelke-faelles`): listen og tjekkene røde i `b30c7ba`, byggeriet i `d98116b`. **Godkendt af Frank og flettet 5. dec. 2026** i `601235c` (`--no-ff`); Forside i `3002ba0`. Grenene er slettet. Frank pusher, og live-tjekket (`tjek_topbjaelke.mjs --live`) følger efter udgivelsen. Fund 1, 5 og 6 nedenfor er rettet før fletningen.
  - **Bygget:** `src/topbjaelke.json` og `.css` kopieret uændret; `TopBar` i `src/ui/Ramme.tsx` med samme markup, klasser og opførsel som `topbjaelke.js`, uden sprogknap; pilen tilbage står først på underskærmene; sidefoden læser de fælles lister fra `src/topbjaelke.json` (`src/tekster.ts`); "Om mig og kontakt" står på én linje.
  - **Siderne på listen:** 9: forsiden, valg af hold, aftenen (par 452, hold 450, par 3287), mailen og tre analysevinduer. Alle undtagen forsiden har `under`.
  - **Testsvarene:** det fælles tjek kan ikke selv lægge et svar i `sessionStorage`. `node tools/tjek_bredde.mjs --server` starter derfor en server, hvor `?testsvar=<navn>` gør det. `tjek_bredde.mjs` har også to nye tjek: "Om mig og kontakt" på én linje, og bjælken skjult ved udskrift.
  - **Testene, alle kørt lokalt på Windows:**
    - Mod koden ved tagget: 118 af 132 fejlede i det fælles tjek (resten af en side springes over uden bjælke), og 16 i `tjek_bredde.mjs`.
    - Efter byggeriet: `tjek_topbjaelke.mjs` med listen 1047 grønne; fra Forside uden tilvalg (`--hurtig`) 960 grønne, kopierne byte for byte; `tjek_bredde.mjs` og `tjek_udskrift.mjs` grønne; `tsc` og `vite build` i orden.
    - **`npm test` er ikke helt grøn:** 151 af 152. "vises kun ved måske … på alle 32 spil den 16. november" (`meldesamtale.test.tsx`) rammer tidsgrænsen på 5 s i den fulde kørsel (8,0–8,6 s). Det samme sker på `main` (7,1 s). Alene er den grøn (1,3 s), og med `--testTimeout=30000` er alle 152 grønne.
    - `api/`'s `pytest` er ikke kørt; funktionen er ikke ændret.
  - **Fundene og Claude Codes valg** (kan ændres før fletningen):
    1. **`--live` bliver rød efter udgivelsen:** på www.kontraktbridge.dk er der intet testsvar, så appen går fra de 8 underskærme til start. Prøvet lokalt uden testsvar: 32 tjek af "sektionsnavnet er et link til sektionens forside" fejler. De øvrige tjek består, men måler startskærmen. Forslag: en lille ændring i Forsides `tjek_topbjaelke.mjs`, så `--live` springer sider med `?testsvar=` over. Den er uden for afgrænsningen og er ikke lavet.
    2. **Valg af hold og mailen** har også pilen og `under`, ikke kun aftenen og analysevinduet.
    3. **Sidefoden på smalle telefoner:** knappen går ned på sin egen linje, når der ikke er plads. Det er sat direkte i `Ramme.tsx`, fordi `styles.css` ikke er i afgrænsningen.
    4. **Uden for afgrænsningen, men nødvendigt for punkt 10:** "Åbn menuen" og "Luk menuen" er føjet til `UNDTAGELSER` i `src/sprog/bydeform.ts`.
    5. **Ikke ryddet op:** de gamle `.topbar`-regler i `styles.css` bruges ikke længere. `tjek_udskrift.mjs` leder stadig efter `.topbar`, så dets tjek af "menu skjult" siger intet om den nye bjælke; det gør det nye tjek i `tjek_bredde.mjs`.
    6. **`CLAUDE.md` i Postmortem** nævner endnu ikke listen og `--server`, fordi filen ikke er i afgrænsningen.
  - **Skærmbillederne:** 9 i `skaermbilleder\topbjaelke-postmortem\`: startsiden, aftenen 16. november og analysevinduet for spil 7 ved 1280, 390 og 320 px.
  - **Tokenforbrug** (sessionen, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit; Sonnet 5.5): nye input 36, skrevet til cachen 198 460, læst fra cachen 2 876 989, output 25 213.
  - **Rettet efter rådgiverens svar (5. dec. 2026; ikke flettet):**
    - Forside, grenen `topbjaelke-live` (`main` (`aaacb5e`) er tagget `v-foer-topbjaelke-live`; `093ab22`): `"live": false` i sidelisten; `--live` springer siderne over og skriver antallet. Forsidens tjek gav 964 grønne før og efter med ens udskrift.
    - Postmortem: `"live": false` på de 8 sider med testsvar, de gamle `.topbar`-regler fjernet (`.topbar-tilbage` bruges stadig af pilen), `tjek_udskrift.mjs` kræver den nye bjælke skjult, `--server` i `CLAUDE.md`, og testen i `meldesamtale.test.tsx` har 30 s.
    - Grønne: `tjek_bredde.mjs`, `tjek_udskrift.mjs`, det fælles tjek mod Post Mortems sider (1047) og fra Forside uden tilvalg (964). `--live` med Postmortems liste skriver "8 sider ... sprunget over"; selve live-tjekket giver først mening efter udgivelsen.
    - **`npm test` er ustabil:** "Udskriv lader brugeren vælge spil og åbner browserens print" (`mail.test.tsx`) ligger på grænsen på 5 s i hele suiten. Den faldt i 4 af 6 kørsler med `npm test` (5,2–6,0 s); alene tager den 2,4 s, og på `main` 4,1–4,9 s i to fulde kørsler. Én kørsel faldt også på "ingen klikbare div’er" (`tilgaengelighed.test.tsx`, 5,07 s). Derfor blev grenene ikke flettet i første omgang.
    - **Efter Franks svar:** de to tests har 30 s (`1d078a7`), og reglen om tunge jsdom-flows står i Postmortems `CLAUDE.md`. `npm test` tre gange i træk: 152 af 152 hver gang.
    - **Efter fletningen, på `main`:** `tjek_bredde.mjs`, `tjek_udskrift.mjs`, det fælles tjek mod Post Mortems sider (1047) og fra Forside uden tilvalg (964) er grønne, og `vite build` går igennem.
  - **Live-tjekket (5. dec. 2026):** Post Mortems liste var med i live-tjekket efter del 2c ("Alt i orden", 7988 tjek); de 8 sider med `"live": false` blev sprunget over. Rådgiveren så desuden bjælken og sidefoden på www.kontraktbridge.dk/postmortem/ efter udgivelsen.
- Del 2c (Fordelingstræneren, grenen `topbjaelke`; `main` (`7b29b68`) er tagget `v57-foer-topbjaelke`): listen og accepttest 6 og 8 røde i `af8955b`, byggeriet i `c21210d`. **Godkendt af Frank og flettet 5. dec. 2026** i `6e24135` (`--no-ff`); grenen er slettet. Frank pusher (et push til `main` udgiver), og live-tjekket (`tjek_topbjaelke.mjs --live`) følger efter udgivelsen.
  - **Bygget:** `src/ui/topbjaelke.json` og `.css` kopieret uændret; `TopBar` med samme markup, klasser og opførsel som `topbjaelke.js`; sidefoden med de fælles lister; sproget under `lang`; sprogknappen på appens forside væk; h1 og bjælken siger Trænere; `<title>`, `og:title`, manifestet og importens fejlbesked efter Rådgiverens valg 7. `SPEC.md` og `CLAUDE.md` i repoet er opdateret.
  - **Siderne på listen:** 19: appens forside, de seks spors forsider, Analyse og 11 underskærme med `"under": true`.
  - **Testene, alle kørt lokalt på Windows:**
    - Røde før byggeriet: 490 af 533 i det fælles tjek (mod dev-serveren) og 41 af 41 i de nye Vitest-tests.
    - Det fælles tjek med appens liste mod den byggede app (`vite preview`): 4249 grønne.
    - `tjek_topbjaelke.mjs` fra Forside uden tilvalg: 966 grønne, kopierne byte for byte.
    - `scripts/tjek-sidefod.mjs` (nye lister): alt i orden. "Om mig og kontakt" og "About me and contact" står på én linje ved 320, 360 og 390 px.
    - `npm test` (tsc og Vitest i PowerShell) kørte alene: 210 af 211 filer; 1808 tests grønne, 2 sprunget over som før og 1, der ramte tidsgrænsen på 300 s (`solver/forbindelser.test.ts`, 314 s; løseren er ikke ændret). Filen alene: 10 af 10 grønne på 117 s. Fagordstesten og testen for beskrivende form er grønne.
    - Ikke kørt: pixelsammenligningerne mod ældre tags i `tjek-bred-layout.mjs` (bjælken er ny).
  - **Skærmbillederne:** 12 i `skaermbilleder\topbjaelke-traenere\`: Trænere, Modspil, Modspils Indstillinger og burgermenuen ved 390 og 320 px; ved 1280 px er der ingen burger, så det fjerde billede viser panelet Trænere. De er taget i Chrome uden vindue mod den byggede app.
  - **Godkendt af Frank undervejs, ud over afgrænsningen:** bjælken og sidefoden på de 7 underskærme, der manglede dem; vejledningens øvrige sætninger om sprogknappen og `tjek-sidefod.mjs`; ikonnavnet "Kontraktbridge" (også på iOS); de gamle `.topbar`-regler fjernet fra `styles.css`; sætningen i Farvebehandlings vejledning om Analyse; og en CSS-regel under 360 px, så Fordelings Indstillinger ikke ruller vandret ved 320 px.
  - **Fundene og Claude Codes valg** (kan ændres før fletningen):
    1. **De dovent hentede spor** indlæses nu med `src/app/dovent.tsx` i stedet for `React.lazy`, og imens står bjælken og sidefoden. Med `React.lazy` blev bjælken tegnet forfra efter ca. 300 ms, så en åben menu lukkede.
    2. **Farvebehandling → Analyse** fra sidefoden beholdt den gamle fane, fordi skærmen blev genbrugt. De to har nu hver sin nøgle.
    3. **Et sprogskift tegner skærmen forfra**, så valg på skærmen (fx en fane) nulstilles.
    4. **Links i menuen og sidefoden** er almindelige links til `/fordelingstraeneren/#…`. I den udgivne app skifter kun `#`; på dev-serveren åbnet på `/` henter det første klik siden igen. Efter et sådant link erstatter tekstlinket posten i historikken. Sektionsnavnet og "Oversigt med dagens status" går gennem appens navigation.
    5. **Sikkerhedsmargenen øverst** (`safe-area-inset-top`) fra den gamle bjælke findes ikke i den fælles stil. Det bør prøves på en iPhone med appen lagt på hjemmeskærmen; en rettelse hører til i Forsides kilde.
    6. **`docs/MODEL.md`** siger stadig "Håndevaluering i Fordelingstræneren". Teksten vises ikke i appen og er ikke ændret.
    7. **Eksisterende tests er rettet** til navnet, bjælken og sidefoden. Sammenligningen i `adresser-tilbage/lagring.test.tsx` er frosset til fletningen af del 1 (`ca50542`), fordi fejlbeskeden i `storage.ts` er ændret.
    8. **`../SYSTEM.md`** er opdateret ved fletningen.
  - **Tekster til gennemgang:**
    - Vejledningens første sætning: "Fordelingssporet træner hånd-fordelinger i bridge i daglige sessioner på 5 minutter. …" / "The Distribution track trains hand distributions in bridge in daily 5-minute sessions. …"
    - Vejledningen om sprog: "Sprogknappen i topbjælken, på smalle skærme i menuen ☰, skifter mellem dansk og engelsk." / "The language button in the top bar, on narrow screens in the ☰ menu, switches between Danish and English."
    - Vejledningen om valget: "Sprogknappen i topbjælken skifter mellem dansk og engelsk. Valget gemmes og gælder hele www.kontraktbridge.dk." / "The language button in the top bar switches between Danish and English. The choice is saved and applies to all of www.kontraktbridge.dk."
    - Farvebehandlings vejledning: "Farvebehandling er et spor blandt trænerne på Kontraktbridge, der …" / "Suit combinations is one of the trainers on Kontraktbridge and teaches …"
    - Importens fejlbesked: "Filen indeholder ikke data fra trænerne." / "The file does not contain data from the trainers."
    - Titlen: "Trænere – fordeling, point, spilføring og modspil i bridge" / "Trainers – distribution, points, declarer play and defence in bridge"
  - **Tokenforbrug** (sessionen, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit; kørt med Sonnet 5.5, selvom opgaven nævnte Opus): nye input 116, skrevet til cachen 394 952, læst fra cachen 13 121 764, output 73 399.
  - **Udgivet og live-tjekket (5. dec. 2026, Claude Code):** `main` er pushet. `node tools/tjek_topbjaelke.mjs --live` fra Forside er grøn (7988 tjek), nu med Fordelingstrænerens liste og de øvrige repoers; 8 sider med `"live": false` (Post Mortems testsvar) er sprunget over. Intet er rettet.
- Del 3 (Fordelingstræneren, grenen `ramme-bredder`; `main` (`6c463cc`) er tagget `v58-foer-ramme-bredder`): accepttestene røde i `67bb4ff`, udvidelsen efter rådgiverens svar 6 rød i `cc79fb6` og byggeriet i `70f95d3`. Session 3a skrev fordelingen og accepttestene, og rådgiveren godkendte fordelingen (Afklaret, "Rådgiverens svar på fordelingen i del 3"). Session 3b har bygget delen (afsnittet "Session 3b" nederst). **Godkendt af Frank og flettet 6. dec. 2026** i `e55108e` (`--no-ff`) med linjen i `docs/specs/README.md` og fletningen i `CLAUDE.md` i `6904731`; grenen er slettet. `../SYSTEM.md` og `../PLAN-aabne-opgaver.md` er opdateret. **Udgivet og live-tjekket 6. dec. 2026 (Claude Code):** Frank har pushet, og GitHub Actions udgav på 10 min 24 s (kørsel 47618197007). Den udgivne stil har rammen og skabelonerne, og `node tools/tjek_topbjaelke.mjs --live` fra Forside er grøn (7988 tjek; 8 sider med `"live": false` sprunget over). Intet er rettet.
  - **Fordelingen fra 1000 px (Claude Codes forslag til godkendelse):**
    - Over begge spalter står sporets sidehoved (tekstlinket "← Trænere", titlen med ⓘ og niveaumærket, i Spilplan også indledningen) og en eventuel fejlbesked om lagringen.
    - Spalterne er `minmax(0, 1fr)` og `minmax(0, 1.4fr)` med 24 px imellem, dvs. 457 og 639 px ved 1280 px og 380 og 532 px ved 1000 px.
    - HTML'en flyttes ikke. Elementerne placeres med klasser og grid, så skærmlæseren og tab-rækkefølgen er som i dag. Står et element i højre spalte før et i venstre i HTML'en, går tab-rækkefølgen frem og tilbage mellem spalterne, som på Spilplans forside i dag.

    | Spor | Venstre spalte | Højre spalte | Højde ved 1280 px (venstre / højre) |
    | --- | --- | --- | --- |
    | Fordeling | talfelterne med linjen om jokeren, I dag og Start dagens session | Niveau og de fire knapper Huskepalads, Album, Klubaften og Kurver | 316 / 279 px |
    | Pointregnskab | talfelterne, I dag, påmindelsen om eksport og Indstillinger | Husketeknikker | 392 / 302 px |
    | Spilplan | talfelterne, I dag, påmindelsen og Indstillinger | Vælg selv og Bogens regel | 405 / 502 px |
    | Modspil | talfelterne, I dag og påmindelsen | Metoderne med profilen og knappen Indstillinger | 298 / 161 px |
    | Håndevaluering | talfelterne, I dag, påmindelsen og Indstillinger | Husketeknikker | 392 / 353 px |

    Højderne er målt i Chrome på den byggede app ved tagget med hvert element sat til sin spaltes bredde, uden påmindelsen og med 16 px mellem elementerne.
  - **De smalle skærme** (én spalte på højst 70ch, ved 17 px Inter 751 px, centreret og med 16 px mellem kortene):
    - appens Indstillinger (`#indstillinger`);
    - Pointregnskabs, Spilplans, Modspils og Håndevaluerings Indstillinger (`#<spor>/indstillinger`), også Modspils Indstillinger åbnet fra profilmærket i en session;
    - "Hvilken model?" (`#haandevaluering/hvilken-model`), åbnet fra Indstillinger, fra adressen og fra facit.

    Fordeling har ingen Indstillinger for sig; dens indstillinger er appens.
  - **Kort, der ikke passer i skabelonen, og Claude Codes forslag:**
    1. **Fordelings Niveau** er hverken talfelt, I dag eller Indstillinger. Forslag: højre spalte over de fire knapper, fordi niveauet og huskepaladset hører til sporet. I venstre spalte ville spalterne blive 473 og 122 px høje.
    2. **Fordelings Start dagens session** står under kortet I dag og ikke i det som i de andre spor. Forslag: venstre spalte lige under I dag. Knappen flyttes ikke ind i kortet her, fordi det ændrer HTML'en, og primærknappen hører til del 4.
    3. **Modspils Indstillinger** er en knap inde i kortet Metoderne under profilen. Forslag: knappen bliver i kortet og står dermed i højre spalte. At flytte den ud af kortet ændrer HTML'en ud over indpakningen.
    4. **Påmindelsen om eksport** ("Eksportér nu", når der er gået 30 dage uden en eksport) er ikke nævnt i skabelonen. Forslag: venstre spalte under I dag som på Spilplans forside i dag, fordi den hører til sporets data ligesom Indstillinger. Fordelings forside har ingen påmindelse.
    5. **Spilplan** står allerede i to spalter (board 13 i `docs/specs/design/spilplan/`) med en venstre spalte på `--board-column` (420 px). Forslag: samme fordeling, men med skabelonens spalter, så alle fem forsider har samme spaltebredder. Ved 1280 px bliver de 457 og 639 px i stedet for 420 og 676 px.
    6. **Farvebehandlings Dine data** (`#farvebehandling/data`) er sporets indstillinger, men Farvebehandling står under "Uændret ved alle bredder", så Dine data bliver i to kolonner (`settings-grid`). Dermed ser ikke alle Indstillinger ens ud (Rådgiverens valg 6). Forslag: uændret i del 3. Skal Dine data med, flyttes den fra "Uændret" til de smalle skærme.
    7. **"Hvilken model?" fra facit** står i sessionen uden topbjælke (del 1), men det er samme skærm og samme `main`. Forslag: smal som ad de andre veje.
  - **Åbent til byggeriet: sidefodens bredde fra 1000 px.** Specen siger "højst `--home-width`" og "i rammens bredde", men rammen er 1120 px på de brede skærme og 751 px på de smalle. Forslag: sidefoden står i samme bredde på alle skærme med topbjælke, højst `--home-width` med 32 px sidemargen (1136 px ved 1280 px) som på Trænere, også over de smalle skærme. Så skifter den ikke bredde mellem Modspil og Modspils Indstillinger. Accepttestene låser ikke bredden fra 1000 px.
  - **Accepttestene** står i `scripts/tjek-ramme-bredder.mjs` (`node scripts/tjek-ramme-bredder.mjs`; tal som argument vælger testene, og skærmnavne vælger skærmene). Scriptet bygger appen og tagget (i en midlertidig git worktree) med `vite build`, viser dem med Vites preview og åbner dem i Chrome uden vindue med låst tid og tilfældighed og tom lagring pr. fane som `tjek-bred-layout.mjs`. Service workeren springes over.
    1. **Bred** ved 1000, 1280 og 1920 px: de fem sporforsider står i to spalter inden for `--wide-width` med 32 px sidemargen. Et kort fylder sin spalte, og andet står i spaltens venstre kant og inden for den. Sidehovedet står over begge spalter, hver spalte har mindst ét element, og intet overlapper. Ved 1280 px tjekkes de fire spor også med påmindelsen om eksport. Testen lægger den frem med en eksport i appen og en session fra 1. september 2026 i lagringen.
    2. **Smal** ved 1000, 1280 og 1920 px: appens Indstillinger, de fire spors Indstillinger, Modspils Indstillinger fra profilmærket og "Hvilken model?" fra adressen. Kortene er 70ch brede (751 px), centreret med samme margen til begge sider (±1 px) og står under hinanden med 16 px imellem, og intet andet stikker ud over dem.
    3. **Sidefoden** ved 1280 × 900 på Spilplans Indstillinger og Modspils forside: dens underkant er vinduets underkant, og siden ruller ikke.
    4. **Under 1000 px** (999 og 390 px): de fem sporforsider, de fem Indstillinger og "Hvilken model?" er pixel for pixel som tagget.
    5. **Uændret** ved 1280 og 390 px: 22 skærme er pixel for pixel som tagget. Det er Trænere, vejledningen, Fordelings session, huskepaladset, albummet, begge klubaftener, kurverne, Farvebehandlings forside, introduktion, opgave, Selvvalgt, Analyse-fane, Palads, Klubaften, Statistik og Dine data, Analyse og sessionerne i Pointregnskab, Håndevaluering, Modspil og Spilplan.
  - **Kørt lokalt på Windows i PowerShell mod koden ved tagget:** 42 af 190 tjek fejlede, alle i test 1–3. Test 1 fejlede 19 af 57 gange: elementerne findes, men står i én spalte på 480 px, og Spilplans venstre spalte er 420 px. Test 2 fejlede alle 21 gange, fordi kortene står i to kolonner. Test 3 fejlede begge gange: sidefodens underkant er 711 og 1116 px, og siderne er 960 og 1131 px høje. Test 4 (44 tjek) og 5 (66 tjek) er grønne, fordi appen er uændret.
    - En første kørsel af test 4 og 5 stoppede ved Modspils session ved 390 px, fordi en ny fane ikke tog imod forbindelsen efter ca. 200 faner (de 106 tjek før var grønne). Skærmen var grøn alene, og scriptet prøver nu forbindelsen tre gange.
    - **Prøven af test 4:** en midlertidig regel i `styles.css`, der er fjernet igen, flyttede sidefoden op som rammen. Den rykkede også talfelterne 1 px og gjorde sidefoden 8 px smallere under 1000 px. Fordelings indhold og sidefoden på begge skærme blev røde, mens indholdet i Indstillinger forblev grønt.
    - `npm test` er ikke kørt, fordi intet i `src/` er ændret; `tsc` læser kun `src/` og `vite.config.ts`, og ingen test læser `scripts/`.
  - **Claude Codes valg i testene** (kan ændres før byggeriet):
    1. **Den byggede app:** testen kører mod `vite build` og Vites preview som det fælles tjek i del 2c. `tjek-bred-layout.mjs` bruger Vites dev-server.
    2. **Sidefoden i test 4 og 5:** rammen flytter sidefoden til vinduets bund ved alle bredder, og fra 1000 px står den i rammens bredde. Billedet af siden tages derfor med sidefoden skjult og uden mindstehøjde på `main` og dens forældre. Under 1000 px sammenlignes sidefoden for sig: venstre kant, bredde, højde og alle elementer i den. Fra 1000 px sammenlignes den ikke.
    3. **70ch:** "højst 70ch" læses som 70ch, når der er plads, og fra 1000 px er der altid plads. En spalte på 480 px ville ellers også bestå.
    4. **Elementerne findes ud fra indholdet** (overskrifter, knaptekster og klasser, der findes i dag), ikke ud fra klasser, som byggeriet kan give dem.
    5. **"Hvilken model?" fra facit** er ikke med i test 2, fordi vejen dertil kræver en hel opgave i sessionen; skærmen og dens `main` er de samme som fra adressen.
  - **Tokenforbrug** (session 3a, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit; Opus 5.5): nye input 146, skrevet til cachen 311 228, læst fra cachen 16 680 337, output 84 741.
  - **Session 3b, byggeriet** (udvidelsen rød i `cc79fb6`, byggeriet i `70f95d3`; Opus 5.5):
    - **Udvidelsen efter rådgiverens svar 6** (`cc79fb6`): test 1 kræver rammen som på Trænere (1136 px ved 1280 px), og at spalternes yderkanter flugter med sidefodens (±1 px). Test 3 kræver også, at sidefoden er 1136 px bred ved 1280 px på alle skærme med ramme: de fem forsider, de smalle skærme og de uændrede skærme uden sessionerne. Mod grenen før byggeriet fejlede 46 af 104 tjek i test 1–3.
    - **Bygget** (`70f95d3`):
      - `src/ui/Ramme.tsx`: topbjælken, main og sidefoden i en flex-kolonne med `min-height: 100dvh`. I en session er rammen `display: contents` uden bjælke og sidefod, og main står altid som rammens andet barn, så skærmens tilstand bevares, når en session starter eller slutter. Alle skærme med topbjælke bruger rammen, også Trænere, vejledningen, huskepaladset, albummet, klubaftenen, kurverne, Farvebehandling og Analyse.
      - Den brede skabelon står på de fem sporforsider efter fordelingen ovenfor, og den smalle på appens Indstillinger, de fire spors Indstillinger og "Hvilken model?". HTML'en er ikke flyttet: elementerne har fået klasser (`SPALTE` i `Ramme.tsx`), og Fordeling og Spilplan har fået grupper, der er `display: contents` under 1000 px.
      - Al stilen står i `styles.css` under "Rammen og de to skabeloner". Spilplans board 13-grid er fjernet fra `spilplan.css`.
      - `SPEC.md` og `CLAUDE.md` i repoet er opdateret.
    - **Testene, alle kørt lokalt på Windows i PowerShell:**
      - `node scripts/tjek-ramme-bredder.mjs` (test 1–5 mod den byggede app og tagget): alt grønt, 235 tjek. Kørslen med skærmbillederne (test 1 og 2): 82 grønne.
      - Det fælles tjek af topbjælken med appens liste mod den byggede app (`vite preview`): 4249 grønne som efter del 2c.
      - `node scripts/tjek-bred-layout.mjs ingen` (uden pixelsammenligningen mod `v55-foer-spilplan-skaerme`, der er fra før topbjælken): 2533 grønne og 23 fejl. Samme kørsel på tagget `v58-foer-ramme-bredder` i en worktree gav de samme 2533 og de samme 23, så ingen af dem er nye: Problemets ⓘ ved 1000 × 700 (2), rækkefølgen og tab-rækkefølgen, der forventer den runde ← fra før del 1 (5), og 16 tjek af Modspil og Spilplan på engelsk, der leder efter sprogknappen på sporets skærm, som flyttede til topbjælken i del 2c. Scriptet er ikke rettet, fordi det ikke hører til del 3.
      - Fagordstesten og testen for beskrivende form: 2 filer, 14 tests grønne.
      - `npm test` (tsc og Vitest) alene til sidst: 211 af 211 filer, 1809 tests grønne og 2 sprunget over som før, på 499 s. Ingen test ramte tidsgrænsen.
    - **Skærmbillederne:** 14 i `skaermbilleder\ramme-bredder\`: de fem sporforsider, Modspils Indstillinger og "Hvilken model?" ved 1280 og 390 px, taget i Chrome uden vindue mod den byggede app.
    - **Fundene og Claude Codes valg** (kan ændres før fletningen):
      1. **Accepttesten er rettet efter den røde commit:** før billedet i test 4 og 5 stilles hver rullelistes tekst op på ny i begge apps. Uden det stod teksten i fire rullelister på Modspils Indstillinger ved 999 px 1 px lavere end i tagget (2276 pixels). Layoutet var ens til 1/64 px, og med tagget i begge faner gav 2 af 4 par samme forskel; efter en ny opstilling var alle par ens. Forskellen kommer derfor fra Chromes tegning af rullelisten og ikke fra appen.
      2. **Sidefoden under 1000 px** står stadig 16 px over bunden som før; margenen hører nu til sidefoden, så indholdet er pixel for pixel som før. Fra 1000 px står den helt nede, som test 3 kræver.
      3. **Korte sider ruller ikke længere:** før kom sidefoden under en skærm, der selv var mindst vinduets højde. Nu har rammen mindstehøjden, og sidefoden står nederst i den.
      4. **Farvebehandling og Analyse:** sidefoden er 1136 px ved 1280 px, mens indholdet beholder `--wide-width` (1120 px), så sidefoden står 8 px ud over indholdet på hver side (rådgiverens svar 6). Under 1000 px står den i skærmens bredde som før (`fbFod`).
      5. **Fordeling** står i to rækker: talfelterne med jokeren ved siden af Niveau, og I dag med Start dagens session ved siden af de fire knapper, så I dag og knapperne står med toppen ens. Er Niveau højere end talfelterne med jokeren, er der mere end 16 px mellem jokerlinjen og I dag.
      6. **Pointregnskab, Håndevaluering og Modspil:** højre spalte har ét kort (Husketeknikker eller Metoderne), der spænder over venstre spaltes rækker (`SPALTE.hoejreHele`), så kortene til venstre ikke får luft imellem, når højre spalte er højest.
      7. **Spilplan:** Vælg selv og Bogens regel står i en ny gruppe i højre spalte (en `div` om de to kort, `display: contents` under 1000 px). Mellemrummet mellem kortene er 16 px fra 1000 px i stedet for board 13's 14 px.
      8. **"Hvilken model?" fra facit og Modspils Indstillinger fra profilmærket** står også i den smalle skabelon, uden topbjælke og sidefod (session 3a's forslag 7), fordi det er samme `main`.
      9. **Appens Indstillinger** står i én spalte i stedet for to (`settings-grid`); Farvebehandlings Dine data beholder de to (rådgiverens svar 5).
      10. **Prøvet og fjernet igen:** en blok om main (`.ramme-midte`) for at fjerne forskellen i rullelisterne (fund 1). Den ændrede intet.
    - **Tokenforbrug** (session 3b, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit; Opus 5.5): nye input 294, skrevet til cachen 460 227, læst fra cachen 32 467 545, output 148 349.
- Del 4 (Fordelingstræneren, grenen `info-og-knapper`; `main` (`6904731`) er tagget `v59-foer-info-og-knapper`). Session 4a og 4b blev kørt i ét stræk 8. dec. 2026 efter Franks valg: grenen, tagget og optællingen manglede, da session 4b startede. Placeringerne nedenfor er derfor ikke gennemgået af rådgiveren før byggeriet. **Godkendt af Frank og flettet 8. dec. 2026** i `bb480a9` (`--no-ff`) med linjen i `docs/specs/README.md`, fletningen i `CLAUDE.md` og rådgiverens punkt 4 i `d833b6b`; grenen er slettet. `../SYSTEM.md` og `../PLAN-aabne-opgaver.md` er opdateret, og specen er kopieret til `docs/specs/` i de fire repoer. Frank pusher (et push til `main` udgiver).
  - **Session 4a: optællingen** på tagget, målt i jsdom af accepttest 1 og 2 (`src/app/info-og-knapper/`) på alle skærme med adresse, fanen Selvvalgt og hver opgavetype før og efter svaret:
    - **Skærmene:** 105 ⓘ på 30 skærme og varianter. Trænere har 11 ved første besøg og 12 med I dag. Fordeling har 9, Pointregnskab 7, Farvebehandlings Træning 7, Modspil 5 og Håndevaluering 5. Spilplan og Analyse har 4 og 5, alle én pr. kort. Underskærmene og Indstillinger har 1–4.
    - **Opgavetyperne:** 58 forskellige ⓘ i 228 opgaver og facit. Spilplans opgaver har ingen ⓘ. Ingen opgave bryder reglen: ⓘ står ved spørgsmålet, i facits overskrift eller i et korts overskrift. Farvebehandlings opgavekort begynder med bordets spalte, så overskriftslinjen er opgavespaltens første række (Claude Codes valg 1 nedenfor).
    - **Fundene mod reglen (47 på tagget, på 12 skærme; rettet i session 4b efter en ny kørsel af accepttest 1 på tagget, før stod der 45 og 29, 6 og 10):** Trænere ved første besøg og Modspil med påmindelsen om eksport gentager Trænere og Modspil og tælles ikke med.
      - **Ved en knap (31):** de 7 sporkort og Indstillinger på Trænere og de fem knapper på Fordeling (Start dagens session, Huskepalads, Album, Klubaften og Kurver). Desuden Start dagens session og Indstillinger i Pointregnskab, Modspil og Håndevaluering, Start dagens session og fire knapper i Træning (Paladset, Klubaften, Statistik og Dine data), Farvebehandlings ⓘ efter fanerne på seks skærme (Træning, Selvvalgt og de fire underskærme) og Splitprocenters ⓘ ved knappen i Selvvalgt.
      - **Flere ⓘ i et kort (7):** I dag i Pointregnskab, Farvebehandling, Modspil og Håndevaluering, Husketeknikker i Pointregnskab (3 ⓘ), Metoderne i Modspil og Dine data i Modspils Indstillinger.
      - **Ikke i kortets overskriftslinje (9):** Start dagens session i Pointregnskab, Farvebehandling, Modspil og Håndevaluering, Blokke og Intervalkort i Pointregnskab, Indstillinger i Modspil, niveaulinjen i Modspils Dine data og Splitprocenter i Selvvalgt.
  - **Session 4a: placeringerne** (højst én ⓘ pr. kort i overskriftslinjen, aldrig ved en knap; [emner] er `InfoList` med fed overskrift, og overskrifterne er ⓘ-knappernes nuværende navne):

    | Skærm | Før | Efter |
    | --- | --- | --- |
    | Trænere | 12 | 6: titlen [Indstillinger], I dag (uændret) og hver gruppe [gruppen, gruppens spor], fx Optælling [Optælling, Fordeling, Pointregnskab]. Sporkortene er links uden ⓘ. |
    | Fordeling | 9 | 4: titlen [Fordeling, Huskepalads, Album, Klubaften, Kurver], Streak og XP (uændret, uden for kortene), Niveau (uændret) og I dag [I dag, Sessionen]. Start dagens session flytter ind i kortet I dag. |
    | Pointregnskab | 7 | 3: titlen [Pointregnskab, Indstillinger], I dag [I dag, Start dagens session] og Husketeknikker [Husketeknikker, Blokke, Intervalkort] |
    | Farvebehandling, Træning | 7 | 2: titlen [Farvebehandling, Paladset, Klubaften, Statistik, Dine data] og I dag [I dag, Start dagens session]. ⓘ står i titlens linje i stedet for efter fanerne; på de andre faner og underskærme har titlen kun Farvebehandling. |
    | Farvebehandling, Selvvalgt | 3 | 3: Splitprocenters ⓘ flytter fra knappen til overskriften Opgavetyper [Splitprocenter] |
    | Modspil | 5 | 3: titlen, I dag [I dag, Start dagens session] og Metoderne [Metoderne, Indstillinger] |
    | Modspils Indstillinger | 4 | 3: Dine data [Dine data, Niveau]; niveaulinjen er almindelig tekst |
    | Håndevaluering | 5 | 3: titlen [Håndevaluering, Indstillinger], I dag [I dag, Start dagens session] og Husketeknikker |
    | Spilplan, Analyse, Indstillinger, "Hvilken model?", underskærmene og opgaverne | – | uændret |

    I en session viser Pointregnskabs og Håndevaluerings titel kun sporets egen tekst, fordi Indstillinger ikke står dér.
  - **Session 4a: kan ikke samles uden tab:** intet sted. Alle ⓘ, der lægges sammen, har ren tekst, og intet emne går tabt. Steder, hvor en sammenlægning gentager en tekst eller giver emner med mere end to sætninger, står under "Tekster til gennemgang" (session 4b).
  - **Session 4b: byggeriet** (grenen `info-og-knapper`, 8. dec. 2026; de røde accepttest er `cf72ef9`, og byggeriet er `c5729f3`). Placeringerne fra 4a er bygget som i tabellen, uden rådgiverens gennemgang (Franks valg: 4a og 4b i ét stræk):
    - **Trænere:** sporkortene er `a.track-card` med `href="#<spor>"` i hele fladen og → som `aria-hidden` pynt. Et almindeligt klik åbner sporet i appen som før; med en ændringstast eller midterknappen følger browseren linket. Gruppens ⓘ har gruppen og dens spor som emner, og titlen Trænere har ⓘ med Indstillinger.
    - **Sporforsiderne:** "Start dagens session" står direkte i kortet I dag som `btn primary wide`, og dens hjælp er et emne i kortets ⓘ (i Fordeling emnet Sessionen). Fordelings fire menuknapper og Trænings fire knapper har deres hjælp i titlens ⓘ, Indstillinger i Pointregnskab og Håndevaluering i titlens ⓘ (kun på forsiden; i en session viser titlen sporets egen tekst) og i Modspil i kortet Metoderne. Farvebehandlings titel og ⓘ står i en titelrække (`.fb-title`) før fanerne. Selvvalgts Splitprocenter er et emne i ⓘ ved overskriften Opgavetyper.
    - **Modspils Indstillinger:** Dine data har én ⓘ med emnerne Dine data og Niveau (ny overskrift `T.niveauEmne`, "Niveau"/"Level"), og niveaulinjen er almindelig tekst.
    - **Eksportér og Importér** står i `.eksport-import` (flex, 12 px, `flex: 1 1 140px`) i appens Indstillinger, Pointregnskabs, Håndevaluerings, Modspils og Spilplans Indstillinger og Farvebehandlings Dine data.
    - **Overskrifterne:** h2/h3 med versaler er almindelige overskrifter: Spilplans "I dag", "Vælg selv" og "Bogens regel" og facits overskrifter, Pointregnskabs Regnskab, Seneste og Usete honnører og Håndevaluerings Regnskab. Kun gruppetitlerne på Trænere har versaler blandt overskrifterne.
    - **`.info-list`** har `gap: 12px`.
    - **Repoets `CLAUDE.md`:** ⓘ-reglen under Ufravigelige regler afløser "Nye elementer får et ⓘ", og Beslutninger har punktet Knapper, kort og ⓘ. Tre ældre punkter siger nu, at sporets ⓘ, Indstillingers ⓘ og Splitprocenters ⓘ er flyttet.
    - **`scripts/tjek-bred-layout.mjs`** er rettet til appen efter del 1, 2c og 4: engelsk vælges med "English" i topbjælken (under 1000 px bag ☰), sporkortet findes som link, rækkefølgen og tab-rækkefølgen mod tagget springer topbjælken og tilbage-linket over (tab-rækkefølgen også ⓘ, som del 4 flytter), og Problemets ⓘ rulles frem før klikket ved 1000 × 700, fordi topbjælken skubbede den under vinduets kant.
  - **Session 4b: testene** (8. dec. 2026, i opgavens rækkefølge):
    1. **Accepttest 1–8:** i jsdom (`npx vitest run src/app/info-og-knapper`) 36 af 36 grønne; i Chrome (`node scripts/tjek-info-og-knapper.mjs`) 107 af 107, og test 7 gav 0 fund på 38 målinger i Konventionstræneren og Post Mortem. Fire tjek i Chrome-scriptet var for strenge til den byggede opbygning og er rettet: "på linje med" gælder kun elementer i samme kort, en lang overskrift i Indstillinger må bryde over ⓘ ved 390 px, sporkortets hjørnepunkter ligger inden for de runde hjørner, og test 8 sammenligner uden for boksens nye plads med skygge.
    2. **`node scripts/tjek-ramme-bredder.mjs 1 2 3`:** grøn (125 tjek). Den første kørsel af alle fem gav 41 fejl af 235: test 1 ventede "Start dagens session" som eget element i Fordelings venstre spalte (nu står den i kortet I dag, og tabellen er rettet), og test 4 og 5 sammenligner pixel for pixel med appen før del 3 og afviger kun på de skærme, del 4 ændrer med vilje (forsiderne, Indstillinger, Farvebehandlings skærme og Spilplans overskrifter); de uændrede skærme og alle tjek af sidefoden var grønne. Scriptets hoved siger nu, at 1 2 3 køres efter del 4.
    3. **`node scripts/tjek-bred-layout.mjs ingen`:** grøn (2778 tjek), og de 23 gamle fejl er væk. Ud over rettelserne nævnt ovenfor sammenligner tab-rækkefølgen nu fokus på body (efter sidste element) uden sidens tekst. `--modspil` og `--spilplan` er grønne på skærmenes egne tjek, men har hver 4 fejl i pixelsammenligningen mod `v55-foer-spilplan-skaerme`: forsiden og vejledningen ved 999 og 390 px. Vejledningen er ændret af topbjælken, tekstlinket og sprogteksten fra del 1 og 2c, forsiden også af del 4. De er ikke rettet, fordi det ligger uden for del 4.
    4. **Topbjælken:** `node ../Forside/tools/tjek_topbjaelke.mjs --sider=tools/topbjaelke-sider.json` mod den byggede app (`vite preview`) er grøn (4249 tjek), og uden tilvalg fra Forside (kopierne) også (966 tjek).
    5. **Fagordstesten** (`src/sprog/sprog.test.ts`) og 6. **testen for beskrivende form** (`src/sprog/bydeform.test.ts`): grønne, 7 af 7 i hver, kørt hver for sig efter topbjælken.
    7. **`npm test` alene:** grøn, tsc og 213 testfiler med 1845 grønne og 2 sprunget over (381 s). Ingen testfil ramte tidsgrænsen, så ingen blev kørt igen alene.
  - **Skærmbillederne** ved 1280 og 390 px står i `..\skaermbilleder\info-og-knapper\` (14 billeder): Trænere, Fordeling, Modspil, Spilplan, Modspils Indstillinger, en opgave med facit (Modspils første opgave i dagens session) og Analyse.
  - **Session 4b: Claude Codes valg** (kan ændres før fletningen):
    1. **Opgavekortenes overskriftslinje:** begynder kortet med bordets spalte (`.wide-left`), er overskriftslinjen den første række i `.wide-right` (`src/app/info-og-knapper/regel.ts`).
    2. **Trænere:** I dag og dens knap til højre fra 1000 px er uændrede (SPEC-forside-bred.md); accepttest 3 gælder de seks sporforsider med "Start dagens session".
    3. **Indstillinger** har ikke noget kort på Trænere, Pointregnskab og Håndevaluering, så hjælpen står i titlens ⓘ. I Modspil står knappen i kortet Metoderne og hjælpen i kortets ⓘ.
    4. **Fordelings Streak og XP** beholder sin ⓘ: den står hverken i et kort med en anden ⓘ eller ved en knap.
    5. **Accepttest 6** gælder overskrifter (h1–h6). Små mærker i `span` og `p` med `eyebrow` (fx "I DAG · dato" på Trænere og hændernes navne) beholder versalerne. De tidligere versaloverskrifter er nu almindelige h2/h3 som de andre kortoverskrifter (Inter 600, 1,1 og 1 rem, tekstfarve).
    6. **Knappernes bredde:** en knap i en ⓘ-række fyldte rækken (`.with-info > .btn { flex: 1 }`). Uden ⓘ fylder de stadig: Indstillinger i Pointregnskab og Håndevaluering er `btn wide`, og Fordelings og Trænings menuknapper fylder deres celle.
    7. **Testene, der beskrev den gamle opbygning,** er rettet til den nye: `click`-hjælperne i 21 testfiler og `aabnFraForsiden` finder et sporkort som link (`src/app/info-og-knapper/klik.ts`), og testene af sporkortenes, Splitprocenters, Analyses og Fordelings ⓘ læser nu emnerne i den samlede ⓘ (`forside-bred`, `navigation`, `analyse-modul`, `splitprocenter`, `modspil/ui/forside`, `spilplan/skaerme/forside` og sporenes `i18n`- og skærmtests). Accepttest 5's tjek "ingen ⓘ ved siden af kortet" er skærpet til kortets egen række, fordi gruppens overskriftsrække også er kortets søskende.
    8. **Accepttest 2** kan skrive emnerne i de samlede ⓘ til en fil (`EMNER=sti`); listen nedenfor er lavet med den.
  - **Session 4b: tekster til gennemgang** (Frank vælger før fletningen; intet er omskrevet):
    1. **Modspil på Trænere:** gruppen har kun ét spor, så gruppens ⓘ har to emner med overskriften Modspil, der siger næsten det samme:
       - "Træner modspil: makkers point, regel 11 og 12, udspillets længde og markeringerne efter de metoder, du vælger i Modspil."
       - "Et selvstændigt spor om at tælle og aflæse som modspiller: makkers point, regel 11 og 12, udspillets længde og markeringerne efter de metoder, du vælger. Med egen daglig session, streak og XP."
       - **Forslag:** kun sporets emne bliver stående (det andet). Engelsk følger.
    2. **Emner med mere end to sætninger** (reglen siger højst to). Forslagene lægger sætninger sammen uden at fjerne indhold; engelsk følger samme opdeling:
       - **Fordeling, Huskepalads** (3): "De 13 mest almindelige mønstre ligger på 13 stationer på en rute, du kender udenad, fx hjemmet eller klubben. Hver station får et navn og en scene med mønstrets billede. Paladset hjælper i starten og trappes ud." **Forslag:** "… Hver station får et navn og en scene med mønstrets billede, og paladset hjælper i starten og trappes ud."
       - **Fordeling, Album** (3): "Albummet har 39 pladser, én pr. mønster. Et mønster samles, første gang det optræder i en tilfældig hånd i Lynaflæsning; sjældne fund fejres med deres odds. Legendariske kan også låses op med tre rigtige svar." **Forslag:** "Albummet har 39 pladser, én pr. mønster, og et mønster samles, første gang det optræder i en tilfældig hånd i Lynaflæsning. Sjældne fund fejres med deres odds, og legendariske kan også låses op med tre rigtige svar."
       - **Fordeling, Klubaften** (3): "En klubaften er 25 spil × 4 hænder = 100 hænder. Her ser du, hvor mange af dem der i gennemsnit har hvert mønster. Et tryk på et mønster fremhæver dets hænder." **Forslag:** "En klubaften er 25 spil × 4 hænder = 100 hænder, og her ser du, hvor mange af dem der i gennemsnit har hvert mønster. Et tryk på et mønster fremhæver dets hænder."
       - **Fordeling, I dag** (3): "Repetition er de emner, Leitner-systemet har sat til i dag. Et rigtigt og hurtigt svar flytter emnet en kasse op, så det kommer igen om 1, 2, 4, 8 eller 16 dage; et forkert svar sender det tilbage til kasse 1. Der kommer højst 2 nye mønstre pr. dag." **Forslag:** "Repetition er de emner, Leitner-systemet har sat til i dag, og der kommer højst 2 nye mønstre pr. dag. Et rigtigt og hurtigt svar …"
       - **Fordeling, Sessionen** (3): "En session tager ca. 5 minutter: repetition, niveauøvelse, lynrunde, 13-sudoku og status. Timeren er blød, så opgaven, du er i gang med, gøres altid færdig. Dagen tæller i din streak, når sessionen er gennemført." **Forslag:** "… Timeren er blød, så opgaven, du er i gang med, gøres altid færdig, og dagen tæller i din streak, når sessionen er gennemført."
       - **Pointregnskab, Start dagens session** (3): "En session tager ca. 5 minutter: opvarmning (45 s), regnestykket (45 s), niveau (3–4 opgaver) og status. Timeren er blød, så opgaven, du er i gang med, gøres altid færdig. Dagen tæller i streaken, når status vises." **Forslag:** de to sidste sætninger som én: "…gøres altid færdig, og dagen tæller i streaken, når status vises."
       - **Håndevaluering, Start dagens session** (3): samme form som Pointregnskab ("…lynrunde (45 s), niveauopgaver (150 s) og status. …"). **Forslag:** som Pointregnskab.
       - **Pointregnskab, Intervalkort** (3): "Meldingernes hp-intervaller fra systemfilen, fx 1NT 15–17 og pas i åbningsposition højst 11. Svaret er det interval, meldingen viser. Kun intervallerne øves her, ikke konventionerne." **Forslag:** "… Svaret er det interval, meldingen viser; kun intervallerne øves her, ikke konventionerne."
       - **Farvebehandling, titlen** (3): "Træning: din daglige session på ca. 5 minutter med nye kombinationer og repetition. Selvvalgt: du vælger selv, hvad du vil øve, uden at dagsplanen ændres. Analyse: enhver kombination kan slås op med linjerne, chancerne og sidningerne." **Forslag:** tre emner, Træning, Selvvalgt og Analyse, med én sætning hver i stedet for emnet Farvebehandling.
       - **Farvebehandling, I dag** (3): "Repetition er emner (kombination × mål), som Leitner-systemet har sat til i dag. Nye kombinationer kommer i hyppighedsorden, højst så mange om dagen, som du har valgt under Dine data (standard 2), og øves straks i hvert mål. Før du har mødt 4, kommer der flere samme dag." **Forslag:** "… og øves straks i hvert mål; før du har mødt 4, kommer der flere samme dag."
       - **Håndevaluering, titlen med hp og støttepoint** (4): "Håndevaluering træner at regne din hånd og at vælge niveau ud fra parrets point. Modellen er hp og støttepoint: hp for begge hænder, og bordet tæller støttepoint, når det har mindst 3 trumf. Under Indstillinger kan Franks P-model vælges i stedet. Niveauet stiger, når over 90 % af de seneste 20 svar er rigtige, og falder under 80 %." **Forslag:** sætningen om P-modellen flytter til emnet Indstillinger i samme ⓘ ("Modellen, dit niveau og Håndevalueringens egen eksport og import. Franks P-model kan vælges i stedet for hp og støttepoint."), og de to første lægges sammen: "Håndevaluering træner at regne din hånd og at vælge niveau ud fra parrets point med hp og støttepoint: hp for begge hænder, og bordet tæller støttepoint, når det har mindst 3 trumf." Med P-modellen har titlen 3 sætninger; forslaget er at lægge "Parrets P afgør niveauet." sammen med den første.
    3. **Indstillingers hjælp i titlens ⓘ** (Trænere, Pointregnskab og Håndevaluering): knappen står for sig uden kort, så hjælpen står ved titlen, langt fra knappen. **Forslag:** som bygget. I Pointregnskab og Håndevaluering står samme tekst også ved titlen på deres Indstillinger, så emnet kan droppes dér; på Trænere står teksten ikke andre steder.
  - **Tokenforbrug** (session 4a og 4b i ét stræk, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit; Opus 5.5): nye input 724, skrevet til cachen 808 512, læst fra cachen 75 667 893, output 285 155.
  - **Rettet efter rådgiverens svar (8. dec. 2026; Franks valg: rådgiverens anbefalinger til teksterne; testene røde i `e19d1c0`, rettelserne i `f76ddd4`; stadig stoppet før fletningen):**
    - **Svar 1:** titlen Trænere har ingen ⓘ, og Indstillingers hjælp står ved titlen på appens Indstillinger (`#indstillinger`). Pointregnskabs og Håndevaluerings titel har ikke længere emnet Indstillinger; teksten står ved titlen på deres egne Indstillinger som før.
    - **Svar 2:** titlens ⓘ står lige efter titlen på alle skærme. `flex: 1` på h1 er fjernet i Pointregnskab, Håndevaluering, Modspil og Spilplan, og niveaumærket står til højre med `margin-left: auto`. Det gælder også sporenes Indstillinger og "Hvilken model?", der havde samme regel.
    - **Svar 3, teksterne:** Modspil-gruppens ⓘ har kun sporets tekst. De elleve emner med mere end to sætninger er lagt sammen som foreslået, på dansk og engelsk: Huskepalads, Album, Klubaften, Fordelings I dag og Sessionen, "Start dagens session" i Pointregnskab og Håndevaluering, Intervalkort og Farvebehandlings I dag. Farvebehandlings titel har emnerne Træning, Selvvalgt og Analyse på alle faner og underskærme (på Trænings forside før menuens fire), og Håndevaluerings titel har emnerne Håndevaluering og Niveau.
    - **Claude Codes valg** (kan ændres før fletningen):
      1. **Gruppens regel er generel:** har en gruppe kun ét spor med samme navn, står kun sporets tekst. Navnene sammenlignes på dansk, fordi Vurdering og Håndevaluering begge hedder "Hand evaluation" på engelsk.
      2. **Ét emne alene** vises som almindelig tekst uden overskrift (Modspil-gruppen og Pointregnskabs titel), som andre ⓘ med én forklaring.
      3. **Håndevaluerings titel** har de samme to emner i sessionen som på forsiden.
      4. **Med P-modellen** er de to sætninger lagt sammen med semikolon: "… og når fittet er fundet også trumflængde og korthed; parrets P afgør niveauet." Niveauets sætning er emnet Niveau som med hp og støttepoint.
    - **Testene:**
      - **Ændret først (røde i `e19d1c0`):** accepttest 2 lægger rettelserne oven på tagget (`src/app/info-og-knapper/rettelser.ts`; hver rettelse skal ramme mindst ét sted) og tjekker nu også, at hvert emne i en samlet ⓘ har højst to sætninger. Placeringstesten i `knapper.test.tsx` følger svaret og har appens Indstillinger med, og Chrome-tjekket i test 1 måler, at titlens ⓘ står på titlens linje højst 16 px efter dens sidste tegn. Før rettelserne fejlede 10 af 37 i jsdom og 16 af 34 tjek i Chrome-test 1 (Pointregnskab, Spilplan, Modspil, Håndevaluering, sporenes Indstillinger og "Hvilken model?" ved 1280 og 390 px).
      - **Fem eksisterende tests** beskrev den gamle opbygning og er rettet: `src/modspil/ui/forside.test.tsx` (Modspil-gruppens ⓘ, og hjælpen til Huskepalads, Album og Klubaften sammenlignes ikke længere med tagget fra Modspils trin 2), `src/app/forside-bred.test.tsx` (Modspil-gruppen), Pointregnskabs og Håndevaluerings `i18n.test.tsx` (Indstillinger ved titlen på Indstillinger og emnet Niveau) og titlen i sessionen i `knapper.test.tsx`.
      - **Efter rettelserne, i Franks rækkefølge:** accepttest 1–8 grønne: jsdom 37 af 37, Chrome 107 af 107, og test 7 gav 0 fund på 38 målinger. `tjek-bred-layout.mjs ingen` er grøn (2778 tjek). Fagordstesten og testen for beskrivende form er grønne, 7 af 7 i hver. `npm test` alene er grøn: tsc og 213 testfiler med 1846 grønne og 2 sprunget over (673 s, med preview-serveren stoppet). Ingen testfil ramte tidsgrænsen.
    - **Skærmbillederne** af Trænere, Spilplan og Modspil ved 1280 og 390 px er erstattet i `..\skaermbilleder\info-og-knapper\`.
    - **Efter fletningen** (rådgiverens svar 4): pixelsammenligningen i `tjek-bred-layout.mjs --modspil` og `--spilplan` skal sammenligne med fletningen af del 4 i stedet for `v55-foer-spilplan-skaerme`. Gjort i `d833b6b` (referencen er `bb480a9`): `--modspil` er grøn med 2131 tjek og `--spilplan` med 482, og forsiden og vejledningen er som fletningen ved 999 og 390 px.
    - **Tokenforbrug** (rettelserne, fra sessionens log, talt én gang pr. svar fra Franks besked med valget til og med optællingen før dette afsnit; Opus 5.5): nye input 192, skrevet til cachen 151 293, læst fra cachen 23 132 388, output 74 365.

## Arbejdsgang pr. session

1. Læs specen og repoets `CLAUDE.md`. Tag `main` (`v…-foer-<gren>`), og opret grenen.
2. Skriv delens accepttest, og commit den rød for sig.
3. Byg delen, til accepttesten og repoets øvrige tests er grønne.
4. Gem skærmbilleder ved 1280 og 390 px (og 320 px for bjælken) i `skaermbilleder\<gren>\`.
5. Skriv status under Afklaret: testene, hvor de kørte, fundene, og tokenforbruget i fire tal ("–", hvis det ikke kan aflæses). Commit, og stop før fletningen.
6. Efter Franks "godkendt":
   - flet med `--no-ff`; Frank pusher;
   - live-tjek (`tjek_topbjaelke.mjs --live` fra del 2);
   - en linje i `docs/specs/README.md`;
   - opdatér `../SYSTEM.md` og `../PLAN-aabne-opgaver.md`;
   - slet grenen.
