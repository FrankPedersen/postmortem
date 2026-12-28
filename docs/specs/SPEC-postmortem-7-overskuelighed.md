# Vindue 7: overskueligere oversigt, "Sådan spilles den" og bedre mail

Franks fem ønsker, samlet og godkendt 28. december 2026. Alt ligger i appen; funktionen i Azure ændres ikke.

## Afgrænsning

1. **Filtrene over Spillene.** Tre ens felter i én række med tallet øverst: Alle spil, Værd at se på, Tabte point. Teknikfiltrene (Skvis, Indspil, Eliminering, Dyk, Hold-up) står på en række for sig med det lille navn "Teknik" og kun, når antallet er over 0. Kortet "Teknikker i turneringens spil" vises ikke, når alle tal er 0. Hintet "Hele rækken er et link." er fjernet.
2. **Held og uheld i tre dele.** Under bjælken Held og uheld står tre talfelter, som lægger op til tallet: *Modpartens spil* (`modpartensFejl`; med tastet forløb også det, modpartens kort og claimet flyttede), *Modpartens udspil* (`udspilseffekt.point`, når modparten spillede ud) og *De andre borde* (resten, også justerede scorer). Under felterne står én forklarende linje. Linjen "Heraf modpartens fejl" er fjernet. På spillets række står det neutrale mærke "Modparten +4", når modpartens spil og udspil tilsammen gav mindst 2 point eller imp; det erstatter mærket "Modpartens fejl +1 stik". Ordet "feltet" bruges ikke om delen.
3. **Tjeklisterne i notatet.** Kun den, der passer til spillet, vises: spilleplan, når parret spillede kontrakten, og modspil, når parret var i modspil. Hvert punkt har et navn og et eller to spørgsmål.
4. **Analysevinduet.** Bordet står først, derefter "Ved jeres bord", det nye kort og så Meldesamtalen, som er skåret ned til én række mærker (Fit, Udgang, Slem) og én lukket fold med facit, spørgsmål, overstikket og hvem der ejede spillet. Det nye kort hedder **Sådan spilles den**, når parret spillede kontrakten, og **Sådan forsvares den**, når parret var i modspil. Det skriver den bedste linje (`linje`) som få linjer med et teknikmærke, regner stikkene sammen og siger, hvad udspillet kostede. De tidligere rådskort ligger i folden "Stik for stik".
5. **Mailen.** Spil med notat er altid med, også uden for valget, under egen overskrift. "Åbn mail" lægger selv teksten i udklipsholderen og åbner mailen. De stjernemarkerede står øverst under "Næste gang gør vi …" med ★.

## Regler for "Sådan spilles den"

- Alt udledes af den bedste linje med åbne kort (`src/spilplan.ts`); kortet siger det selv. Intet skrives, som ikke kan aflæses af linjen, mærkerne (`teknik`) eller rådene (`raad`).
- Hvert stik på linjen klassificeres for den side, der læser: trumfning (vundet med trumf i en anden farve), knibning (et højere kort sad foran det, der vandt), etablering (et kort blev vinder, fordi siden afgav et stik i farven, eller fordi modparten løb tør), toppe (en honnør faldt under et højt kort og gjorde et andet kort højt), ellers sikre stik.
- Dyk, hold-up, skvis, indspil og eliminering kommer kun fra funktionens mærker, som er bevist med DDS (eliminering er kun mulig).
- Stikregnskabet lægger altid op til linjens stik.
- Teksten er i beskrivende form. Mærket hedder Etablering og Toppe (Frank 28. december 2026).

## Accepttest

`src/test/overskuelighed.test.tsx` og `src/test/spilplan.test.tsx`:

1. Filtrene: tre felter med antal; teknikfiltre kun over 0; et tryk viser de rigtige spil; intet teknikkort, når alle tal er 0.
2. De tre dele lægger op til Held og uheld i alle tre testsvar, også med tastet forløb og med en justeret score; mærket "Modparten" kommer præcis på spil med mindst 2.
3. Kun den relevante tjekliste vises.
4. For alle spil i testsvarene: stikregnskabet passer med DDS' stik, hvert kort i teksten findes i spillet, og højst seks linjer vises. De to eksempler, Frank godkendte, giver de ventede teknikker.
5. Mail: spil med notat er med ved "De 8"; ét tryk kopierer; ★ står øverst.
6. Ingen vandret rulning ved 320, 390, 768 og 1280 px, 44 px trykflader, kun ♥ og ♦ er røde (`tools/tjek_bredde.mjs`).

## Afklaret

Franks svar 28. december 2026: skitserne til filtrene, de tre talfelter, tjeklisterne, "Sådan spilles den" og "Sådan forsvares den" og mailen er godkendt. "Feltet" var svært at forstå, så delen hedder "De andre borde" med en forklaring og uden mærke på rækkerne. Ordene er etablering (undtagelsesvis rejse) og toppe. Mærket for trumf hedder Trumftræk, som er ordbogens opslagsord. Udskriften er ikke ændret.

Afvigelse fra den godkendte skitse: på eksemplet 4♠ af Nord stod der 9 stik og en ned. DDS giver 9 stik før udspillet og 10 efter ♣K, så kontrakten går hjem, og kortet viser 10.
