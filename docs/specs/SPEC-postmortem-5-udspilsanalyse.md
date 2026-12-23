# Post Mortem vindue 5: udspilsanalyse (spec, 23. december 2026)

Mock-up: `design/udspil/` (rigtige tal fra 2.000 giv på par-452, spil 12; kravene i mock-up'en er eksempler).

## Formål
For et spil, hvor parret spillede ud: var udspillet godt ud fra det, man kunne se (egen hånd og meldingerne)? Post Mortem siger ellers kun, hvad udspillet kostede med åbne kort, og de to kan give modsatte råd.

## Afgrænsning
- bridge.dk har ingen meldinger. Brugeren vælger et forløb eller sætter selv hp og farvelængder for de tre skjulte hænder. Forslagene kommer aldrig fra de rigtige hænder.
- Intet gemmes i appen, og funktionen får kun egen hånd, udspillerens plads, trumffarven og kravene (ingen navne, intet link).
- Kun udspillet. Kravene udledes ikke af grundsystemernes regelfiler (senere trin).

## Funktionen `POST /api/udspil`
Forespørgsel: `haand` (♠.♥.♦.♣), `udspiller`, `trumf` (`S H D C NT`), `krav` (pr. skjult plads: `hp` og `S H D C` som `[mindst, højst]`, alle valgfri), `pakke` (0 til 7).
Svar: `giv` (250), `kort` (de 13 udspil) og `stik` (en tekst pr. kort med udspillersidens stik i hvert giv, ét hextegn pr. giv).

- Givene fordeles tilfældigt, til kravene passer. Seed af forespørgslen, så samme spil og krav giver samme svar. Svaret caches.
- Højst 200.000 forsøg pr. pakke; ellers 422 "Kravene passer næsten aldrig".
- DDS løses i bidder á 50 giv, så låsen slippes undervejs.
- Grænse: 40 pakker pr. IP pr. 10 minutter i egen tæller (5 fulde analyser). Pakker fra cachen tæller ikke.

## Appen
Kortet "Var udspillet godt?" i analysevinduet, kun når parret spillede ud, og udspillet er kendt.

Faste forløb (kun de hænder og grænser, kilderne har; resten sættes under "Egne krav"):

| Forløb | Vises ved | Åbner | Svarer | Kilde |
|---|---|---|---|---|
| 1NT – 3NT | 3NT | 15–17, jævn (2–5 i hver farve) | 10–15, højst 3 ♠ og ♥ | SAYC-hæftet; BridgeBidding NT Summary |
| 1♥/1♠ – invit – udgang | 4♥, 4♠ | 13–20, 5+ i trumf | 10–12, 3+ trumf | Carnegie Mellon (åbning); SAYC-hæftet (limit raise) |
| 1♥ – 3NT, 1♠ – 3NT | 3NT | 13–20, 5+ i farven | 15–17, 2 kort i farven, jævn | Carnegie Mellon; SAYC-hæftet |

Makkeren har ingen krav. Brugeren kan vælge, om spilfører eller bordet åbnede, og rette alle tal.

Regningen henter pakker, til dommen er klar (mindst 500 giv), ellers til 2.000.

### Domme
Målet er udspillersidens snit af stik i parturnering og chancen for at bide kontrakten i holdturnering. Forskellen til det bedste udspil måles giv for giv.

- **Dårligere:** forskellen er mindst 0,10 stik (par) eller 3 procentpoint (hold) og over to gange dens usikkerhed (standardfejl).
- Ellers **ikke dårligere**. Tallene 0,10 og 3 er valgt her og har ingen ekstern kilde.

| | Kostede intet med åbne kort | Kostede stik med åbne kort |
|---|---|---|
| Ikke dårligere | Godt | Uheld |
| Dårligere | Held | Fejl |

## Metodens grænse (står på kortet)
I hvert giv spilles der videre med åbne kort.

## Accepttest
1. Funktionen: alle giv opfylder kravene og har egen hånd uændret; samme forespørgsel giver samme svar; `stik` er lig endplays `solve_board` på de samme giv.
2. Forkerte forespørgsler giver 400, umulige krav 422, over grænsen 429.
3. Appen: de fire domme og stopreglen har hver sit testtilfælde; kortet vises kun, når parret spillede ud.
4. Ingen vandret rulning ved 320, 390 og 1280 px, 44 px trykflader, kun ♥ og ♦ røde.

## Udrulning
`api/DEPLOY-udspil.md`. Funktionen udrulles (Franks ja), før appens gren flettes.

## Afklaret
- Frank valgte 23. december 2026, at der regnes i Azure og ikke i browseren.
- Pris: en fuld analyse (2.000 giv) er anslået til 400 GB-s ved 2.048 MB. Gratiskvoten på 100.000 GB-s om måneden pr. abonnement rækker til ca. 250. Anslået ud fra hastigheden på en cloud-maskine; ikke målt i Azure.

## Kilder
- https://www.sao.ru/hq/dim/bridge/biddings/natural/bridgebsysyellowcard.html (ACBL Standard Yellow Card)
- https://pfdubois.github.io/BridgeBidding/NTSummary.html
- https://www.andrew.cmu.edu/user/gc00/bidding/lessons/1major.html
