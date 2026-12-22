# Udrulning: DBf-opslaget (`POST /api/dbfliste`)

Som `DEPLOY-kortforloeb.md`: funktionen udrulles med zip, og fletningen af koden udgiver kun appen. Før udrulningen svarer `/api/dbfliste` 404, og appen viser "Opslaget er ikke klar endnu. Linket til aftenen kan stadig sættes ind ovenfor."

Ingen nye app-indstillinger. Grænsen bruger `IP_HASH_KEY` og lageret, som findes.

Efter udrulningen:

1. Prøv et kald med et opdigtet nummer: `{"dbfnr": "9999999"}` giver 404 "Nummeret findes ikke hos bridge.dk."; `{"dbfnr": "abc"}` giver 400.
2. Slå dit eget nummer op i appen og tjek, at listen kommer.
3. I Application Insights, Logs: `dependencies | where target has "medlemmer.bridge.dk" | take 20` og `requests | where url has "dbfliste" | take 20`. Står nummeret i `data` eller `url`, skal indsamlingen slås fra eller adressen maskeres, før privatlivsteksten må love noget om logning.
