# SPEC – Post Mortem, vindue 3: flere teknikker som mærker (eliminering, dyk, hold-up, trumfkup)

16. december 2026 · opgave W i `PLAN-aabne-opgaver.md`. Bygger på `SPEC-postmortem-1b-maerker.md` (skvis, indspil, nøglebeslutninger). Model: Sonnet. Status: **godkendt af Frank 16. december 2026 (alle fire som skrevet); trumfkup er under byggeriet udeladt, se Afklaret.**

## Formål

Parret skal kunne se, i hvilke spil de teknikker, der vinder stik, var nødvendige: **Dyk**, **Hold-up**, **Eliminering** og **Trumfkup** får hver sit mærke ved siden af Skvis og Indspil, med filter, forklaring og ordbogslink. Princippet fra 1b gælder: *hellere et overset spil end et forkert mærke*, og en teknik er **nødvendig, når stiktallet falder uden den**.

## Kritisk gennemgang (hvad der kan og ikke kan gøres)

1. **Dyk og hold-up er allerede halvvejs der.** `_dyk` i `teknik.py` finder i dag valget "vind stikket eller dyk, og kun dykket holder DD-tallet" og bruger det som nøglebeslutning (rådet). Det er ikke et mærke, og det skelner ikke mellem dyk i egen farve og hold-up i modpartens. Her er det billigste og sikreste at bygge.
2. **Eliminering kan ikke bevises nødvendig med den nuværende løser.** Løseren (`slutloeser.py`) regner kun de sidste seks stik (N = 6), men en eliminering sker typisk tidligere (trumftræk, kortspil i sidefarver). Et "tænkt spil uden eliminering" kan derfor ikke regnes. Det, vi ærligt kan sige, er **"Eliminering mulig"**: et nødvendigt indspil, hvor modspilleren er blevet tom i en sidefarve, som spilførersiden har spillet i. Det er en heuristik ovenpå et bevist indspil, ikke et bevis for selve elimineringen. Dét skrives i appens tekst. Alternativet (N hævet til 8 eller 9 i en ren Python-løser) er urealistisk i tid (frist 10 s pr. spil) uden en ny løser.
3. **Trumfkup har ingen egen DD-definition.** Men den kan genkendes med det, 1b allerede har: i det tænkte spil uden afkasttvang (modspilleren må passe) falder tallet, og den tvang, der gør forskellen, er en **tvungen trumfning**, som spilførersiden overtrumfer. Det er netop trumfkuppet (Overruff Finesse Endplay). Ud fra definitionen nedenfor skelnes det fra en skvis (tvangen rammer et sidefarvekort) og fra trumfpromovering (spilførersiden undertrumfes). Risiko: kun to-tre sjældne stillinger i 48 aftenspil giver nogen; testen hviler på håndskrevne stillinger.
4. **Dobbeltdummy gælder fortsat.** Alle mærker gælder den bedste linje med åbne kort efter udspillet, ikke det spillede forløb; ved bordet kan en kipning være lige så god. Teksten fra 1b gentages ved hvert nyt mærke. Et hold-up, der kun er rigtigt, fordi man kan se modpartens hænder, vises som "mulig", ikke som en fejl.
5. **Tæthed.** Dyk og hold-up kan hyppigt forekomme i tidlige stik. Derfor: kun valg, hvor *kun* dykket holder DD-tallet (nødvendig), højst ét mærke pr. teknik pr. spil (det første stik vises, antallet gemmes), og kalibrering på de 48 spil (se accepttest 6). Mærkerne kommer aldrig i pointene eller faktorerne.
6. **Ordbogen har allerede Dyk, Eliminering og Hold-up (kontraktbridge.dk/ordbog/).** *Trumfkup mangler.* Appen linker til de tre; for Trumfkup linkes til ordbogens forside, til en post er oprettet i Forside (egen lille opgave, ikke i dette repo).

## Kildetjek

- **Hold-up og dyk:** Wikipedia ([Hold up](https://en.wikipedia.org/wiki/Hold_up_(bridge)), [Duck](https://en.wikipedia.org/wiki/Duck_(bridge))): mekanisk det samme, men et **hold-up** spilles i en farve, **modparten** fører, og et **dyk** i en farve, man selv har ført. Formål: afbryde modpartens forbindelse (hold-up); sætte en farve op, bevare en indgang eller kaste en modspiller ind (dyk). Navnene i ordbogen stemmer.
- **Eliminering:** [BridgeHands, Strip and Endplay](https://bridgehands.com/S/Strip_and_Endplay.htm): spilfører fjerner modspillerens udgange (trumf og en sidefarve) og kaster så ind i en tredje farve; modspilleren må åbne en farve for spilfører eller give ruff og kast. Heraf definitionen af "mulig" nedenfor.
- **Trumfkup:** [Wikipedia, Trump coup](https://en.wikipedia.org/wiki/Trump_coup): bordet er inde uden trumf, modspilleren efter har kun trumf, og må trumfe, hvorefter spilfører overtrumfer med gaflen; spilfører skal have lige så mange trumf som modspilleren og en indgang. Heraf kravene nedenfor.

## Definitioner (alle regnes på linjen efter udspillet, `Linje`, og kun for kontrakten ved brugerens bord)

**Hold-up** (`holdup`). Et stik ledet af modparten, hvor spilleren (anden, tredje eller fjerde hånd) har et kort, der kan vinde stikket, makker har ikke stikket, kun ikke-vindende kort holder DD-tallet (`_dyk`), og spilleren beholder mindst ét kort i farven. Gælder både spilfører og modspil. Svaret: stik, hånd, kort, farve, `dd` (med) og `dd` hvis stikket vindes (uden), side (`spilfoering`/`modspil`).

**Dyk** (`dyk`). Som hold-up, men et stik ledet af egen side (fx spilfører spiller lavt fra bordet mod en dame i hånden, eller modspil dykker i egen farve), hvor en senere hånd på samme side kan vinde stikket, og kun at lade være holder DD-tallet.

**Eliminering** (`eliminering`, vises som "Eliminering mulig"). Indspil er mærket (`V > B_udspil`, 1b), og der findes en sidefarve F (ikke indspilsfarven), hvor (a) den indspillede modspiller havde mindst ét kort ved udspillet, (b) han er tom i F ved indspilsstikket, og (c) spilførersiden har spillet mindst to kort i F efter udspillet. Svaret: farverne, indspilsstikket. Ved `mod: begge` kræves det for hver.

**Trumfkup** (`trumfkup`). Skvis er mærket (`V > B_afkast`), og ved skvisstikket (1b) er alle de kort, modspilleren holder, trumf; stikket er ledet i en sidefarve, han ikke kan bekende; han trumfer, og stikket vindes af spilførersiden med trumf. Mærket **erstatter** Skvis i det spil (samme stik, `farver: [trumf]`), så et trumfkup ikke tælles som skvis.

**Ikke med:** Morton's Fork, Vienna Coup, sikkerhedsspil, trumfpromovering, coup en passant; Alcatraz er udelukket af planen. Elimination som bevist nødvendig, før løseren kan N > 6.

## Svar og app

- `api/postmortem/teknik.py`: nye mærker i `maerker` (`dyk`, `holdup`, `eliminering`, `trumfkup`), nye felter i `teknik` med samme form som `skvis` og `indspil`; `SVAR.md` udvides. Ingen nye afhængigheder. Faktorer og point er uændrede.
- Appen: `Maerke` i `src/typer.ts` og listen `MAERKER`, kortet Teknikker i aftenens spil og filtrene (`Aften.tsx`), forklaringer i `src/tekster.ts` (ordbogens ord: dyk, hold-up, eliminering, slutspil; nøgleordet "mulig" ved eliminering), Råd til spilføringen og modspillet (`Raad.tsx`). Stillingen ved teknikstikket vises ved trumfkup som ved skvis (`Slutstilling.tsx`).
- To PR'er som sidst: **del A funktionen** (udrulles af Frank med zip, `api/DEPLOY-…`) og **del B appen**, der først flettes, når funktionen er udrullet (appen tåler gamle svar uden de nye felter).

## Accepttest (skrives først)

1. **Hold-up:** en 3NT-stilling med 13 kort, hvor modspilleren kun holder DD-tallet ved at dykke esset første gang, giver `holdup` med det rigtige stik og de to DD-tal. Samme stilling med esset spillet giver intet mærke.
2. **Dyk:** en stilling, hvor spilfører kun holder DD-tallet ved at dykke fra bordet i egen farve, giver `dyk`; en, hvor et dyk ikke koster stik, giver intet.
3. **Skel mellem dyk og hold-up** (ledet af egen side eller modparten) testes begge veje.
4. **Eliminering mulig:** et helt spil bygget fra T5 (Indspil) med to sidefarver spillet af før indspillet giver `eliminering` med de rigtige farver; et spil med samme indspil, men uden sidefarvespil, giver kun `indspil`.
5. **Trumfkup:** en håndskrevet stilling efter Wikipedia/ACBL-eksemplet (gaffel AQ over K, bord uden trumf, modspilleren efter har kun trumf) giver `trumfkup` og ikke `skvis`; to negative (en almindelig skvis og en trumfpromovering) giver det ikke. Alle stillinger bekræftes først af DDS, afvigelser skrives i Afklaret.
6. **Kalibrering på de 48 aftenspil:** antal spil pr. mærke skrives i Afklaret. Har over 40 % `dyk` eller `holdup`, strammes reglen (kun det første stik pr. spil og kun, når dykket redder mindst ét stik), og det skrives i Afklaret.
7. **Uændret:** alle eksisterende tests, faktorerne, pointene og de gamle mærker (undtagen at trumfkup erstatter skvis i de spil, hvor definitionen passer); navnetesten er grøn.
8. **Appen:** filtrene og kortet viser de nye mærker; sprog- og bydeformtesten består; `tjek_bredde` viser ingen vandret rulning ved 320, 390 og 1280 px; ordbogslinks ramt for dyk, hold-up og eliminering.

## Afgrænsning

| Sted | Må ske | Må ikke ske |
| --- | --- | --- |
| `api/postmortem/teknik.py`, `slutloeser.py` (kun hvis trumfkup kræver det), `api/tests/`, `api/SVAR.md` | nye mærker og felter, nye stillinger i testsættet | faktorer, point, læsning af bridge.dk, IP-grænse, navneregel |
| `src/` (del B), `docs/specs/` | mærker, filtre, tekster, spec | faktorer, bordet, holdvalget |
| Forside (ordbogen: Trumfkup) | intet her; egen opgave | – |
| Azure | udrulning efter Franks godkendelse | nye ressourcer |

Gren `teknikker`; `main` tagges lokalt `v-foer-teknikker`. Stop før fletning af del A, til Frank har udrullet; del B flettes, når tjekkene er grønne, og resultatet tjekkes live bagefter.

## Afklaret

- **Trumfkup er ikke bygget.** Definitionen i specen (en skvis, hvor den skviste modspiller kun har trumf og tvinges til at trumfe, og spilførersiden overtrumfer) er korrekt og nødvendig, men den **finder ikke lærebogens trumfkup**: ACBL's to eksempler (6♠ og 5♥, [OLB037](https://cdn.acbl.org/interactivebites/OLB037TrumpCoup.htm)) giver ingen mærker, og 40.000 tilfældige slutstillinger (2 til 4 kort, trumf kun hos spilfører og Øst) gav hverken skvis, indspil eller trumfkup. Årsagen: i det tænkte spil må modspilleren passe, men det ændrer ikke tallet, fordi spilfører overtrumfer med det laveste kort og beholder det højeste; trumfkuppets gevinst ligger i, at modspillerens trumf bliver fanget bag spilførers gaffel, og det er en egenskab ved rækkefølgen af spilførers egne kort, ikke ved modspillerens afkast. Hellere et overset spil end et forkert mærke (1b), så **ingen kode og intet mærke for trumfkup**. Et mærke, som kræver en egen løser for trumfstillinger (tænkt spil: spilfører må ikke selv vælge, hvilket trumf han spiller), er en ny opgave. Ordbogens manglende post Trumfkup er derfor ikke nødvendig endnu.
- **Hold-up og dyk: strammet i forhold til 1b's `_dyk`.** Et kort, der kun vinder, fordi modparten bagved ikke har et højere (kongen foran esset), tæller ikke som mulighed for at vinde (`_sikker`). Det første fundne udkast gav ellers et dyk i testspillet NE1.
- **Kalibrering på de 80 spil i testsvarene** (par 452 og 3287, hold 450): dyk i 1 spil, hold-up i 3, eliminering mulig i 2 (de 32+32+16 spil); langt under de 40 %, så reglen er ikke strammet yderligere. Tilfældige spil (1.050): hold-up ca. 4,6 %, eliminering 2 %, dyk 1,3 %.
- **Eliminering** er "mulig": den kræver et nødvendigt indspil, og at den indspillede modspiller er blevet tom i en sidefarve, spilførersiden har spillet mindst to kort i. Trumf tæller ikke som sidefarve.
- **Testsættet:** `api/tests/data/teknikker.pbn` (8 spil: to hold-up, to dyk, to eliminering, to negative med indspil uden eliminering og med kongen foran esset) og de to eliminerings-linjer i `helespil.pbn` (H3, H4). Testen `test_teknikker3.py` tjekker også, at hold-up og dyk skelnes efter, hvem der førte stikket. Kørt på Python 3.13 lokalt (CI kører 3.12).
- **Del B (appen):** mærkerne Eliminering mulig, Dyk og Hold-up i kortet Teknikker i aftenens spil, i filtrene og i spillisten; Råd til spilføringen og Råd til modspillet har blokke med stikkene med og uden, stillingen ved dyk- og hold-up-stikket og links til ordbogens Eliminering, Dyk og Hold-up. "Taget ved jeres bord" tæller stadig kun skvis og indspil. Appen tåler svar fra den gamle funktion (felterne er valgfri). `tjek_bredde` kørt ved 320, 390 og 1280 px: alt i orden.
- **Ikke gjort:** udrulning af funktionen (Frank, zip); live-tjek, før funktionen er udrullet (appen viser de nye mærker først da).
