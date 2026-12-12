# Udrulning: tidsgrænsen pr. side fra bridge.dk hæves fra 15 til 35 sekunder

Til Claude Code på Franks pc. Kun `api/postmortem/hent.py` er ændret (tallet `TIDSGRAENSE`). Ingen nye ressourcer eller indstillinger. Udrul kun efter Franks godkendelse af PR'en, og skriv aldrig hemmeligheder, IP-adresser eller navne.

1. `git checkout main && git pull` (efter at PR'en er flettet). Kør `cd api && .venv/Scripts/python -m pytest -q` (Python 3.12); alt skal være grønt bortset fra de tests, der springer sig selv over.
2. Zip uden for repoet og udrul, nøjagtigt som i `api/DEPLOY-kortforloeb.md` (afsnittene "Udrulningen" og kontrol af `/`-stier; `--build-remote true`).
3. Tjek med `az functionapp function list` at `analyse`, `kortforloeb` og `slet_ip_vinduer` står der.
4. Kør en analyse af en rigtig aften i appen på www.kontraktbridge.dk/postmortem/. Den skal give 200, også når bridge.dk er langsom. Tjek loggen (`traces`) for `postmortem: 200 …`; der må kun stå status, sidetype, antal spil og tid.
5. Opdater `SYSTEM.md` med udrulningen og datoen.
