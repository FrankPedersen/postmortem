# Udrulning: udspilsanalysen (`/api/udspil`)

Samme zip-udrulning som i README (hele `api/`). Ingen nye ressourcer eller indstillinger. Bagefter:

1. `POST https://kontraktbridge-postmortem.azurewebsites.net/api/udspil` med kroppen nedenfor svarer 200 med `giv: 250` og 13 `kort` inden for et minut.

   ```json
   {"haand": "8743.987.97642.7", "udspiller": "S", "trumf": "NT", "krav": {"E": {"hp": [10, 14]}, "W": {"hp": [14, 18], "H": [5, 13]}}, "pakke": 0}
   ```

2. Samme kald igen svarer straks (cachen).
3. Med `"trumf": "UT"` svarer den 400.
4. Loggen har status, pakke og tid, men ikke hånden.

Noter tiden for kald 1: den afgør, hvor lang en fuld analyse (8 kald) tager.
