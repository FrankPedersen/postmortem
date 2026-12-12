# SPEC – Post Mortem v2b: spilnotater, gem aftenen og udvikling

11. december 2026 · repo `postmortem` · gren `spilnotater`, tag før: `v-foer-spilnotater`. **v2b-1 er bygget og venter på Franks "godkendt"** (postmortem PR 2, flettet 12. dec.). **v2b-2 (Udvikling) er bygget på grenen `udvikling`** og venter på Franks "godkendt". Planen er `PLAN-postmortem-v2.md` (i `Kontraktbridge\claude\`), opgave P i `PLAN-aabne-opgaver.md`. Model: Sonnet, medium effort.

## Formål

Post Mortem skal gøre gennemgangen til en vane: hvert gennemgået spil får et notat med beslutning, aftalestatus, årsag og en konkret "næste gang gør vi …". Aftenens tal og notater gemmes i browseren, og over aftener kan man se, om det går den rigtige vej, og om en træning virker. Notaterne kommer med i udskrift og mail fra v2a.

## Kritisk gennemgang af planen og mock-up'en (til Frank)

Planen (17. nov.) og mock-up 5 og 6 er ikke helt enige, og nogle antagelser holder ikke. Det, der skal afgøres, står som spørgsmål nederst; her er fundene.

1. **Felterne er forskellige.** Planen nævner problem, årsag, bedre beslutning, ny regel og "skal systemkort eller noter ændres?". Mock-up 5 har i stedet beslutning eller resultat (2×2), aftalestatus, årsag, aftalefelter (melderen mente, makker troede, ny aftale) og "Næste gang gør vi …". **Specen følger mock-up'en** (den er nyere og mere konkret). "Problem" og "bedre beslutning" bliver til de to aftalefelter og "Næste gang"; "Skal systemkort eller noter ændres?" bliver afkrydsningen "Det er en ny aftale".
2. **Faktorerne kan ikke sammenlignes på tværs af aftener i point.** Faktorerne er i parpoint skaleret til toppen for det mest spillede spil (1d), og toppen afhænger af antal borde i sektionen. Kurven regnes derfor i **procentpoint af toppen** (faktoren divideret med `turnering.top`, gange 100), pr. spil. Par- og holdturnering (matchpoint og imp) har **hver sin kurve** og blandes aldrig.
3. **Kurverne er støjende.** Én aften har 24–32 spil og 7 andre borde som felt; procenten går i trin på ca. 7 point. Et glidende gennemsnit over 3 aftener viser en retning, ikke et bevis. Skærmen siger det med én linje, og "før og efter en træning" vises først, når der er mindst 3 aftener på hver side (ellers står "for få aftener endnu").
4. **Appens forslag kan ikke afgøre "rigtig beslutning".** Dobbeltdummy og feltet ser ikke, hvad I vidste ved bordet. Forslaget til beslutning eller resultat er derfor kun en tekst ("Appens forslag: …"), og **intet er forhåndsvalgt**, så forslaget ikke styrer vurderingen. Resultatet er godt ved mindst 50 % (ved imp: 0 eller mere); beslutningen foreslås "rigtig", når spillets omkostning (v2a) er 0 og intet fast mærke er sat.
5. **Gruppeinddelingen på skærm 6 er uklar.** Mock-up'en kalder "Systemfejl" for "aftale uklar eller ingen", men kategorierne Manglende systemaftale og Misforståelse er også systemfejl, og Matchpoint-taktik og Koncentration står ingen steder. Forslag: Systemfejl = Manglende systemaftale + Misforståelse; Meldingsfejl = Meldeteknik + Håndvurdering + Konkurrerende meldinger; Spilleplansfejl = Spilleplan + Teknisk spilføring; Modspilsfejl = Udspil + Modspil + Signaler og aftaler; **Andet** = Matchpoint-taktik + Koncentration; Ingen reel fejl for sig. Aftalestatus (klar, uklar, ingen) tælles for sig.
6. **Lager i browseren er skrøbeligt.** Safaris beskyttelse mod sporing sletter data, som et websted har skrevet med script (herunder `localStorage`), efter 7 dage uden brug af Safari på stedet ([Didomi](https://docs.didomi.io/releases-and-announcements/announcements/apple-implements-7-day-cap-on-script-writable-storage), [WebKit-fejlrapporter](https://bugs.webkit.org/show_bug.cgi?id=211775)). Et klubaftenrytme på en uge ligger lige på grænsen på iPhone og Mac-Safari; lager slettes også, hvis brugeren rydder data. Derfor: **eksport som JSON er en fast del** (knappen "Gem en kopi" står ved siden af "Gem aftenen", og teksten siger, hvorfor), og importen kan lægge en kopi tilbage. Browserens bedre lager (`navigator.storage.persist()`) kaldes, hvor det findes, men det er ingen garanti.
7. **Fri tekst kan indeholde navne.** Appen gemmer ingen navne fra bridge.dk, men felterne er brugerens egen tekst. Teksten stjerner ikke noget, men feltet siger: "Skriv ikke navne på makker eller modpart, hvis notatet skal sendes videre". Intet af notatet forlader browseren undtagen via udskrift, mail og eksport, som brugeren selv udløser. **Intet sendes til serveren.**
8. **Aftenens nøgle:** en gemt aften skal kunne genkendes, når samme link analyseres igen, uden at gemme noget, der kan læses som et navn. Nøglen er en kort hash (SHA-256, 16 tegn) af turnerings-id, sektion og deltager. Hashen står i eksporten i stedet for råtallene.
9. **Gemte aftener indeholder ikke selve spillene.** Et gemt notat viser kontrakt, procent og notat, ikke hænderne. Vil man rette et notat senere, analyseres linket igen; notatet findes så under spillet (samme nøgle). Det holder lageret lille (højst nogle få hundrede kB for et år) og undgår at gemme bridge.dk's data.
10. **Ikke med:** claim og kort for kort (v2c), deling med makker via link eller konto (ingen servergemning), engelsk, link til træning.

## Mock-up

Skærm 5 (Spilnotat) og 6 (Aftenens læring) ligger i `docs/specs/design/v2a/` og er godkendt som retning; de skal rettes efter fund 1 og 5. **Mock-up 7 (Udvikling, `docs/specs/design/v2b/7-udvikling-v2b.html`, 12. dec.) viser kurver, årsagssøjler, træningsmærker og før/efter i tre tilstande; Mock-up 8 er ikke nødvendig, fordi Gem aftenen og Mine aftener er bygget i v2b-1. Tidligere stod: der mangler en skærm for Udvikling** (kurver, årsagsoptælling, træningsmærker) og en for "Gem aftenen" og "Mine aftener". De laves som mock-up 7 og 8 og godkendes af Frank, før del 3 bygges.

**Hvor ligger data?** Kun i den enkelte besøgendes egen browser (`localStorage`, Gem aftenen) og i en kladde i `sessionStorage`, aldrig på serveren, aldrig i repoet. Ingen andre, heller ikke andre besøgende på sitet, kan se dem; de følger ikke med til en anden browser eller enhed uden Gem en kopi.

## Afgrænsning

| Må ændres | Må ikke ændres |
| --- | --- |
| `src/`: nyt lager (`src/lager-aftener.ts`), notatskærmen, "Aftenens læring", "Mine aftener" og "Udvikling", udskrift og mail (noterne), `src/tekster.ts` | funktionen i `api/` (ingen ændring, ingen nyt kald) |
| `src/lager.ts`' tekst om sessionStorage; teksten om lagring på startskærmen ("Appen gemmer ikke dine aftener") og privatlivsteksten (**Franks ordlyd**; udkast nedenfor) | dobbeltdummy, faktorer, point, mærker, meldesamtale, cache og IP-grænse |
| tests i `src/test/` | `api/tests/`, topbjælken, de fælles filer |

Den lille rettelse fra 2a ("Alle med mærker" skal være samme spil som "Vis alle") tages med på grenen, hvis Frank bekræfter, hvad der er rigtigt (spørgsmål 6).

## 1. Spilnotatet

Vises som kort i analysevinduet under meldesamtalen, og som ét punkt ad gangen (mock-up 5: "Punkt 3 af 5"; udfyldte punkter foldes til én linje). **Hurtig** (ca. 1 minut: beslutning, aftalestatus, årsag, næste gang) og **Dybdeanalyse** (også tjeklisterne for spilleplan og modspil; teksterne står i mock-up'en og flyttes til `src/tekster.ts`). Tjeklisternes afkrydsninger gemmes ikke; de er huskeliste.

| Punkt | Indhold | Gemmes som |
| --- | --- | --- |
| 1 Hvad skete der | kontrakt, stik, score, procent, feltet og meldesamtalens tre felter, udfyldt af appen | intet (regnes af svaret) |
| 2 Beslutning eller resultat | 2×2: rigtig/forkert beslutning × godt/dårligt resultat; appens forslag som tekst | `beslutning`, `resultat` (godt/dårligt) |
| 3 Aftalestatus | klar, uklar, ingen. Ved uklar eller ingen åbnes aftalefelterne | `aftale` |
| 4 Primær årsag | én af de 13 kategorier; appens forslag markeret "forslag" | `aarsag` |
| Aftalefelter | "Melderen mente", "Makker troede", "Ny aftale" (fri tekst, fra 600 px side om side) | `melderMente`, `makkerTroede`, `nyAftale` |
| 5 Næste gang gør vi … | én konkret regel; afkrydsningen "Det er en ny aftale"; stjerne = en af de 3 vigtigste | `naesteGang`, `erAftale`, `stjerne` |

**De 13 kategorier** (Franks tjekliste): Meldeteknik, Manglende systemaftale, Misforståelse, Håndvurdering, Konkurrerende meldinger, Spilleplan, Teknisk spilføring, Udspil, Modspil, Signaler og aftaler, Matchpoint-taktik, Koncentration, Ingen reel fejl. "Ingen reel fejl" kan altid vælges. Ved holdturnering vises Matchpoint-taktik ikke.

**Forslag til årsag** (højst to markeres; regnes af v2a's mærker og faktorer):

| Det appen ser | Foreslår |
| --- | --- |
| mærket "Udspillet kostede N stik" | Udspil |
| "Udgang misset" eller "Slem misset" | Meldeteknik og Håndvurdering |
| "Udgang/Slem meldt uden dækning" | Håndvurdering og Meldeteknik |
| negativ spilføring (ikke udspil) | Spilleplan og Teknisk spilføring |
| negativ modspilsfaktor, ikke kun udspillet | Modspil |
| negative meldinger i konkurrence (v2a: begge sider i en farvekontrakt) | Konkurrerende meldinger |
| omkostning 0 og ingen faste mærker | Ingen reel fejl |

Forslagene er tekst og mærke, aldrig forhåndsvalgt. Kan to forslag ikke skelnes af data, vises begge.

**Valg og fejl:**
- "Gem og næste" gemmer og går til næste udvalgte spil; "Forrige spil" går tilbage. Et notat gemmes også, når brugeren lukker vinduet (autogem ved hvert felt, efter 500 ms).
- Mangler "Næste gang", markeres spillet "ikke færdigt" i listen, og "Aftenens læring" tæller det ikke.

## 2. Gem aftenen og aftenens læring

- **"Gem aftenen"** på aftenens side. Et klik gemmer dato, antal spil, procent (eller imp), form, top, de fire faktorer pr. aften og pr. spil (som procentpoint af toppen), og alle notater. **Ingen navne og ingen hænder.** Gemmes igen, overskrives aftenen (samme nøgle).
- **"Mine aftener"** viser de gemte aftener (dato, procent, antal notater). Knapper: åbn, eksportér (JSON), importér (JSON), slet aften, **"Slet alt"** (med bekræftelse).
- **Importen** tjekker format og version og afviser alt, der ikke er en eksport fra appen. Samme nøgle overskrives kun efter bekræftelse; aftener med andre nøgler lægges til.
- **"Aftenens læring"** (mock-up 6): "Næste gang gør vi …" fra spil med notat, med de 3 vigtigste først (stjernemarkerede, ellers spil med forkert beslutning og dårligt resultat); "Hvor lå fejlene?" med grupperne fra fund 5; 2×2-tabellen for beslutning og resultat; "Nye aftaler i dag"; og knapperne **"Alle aftaler"** (én liste på tværs af aftener, kan eksporteres som tekst) og **"Send til makker"** (samme tekst via udklipsholder og mail som v2a).
- **Udskrift og mail:** er der et notat, udfyldes rammen i udskriften med det (beslutning, aftalestatus, årsag, ny aftale og "Næste gang"); er der intet, står den tomme ramme som i v2a. Mailteksten får linjerne "Beslutning:", "Årsag:" og "Næste gang:" under hvert spil med notat og "Kommentar:" som før.

**Udkast til tekster (Franks ordlyd):**
- Startskærmen: "Appen gemmer kun det, du selv trykker på: Gem aftenen lægger tal og notater i din egen browser. Intet sendes til os."
- Privatlivsteksten: tilføjes et afsnit om, at aftenens tal (dato, procent, faktorer) og brugerens egne notater gemmes i browserens lager på brugerens enhed, aldrig på serveren, uden navne fra bridge.dk, og kan slettes med "Slet alt". Brugeren kan eksportere en kopi.

## 3. Udvikling (bygges efter mock-up 7)

- **Kurve pr. faktor** (meldinger, spilføring, modspil, held), procentpoint af toppen pr. spil, med glidende gennemsnit over 3 aftener. Mindst 3 aftener for en kurve; ellers en tekst. Par og hold hver for sig.
- **Optælling af årsagsgrupper over aftener** (stablede søjler eller tal pr. aften; tal altid synlige, ikke kun farve).
- **Træningsmærker:** brugeren kan sætte et mærke på en dato ("Modspil-træneren taget i brug", fri tekst, ellers valg fra en liste over træner-navnene). Skærmen viser gennemsnittet for faktoren før og efter, kun når der er mindst 3 aftener på hver side, med linjen om støj (fund 3). Det er målingen i planens styringspunkt 2.
- Ingen tal, der kræver mere end de gemte felter.

## Accepttest (skrives først, røde)

1. **Lager:** gem, genindlæs, hent giver samme aften; samme nøgle overskriver; eksport og import giver identiske data; ugyldig fil afvises; "Slet alt" tømmer; fuldt eller blokeret lager giver en besked og ændrer intet.
2. **Ingen navne:** hverken lager, eksport, udskrift eller mailtekst indeholder de navne, `test_ingen_navne` kender; nøglen er en hash, ikke råtal.
3. **Notat:** felterne gemmes og huskes pr. spil; de 13 kategorier; forslagene for aftenen 16. nov. (spil 1: Meldeteknik og Håndvurdering; spil 24: Udspil; spil 19: forslag og mærket Heldigt skal ikke give "Ingen reel fejl"; spil 7, spil 17); intet forhåndsvalgt; "Ingen reel fejl" kan altid vælges.
4. **Læring:** grupperne tæller som i fund 5; de 3 vigtigste vælges efter reglen; ingen notater giver en tom tilstand.
5. **Udskrift og mail:** notatet står i rammen og i teksten; uden notat er rammen tom som i v2a; rammen deles aldrig over to sider (A4); eksisterende udskrifts- og mailtests består.
6. **Udvikling:** kurve og glidende gennemsnit regnet af faste testdata (3–6 syntetiske aftener, par og hold hver for sig); under 3 aftener vises teksten; før og efter vises først ved mindst 3 på hver side.
7. **Bredde og tilgængelighed:** ingen vandret scroll ved 320, 390 og 1280 px; trykflader på 44 px; tastatur og skærmlæser; svar vises ikke kun med farve; `tjek_bredde.mjs` og `tjek_udskrift.mjs` er grønne.
8. **Sprog:** `sprog.test.tsx` består (husets ord, bydeform); nye knapper på `UNDTAGELSER` hvor det trænges.
9. **Uændret:** `api/`, point, faktorer, mærker, meldesamtale; alle eksisterende tests består.

## Inddeling i bidder

For at holde gennemgangen overskuelig foreslås to PR'er (højst to grene ad gangen):
- **v2b-1:** del 1 og 2 (notat, gem aftenen, aftenens læring, udskrift og mail, tekster).
- **v2b-2:** del 3 (Udvikling), efter mock-up 7.

## Spørgsmål til Frank

1. Skal specen følge mock-up'en (fund 1), så "problem" og "bedre beslutning" bliver aftalefelterne og "Næste gang"?
2. Er gruppeinddelingen i fund 5 rigtig (især at Systemfejl er Manglende systemaftale og Misforståelse, og at Matchpoint-taktik og Koncentration er "Andet")?
3. **Pr. makker** (planens åbne spørgsmål 2): forslag er et valgfrit tekstfelt "Makker" pr. aften (fx "Makker 1"; ingen navne er indbygget, fordi appen er åben for alle, og filterknapperne laves af de navne, den enkelte selv har skrevet), kun gemt lokalt, ikke i udskrift eller mail, og et filter i Udvikling. Skal det med, eller er én samlet kurve nok?
4. Skal "Udvikling" vente (v2b-2), eller skal alt bygges i én PR?
5. Er teksterne til startskærmen og privatlivsteksten (udkast ovenfor) i orden som udgangspunkt for din ordlyd?
6. 2a-rettelsen: skal "Alle med mærker" være **præcis** de spil, "Vis alle" viser (spil 7 falder så ud af udskriftens valg), eller er det fint, at valget også tager spil med kun ekstra mærker?

(Spørgsmålet om claim i planen hører til v2c.)

## Afklaret

**Status (11. december 2026):** v2b-1 bygget af Claude (Sonnet) på grenen `spilnotater`; tag før: `v-foer-spilnotater` (lokalt tag på `main`, `f652777`). Franks valg på kortet 11. dec.: "Byg v2b-1 med mine anbefalinger", så specens anbefalinger er fulgt i alle seks spørgsmål. `npm test` er grøn (168 tests, heraf 16 nye i `src/test/notat.test.tsx`), og `tools/tjek_bredde.mjs` (nu også med Aftenens læring, Mine aftener og notatets fem punkter ved 320, 390 og 1280 px) og `tools/tjek_udskrift.mjs` er grønne i Chrome. Skærmbilleder af de nye skærme er ikke set med øjnene; kun målt.

**Valg undervejs (kan ændres i et ord):**
- **Faktorerne gemmes som procentpoint af aftenens top** (faktor ÷ `resultat.top` × 100, ét tal pr. aften) og pr. spil af spillets top; ved holdturnering rå imp. Det er mere præcist end "pr. spil" i fund 2, fordi parpointene i `resultat.top` er summen for hele aftenen.
- **Notater skrevet før "Gem aftenen"** ligger i sessionStorage (kladde) og flyttes til lageret ved Gem aftenen; efter første gem skrives de direkte i lageret. Appen gemmer altså kun det, brugeren har trykket på. Autogem sker ved hvert tastetryk (ingen forsinkelse), fordi lageret er lokalt og småt.
- **"Alle aftaler"** er et afsnit på siden Mine aftener (`#/aftener`), ikke en egen side; knappen på Aftenens læring fører derhen. "Send til makker" fører til `#/mail`, hvor notaterne nu står under hvert spil, og hvor "NÆSTE GANG GØR VI …" står til sidst.
- **Aftenens læring:** "De 3 vigtigste" er de tre første i rækkefølgen stjerne, forkert beslutning med dårligt resultat, resten; "Øvrige" viser resten.
- **Mark "ikke færdigt"** i en spilliste (specens afsnit 1, sidste punkt) er ikke bygget; Læring tæller kun notater med indhold.
- **Spørgsmål 3 (pr. makker)** hører til v2b-2 sammen med Udvikling og er ikke bygget. **Spørgsmål 6 (2a-rettelsen "Alle med mærker")** er ikke taget med, fordi svaret ikke er givet; mail og udskrift er uændrede for aftener uden notater (referencen `mail-3287.txt` består).
- **Tekster:** startskærmens lagringstekst er ændret til en første ordlyd, der siger, at appen kun gemmer det, brugeren trykker på. **Privatlivsteksten ligger ikke i dette repo** (den er på Forside) og er ikke rettet; Franks ordlyd mangler.
- `navigator.storage.persist()` kaldes ved Gem aftenen, hvor det findes; svaret bruges ikke.
- Tokenforbrug er ikke målt i denne session (kørt som cloud-tråd).

### v2b-2 Udvikling (12. december 2026)

Bygget af Claude (Sonnet) på grenen `udvikling` efter mock-up 7. Frank svarede ja til træningsmærker fra trænerlisten plus "Andet", og at kurverne vises som procentpoint af aftenens procent, og bad om "Makker 1" i stedet for et navn: ingen navne er indbygget, og makkernavnet skrives af brugeren ved Gem aftenen (valgfrit, højst 40 tegn, kun i browseren, aldrig i udskrift eller mail).
- **Skærm `#/udvikling`:** valg af par eller hold (aldrig blandet), filterknapper med de skrevne makkernavne (store og små bogstaver er ens; den ældste stavemåde vises), en kurve pr. faktor (tynd linje pr. aften, tyk linje glidende gennemsnit over 3 aftener, kun med mindst 3 aftener), tabel til skærmlæser, årsagssøjler pr. aften (tal i hvert felt, ikke kun farve), træningsmærker (dato og navn; fjern) og før og efter med forskel for meldinger, spilføring og modspil, kun med mindst 3 aftener på hver side ("før" er aftener før mærkets dato, "efter" fra og med datoen).
- **Held og uheld** får ingen "bedre" eller "dårligere", fordi jeres beslutninger ikke afgør det.
- **Lager:** `postmortem-aftener` har nu også `traening` (liste af dato og navn) og `makker` pr. aften; eksport og import tager begge, og en makker, der ikke er tekst, afviser importen. Version er stadig 1, fordi felterne er valgfrie.
- **Links:** Udvikling står ved Gem aftenen og på Mine aftener.
- **Tests:** `src/test/udvikling.test.tsx` (12 nye; i alt 180 grønne). `tools/tjek_bredde.mjs` tjekker nu Udvikling uden aftener, med seks syntetiske aftener og med træningsmærket åbent ved 320, 390 og 1280 px; før/efter-tabellen blev rettet efter første kørsel (rullede vandret ved 320 px).
- **Ikke gjort:** skærmbilleder af den bygget skærm er ikke set med øjnene; `tjek_udskrift.mjs` er uændret (Udvikling kan ikke udskrives). Privatlivsteksten på Forside venter stadig på Franks ordlyd.
