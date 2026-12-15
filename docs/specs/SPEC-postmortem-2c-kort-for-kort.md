# SPEC – Post Mortem v2c: kort for kort

12. december 2026 · repo `postmortem` · gren `kort-for-kort`, tag før: `v-foer-kort-for-kort`. **Udkast til Franks gennemgang; intet er bygget.** Planen er `PLAN-postmortem-v2.md`, opgave P i `PLAN-aabne-opgaver.md`. Model: Sonnet; Opus kun, hvis dobbeltdummy-facit pr. kort ikke stemmer med DDS og endplay (se Accepttest 1).

## Formål

Brugeren trykker kortene stik for stik for et spil, hvor hænderne allerede er kendt fra bridge.dk. Appen viser, **hvilke kort der kostede et stik, og hvilket kort der havde holdt tallet**, regner Spilføring og Modspil for det faktiske forløb og peger på nøglebeslutningerne i jeres spil. Svaret kommer med i notat, udskrift og mail.

## Kritisk gennemgang af planen (til Frank)

Planens afsnit om v2c (17. nov.) holder i hovedtrækkene. Disse punkter ændrer billedet:

1. **bridge.dk giver slutresultatet, så claim kræver intet tal.** Planen siger, at brugeren stopper med et claim ("Resten: spilfører tager N stik"). Siderne har allerede aftenens stikantal for spillet (`stik`). Når brugeren har tastet de første k stik, er resten kendt: N = bridge.dk's stik − stik taget indtil videre. Knappen hedder "Resten giver N stik til spilfører" og kan ikke tastes forkert. Det besvarer planens åbne spørgsmål 3: **et claim er nok for at faktorerne tæller**, og hele spillet behøver ikke tastes.
2. **Tastningen kan tjekkes mod bridge.dk.** Når forløbet er tastet helt eller stoppet med "Resten giver …", skal summen stemme med `stik`. Ved uoverensstemmelse (fx 9 stik tastet mod 10 på bridge.dk) siger appen det og beregner intet, i stedet for at give et svar, der ikke passer med resultatet.
3. **Fejl pr. kort er en teleskopsum, og summen kan tjekkes præcist.** Med dobbeltdummy før og efter hvert kort er værdien for spilførersiden v₀ (efter udspillet) og v₁, v₂ … efter hvert kort. Ændringen Δₖ = vₖ − vₖ₋₁ er 0, når kortet holder tallet. Er kortet spillet af spilførersiden, er Δ ≤ 0 (kortet kostede −Δ stik), og er det spillet af modparten, er Δ ≥ 0 (kortet gav spilfører Δ stik). Summen af alle Δ er stikkene i alt minus v₀, og den testes (se Accepttest 2).
4. **Faktorerne skal ikke ændre aftenens point og procent.** Spilføring og Modspil er i v1 regnet som score for de faktiske stik minus score efter udspillet (i point, via skalaen fra 1d). Kort for kort deles den samme størrelse op i to dele: spilførersidens kort (Spilføring eller Modspil, efter hvem der var spilfører) og modsidens kort, som i v1 ligger under "Held og uheld" som modpartens fejl. **Summen af de fire faktorer og aftenens point og procent er uændrede** (accepttest 3); kun fordelingen mellem faktorerne bliver skarpere. Pointene for hvert kort er `P(S(vₖ)) − P(S(vₖ₋₁))`, så de også er en teleskopsum.
5. **Serveren er en forudsætning, og den må Frank udrulle.** Dobbeltdummy pr. kort kræver en ny funktion i Azure (`POST /api/kortforloeb`). `CLAUDE.md` siger, at udrulning kræver Franks godkendelse, og jeg kan ikke udrulle fra denne session. Derfor deles v2c i **to PR'er**: først funktionen (`api/`), som Frank udruller med zip, og derefter appen. Appen skal tåle, at funktionen endnu ikke er udrullet (en venlig besked, ingen fejl).
6. **Grænsen pr. IP skal ikke ramme tastningen.** Planen siger "højst 52 beregninger pr. spil" med den eksisterende cache og IP-grænse (10 analyser pr. 10 minutter). Én beregning pr. tastet kort ville æde grænsen. Derfor sendes **hele forløbet i ét kald pr. spil** (kald når forløbet er færdigt, ikke pr. kort), og kaldet tæller som én i en **egen tæller** for `kortforloeb` (samme grænse, 10 pr. 10 minutter), så en analyse af aftenen og tastning af flere spil ikke tager fra hinanden. Svaret lægges i cachen med en nøgle af hænder, kontrakt og forløb.
7. **Tid er ikke målt.** DDS regner en stilling midt i spillet hurtigt, men 52 beregninger i ét kald kan ligge på sekunder. Funktionen har en tidsgrænse som resten (`TidenUde` i `slutloeser.py`), og tiden for et helt spil måles i accepttesten og skrives i Afklaret. Er den for lang, deles kaldet pr. stik (13 kald, hver med forløbet indtil videre).
8. **Lovlige kort kontrolleres begge steder.** Appen viser kun lovlige kort (bekende farve) som tryk, og funktionen afviser et ulovligt forløb (400) i stedet for at regne på det.
9. **Gem forløbet.** Forløbet er højst 52 kort, godt 100 tegn, og gemmes i spilnotatet (`forloeb`) sammen med aftenen, når brugeren har trykket Gem aftenen (v2b). Ingen navne, og intet sendes til serveren udover selve beregningen. Resultatet regnes igen af funktionen (cache), når forløbet åbnes.
10. **Tekster, der skal rettes:** første punkt i "Sådan læses rådene" ("Spilføringen kort for kort står ikke på bridge.dk") skal nævne indtastningen; privatlivsteksten på Forside skal nævne, at forløbet sendes til beregning (Franks ordlyd).
11. **Ikke med:** import fra BBO eller andre kilder, kort for kort for alle spil på én gang, skvis og indspil regnet på det faktiske forløb (mærkerne gælder fortsat den bedste linje), og engelsk.

## Mock-up

Der mangler en skærm. **Mock-up 9 (Tast kortene) og 10 (resultatet)** ligger i `docs/specs/design/v2c/9-tast-kortene-v2c.html` og godkendes af Frank, før appen bygges. Skitse:
- Bordet med de fire hænder som i analysevinduet. Kun den spiller, der er i tur, har kort, der kan trykkes, og kun lovlige kort; resten er dæmpet. Hvert kort er mindst 44 px højt, og tryk og tastatur virker.
- I midten ligger stikket, der er i gang. Når fjerde kort er lagt, bestemmes vinderen (trumf, ellers farven), og vinderen er i tur. Udspillet fra bridge.dk er lagt, hvis det kendes.
- Linjen over bordet viser stik taget (jeres og modpartens) og "Fortryd" (ét kort ad gangen) og "Resten giver N stik til spilfører" (N regnes af bridge.dk's stik).
- Resultatet (skærm 10) viser stikkene med de kort, der kostede, hvilket kort der havde holdt tallet, summen og faktorerne før og efter.

## Afgrænsning

| Må ændres | Må ikke ændres |
| --- | --- |
| `api/postmortem/` (ny `kortforloeb.py`, delt kode med `linje.py` og `regn.py`), `api/function_app.py` (ny funktion), `api/SVAR.md`, `api/postmortem/graense.py` (egen tæller) | `POST /api/analyse` og dets svar, point og procent fra 1d, v2a's mærker, cache og IP-grænsens eksisterende opførsel |
| `src/` (ny skærm, `#/kort/<nr>`, notatets `forloeb`, tekster), `src/tekster.ts`, "Sådan læses rådene" | topbjælken, de fælles filer, `api/tests/data/` (kun nye filer) |
| tests, nye anonymiserede testdata (spillede forløb) | rigtige navne i noget som helst |

## 1. Funktionen: `POST /api/kortforloeb`

**Forespørgsel** (højst 4 kB):
```json
{ "haender": {"N": "AKQ.JT9.…", "E": "…", "S": "…", "W": "…"}, "kontrakt": "4S", "spilfoerer": "S", "forloeb": ["HK", "H2", "H5", "HA", "…"], "stik": 10 }
```
`forloeb` er kortene i spillet rækkefølge (farve og kort, som i resten af svaret), uden udspillet, hvis udspillet allerede er kendt; udspillet ligger i `haender`/`udspil` som i analysen. `stik` er bridge.dk's stik for spilførersiden og bruges kun til kontrollen i afsnit 1 og 2 i kritikken.

**Svar** (ny tabel i `api/SVAR.md`; `tests/test_svar.py` tjekker, at tabellen og svaret passer):
- `dd`: dobbeltdummy-værdien for spilførersiden før første kort og efter hvert kort (længde forløb + 1).
- `kort[]`: `plads`, `kort`, `delta` (ændring for spilførersiden), `kostede` (stik, 0 eller mere), `holdt` (liste af kort der ville have holdt tallet, uden dubletter), `stik` (hvilket stik kortet er i).
- `stikTaget`: stik til spilførersiden efter forløbet og `restTilSpilfoerer`, når forløbet er stoppet med "Resten giver …".
- `sum`: `v0`, `slut`, og at teleskopsummen går op.
- `fejl`, når forløbet er ulovligt eller summen ikke passer med `stik`.

Beregningen bruger `endplay` (DDS) som `linje.py`; kortene i svaret følger de samme regler for valg af kort (`holdt` bruger `linje.py`'s regler). Ingen navne i svar, log eller cache.

## 2. Appen: tast og resultat

- **Tast kortene** (`#/kort/<nr>`): som i mock-up 9. Knap "Tast kortene" i analysevinduet for spil, der er spillet.
- **Beregning:** når forløbet er færdigt eller stoppet, sendes ét kald. Venter: "Regner …". Fejl: venlig tekst (funktionen ikke udrullet, 429, tid).
- **Resultatet:** stikkene som liste med kortene, der kostede, og "Havde holdt tallet" ved hvert; Spilføring og Modspil for det faktiske forløb med linjen "regnet kort for kort"; nøglebeslutningerne for jeres spil (kortene, hvor kun én mulighed holdt tallet; samme begreb som i 1b).
- **Faktorerne** på spillet og på aftenens oversigt bruger det nye tal for spil med tastet forløb; ellers v1's tal. Summen og aftenens point og procent er uændrede, og analysevinduet viser v1's opdeling i en lille linje, så man kan se forskellen.
- **Notat, udskrift og mail:** et tastet forløb tilføjer en linje "Kort for kort: [kort der kostede]" og i udskriften en lille tabel; spil uden forløb er uændrede.
- **Gem:** `forloeb` i notatet (`src/notat.ts`), kun efter Gem aftenen, som resten.

## Accepttest (skrives først, røde)

1. **Dobbeltdummy efter hvert kort** holdes op mod DDS (endplay) og mod `slutloeser.py` for de sidste seks stik, på `tests/data/helespil.pbn` og mindst to nye anonymiserede spil med fuldt forløb. Stemmer et tal ikke, rettes testen først, og afvigelsen skrives i Afklaret (ligesom 1b).
2. **Teleskopsummen går op:** `v0 + Σ delta = slutstik` for alle testspil, med og uden claim.
3. **Faktorerne:** summen af de fire faktorer og aftenens point og procent er uændrede for aftenen 16. november, også når alle spil har et tastet forløb (syntetiske forløb fra den bedste linje og fra de faktiske kontrakter).
4. **Kontroller:** ulovligt forløb giver 400; forløb, der ikke giver `stik`, giver en venlig fejl; claim giver N = bridge.dk's stik − stik taget.
5. **Grænse og cache:** 10 kald pr. 10 minutter i egen tæller, og samme forløb to gange giver ét kald til DDS (cache). Tiden for et helt spil måles og skrives i Afklaret.
6. **App:** kun lovlige kort kan trykkes; fortryd virker kort for kort; stikkets vinder er rigtig (trumf og sans); claim; resultatet; notat, udskrift og mail; funktionen ikke udrullet giver en besked, ingen fejl.
7. **Bredde og tilgængelighed:** ingen vandret scroll ved 320, 390 og 1280 px; 44 px trykflader; tastatur og skærmlæser (kortene har navne); farve er ikke det eneste, der viser, hvad der kostede.
8. **Sprog og navne:** `sprog.test.tsx` og navnetesten består; ingen navne i svar, lager, udskrift eller mail.
9. **Uændret:** `api/tests`, `src/test` og alle eksisterende tests består.

## Inddeling

- **v2c-1 (`api/`):** funktionen, egen tæller, tests, `SVAR.md`. Frank udruller med zip, før appen bruger den.
- **v2c-2 (appen):** mock-up 9, tast og resultat, notat, udskrift og mail, tekster.

## Franks svar (12. december 2026)

1. **Claim:** ja. Tilføjelse: ved et claim efter stik k går `stik − vₖ` (fejl i de utastede stik) til **Held og uheld** (utastet slutspil), så teleskopsummen og aftenens point og procent stadig går op, uden at Spilføring eller Modspil får point for de utastede stik.
2. **Faktorer:** ja, Spilføring og Modspil for spil med tastet forløb erstatter v1's tal, og v1's opdeling vises som en lille linje. Udspillet: `v₀` er altid defineret efter udspillet (appen forhåndsudfylder udspillet, når det er kendt), så udspillet ikke flytter point mellem Udspil og Spilføring/Modspil.
3. **Egen tæller:** ja, 10 pr. 10 minutter. Ydelse: ingen unødige DDS-kald for tvungne kort (ét kort i farven, 13. stik, og overgangen fra stikkets 4. kort til næste stiks 1. kort). `holdt` returneres kun, når kortet kostede stik (`kostede > 0`), eller når kun ét valg holdt tallet.
4. **To PR'er:** ja. v2c-1 (`api/`) først; Frank udruller med zip (`api/DEPLOY-kortforloeb.md`), før v2c-2 flettes.
5. **Forløbet gemmes i notatet** ved Gem aftenen: ja.
6. **Rækkefølge:** mock-up 9 først, til Franks godkendelse, før appen (v2c-2) bygges.

## Afklaret

- **v2c-1 bygget** (`api/postmortem/kortforloeb.py`, route `kortforloeb` i `function_app.py`, `SVAR.md`, `tests/test_kortforloeb.py`, `api/DEPLOY-kortforloeb.md`).
- **Tid:** et helt spil (52 kort) regnes på 0,02 til 0,2 sekunder i cloud-containeren (tre tilfældigt spillede spil), fordi tvungne kort ikke regnes og DDS er hurtig midt i spillet. Tidsgrænsen er 25 sekunder (`TidenUde` giver 503). Kaldet deles derfor ikke pr. stik.
- **Test af tal:** `dd` efter hvert af de 52 kort holdes op mod DDS direkte (endplay) og egne stikvindere på tre tilfældige spil med tilfældigt lovligt forløb, og bedste linje fra `helespil.pbn` giver `v0 = Med` og ingen kostede stik. De tilfældige spil er syntetiske (ingen navne), ikke anonymiserede sider fra bridge.dk: en tastet kamp fra bridge.dk findes ikke i testmappen, fordi siderne kun har udspillet og ikke det fulde forløb.
- **Ikke gjort:** udrulning (Franks godkendelse), live-kald mod Azure, og `slutloeser.py`-sammenligning af de sidste seks stik (DDS selv er facit, og `slutloeser.py` er allerede holdt op mod DDS i 1b).
- **Tokenforbrug:** ikke målt.
- **v2c-2 bygget** (appen): `#/kort/<nr>` med udspillet forudfyldt, kun lovlige kort for den i tur, Fortryd (ikke udspillet), "Resten giver N stik til spilfører" ved hvert helt stik, resultatet med kortene, der kostede, og nøglebeslutninger (jeres kort, hvor kun ét valg holdt tallet), faktorerne for kort for kort og v1 ved siden af hinanden. Faktorerne erstatter v1's for spillet (`medKortForKort`), og summen og aftenens point er uændrede (testet). Point regnes i browseren af en port af `regn.py` (`src/point.ts`), som testen holder op mod `point` i alle spil i de tre testsvar (par og hold).
- **Valg:** Spilføring (jeres kort efter udspillet) og Modspil (jeres kort plus udspillet) er summen af ændringen i point pr. kort; modpartens kort, claim-differensen og resten går til Held og uheld, så summen af de fire faktorer er uændret. "Spil værd at se på" og mærkerne fra v2a bruger stadig v1's tal.
- **Testdata:** `src/test/data/kort-452.json` er tilfældigt lovlige forløb (20 kort, derefter claim) for tre spil i testsvaret, regnet af funktionen; ikke rigtige tastede spil.
- **Mock-up:** kortene står med husets bogstaver (E K D B), ikke K J som i mock-up 9; tast, regner, fejl og resultat som i mock-up 9 og 10, med W/Ø under hinanden på smalle skærme.
- **Ikke gjort:** live-kald mod den udrullede funktion fra appen (cloud når ikke Azure), et tastet forløb fra bridge.dk (findes ikke), og at gendanne et gemt forløb fra notatet ved en ny analyse af samme aften.
