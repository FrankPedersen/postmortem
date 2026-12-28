# SPEC – Post Mortem, vindue 8: mærket Krydstrumfning

28. december 2026. Første af de seks spilteknikker fra Franks noter.
Status: Franks valg 28. december: mærkerne følger hans regler og kræver ikke, at teknikken var nødvendig.

## Kritisk gennemgang
Linjen er ét dobbeltdummy-spil blandt flere lige gode og udspiller helst en anden farve end trumf. Mønstret ramte 221
af 2.000 tilfældige spil i 4M; kun 21 af dem mistede et stik, hvis trumfen blev spillet ved første lejlighed. Mærket
kommer derfor også på spil, hvor trumftræk var lige så godt. Appen siger det i noten.

## Definition
Farvekontrakt. En modspiller har trumf ved begyndelsen af stik 6, og hver af spilførersidens hænder vinder mindst to
stik med trumf i en sidefarve. Notens bonustjek (sidevindere først) er ikke et krav, men står i forklaringen.

## Accepttest
1. To spil giver mærket; et med trumftræk og et sansspil giver det ikke (`api/tests/test_krydstrumfning.py`).
2. Alle øvrige tests er grønne; faktorer og point er uændrede.
3. tjek_design og tjek_bredde ved 320, 390 og 1280 px.

Funktionen udrulles af Frank med zip; appen tåler svar uden feltet.

## Kilder (læst)
Wikipedia, Ruff (cards): sidevindere indkasseres før en krydstrumfning.
