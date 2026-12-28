# SPEC – Post Mortem, vindue 9: omvendt trumfning, taber på taber, undgåelsesspil, trumfkup og Morton's Fork

28. december 2026. Bygger på Franks noter og vindue 8. Franks valg: mærkerne følger hans regler og kræver ikke, at
teknikken var nødvendig. Definitionerne står i api/SVAR.md.

## Kritisk gennemgang og afvigelser fra noterne
- Trumfkup: notens "K-x over E-D" kan knibes normalt; reglen kræver i stedet mønstret i slutspillet (modspilleren må
  trumfe først og overtrumfes) efter en forkortelse.
- Undgåelsesspil: "farlig hånd" er defineret ud fra udspilsfarven og mindst to højere kort; med ét kort ramte reglen
  9 % af sansspillene.
- Morton's Fork: notens eksempel passer ikke med, at modstanderen har esset. Reglen er: lille op mod K eller D single
  eller anden, esset imellem, samme DD-tal ved begge valg, og taberen forsvinder, eller der kastes på farven.
- Alle mønstre læses på dobbeltdummy-linjen; ved bordet kan spillet have set anderledes ud.

## Hyppighed (1.000 tilfældige spil, 4M med 8+ trumf og 22-29 hp)
Omvendt trumfning 2,5 %, taber på taber 2,6 %, trumfkup 0,5 %, Morton's Fork 0,6 %, undgåelsesspil 0,8 % (sans 3,8 %).

## Accepttest
1. Et spil pr. mærke; farvemønstrene findes ikke i sans (`api/tests/test_moenstre.py`).
2. Alle øvrige tests er grønne; faktorer og point er uændrede.
3. tjek_design og tjek_bredde ved 320, 390 og 1280 px.

## Kilder (læst)
Wikipedia: Trump coup, Morton's fork coup, Loser on loser, Avoidance play. BridgeHands: Avoidance. Central Coast Clubs:
Dummy Reversals.
