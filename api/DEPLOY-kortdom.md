# Udrulning: dom på hvert kort (`/api/kortdom`)

Samme zip-udrulning som i `DEPLOY-kortforloeb.md` (hele `api/`, nu også `postmortem/kortdom.py`). Ingen nye ressourcer eller indstillinger. Kun efter Franks ja. Bagefter:

1. Prøvekald med opdigtede kort (svarer 200 med to `kort`, begge med `giv: 200`):

   ```bash
   curl -s -X POST https://kontraktbridge-postmortem.azurewebsites.net/api/kortdom \
     -H 'Content-Type: application/json' \
     -d '{"haender":{"N":"KJ74.J8.AKJ5.AQ6","E":"A.AQT94.82.KT932","S":"Q532.763.T93.875","W":"T986.K52.Q764.J4"},"trumf":"H","spilfoerer":"S","forloeb":["HK","H8","HT","H3"],"side":"NS"}'
   ```

2. Samme kald igen svarer straks (cachen). Med `"side": "N"` svarer den 400.
3. Loggen har status, antal kort og tid, men ikke hænderne.

Noter tiden for kald 1 (i cloud 2–9 s for et helt spil for én side).
