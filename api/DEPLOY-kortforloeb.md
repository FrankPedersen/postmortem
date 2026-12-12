# Udrulning af `kortforloeb` (v2c-1)

Til Claude Code på Franks pc. Den nye funktion `POST /api/kortforloeb` ligger i samme Function App som `analyse`. Der oprettes **ingen nye Azure-ressourcer** og ingen nye indstillinger: den bruger den samme Function App, den samme lagerkonto og tabellen `ipgraense` og den samme cache som `analyse`. Udrulningen er den samme zip-udrulning som før, blot med to filer mere (`postmortem/kortforloeb.py` og den ændrede `function_app.py`).

**Regler fra `CLAUDE.md`:** Udrul kun efter Franks godkendelse af PR'en (v2c-1). Skriv aldrig hemmeligheder ud (`IP_HASH_KEY`, forbindelsesstrenge); de står kun i Function App'ens indstillinger. Ingen rigtige navne i git eller i logfiler. Kør ikke noget mod produktionen ud over trinnene nedenfor.

## Før udrulningen

1. Stå på grenen `kort-for-kort` (eller på `main`, når PR'en er flettet) og hent det nyeste: `git pull`.
2. Kør testene i `api/` med Python 3.12 (ikke 3.14, endplay har ingen hjul dertil):

   ```bash
   cd api
   python -m venv .venv && .venv/Scripts/python -m pip install -r requirements.txt -r requirements-dev.txt
   .venv/Scripts/python -m pytest -q
   ```

   Alt skal være grønt (to tests kan springes over, fordi de kræver rigtige sider fra bridge.dk eller Azurite). Er noget rødt, stop og sig det til Frank.
3. Log ind og tjek abonnementet: `az login`, derefter `az account show` (det er Franks abonnement; ret det ikke).

## Udrulningen (zip, ikke push)

Zip-filen skrives uden for repoet. I Git Bash fra `api/`; `postmortem/*.py` tager `kortforloeb.py` med:

```bash
cd api
python -c "import zipfile,pathlib; z=zipfile.ZipFile('../../postmortem.zip','w',zipfile.ZIP_DEFLATED); [z.write(p,p) for p in ['function_app.py','host.json','requirements.txt',*[f.as_posix() for f in pathlib.Path('postmortem').glob('*.py')]]]; z.close()"
python -c "import zipfile; print('\n'.join(zipfile.ZipFile('../../postmortem.zip').namelist()))"
```

Kontrollér listen: den skal indeholde `function_app.py`, `host.json`, `requirements.txt`, `postmortem/kortforloeb.py` og de øvrige `postmortem/*.py`, alle med `/` i stierne (ikke `\`; Windows PowerShells `Compress-Archive` giver `\`, og så finder Azure ingen funktioner).

```bash
MSYS_NO_PATHCONV=1 az functionapp deployment source config-zip -g Kontraktbridge -n kontraktbridge-postmortem --src ../../postmortem.zip --build-remote true
```

Fjernbygningen installerer `requirements.txt` (endplay m.fl.) på Azure; det tager et par minutter. Fejler den, vis fejlteksten til Frank; prøv ikke at ændre Function App'ens indstillinger.

## Efter udrulningen

1. Tjek, at funktionerne er der (der skal stå tre: `analyse`, `kortforloeb` og `slet_ip_vinduer`):

   ```bash
   MSYS_NO_PATHCONV=1 az functionapp function list -g Kontraktbridge -n kontraktbridge-postmortem --query "[].name" -o tsv
   ```

2. Tjek, at den gamle funktion svarer som før: åbn appen på www.kontraktbridge.dk/postmortem/ og kør en analyse af en aften (fx den, Frank plejer at bruge).
3. Tjek den nye funktion med et prøvekald, der kun bruger opdigtede kort (ingen navne, ingen rigtige data):

   ```bash
   curl -s -X POST https://kontraktbridge-postmortem.azurewebsites.net/api/kortforloeb \
     -H 'Content-Type: application/json' \
     -d '{"haender":{"N":"AJ32.K43.432.432","E":"8765.98765.8765.","S":"4.2.AKQ.AKQJT987","W":"KQT9.AQJT.JT9.65"},"trumf":"NT","spilfoerer":"S","forloeb":["DJ","D2","D5","DA"],"stik":13}'
   ```

   Adressen er den samme som `analyse` i `src/api.ts`, med `kortforloeb` i stedet for `analyse`. Prøvekaldet er et claim efter første stik i 7NT (13 stik) og skal give `claim.efterStik` 1. Svaret skal være status 200 med felterne `dd`, `ddFoer`, `v0`, `kort`, `claim` og `sum` (beskrevet i `api/SVAR.md`). Et ulovligt forløb skal give 400 med en dansk tekst, og et kald over 4 kB skal give 413.
4. Tjek loggen i Application Insights (`traces`): der skal stå linjer som `postmortem: 200 kortforloeb, 52 kort, 3.1 s`. Der må ikke stå IP-adresser, hænder eller navne. Hvis der er andet end status, antal kort og tid, så sig det til Frank.
5. Sig til Frank, at funktionen er udrullet. Først derefter fletter han v2c-2 (appen).

## Tilbage

Hvis noget går galt, rulles den forrige version ud igen på samme måde fra `main` (`git checkout main`, fortsæt fra "Udrulningen"). Appen v2c-2 bruger kun den nye funktion fra "Kort for kort"-skærmen og viser en venlig besked, hvis funktionen ikke findes, så en tilbagerulning ødelægger ikke resten.
