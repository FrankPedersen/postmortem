# Fremdrift under analysen

Ønske (Frank, 22. dec 2026): mens aftenen analyseres, skal det ses, at der arbejdes, og hvor langt der er igen.

## Afgrænsning

- Appen sender et tilfældigt job-nummer (32 hex-tegn) med analysekaldet og spørger `POST /api/fremdrift` `{"job": …}` hvert sekund.
- Funktionen skriver `{trin: "hent" | "dd" | "spil", spil, af}` i cachen under job-nummeret og sletter det, når analysen er færdig. Ingen navne, hænder eller adresser.
- Appen viser en bjælke, en tekst ("Regner spil 12 af 30 …") og de forløbne sekunder, ved start, valg af hold og DBf-opslaget.
- Uden tal (funktionen ikke udrullet, eller intet svar endnu) viser bjælken bevægelse uden procent. Der gættes ikke på en procent.

## Kritisk gennemgang

- Funktionen svarer i ét kald, så ægte fremdrift kræver en ændring i `api/` og en udrulning. En ren app-løsning kunne kun vise en opdigtet procent.
- Den langsomme del er løkken over spillene (teknik og råd), så "spil i af n" følger arbejdet. Hentningen fra bridge.dk har ingen delmål.
- Spørgsmålene tæller ikke i grænsen pr. IP: de læser kun én lille blob, og job-nummeret kan ikke gættes.
- En gammel funktion ignorerer feltet `job` og svarer 404 på `fremdrift`; appen holder så op med at spørge.

## Accepttest

1. `api/tests/test_fremdrift.py`: trinnene kommer i rækkefølgen hent, dd, spil 1 … n; svaret er uændret; ugyldigt job afvises; tallene slettes efter analysen.
2. `src/test/fremdrift.test.tsx`: tekst og procent følger svarene; uden tal ingen procent; 404 stopper spørgsmålene.

## Afklaret

- Udrulning af funktionen kræver Franks godkendelse (`api/DEPLOY-fremdrift.md`).
