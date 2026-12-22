# Udrulning: direkte analyse fra DBf-listen (`POST /api/dbfregnskab`)

Som `DEPLOY-dbfliste.md`: funktionen udrulles med zip. Før udrulningen svarer `/api/dbfregnskab` 404, og knappen "Analysér" er skjult i appen.

Efter udrulningen:

1. Prøv `{"dbfnr": "9999999", "turnid": "1"}` (404 med teksten "Linket til aftenens regnskab kunne ikke findes ...", ikke "Nummeret findes ikke", som hører til `/api/dbfliste`) og `{"dbfnr": "abc"}` (400).
2. Knappen er tændt (`DBF_ANALYSE_KLAR = true` i `src/api.ts`).
3. Slå dit eget nummer op, tryk "Analysér" ved en parturnering og vælg underklub første gang.
4. Application Insights: samme kontrol som i `DEPLOY-dbfliste.md` punkt 3 (nummeret må ikke stå i `dependencies`).
