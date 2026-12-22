# Udrulning: direkte analyse fra DBf-listen (`POST /api/dbfregnskab`)

Som `DEPLOY-dbfliste.md`: funktionen udrulles med zip. Før udrulningen svarer `/api/dbfregnskab` 404, og knappen "Analysér" er skjult i appen.

Efter udrulningen:

1. Prøv `{"dbfnr": "9999999", "turnid": "1"}` (404) og `{"dbfnr": "abc"}` (400).
2. Tænd knappen: sæt `DBF_ANALYSE_KLAR = true` i `src/api.ts` (lille PR).
3. Slå dit eget nummer op, tryk "Analysér" ved en parturnering og vælg underklub første gang.
4. Application Insights: samme kontrol som i `DEPLOY-dbfliste.md` punkt 3 (nummeret må ikke stå i `dependencies`).
