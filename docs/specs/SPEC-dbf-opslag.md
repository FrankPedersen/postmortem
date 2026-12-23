# SPEC – DBf-opslag i Post Mortem

22. december 2026 · Frank (valg: DBf-nummer beholdes; ingen navne; ethvert nummer med grænse pr. IP; "husk nummeret" som valgfrit flueben; Azure uden logning af nummeret; liste nu, direkte analyse bagefter; vi venter ikke på svar fra DBf). Skrevet af Claude ud fra Franks indsatte specifikation, som blev gennemgået kritisk og afprøvet mod de rigtige sider (kun læsning).

## Formål

Brugeren taster sit DBf-nummer og får de ti seneste turneringer (dato, turnering, klub, ændring, handicap) i stedet for selv at finde linket på resultater.bridge.dk.

## Hvad der er afprøvet

- **Spillersiden:** `https://medlemmer.bridge.dk/LookupHAC.php?DBFNr=<nr>` giver hele historikken i én hentning (ren HTML, UTF-8, uden login) med `LookUpTURN.php?TurnID=<id>` pr. række. Et ukendt nummer giver 200 med "Intet medlem med nummer …".
- **`LookUpTURN.php`** har ingen links til resultatsiden (ingen `filename`), så specens oprindelige trin 2 holder ikke. `TurnID` er en anden talrække end `tournament` på resultater.bridge.dk.
- **Vejen til regnskabet** (til direkte analyse, endnu ikke bygget): spillersiden, `LookUpTURN` (hovedklubnummeret er første tal i klubfeltet), `overview.php?mainclubno=`, `overview_club.php?mainclubno=&clubno=` (turneringens navn og datointerval), `turnering.php` (en række pr. dato, en kolonne pr. serie, hver med `filename` og `section`), `resultater.php` (hvert spillernavn er et link `LookupHAC.php?DBFNr=`, så parnummeret findes på nummeret og ikke på navne) og så `personligt_regnskab.php`. Underklubben (`clubno`) står hverken på spillersiden eller på `LookUpTURN`; den vælges af brugeren.
- **RealBridge** (hovedklub 8800) findes ikke på resultater.bridge.dk ("Data blev ikke fundet"); sådanne rækker får kun linket til DBf's turneringsside.
- **Holdkampe** står med en række pr. halvleg. En turnering kan stå som "i kø til genberegning".

## Afgrænsning, trin 1 (bygget)

- Funktionen `POST /api/dbfliste` med `{"dbfnr": "…"}` (1-7 cifre, ellers 400): én hentning, svaret er `{handicap, turneringer[10]}` uden navne (spillerens navn står på siden, men læses ikke). 404 for ukendt nummer, 422 uden turneringer, 502 når bridge.dk ikke svarer, 429 over 20 opslag pr. IP pr. 10 minutter (egen tæller). Nummeret står i kroppen, ikke i adressen, og logges ikke af funktionen; loggen har status, antal rækker og tid.
- Kun værten `medlemmer.bridge.dk` hentes (`hent_medlemsside`), og kun fra et nummer med cifre; ingen fri adresse fra klienten. Spillersiden caches ikke.
- Appen: kortet på startskærmen, tabellen som kort pr. turnering, linket "Se turnering på bridge.dk" (til `LookUpTURN.php?TurnID=<id>`), valgfrit flueben til at huske nummeret i `localStorage`.

## Ikke bygget endnu (afventer)

1. Direkte analyse er bygget (`POST /api/dbfregnskab`, `api/postmortem/dbfregnskab.py`, knappen "Analysér" i `DbfOpslag.tsx`), men knappen er skjult (`DBF_ANALYSE_KLAR = false` i `src/api.ts`), til funktionen er udrullet. Underklubben vælges af brugeren én gang (huskes i sessionStorage); cachen rummer kun serier, aldrig `pairno` eller DBf-nummer; holdturneringer og RealBridge får en klar tekst.
2. **Application Insights:** om udgående kald til `LookupHAC.php?DBFNr=<nr>` bliver logget som afhængigheder med hele adressen, er ikke afgjort. host.json og koden bruger ikke OpenTelemetry, og `urllib` instrumenteres ikke af sig selv, men det skal kontrolleres i Azure efter udrulning (`dependencies | where target has "medlemmer.bridge.dk"`), før noget lover, at nummeret ikke logges. Teksterne i appen lover det derfor ikke.
3. Privatlivsteksten på Om mig (Forside) skal have et afsnit om DBf-opslaget.
4. Holdkampe er bygget (22. dec): `/api/dbfregnskab` finder kampens side (`multihold_bordresultater.php` med runde og halvleg fra turneringens navn, "Kamp n - m. halvleg") og giver én adresse pr. række (A-rækken, B-rækken); brugeren vælger række, og holdet vælges bagefter som ved et indsat link, fordi holdsiderne hverken har DBf-numre eller andet, der knytter spilleren til et hold uden navne. En klub uden underklubber har ingen liste på overview.php; dens turneringer ligger under klubnummer 1.

## Accepttest

`api/tests/test_dbfliste.py` (10 rækker i rækkefølge, RealBridge-markering, ingen navne, ugyldige numre afvises uden hentning, 404/422/502, kun medlemsværten) og `src/test/dbf.test.tsx` (kald uden nummer i adressen, listen, huskes kun med flueben, fejltekster); `tools/tjek_bredde.mjs` tjekker listen ved 320, 390 og 1280 px.

## Periode og ét samlet felt (23. dec)

Franks ønske: den øverste linkboks skal ikke stå for sig selv, turneringer længere tilbage skal kunne findes, og teksten skal ikke sige "aftenen", for turneringen kan være spillet om dagen.

- Kortet hedder "Find turnering med DBf-nummer" og står øverst. Mærket "Nyt" er væk. Linket til resultatsiden er foldet sammen nederst under søgningen (åbent, når der allerede står et link).
- `POST /api/dbfliste` tager valgfrit `fra` og `til` som "ÅÅÅÅ-MM" (begge med, `fra` ≤ `til`, ellers 400). Stadig én hentning, for spillersiden har hele historikken. Svaret får `periode` og `antal`, højst 100 rækker; en tom periode er 200 med tom liste. Uden `fra`/`til` er svaret uændret.
- Appen: "Fra måned" og "Til måned" (de seneste 36 måneder). Skjult bag `DBF_PERIODE_KLAR = false` i `src/api.ts`, til funktionen er udrullet (kræver Franks ja). Udrulning som i `api/DEPLOY-dbfliste.md`; derefter prøves `{"dbfnr": "9999999", "fra": "2026-09", "til": "2026-09"}` (404) og `{"dbfnr": "1", "fra": "2026-09"}` (400).
