# Post Mortem vindue 6: dom på hvert kort (spec, 23. december 2026)

## Formål
Viser, om aftenens point i spil og modspil tabes på **fejl** eller **uheld**. Kort for kort (v2c) siger kun, hvad et kort kostede med åbne kort. Et rigtigt kort kan koste et stik, og et dårligt kort kan slippe godt fra det.

## Kritisk gennemgang
1. **Kræver tastede kort.** bridge.dk har ikke kortforløbet, så dommen findes kun for spil, hvor kortene er tastet. Udspilsanalysen dækker fortsat alle spil.
2. **Dommen skal bygge på det, man kunne se.** For hvert kort fordeles de usete kort mange gange (kendte renoncer og brugerens krav overholdes), hver fordeling løses dobbeltdummy, og kortets snit sammenlignes med det bedste korts. Det er samme fremgangsmåde som udspilsanalysen og GIB (Ginsberg, afsnit om Monte Carlo).
3. **Metoden har kendte skævheder, som står på skærmen.** Efter kortet regnes der videre med åbne kort. Derfor belønnes det at udskyde et gæt, og kort, der henter oplysninger, vurderes for lavt (Ginsberg: metoden foreslår aldrig et "information gathering play"; Cazenave m.fl.: "strategy fusion" gør resultatet for optimistisk). Markeringer og slutninger fra modpartens kort bruges ikke.
4. **Meldingerne er ukendte.** Uden krav kan en knibning mod åbneren se rigtigere ud, end den er. Brugeren kan vælge de samme forløb og krav som i udspilsanalysen.
5. **Tærsklerne har ingen ekstern kilde.** Samme som udspilsanalysen: dårligere ved mindst 0,10 stik (par) eller 3 procentpoint (hold) og over to standardfejl.

## Dommene
| | Kostede intet med åbne kort | Kostede stik med åbne kort |
|---|---|---|
| Ikke dårligere end det bedste | Godt | Uheld |
| Dårligere | Held | Fejl |

Kun parrets kort dømmes (som spilfører også bordets). Tvungne kort (ét kort eller kun lige gode) dømmes ikke. Målet er sidens snit af stik (par) eller chancen for at vinde henholdsvis bede kontrakten (hold).

## Funktionen `POST /api/kortdom`
Forespørgsel: `haender`, `trumf`, `spilfoerer`, `forloeb` (som `/api/kortforloeb`), `side` (`NS` eller `EW`), `krav` (som `/api/udspil`, pr. plads, valgfri).
Svar: `giv` (antal pr. kort) og `kort[]`: `nr`, `plads`, `kort`, `valg[]` = `{ kort: [lige gode kort], stik: hextegn pr. giv }` med spilførersidens stik i alt.

- Den, der afgør kortet, ser egen hånd, bordet (efter udspillet) og de spillede kort. Spilfører ser begge sine hænder.
- Seed af forespørgslen; svaret caches. Højst 200 giv pr. kort. Ét kald pr. spil, egen tæller (10 pr. IP pr. 10 minutter), frist 90 s (503).
- Kravene gælder den oprindelige hånd og skal kunne passe med de viste kort, ellers 422.
- Ingen navne i forespørgsel, svar, log eller cache.

Målt i cloud (4 kerner): 200 giv tager 1–4 s ved første stik, under 0,5 s fra andet stik og under 0,1 s fra femte. Ikke målt i Azure.

## Appen
- Resultatet af Kort for kort får kortet **"Fejl eller uheld?"** med forløbsvalg og knappen "Vurdér kortene".
- Resultat: antal og point for Fejl, Uheld og Held, og en liste over de kort. Tryk på et kort viser stillingen (de fire hænder, stikket i gang) og de mulige kort med snit.
- Point pr. kort er ændringen fra Kort for kort (samme skala som faktorerne).
- **Gem aftenen** gemmer dommene i notatet (kun stik, kort, dom og point). Siden Udvikling viser pr. aften point tabt på fejl og på uheld.

## Accepttest
1. Funktionen: fordelingerne holder kendte hænder, antal, renoncer og krav; stiktallene er lig endplays `solve_board`; samme forespørgsel giver samme svar; tvungne kort udelades; kun parrets kort.
2. Konstrueret stilling: et ensidigt knib, der taber, er Uheld; et dårligt kort, der tilfældigt virker, er Held.
3. Forkert forespørgsel 400, umulige krav 422, over grænsen 429.
4. Appen: hver dom har et testtilfælde; stillingen ved tryk; gem og Udvikling; funktionen ikke udrullet giver en besked.
5. Ingen vandret rulning ved 320, 390 og 1280 px, 44 px trykflader, kun ♥ og ♦ røde.

## Udrulning
Funktionen udrulles med zip (`api/DEPLOY-kortdom.md`, Franks ja), før appens del flettes.

## Kilder (læst 23. december 2026)
- Ginsberg, "GIB: Imperfect Information in a Computationally Challenging Game", https://arxiv.org/pdf/1106.0669
- Cazenave og Ventos, "The αμ Search Algorithm for the Game of Bridge", https://www.lamsade.dauphine.fr/~cazenave/papers/AlphaMu.pdf
