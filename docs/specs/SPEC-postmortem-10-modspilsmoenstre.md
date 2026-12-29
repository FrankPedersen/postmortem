# SPEC – Post Mortem, vindue 10: seks mærker for modspillet

29. december 2026. Hører til "Kortføring i modspil" (Fordelingstrænerens `docs/specs/SPEC-kortfoering-i-modspil.md`,
afsnit 6) og bygger på vindue 8 og 9. Mærkerne læses af den bedste linje; definitionerne står i `api/SVAR.md`.

## Mærkerne
| Mærke | Regel | Farve | Sans |
| --- | --- | --- | --- |
| Trumfforfremmelse | Sidefarve fra en modspiller, makker trumfer med 9+, E, K eller D overtrumfer, og modspillet får senere et trumfstik | 0,7 % | – |
| Trumfpres | Modspillet får den lange trumfhånd til at trumfe samme farve mindst to gange, og en modspiller har derefter flere trumf | 1,8 % | – |
| Merrimac-kup * | K uden D eller D uden K og B spilles til bordets es; bordet har en anden sidefarve på mindst fire kort | 0,1 % | 0,3 % |
| Deschapelles-kup * | Samme udspil mod et es hos spilfører eller på bordet; makker vinder senere et stik i farven, også når esset holdes tilbage | 0,0 % | 0,3 % |
| Krokodillekup * | Makkers single honnør overtages | 0,5 % | 1,1 % |
| Afblokering * | E, K eller D lægges på et stik, makker beholder med et mindre kort | 0,0 % | 1,0 % |

\* Kun når kortet er det eneste, der holder dobbeltdummys tal (Franks valg 28. december 2026). Målt på 4.000 tilfældige
spil (2.000 farvekontrakter med 22-29 hp og 8+ trumf, 2.000 sanskontrakter med 24-30 hp).

## Kritisk gennemgang: strammere end den første måling
- Merrimac og Deschapelles kræver mindst to kort i farven, og en dame fra K-D er ikke et offer.
- Merrimac kræver, at bordets es faktisk tager stikket; ellers prøves reglen for Deschapelles.
- Afblokering kræver, at makker beholder stikket med et mindre kort. Den første måling (7,2 % i sans) talte også tredje
  hånds høje kort på makkers lille udspil, som ikke er en afblokering.
- Et stik kan kun være krokodillekup eller afblokering, ikke begge.

## Appen
- "Sådan forsvares den" har mærket som en linje; "Sådan spilles den" har kun spilførersidens mønstre.
- Råd til modspillet har mærket med "Sådan spotter du den" og et link til ordbogen.
- Oversigten har mærket på spillet, et filter og en række i "Teknikker i turneringens spil". Rækken står der kun, når
  mærket er fundet, så listen ikke fyldes med nuller. Under 480 px fylder den hele bredden, og under 380 px står alle
  rækker i én spalte, fordi "Krydstrumfning" og "Undgåelsesspil" ikke kunne være i to.
- Et svar fra en ældre funktion uden felterne vises som før. Rækkefølgen er derfor: appen flettes, så udrulles funktionen
  (`api/DEPLOY-modspilsmoenstre.md`). Gemte svar i cachen uden felterne regnes igen.

## Accepttest
1. Et spil pr. mærke med stik og tal (`api/tests/test_modspilsmoenstre.py`).
2. Modeksempler: et andet kort er lige så godt (Merrimac, Deschapelles), kun ét lovligt kort (krokodillekup), intet senere
   trumfstik (trumfforfremmelse) og ingen modspiller med flere trumf (trumfpres). Trumfmærkerne findes ikke i sans.
3. Mærkerne tager under 10 % af linjens regnetid (målt 0,1 ms pr. spil).
4. Mærket står i "Sådan forsvares den", ikke i "Sådan spilles den" (`src/test/modspilsmoenstre.test.tsx`).
5. Tekst, ordbogslink, række og filter for hvert mærke.
6. Et svar uden felterne vises uden fejl.
7. Faktorer og point er uændrede; tjek_design, tjek_maal og bredderne 320, 390, 768 og 1280 px er i orden.
