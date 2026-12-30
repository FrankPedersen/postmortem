# Post Mortem

Bridge-app til makkerparrets gennemgang af egne spil fra resultater.bridge.dk. Repo: `FrankPedersen/postmortem`. Appen kommer på www.kontraktbridge.dk/postmortem/ (GitHub Pages, vindue 1c); beregningen ligger i en Azure Function i `api/` (vindue 1a).

**Planen står i [docs/specs/PLAN-postmortem.md](docs/specs/PLAN-postmortem.md), og hvert vindue har sin spec i `docs/specs/`. Læs den relevante spec før en ændring**, og følg den frem for egne antagelser.

Det, der gælder alle repoer – arbejdsgangen, husets ord, hemmeligheder og systemdokumentationen `../SYSTEM.md` – står i `../CLAUDE.md`.

## Arbejdsgang

- En ændring beskrives først i en spec med afgrænsning, accepttest og Afklaret. En spec i arbejde ligger i `docs/specs/`; når den er udgivet, får den en linje i `docs/specs/README.md`.
- Ændringen bygges på en gren, aldrig direkte på `main`. `main`, som den står før ændringen, tagges `v-foer-<gren>`.
- Accepttestene skrives, før ændringen bygges, og ændringen er færdig, når de og repoets øvrige tests er grønne.
- **Claude fletter selv, når alle tjek er grønne, og kontrollerer derefter det live site** (Franks valg 15. og 19. december 2026). Der pushes aldrig direkte til `main`. Nye eller ændrede Azure-ressourcer og deploy uden om `main` kræver stadig Franks godkendelse.

## Funktionen (`api/`)

- Python 3.12, Azure Functions v2-programmeringsmodellen, `endplay` 0.5.12 (DDS). Python 3.14 kan ikke bruges, fordi endplay ikke har hjul til den.
- Tests: `pytest` i `api/tests/` på gemte sider fra resultater.bridge.dk i `api/tests/data/`. Ingen test henter fra nettet. `.github/workflows/api.yml` kører dem på Linux ved hvert push.
- **Rigtige navne må aldrig i git.** En ny rigtig testside fra bridge.dk hentes til en midlertidig mappe uden for repoet, anonymiseres med `api/tests/anonymiser.py` (spillere bliver "Spiller n", hold "Hold n"), og kun den anonymiserede side lægges i `api/tests/data/`; den rigtige side slettes bagefter, så ingen personnavne ligger lokalt. Før sletningen sættes miljøvariablen `POSTMORTEM_RIGTIGE_SIDER` til den midlertidige mappe, og `tests/test_ingen_navne.py` køres: den læser navnene fra de rigtige sider og tjekker, at ingen fil i `api/tests/data/` eller `src/test/data/` indeholder dem, og at `api/tests/data/` er de anonymiserede sider. Derefter slettes mappen. I Git Bash fra `api/`, med `$TEMP/bridgedk` som eksempel på den midlertidige mappe:

  ```bash
  .venv/Scripts/python tests/anonymiser.py "$TEMP/bridgedk" tests/data
  POSTMORTEM_RIGTIGE_SIDER="$TEMP/bridgedk" .venv/Scripts/python -m pytest tests/test_ingen_navne.py
  rm -rf "$TEMP/bridgedk"
  ```

  Uden variablen springer testen over, også i GitHub Actions; peger den på en mappe, der ikke findes, fejler testen. Siderne kommer i sæt (`SAET` i `anonymiser.py`: v1 med 450 og 452, 1d med aftenen 16. november, 3287), der anonymiseres hver for sig, så et nyt sæt ikke ændrer de gemte sider; testen tjekker de sæt, der ligger i mappen.
- Parpoint som bridge.dk (SPEC-postmortem-1d-point.md): alle spil skaleres med Neubergs formel til toppen for det mest spillede spil i sektionen (`regn.neuberg`, `regn.parpoint`), procenten har én decimal afrundet som bridge.dk (`regn.rund1`), og det personlige regnskabs point er facit (`tests/test_point_1d.py`).
- DDS' stiktal gælder den side, der er i tur: efter udspillet er det spilførersidens og skal ikke vendes (`docs/specs/NOTAT-afproevning.md`).
- Svaret er beskrevet i `api/SVAR.md`. Ingen spillernavne i svaret, i loggen eller i cachen; kun holdlisten til valg af hold har holdnavne.
- Hemmeligheder (forbindelsesstrenge og `IP_HASH_KEY`, nøglen til grænsens HMAC af IP'en) står kun i Function App'ens indstillinger; `local.settings.json` er i `.gitignore`. Nøglen skrives aldrig ud.
- Teknik og råd (SPEC-postmortem-1b-maerker.md): `postmortem/linje.py` (den bedste linje med DDS; reglerne for valg af kort står kun dér), `postmortem/slutloeser.py` (dobbeltdummy i ren Python for de sidste seks stik, med tilvalgene `pas_ved_afkast` og `giv_udspil`) og `postmortem/teknik.py` (mærkerne `skvis` og `indspil`, nøglebeslutningerne og udspillet). Uden tilvalg skal løseren give DDS' tal (`tests/test_slutloeser.py`). Testsættet er `tests/data/slutstillinger.pbn` og `helespil.pbn`: en ny stilling bekræftes først af DDS, og stemmer et tal ikke, rettes stillingen, og afvigelsen skrives i Afklaret. Mærkerne gælder den bedste linje efter udspillet, ikke det spillede forløb.
- Grænsen pr. IP står i Table Storage (`postmortem/graense.py`, SPEC-postmortem-ip-graense.md). Hverken IP'en eller dens hash må logges; derfor logger `azure`- og `urllib3`-loggerne kun advarsler. `tests/test_graense.py` starter Azurite med `npx`.

## Appen (roden)

- Vite, React og TypeScript som Fordelingstræneren (SPEC-postmortem-1c-app.md). `npm test` kører `tsc` og vitest: accepttestene i `src/test/` bruger svarene i `src/test/data/`, som er lavet af funktionen på de anonymiserede sider (README viser hvordan); `api/tests/test_ingen_navne.py` tjekker også dem.
- Tunge tests (jsdom-flows og løkker over mange spil) har en tidsgrænse på 30 s, fordi en fuld parallel kørsel lokalt kan tage over standardens 5 s.
- `node tools/tjek_bredde.mjs` tjekker i Chrome eller Edge, at ingen skærm ruller vandret ved 320, 390 og 1280 px, at knapper og links har 44 px trykflade, at bordet står i to spalter fra 1000 px, og at ⓘ ved "Hvor gik pointene?" åbner og lukker med mus, tryk og tastatur på oversigten og i analysevinduet ved begge former (SPEC-postmortem-1d-point.md); `--billeder=mappe` gemmer skærmbilleder, og `--bredder=320,390` måler kun de bredder. Det tjekker også, at "Om mig og kontakt" står på én linje, og at topbjælken er skjult ved udskrift. `--server[=port]` (standard 5174) starter kun en lokal server, hvor `?testsvar=par-452`, `par-3287`, `hold-450` eller `hold-450-vaelg` lægger testsvaret i `sessionStorage` som efter en analyse.
- Topbjælken (../SPEC-navigation-og-layout.md, del 2d): `TopBar` i `src/ui/Ramme.tsx` har samme markup, klasser og opførsel som Forsides `assets/topbjaelke.js`; `src/topbjaelke.json` og `src/topbjaelke.css` er kopier byte for byte af Forsides og ændres kun dér. Skærmene står i `tools/topbjaelke-sider.json` (dem med testsvar har `"live": false`) og tjekkes med `node ../Forside/tools/tjek_topbjaelke.mjs --sider=tools/topbjaelke-sider.json --url=http://127.0.0.1:5174/` mod serveren ovenfor.
- `node tools/tjek_udskrift.mjs` tjekker udskriften af aftenen 16. november i Chrome eller Edge (A4) med de tre valg "De 8", "Alle med mærker (26)" og "Alle spil": side 1 og én side pr. spil, ingen side løber over, rammen med beslutning og ny aftale deles aldrig, menu og knapper er skjult, og kun ♥ og ♦ er røde (SPEC-postmortem-2a-vaerd-at-se-paa.md); `--pdf=fil` gemmer side 1, spil 1 og spil 7 som PDF.
- Teknik og råd (SPEC-postmortem-1b-maerker.md, del B): `src/skaerme/Raad.tsx` viser Råd til spilføringen og Råd til modspillet ud fra felterne `teknik`, `raad` og `linje`, og `src/ui/Slutstilling.tsx` stillingen ved skvis- og indspilsstikket. Oversigten har kortet Teknikker i aftenens spil og filtrene for mærkerne. Funktionen sender ingen sætninger; de skrives i `src/tekster.ts`. Testsvarene i `src/test/data/` skal være funktionens svar (`api/tests/test_teknik_svar.py` tjekker det); ændres svaret, laves de igen som i README.
- **Modspillets mønstre** (SPEC-postmortem-10-modspilsmoenstre.md): seks mærker nederst i `MOENSTRE` i `api/postmortem/teknik.py` og `MODSPILS_MOENSTRE` i `src/udledt.ts`; de står kun i modspillets råd og i "Sådan forsvares den". Merrimac, Deschapelles, krokodillekup og afblokering kræver `_kun_kortet`. `src/test/data/modspil-eksempler.json` er lavet af `api/tests/lav_modspil_testdata.py`.
- **Sådan spilles den / Sådan forsvares den** (SPEC-postmortem-7-overskuelighed.md): `src/spilplan.ts` deler funktionens `linje` op i teknikker og et stikregnskab, der altid giver dobbeltdummys tal, og `src/skaerme/SpilPlan.tsx` viser det i analysevinduet med rådene foldet ind under "Stik for stik". `src/test/data/plan-eksempler.json` er lavet af `api/tests/lav_plan_testdata.py`. Held og uheld deles i tre i `src/udledt.ts` (`heldDele`), uden at svaret ændres.
- Alle tekster står i `src/tekster.ts`. Funktionens adresse står kun i `src/api.ts`. Ingen PWA. Svaret ligger kun i `sessionStorage`. **Gemte aftener** (SPEC-postmortem-2b-spilnotater.md) ligger kun i browserens `localStorage` (`src/lager-aftener.ts`, nøgle `postmortem-aftener`) og kun, når brugeren trykker Gem aftenen: dato, tal, faktorer og brugerens notater, ingen navne og ingen hænder; notater før gem ligger i en kladde i `sessionStorage`. Intet sendes til serveren.
- **DBf-opslag** (SPEC-dbf-opslag.md): `POST /api/dbfliste` (`api/postmortem/dbfliste.py`, én hentning af `medlemmer.bridge.dk/LookupHAC.php?DBFNr=<nr>`, ingen navne i svaret, ingen cache, egen tæller på 20 pr. 10 min) og i appen kortet "Find turnering med DBf-nummer" på startskærmen (`src/skaerme/DbfOpslag.tsx`). Nummeret huskes kun i `localStorage` (`postmortem-dbfnr`, `src/lager-dbf.ts`), hvis brugeren selv sætter flueben. Testsvaret `src/test/data/dbf-liste.json` er funktionens svar på `api/tests/data/spillerside-dbf.html` (anonymiseret og opdigtet; `tests/test_dbfliste.py` tjekker det). Udrulning: `api/DEPLOY-dbfliste.md`.
- **Kort for kort** (SPEC-postmortem-2c-kort-for-kort.md): `POST /api/kortforloeb` (`api/postmortem/kortforloeb.py`, egen tæller i samme tabel, svaret i `api/SVAR.md`, udrulning i `api/DEPLOY-kortforloeb.md`) og i appen `#/kort/<nr>` (`src/skaerme/KortForKort.tsx`; reglerne ved bordet i `src/kort.ts`). Pointene regnes i `src/point.ts` som funktionens (`regn.py`), og `src/kortfaktorer.ts` lægger de nye faktorer oven på svaret (`medKortForKort` i `App.tsx`): Spilføring og Modspil erstattes, Held og uheld tager resten, så summen og aftenens point er uændrede. Forløbet og svaret ligger kun i `sessionStorage` (`kort` i svaret) og gemmes i notatet (`forloeb`) ved Gem aftenen. `src/test/data/kort-452.json` er lavet af `api/tests/lav_kortforloeb_testdata.py`.
- **Udspilsanalysen** (SPEC-postmortem-5-udspilsanalyse.md): `POST /api/udspil` (`api/postmortem/udspil.py`, én pakke på 250 giv pr. kald, udrulning i `api/DEPLOY-udspil.md`) og kortet "Var udspillet godt?" i analysevinduet (`src/skaerme/Udspil.tsx`; forløb og domme i `src/udspil.ts`). Kun egen hånd, plads, trumf og krav sendes, og intet gemmes i appen.
- **Dom på hvert kort** (SPEC-postmortem-6-kortdom.md): `POST /api/kortdom` (`api/postmortem/kortdom.py`, ét kald pr. spil, egen tæller, udrulning i `api/DEPLOY-kortdom.md`) og kortet "Fejl eller uheld?" under Kort for kort (`src/skaerme/KortDom.tsx`; dommene i `src/kortdom.ts`). Dommene ligger i `sessionStorage` og gemmes i notatet ved Gem aftenen (uden hænder). `src/test/data/dom-452.json` er lavet af `api/tests/lav_kortdom_testdata.py`.
- `.github/workflows/pages.yml` udgiver appen ved push til `main`; funktionen udrulles kun med zip (README).

## Sprog

- Dansk tekst følger husets ord og beskrivende form (`../CLAUDE.md`): bordet, slutspil, skvis, knibning, forbindelser, indkassere, toppe farven. Indspil bruges kun om den særlige form for slutspil, hvor en modspiller sættes ind (mærket Indspil muligt); overbegrebet er slutspil.
- Fagordstesten og bydeformtesten er `src/test/sprog.test.tsx` (i `npm test`) med listerne i `src/sprog/fagord.ts` og `src/sprog/bydeform.ts`; de læser al tekst på alle skærme og hele `src/tekster.ts`. En ny knap i bydeform kommer på `UNDTAGELSER`.

- **CSP og referrer** (docs/specs/SPEC-sikkerhed-csp.md): hver side har en Content-Security-Policy som meta-tag med hash for inline scripts. Efter at siderne er bygget (kortsider, ordbog, Scoring), køres `node tools/csp.mjs dist --skriv` (Vite: køres af pages.yml); CI fejler, hvis politikken mangler eller er forældet. Nye eksterne adresser (connect-src) lægges i `CONNECT` i scriptet.

## Brug af skills

* Følg altid kontraktbridge-husregler.
* Foreslå en skill i én linje, når den passer til opgaven, og sig hvorfor. Det gælder også dem, jeg selv skal starte, fx /grill-me.
* Foreslå højst én ad gangen, og ingen ved små rettelser.
* Ved uenighed mellem en skill og husreglerne gælder husreglerne.

## Tjek før fletning

- **Telefontest:** Er noget synligt eller trykbart ændret, testes siden med Playwright som iPhone, før den går live: 320, 375 og 390 px med `hasTouch` og rigtige tryk (`tap`, ikke `click`), og hvert tryk skal ramme det element, fingeren står på. Skyen har kun Chromium, så Safari og en rigtig iPhone er ikke dækket; det skrives i afslutningen.
- **/code-review:** Køres før fletning af større kodeændringer, ikke ved små tekstrettelser.

## Designskabelon

Læs `docs/DESIGN.md`, før en side oprettes eller ændres. Fælles farver og mål står i `tokens.css` (kilden i Forside). Kør `node tools/tjek_design.mjs` efter ændringer i stilark; den fejler ved nye løse afstande og farver.

`node tools/tjek_maal.mjs` køres efter ændringer i layout, knapper eller tekst med kulører. En ny øvelse eller skærm får en tilstand i `tools/maal-sider.json`.
