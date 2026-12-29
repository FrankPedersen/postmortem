# Svaret fra `POST /api/analyse`

Funktionen tager et link fra resultater.bridge.dk og svarer med ét JSON-dokument. Felterne nedenfor er hele svaret: `tests/test_svar.py` læser tabellerne i denne fil og fejler, hvis svaret har et felt, der ikke står her, eller mangler et, der gør.

Fælles koder: pladser er `N`, `E`, `S`, `W` (som i PBN), retninger `NS` og `OV`, farver `C`, `D`, `H`, `S`, `NT`, zoner `None`, `NS`, `EW`, `All`. Kontrakter skrives `4H`, `3NTX`, `5DXX` eller `Pas`, udspil `D7` (farve og rang, `T` for 10). Alle scorer og point er set fra parret eller holdet, der analyseres, medmindre feltet hedder `…NS`.

## Forespørgslen

```json
{ "url": "https://resultater.bridge.dk/template/personligt_regnskab.php?filename=2151/MT452GT720.XML&tournament=452&section=1&pairno=1" }
```

- **Personligt regnskab** (`personligt_regnskab.php`, parturnering): parret er `pairno`. Funktionen henter selv kortfordelingen og spilresultaterne for samme turnering og sektion.
- **Bordresultater** (`multihold_bordresultater.php`, holdturnering): første kald giver holdlisten (`vaelg`). Andet kald med `"hold": "<id>"` fra listen giver analysen. Et valg er et hold ved et bord, fordi holdets to par sidder ved hver sit bord.

## Fejl

Status og `{ "fejl": "…" }`:

| Status | Tekst | Når |
| --- | --- | --- |
| 400 | Det er ikke et link fra resultater.bridge.dk | adressen er ikke `https://resultater.bridge.dk/…`, eller kroppen er ikke JSON med `url` |
| 400 | Brug Bordresultater eller Personligt regnskab | en anden side fra resultater.bridge.dk |
| 400 | Holdet findes ikke på siden | `hold` er ikke et id fra holdlisten |
| 413 | Forespørgslen er for stor | kroppen er over 4 kB |
| 422 | Siden har ingen spil | siden har ingen spil (fx uden `pairno`) |
| 422 | Aftenen har ingen kortfordeling på bridge.dk, så der kan ikke regnes dobbeltdummy. | spillene findes, men alle hænder er tomme (klubben har ikke lagt kortfordelingen ind) |
| 429 | For mange analyser lige nu. Prøv igen om lidt. | over 10 analyser fra samme IP i samme 10-minutters vindue (vinduerne følger uret, 06:00–06:10 osv., og tælles på tværs af instanser i Table Storage); holdlisten tæller ikke; med `Retry-After` i sekunder til vinduets slut |
| 502 | bridge.dk svarer ikke lige nu | timeout, netværksfejl eller fejlsvar fra bridge.dk |

## Holdlisten

### vaelg-svar

| Felt | Type | Indhold |
| --- | --- | --- |
| `turnering` | objekt | som i analysen |
| `vaelg` | objekt | `{ "hold": [...] }` |

### vaelg.hold[]

Holdlisten er det eneste sted i svaret med navne: holdets navn (på siden holdkaptajnens).

| Felt | Type | Indhold |
| --- | --- | --- |
| `id` | tekst | fx `2-NS`: bord og retning |
| `hold` | tekst | holdets navn |
| `retning` | tekst | `NS` eller `OV` |
| `bord` | tal | bordnummer |

## Analysen

### svar

| Felt | Type | Indhold |
| --- | --- | --- |
| `turnering` | objekt | turneringen |
| `deltager` | objekt | parret eller holdet, uden navne |
| `resultat` | objekt | aftenens resultat |
| `faktorer` | objekt | de fire faktorer summeret over de spillede spil |
| `stoersteForbedring` | tekst eller null | den af `meldinger`, `spilfoering` og `modspil`, der er mest negativ; null, når ingen er negativ |
| `teknikker` | objekt | teknikker i aftenens spil: antal spil med hvert mærke |
| `vaerdAtSePaa` | objekt | spil værd at se på: listen, resten under "Vis alle", de uheldige og alle spil med mærker (v2a) |
| `spil` | liste | ét objekt pr. spil |

### svar.turnering

| Felt | Type | Indhold |
| --- | --- | --- |
| `navn` | tekst | fx "Holdturnering, A-rækken" eller "Klubsølv, 04.11.2026, aften, A-rækken" |
| `titel` | tekst eller null | sidens overskrift i holdturnering (fx "… kamp 2, 1. halvleg"); null i parturnering, hvor den har navne |
| `dato` | tekst | `ÅÅÅÅ-MM-DD` |
| `form` | tekst | `par` eller `hold` |
| `skala` | tekst | `matchpoint` (par) eller `imp` (hold) |
| `top` | tal eller null | højeste point på et spil i parturnering: 2 · (N − 1), hvor N er det største antal resultater på et spil i sektionen (som bridge.dk); null i holdturnering |
| `id` | tekst | turneringens nummer på bridge.dk |
| `sektion` | tekst | sektionen |
| `runde` | tekst eller null | kampen i holdturnering |
| `halvleg` | tekst eller null | halvlegen i holdturnering |

### svar.deltager

Parturnering: `type` er `par`, og `nummer` er parnummeret. Holdturnering: `type` er `hold`, og `id`, `retning` og `bord` er valget fra holdlisten.

| Felt | Type | Indhold |
| --- | --- | --- |
| `type` | tekst | `par` eller `hold` |
| `nummer` | tal | parnummeret (kun par) |
| `id` | tekst | valget, fx `2-NS` (kun hold) |
| `retning` | tekst | `NS` eller `OV` (kun hold) |
| `bord` | tal | bordnummer (kun hold) |

### svar.resultat

| Felt | Type | Indhold |
| --- | --- | --- |
| `procent` | tal eller null | parturnering: point i alt / top i alt × 100 med én decimal, afrundet som bridge.dk (0,05 væk fra nul) |
| `point` | tal eller null | parturnering: point i alt, uafrundet (med Neubergs formel kan der være decimaler; bridge.dk viser én) |
| `top` | tal eller null | parturnering: top i alt over spillene med point (de spillede og dem med en justeret score) |
| `imp` | tal eller null | holdturnering: imp i alt mod holdkammeraternes bord |

### svar.faktorer

Summen over de spillede spil af faktorerne i `svar.spil[].faktorer`. Har et spil en justeret score ved parrets bord (parturnering), står dets point − middel under `held`, så summen stadig er `resultat.point` − middel i alt.

| Felt | Type | Indhold |
| --- | --- | --- |
| `meldinger` | tal | |
| `spilfoering` | tal | |
| `modspil` | tal | |
| `held` | tal | |

### svar.spil[]

`P(S)` er pointene for scoren S: i parturnering matchpoint mod feltets faktiske scorer (§ 78A: 2 pr. dårligere score, 1 pr. lige), skaleret som på bridge.dk med Neubergs formel P' = (P + 1) · N / n − 1, når spillet har færre resultater end det mest spillede spil i sektionen (n resultater på spillet med parrets, N det største antal; en justeret score, fx "M", tæller ikke som et resultat; SPEC-postmortem-1d-point.md); i holdturnering imp (§ 78B) for S plus holdkammeraternes score ved det andet bord. Middel er halvdelen af toppen i parturnering (N − 1) og 0 i holdturnering. Skaleringen ganger alle forskelle med N / n, så faktorerne skaleres med samme faktor, og teleskopsummen går op.

| Felt | Type | Indhold |
| --- | --- | --- |
| `nummer` | tal | spillets nummer |
| `giver` | tekst | `N`, `E`, `S` eller `W` |
| `zone` | tekst | `None`, `NS`, `EW` eller `All` |
| `haender` | objekt | `{ "N": "Q43.AJ43.AT83.A6", ... }`: ♠.♥.♦.♣ med engelske bogstaver |
| `ddTabel` | objekt | endplays DD-tabel: `{ "N": { "C": 8, "D": 8, "H": 10, "S": 8, "NT": 10 }, ... }` |
| `ddSide` | objekt eller null | DD-tabellen, som bridge.dk viser den |
| `ddAfvigelse` | sand/falsk | sand, når `ddTabel` og `ddSide` ikke er ens |
| `par` | objekt | par-scoren og par-kontrakterne |
| `retning` | tekst | parrets eller holdets retning ved bordet: `NS` eller `OV` |
| `spillet` | sand/falsk | falsk, når der ikke er et resultat ved bordet (eller ved holdkammeraternes bord); så er resten af felterne null, undtagen `point`, `top` og `procent` ved en justeret score i parturnering |
| `kontrakt` | tekst eller null | kontrakten ved bordet |
| `spilfoerer` | tekst eller null | spilføreren |
| `udspil` | tekst eller null | udspillet, som siden viser det |
| `stik` | tal eller null | spilførers stik |
| `score` | tal eller null | scoren ved bordet (`S_faktisk`) |
| `point` | tal eller null | `P(S_faktisk)`, uafrundet; ved en justeret score ved parrets bord de point, bridge.dk's personlige regnskab giver (spillet er så falsk) |
| `top` | tal eller null | parturnering: top på spillet, 2 · (N − 1) for alle spil (som `turnering.top`) |
| `procent` | tal eller null | parturnering: point / top × 100 med én decimal, afrundet som bridge.dk |
| `felt` | liste | de andre bordes scorer på spillet, fra højeste til laveste |
| `holdkammerater` | tal eller null | holdturnering: holdets score ved holdkammeraternes bord |
| `ddFoer` | tal eller null | spilførersidens max stik i kontrakten før udspil |
| `ddEfter` | tal eller null | spilførersidens max stik efter det faktiske udspil; null, når udspillet er ukendt |
| `scorer` | objekt eller null | de fire scorer |
| `faktorer` | objekt eller null | de fire faktorer; null, når spillet ikke er spillet |
| `modpartensFejl` | tal eller null | den del af `held`, hvor modparten spillede eller spillede modspil dårligere end med åbne kort: `max(0, P(S_faktisk) − P(S_ddEfter))`; 0 ved pas; null, når spillet ikke er spillet |
| `udspilseffekt` | objekt eller null | udspillets pris |
| `maerker` | liste | mærkerne for kontrakten ved bordet i rækkefølgen `skvis`, `indspil`, `eliminering`, `dyk`, `holdup`, `krydstrumfning`, `omvendtTrumfning`, `taberPaaTaber`, `undgaaelse`, `trumfkup`, `mortonsFork`, `trumfforfremmelse`, `trumfpres`, `merrimac`, `deschapelles`, `krokodillekup`, `afblokering`; tom, når ingen teknik er nødvendig, eller teknikken ikke er beregnet |
| `teknik` | objekt | mærkerne i detaljer |
| `raad` | objekt eller null | nøglebeslutningerne og udspillet; null, når teknikken ikke er beregnet |
| `linje` | liste eller null | den bedste linje som 13 stik; null, når teknikken ikke er beregnet |
| `meldesamtale` | objekt eller null | fit, udgang, slem, overstikket og hvem der ejede spillet (v2a); null, når spillet ikke er spillet |
| `vaerd` | objekt eller null | spillets omkostning og mærker til listen "Spil værd at se på" (v2a); null, når spillet ikke er spillet |

### svar.spil[].par

| Felt | Type | Indhold |
| --- | --- | --- |
| `scoreNS` | tal | par-scoren set fra NS |
| `score` | tal | par-scoren set fra parret |
| `kontrakter` | liste | fx `["3NT NS+1"]` |

### svar.spil[].scorer

| Felt | Type | Indhold |
| --- | --- | --- |
| `faktisk` | tal | `S_faktisk`: scoren ved bordet |
| `ddEfter` | tal | `S_ddEfter`: samme kontrakt med `ddEfter` stik (med `ddFoer`, når udspillet er ukendt) |
| `ddFoer` | tal | `S_ddFoer`: samme kontrakt med `ddFoer` stik |
| `par` | tal | `S_par`: par-scoren |

### svar.spil[].faktorer

Teleskopsum: de fire lægger op til `P(S_faktisk) − middel`. Spilføring og modspil er højst 0; den positive del af `P(S_faktisk) − P(S_ddEfter)`, hvor modparten fejlede, står under held og uheld og for sig i `modpartensFejl` (SPEC-postmortem-1c-app.md, Franks godkendelse 12. november 2026).

| Felt | Type | Indhold |
| --- | --- | --- |
| `meldinger` | tal | `P(S_ddFoer) − P(S_par)` (begge sider) |
| `spilfoering` | tal | parret spilfører: `min(0, P(S_faktisk) − P(S_ddEfter))`; ellers 0 |
| `modspil` | tal | parret i modspil: `min(0, P(S_faktisk) − P(S_ddEfter))` plus udspillet `P(S_ddEfter) − P(S_ddFoer)`; ellers 0 |
| `held` | tal | `P(S_par) − middel`, plus modpartens udspil, når parret var spilfører, plus modpartens fejl (`modpartensFejl`) |

### svar.spil[].udspilseffekt

| Felt | Type | Indhold |
| --- | --- | --- |
| `point` | tal | `P(S_ddEfter) − P(S_ddFoer)` |
| `udspilAf` | tekst | `parret` eller `modparten` |
| `ukendt` | sand/falsk | sand, når siden mangler udspillet, eller kortet ikke er i udspillerens hånd; så er `point` 0 |

## Teknik og råd (vindue 1b)

Mærkerne, rådene og linjen gælder kontrakten ved bordet, uanset om parret var spilfører eller i modspil, og de gælder **den bedste linje efter udspillet**, ikke det, der blev spillet (`SPEC-postmortem-1b-maerker.md`). Linjen er et dobbeltdummy-rigtigt spil, hvor begge sider i hvert kort vælger blandt de kort, der holder DD-tallet, efter faste regler (`postmortem/linje.py`), så den er den samme ved hver kørsel. Funktionen sender felter og ingen sætninger; teksterne skrives i appen.

`P` er stillingen på linjen, når der er seks stik tilbage (efter stik 7). En teknik er nødvendig, når spilførersidens stiktal fra `P` falder i et tænkt spil uden den: uden afkasttvang (modspillerne må passe, når de ikke kan bekende) for skvis, og uden udspilstvang (modspillerne må give udspillet fra sig, og spilfører vælger selv hånd) for indspil. Teknikker, der afgøres før `P`, findes derfor ikke, og et indspil, der kun er nødvendigt, fordi spilfører mangler en indgang, findes heller ikke.

Kort skrives som udspil (`CA`, `HT`), pladser `N`, `E`, `S`, `W`. Alle stiktal er spilførersidens stik i hele spillet, og stiknumre er 1 til 13.

### svar.spil[].teknik.krydstrumfning

Krydstrumfning: i en farvekontrakt vinder hver af spilførersidens to hænder på linjen mindst to stik med trumf i en sidefarve, og en modspiller har stadig trumf før stik 6. Det er ikke bevist, at teknikken var nødvendig.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | det første trumfningsstik (1 til 13) |
| `antal` | tal | stik vundet ved trumfning på spilførersiden |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.spil[].teknik.omvendtTrumfning

Mønster på linjen: den lange trumfhånd trumfer, til den er kortere end den korte, den korte trækker modpartens sidste trumf, og spilførersiden får flere trumfstik, end den lange hånd havde trumfer; `stik` er den første trumfning på den lange hånd. Det er ikke bevist, at teknikken var nødvendig.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stiknummer (1 til 13) |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.spil[].teknik.taberPaaTaber

Mønster på linjen: spilfører er renonce og har trumf, kaster i stedet et kort i en anden sidefarve, som ikke er en vinder, og modparten får stikket; `stik` er det stik. Det er ikke bevist, at teknikken var nødvendig.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stiknummer (1 til 13) |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.spil[].teknik.undgaaelse

Mønster på linjen: udspilsfarven er trusselsfarven; en modspiller har mindst to kort højere end spilførersidens i den, og makker ingen; bagefter fører spilfører en anden sidefarve, som makker vinder, og den farlige får ingen stik; `stik` er det stik. Det er ikke bevist, at teknikken var nødvendig.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stiknummer (1 til 13) |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.spil[].teknik.trumfkup

Mønster på linjen: i stik 11-13 trumfer modspilleren imellem og overtrumfes; han havde en trumfhonnør, og den overtrumfende hånd har tidligere trumfet, mens den havde flere trumf; `stik` er overtrumfningen. Det er ikke bevist, at teknikken var nødvendig.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stiknummer (1 til 13) |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.spil[].teknik.mortonsFork

Mønster på linjen: et lille kort op mod konge eller dame, single eller anden; modspilleren imellem har esset, begge hans valg giver samme DD-stik, og spilførers taber i farven forsvinder (dyk), eller der kastes senere på farven (es); `stik` er det stik. Det er ikke bevist, at teknikken var nødvendig.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stiknummer (1 til 13) |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.spil[].teknik.trumfforfremmelse

Modspillets mønster på linjen: en modspiller spiller en sidefarve, makker trumfer med 9 eller højere, spilførersiden overtrumfer med es, konge eller dame, og modspillet vinder senere et stik med en trumf; `stik` er det stik, makker trumfer i. Det er ikke bevist, at teknikken var nødvendig.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stiknummer (1 til 13) |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.spil[].teknik.trumfpres

Modspillets mønster på linjen: modspillerne spiller den samme sidefarve, så spilførersidens lange trumfhånd trumfer mindst to gange, og en modspiller har derefter flere trumf end den; `stik` er den første af trumfningerne. Det er ikke bevist, at teknikken var nødvendig.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stiknummer (1 til 13) |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.spil[].teknik.merrimac

Modspillets mønster på linjen: en modspiller spiller konge uden damen eller dame uden kongen og knægten ud i en sidefarve med mindst to kort, bordets es tager stikket, og bordet har en anden sidefarve på mindst fire kort; `stik` er det stik. Kun når kortet er det eneste, der holder DD-tallet.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stiknummer (1 til 13) |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.spil[].teknik.deschapelles

Modspillets mønster på linjen: en modspiller spiller konge uden damen eller dame uden kongen og knægten ud i en sidefarve med mindst to kort, spilførersiden har esset (på hånden eller bordet), og makker vinder senere et stik i farven; det tæller også, når esset holdes tilbage; `stik` er det stik. Passer reglen for `merrimac`, bruges den i stedet. Kun når kortet er det eneste, der holder DD-tallet.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stiknummer (1 til 13) |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.spil[].teknik.krokodillekup

Modspillets mønster på linjen: en modspiller lægger et højere kort på makkers konge, dame eller knægt, som er makkers eneste kort i farven og har stikket; `stik` er det stik. Kun når kortet er det eneste, der holder DD-tallet.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stiknummer (1 til 13) |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.spil[].teknik.afblokering

Modspillets mønster på linjen: en modspiller lægger es, konge eller dame på et stik, makker har og beholder med et mindre kort, og har et mindre kort i farven; `stik` er det stik. Kun når kortet er det eneste, der holder DD-tallet.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stiknummer (1 til 13) |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet |

### svar.teknikker

| Felt | Type | Indhold |
| --- | --- | --- |
| `skvis` | objekt | spil med mærket `skvis` |
| `indspil` | objekt | spil med mærket `indspil` |
| `eliminering` | objekt | spil med mærket `eliminering` (eliminering mulig) |
| `dyk` | objekt | spil med mærket `dyk` |
| `holdup` | objekt | spil med mærket `holdup` |
| `krydstrumfning` | objekt | spil med mærket `krydstrumfning` |
| `omvendtTrumfning` | objekt | spil med mærket `omvendtTrumfning` |
| `taberPaaTaber` | objekt | spil med mærket `taberPaaTaber` |
| `undgaaelse` | objekt | spil med mærket `undgaaelse` |
| `trumfkup` | objekt | spil med mærket `trumfkup` |
| `mortonsFork` | objekt | spil med mærket `mortonsFork` |
| `trumfforfremmelse` | objekt | spil med mærket `trumfforfremmelse` (modspillet) |
| `trumfpres` | objekt | spil med mærket `trumfpres` (modspillet) |
| `merrimac` | objekt | spil med mærket `merrimac` (modspillet) |
| `deschapelles` | objekt | spil med mærket `deschapelles` (modspillet) |
| `krokodillekup` | objekt | spil med mærket `krokodillekup` (modspillet) |
| `afblokering` | objekt | spil med mærket `afblokering` (modspillet) |
| `spilfoerer` | objekt | de spil, hvor parret var spilfører |

### svar.teknikker.maerke

Samme felter for `skvis`, `indspil`, `eliminering`, `dyk`, `holdup`, `krydstrumfning`, vindue 9's fem mønstre og vindue 10's seks mønstre i modspillet. For modspillets mønstre er `taget` kun et tal for spilførersidens stik; appen viser det ikke.

| Felt | Type | Indhold |
| --- | --- | --- |
| `spil` | tal | antal spillede spil med mærket |
| `somSpilfoerer` | tal | heraf spil, hvor parret var spilfører |
| `taget` | tal | heraf spil, hvor parret tog mindst `medTeknik` stik |

### svar.teknikker.spilfoerer

| Felt | Type | Indhold |
| --- | --- | --- |
| `spil` | tal | antal spil, hvor parret var spilfører |
| `ddStik` | tal | heraf spil, hvor parret tog mindst DD-stikkene efter udspillet (`ddEfter`, eller `ddFoer`, når udspillet er ukendt) |

### svar.spil[].teknik

| Felt | Type | Indhold |
| --- | --- | --- |
| `beregnet` | sand/falsk | falsk, når spillet ikke er spillet, er passet ud, beregningen tog over 10 sekunder, eller den fejlede; så er `maerker` tom, og `raad` og `linje` er null |
| `grund` | tekst eller null | `ikke spillet`, `pas`, `tid` eller `fejl`, når `beregnet` er falsk; ellers null |
| `udspilAntaget` | sand/falsk eller null | sand, når udspillet mangler eller står forkert på bridge.dk: linjen bruger modspillets bedste udspil |
| `stikFoerP` | tal eller null | antal stik før `P` (7 i et helt spil) |
| `skvis` | objekt eller null | mærket `skvis`; null, når en skvis ikke er nødvendig |
| `indspil` | objekt eller null | mærket `indspil`; null, når et indspil ikke er nødvendigt |
| `eliminering` | objekt eller null | mærket `eliminering` (vindue 3); null, når indspillet ikke er nødvendigt, eller ingen sidefarve er spillet ud hos den indspillede |
| `dyk` | objekt eller null | mærket `dyk` (vindue 3): det første nødvendige dyk på linjen; null, når der ikke er et |
| `holdup` | objekt eller null | mærket `holdup` (vindue 3): det første nødvendige hold-up på linjen; null, når der ikke er et |
| `krydstrumfning` | objekt eller null | mærket `krydstrumfning` (vindue 8); null, når en hånd trumfer færre end to stik, eller trumfen er ude før stik 6 |
| `omvendtTrumfning` | objekt eller null | mønstret `omvendtTrumfning` (vindue 9), se nedenfor |
| `taberPaaTaber` | objekt eller null | mønstret `taberPaaTaber` (vindue 9), se nedenfor |
| `undgaaelse` | objekt eller null | mønstret `undgaaelse` (vindue 9), se nedenfor |
| `trumfkup` | objekt eller null | mønstret `trumfkup` (vindue 9), se nedenfor |
| `mortonsFork` | objekt eller null | mønstret `mortonsFork` (vindue 9), se nedenfor |
| `trumfforfremmelse` | objekt eller null | mønster i modspillet (vindue 10); null, når det ikke findes på linjen |
| `trumfpres` | objekt eller null | mønster i modspillet (vindue 10); null, når det ikke findes på linjen |
| `merrimac` | objekt eller null | mønster i modspillet (vindue 10); null, når det ikke findes på linjen |
| `deschapelles` | objekt eller null | mønster i modspillet (vindue 10); null, når det ikke findes på linjen |
| `krokodillekup` | objekt eller null | mønster i modspillet (vindue 10); null, når det ikke findes på linjen |
| `afblokering` | objekt eller null | mønster i modspillet (vindue 10); null, når det ikke findes på linjen |
| `kastIndSkvis` | sand/falsk | sand, når begge mærker er mod samme modspiller, og skvisstikket ligger før indspilsstikket |

### svar.spil[].teknik.skvis

| Felt | Type | Indhold |
| --- | --- | --- |
| `mod` | tekst | den modspiller, skvisen er mod: pladsen (`N`, `E`, `S` eller `W`), når tallet kun falder, hvis han må passe; `begge`, når det falder for hver af dem for sig (dobbeltskvis); `en af dem`, når det kun falder, hvis begge må passe |
| `stik` | tal eller null | skvisstikket: det sidste stik på linjen efter `P`, hvor den skviste modspiller ikke kan bekende, og hvor tallet stadig falder, hvis han må passe fra det stik og frem; null, hvis linjen ikke har et sådant stik |
| `kort` | tekst eller null | skviskortet: det kort, der blev spillet ud til skvisstikket |
| `farver` | liste | de farver, den skviste modspiller har kort i ved skvisstikket (`S`, `H`, `D`, `C`); ved `begge` og `en af dem` farverne hos dem, der ikke kan bekende |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet (med skvisen) |
| `udenTeknik` | tal | stikkene i det tænkte spil, hvor begge modspillere må passe ved afkast |

### svar.spil[].teknik.indspil

| Felt | Type | Indhold |
| --- | --- | --- |
| `mod` | tekst | som for skvis: den modspiller, der sættes ind |
| `stik` | tal eller null | indspilsstikket: det sidste stik på linjen efter `P`, som modspilleren vinder uden selv at have spillet ud, og som han derefter skal spille ud fra, og hvor tallet stadig falder, hvis han må give udspillet fra sig fra det stik og frem. Er han allerede inde ved `P`, er det stikket lige før (stik 7) |
| `kort` | tekst eller null | indspilskortet: det første kort, spilførersiden lagde i indspilsstikket |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet (med indspillet) |
| `udenTeknik` | tal | stikkene i det tænkte spil, hvor begge modspillere må give udspillet fra sig |

### svar.spil[].teknik.eliminering

Eliminering mulig: indspillet er nødvendigt (`indspil`), og for hver indspillet modspiller findes en sidefarve, hvor han havde kort ved udspillet, er tom ved indspilsstikket, og hvor spilførersiden har spillet mindst to kort efter udspillet. Det er ikke bevist, at selve elimineringen var nødvendig, fordi løseren kun regner de sidste seks stik.

| Felt | Type | Indhold |
| --- | --- | --- |
| `mod` | tekst | som for indspil |
| `stik` | tal | indspilsstikket |
| `farver` | liste | de sidefarver, der er elimineret (`S`, `H`, `D`, `C`); ved `begge` og `en af dem` farverne hos begge |
| `medTeknik` | tal | som for indspil |
| `udenTeknik` | tal | som for indspil |

### svar.spil[].teknik.dyk

Dyk: et valg på linjen, hvor spilleren kan vinde stikket **sikkert** (intet kort hos de modspillere, der endnu ikke har spillet, slår det), og kun at lade være holder DD-tallet. Stikket er ledet af spillerens egen side. Mærket `holdup` har de samme felter, men stikket er ledet af modparten. Det første stik på linjen vises.

| Felt | Type | Indhold |
| --- | --- | --- |
| `side` | tekst | `spilfoering` eller `modspil`: den side, der dykker |
| `antal` | tal | antal dyk af samme slags på linjen |
| `stik` | tal | stiknummer (1 til 13) |
| `haand` | tekst | pladsen, der dykker |
| `kort` | tekst | det kort, der spilles |
| `farve` | tekst | den farve, stikket er ledet i |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet, når der dykkes |
| `udenTeknik` | tal | spilførersidens DD-stik, hvis stikket i stedet vindes |

### svar.spil[].teknik.holdup

Samme felter som `dyk`; stikket er ledet af modparten.

| Felt | Type | Indhold |
| --- | --- | --- |
| `side` | tekst | `spilfoering` eller `modspil`: den side, der dykker |
| `antal` | tal | antal dyk af samme slags på linjen |
| `stik` | tal | stiknummer (1 til 13) |
| `haand` | tekst | pladsen, der dykker |
| `kort` | tekst | det kort, der spilles |
| `farve` | tekst | den farve, stikket er ledet i |
| `medTeknik` | tal | spilførersidens DD-stik i hele spillet, når der dykkes |
| `udenTeknik` | tal | spilførersidens DD-stik, hvis stikket i stedet vindes |

### svar.spil[].raad

| Felt | Type | Indhold |
| --- | --- | --- |
| `spilfoering` | liste | spilførersidens nøglebeslutninger på linjen, højst tre: først dem, der hører til et mærke, derefter det tidligste stik først |
| `modspil` | liste | modspillets nøglebeslutninger på linjen, højst tre, i stikkenes rækkefølge |
| `udspil` | objekt | udspillets pris og de bedste udspil |

### svar.spil[].raad.noeglebeslutning

Et kort på linjen er en nøglebeslutning, når spilleren har mindst tre muligheder, kun én af dem holder DD-tallet, og den ikke er triviel (at bekende med det eneste kort, der vinder et stik, modparten har, eller at trumfe det). Kort på samme hånd regnes som én mulighed, når intet kort uden for hånden ligger imellem dem. Med præcis to muligheder kun, når kortet hører til et mærke. Dertil kommer (Franks ændringer 14. november 2026):

- **Dyk (frafald og hold-up):** valget mellem at vinde stikket og at dykke tæller altid, når kun det at dykke holder DD-tallet: modparten har stikket, spilleren bekender og kan stikke over, og hvert kort, der stikker, koster. Det gælder også med to muligheder og med flere små kort, der alle holder; `kort` er da linjens kort (det laveste).
- **Udspil:** et kort, der spilles ud, tæller kun, når det ikke er en topvinder, eller når mindst ét andet kort på hånden også vinder stikket. En topvinder er et kort, modparten hverken kan stikke eller trumfe. Det gælder også skviskortet og indspilskortet.

Det faktiske udspil til spillet er ikke med; det står i `udspil`.

| Felt | Type | Indhold |
| --- | --- | --- |
| `stik` | tal | stikkets nummer |
| `haand` | tekst | den hånd, der spiller kortet |
| `kort` | tekst | kortet på linjen (det laveste af kort i følge) |
| `dd` | tal | spilførersidens stik i hele spillet, når kortet spilles (DD-tallet) |
| `maerke` | tekst eller null | `skvis`, når kortet er skviskortet eller ligger i et stik efter `P`, som afgives før skvisstikket (tællingen rettes); `indspil`, når det er indspilskortet; ellers null |
| `alternativer` | liste | de to dyreste andre muligheder (færre, hvis der kun er én) |

### svar.spil[].raad.noeglebeslutning.alternativer[]

| Felt | Type | Indhold |
| --- | --- | --- |
| `kort` | liste | muligheden: kortene i følge, fra det laveste |
| `dd` | tal | spilførersidens stik i hele spillet, hvis et af kortene spilles |

### svar.spil[].raad.udspil

| Felt | Type | Indhold |
| --- | --- | --- |
| `faktisk` | tekst eller null | det faktiske udspil; null, når det mangler eller står forkert |
| `pris` | tal eller null | de stik, udspillet gav spilfører i forhold til det bedste udspil (`ddEfter` minus `ddFoer`); null, når udspillet er ukendt |
| `bedste` | liste | de udspil, der holder spilfører på færrest stik, som muligheder: hver er en liste af kort i følge, fx `[["S3", "S4"], ["HK"]]` |

### svar.spil[].linje[]

| Felt | Type | Indhold |
| --- | --- | --- |
| `udspiller` | tekst | den, der spiller ud til stikket |
| `kort` | liste | de fire kort i den rækkefølge, de spilles |
| `vinder` | tekst | den, der vinder stikket (og spiller ud til det næste) |

## Spil værd at se på og meldesamtalen (v2a)

`SPEC-postmortem-2a-vaerd-at-se-paa.md` og `postmortem/vaerd.py`. Alt regnes af det, svaret allerede har: hænderne, DD-tabellen, par, kontrakten ved bordet, faktorerne og feltets kontrakter. **Feltet** er de andre borde i parturnering (justerede scorer tæller ikke) og det andet bord (holdkammeraternes) i holdturnering. Funktionen sender felter og ingen sætninger; teksterne skrives i appen.

### svar.vaerdAtSePaa

Listen er rangeret efter **omkostningen**: den negative del af parrets egne faktorer, `min(0, meldinger) + min(0, spilfoering) + min(0, modspil)` (Franks svar 2, 17. nov. 2026). Ved lighed kommer laveste procent først (laveste imp i holdturnering), derefter laveste spilnummer.

| Felt | Type | Indhold |
| --- | --- | --- |
| `liste` | liste | spilnumrene på de 8 spil med størst omkostning (færre, hvis færre spil har en omkostning under 0), det dyreste først; uden de uheldige |
| `resten` | liste | spilnumrene under "Vis alle": de andre spil med en omkostning på −2 eller lavere (point eller imp) eller et fast mærke (`udgangMisset`, `slemMisset`, `udgangUdenDaekning`, `slemUdenDaekning`, `strafdobling`, `udspil`, `heldigt`), i samme rækkefølge |
| `uheldige` | liste | spilnumrene med mærket `uheldigt` i spillenes rækkefølge; de står hverken i `liste` eller `resten` |
| `medMaerker` | liste | valget "Alle med mærker" til udskrift og mail (Franks svar 3, 18. nov. 2026): `liste` og `resten` og derefter de andre spil med mindst ét mærke (også de ekstra mærker og `uheldigt`) i samme rækkefølge |

### svar.spil[].vaerd

| Felt | Type | Indhold |
| --- | --- | --- |
| `omkostning` | tal | den negative del af meldinger, spilføring og modspil (0 eller negativ) |
| `maerker` | liste | mærkerne i visningens rækkefølge: `bund`, `top`, `udgangMisset`, `slemMisset`, `udgangUdenDaekning`, `slemUdenDaekning`, `strafdobling`, `udspil`, `meldinger`, `spilfoering`, `modspil`, `andenKontrakt`, `heldigt`, `uheldigt` |

### svar.spil[].vaerd.maerker[]

Reglerne står i specens afsnit 1. `bund` og `top` er procent under 25 og over 75 og findes kun i parturnering. `udgangMisset` og `slemMisset` kræver, at parret var spilfører, eller at alle passede. `andenKontrakt` sammenligner farve (sans regnes som en farve), den side, der var spilfører, og slags (delkontrakt, udgang eller slem; pas er sin egen slags) med den hyppigste i feltet; er parrets kontrakt blandt de hyppigste ved lighed, er der intet mærke. `heldigt`: mindst 50 % (0 imp eller mere) og en omkostning under 0. `uheldigt`: bund, under 25 % (Franks svar 3, 18. nov. 2026; ved holdturnering under 0 imp), ingen negativ egen faktor og `held` negativ.

| Felt | Type | Indhold |
| --- | --- | --- |
| `maerke` | tekst | mærkets navn |
| `tal` | tal eller null | `udspil`: de stik, udspillet kostede (`ddEfter` − `ddFoer`); `spilfoering` og `modspil`: stikkene efter udspillet; `meldinger`: point (imp) uden fortegn; ellers null |

### svar.spil[].meldesamtale

Alt gælder parrets side. Stikkene er DD-tabellens største tal for parrets to hænder.

| Felt | Type | Indhold |
| --- | --- | --- |
| `fit` | objekt | parrets længste farve sammen |
| `udgang` | objekt | udgang (3NT, 4♥, 4♠, 5♣, 5♦ eller højere) |
| `slem` | objekt eller null | slem (12 stik); null ("–"), når udgang er `nej`, og parret ikke meldte slem |
| `overstikAfgoerende` | sand/falsk eller null | sand, når ét stik mere eller mindre ved bordet havde flyttet parrets point mindst 25 procentpoint (3 imp i holdturnering); null ved pas |
| `ejer` | objekt | hvem der ejede spillet |

### svar.spil[].meldesamtale.fit

| Felt | Type | Indhold |
| --- | --- | --- |
| `svar` | tekst | `ja` ved 8 kort eller flere, ellers `nej` |
| `farve` | tekst | farven (`S`, `H`, `D` eller `C`); ved lighed i længde spar, hjerter, ruder, klør |
| `kort` | tal | antal kort i farven sammen |
| `fordeling` | liste | kortene på de to hænder, flest først, fx `[6, 3]` |

### svar.spil[].meldesamtale.niveau

Samme felter for `udgang` og `slem`.

| Felt | Type | Indhold |
| --- | --- | --- |
| `svar` | tekst | `ja`: en kontrakt på niveauet vinder med åbne kort, og mindst halvdelen af feltet spillede på niveauet eller højere; `maaske`: den vinder, men under halvdelen var der; `nej`: ingen vinder |
| `stik` | liste | `[{ "farve": "NT", "stik": 12 }, ...]`: de vindende benævnelser med flest stik (ved `nej` benævnelserne med flest stik), i rækkefølgen sans, spar, hjerter, ruder, klør |
| `borde` | tal | borde i feltet, hvor parrets side spillede på niveauet eller højere |
| `af` | tal | borde i feltet (1 i holdturnering) |
| `meldt` | sand/falsk | parret var spilfører på niveauet eller højere (for udgang også ved slem) |

### svar.spil[].meldesamtale.ejer

| Felt | Type | Indhold |
| --- | --- | --- |
| `side` | tekst eller null | `jer`, når par-scoren er positiv for parret, `modparten`, når den er negativ; null, når par er pas |
| `konkurrence` | sand/falsk | sand, når begge sider spillede en farvekontrakt ved mindst ét bord, parrets eller feltets (Franks svar 17. nov. 2026) |
| `trumf` | objekt | `{ "jer": { "farve": "H", "kort": 9 }, "modparten": { "farve": "S", "kort": 8 } }`: hver sides længste farve sammen (loven om totale stik) |
| `bedst` | objekt | par-kontrakterne for parret |

### svar.spil[].meldesamtale.ejer.bedst

| Felt | Type | Indhold |
| --- | --- | --- |
| `spilfoerer` | tekst eller null | `jer`, når par-kontrakten spilles af parret, `modparten` ellers; null, når par er pas |
| `kontrakter` | liste | par-kontrakterne uden side og resultat, fx `["6NT"]` eller `["4SX"]` |

## Kort for kort (v2c): `POST /api/kortforloeb`

Hele det tastede forløb i ét kald, fra udspillet og frem. Brugeren taster kortene i appen; funktionen får hænderne, kontrakten, forløbet og spilførersidens stik i alt fra bridge.dk.

```json
{ "haender": { "N": "KJ74.J8.AKJ5.AQ6", "E": "A.AQT94.82.KT932", "S": "Q532.763.T93.875", "W": "T986.K52.Q764.J4" },
  "trumf": "H", "spilfoerer": "S", "forloeb": ["HK", "H8", "HT", "H3"], "stik": 9 }
```

`forloeb` er 4 til 52 kort (farve og rang, `T` for 10): enten hele spillet eller hele stik, hvor resten er et claim, som `stik` giver. Fejl er 400 (kroppen, ulovligt kort eller kort der ikke findes, stoppet midt i et stik, `stik` kan ikke nås), 413 (over 4 kB), 429 (egen tæller, 10 pr. IP pr. 10 minutter i samme tabel og med samme vinduer som analysen, men en anden nøgle; samme forløb fra cachen tæller ikke) og 503 (DDS brugte for lang tid).

Værdierne er spilførersidens stik i alt. Teleskopsummen: `ddFoer + sum.udspil + sum.forloeb + sum.differens = slut`.

### kortforloeb-svar

| Felt | Type | Indhold |
| --- | --- | --- |
| `dd` | liste | stik til spilførersiden efter 0, 1, 2 … kort; `dd[0]` er `ddFoer` og `dd[1]` er `v0` |
| `ddFoer` | tal | værdien før udspillet |
| `v0` | tal | værdien efter udspillet |
| `kort` | liste | ét objekt pr. tastet kort |
| `stikTaget` | tal | stik til spilførersiden i det tastede forløb |
| `slut` | tal | `stik` fra bridge.dk |
| `claim` | objekt eller null | sat, når forløbet stopper før kort 52 |
| `sum` | objekt | leddene i teleskopsummen |

### kortforloeb.kort[]

| Felt | Type | Indhold |
| --- | --- | --- |
| `nr` | tal | kortets nummer i forløbet, fra 1 |
| `stik` | tal | stikkets nummer |
| `plads` | tekst | den, der spillede kortet |
| `kort` | tekst | kortet |
| `delta` | tal | ændringen i spilførersidens stik; 0 eller mindre for spilførersidens kort, 0 eller mere for modpartens |
| `kostede` | tal | stik, kortet kostede siden, der spillede det (`abs(delta)`) |
| `holdt` | liste | kortene, der holdt tallet; står kun når kortet kostede et stik, eller når kun ét valg holdt tallet |

### kortforloeb.claim

| Felt | Type | Indhold |
| --- | --- | --- |
| `efterStik` | tal | antal tastede stik |
| `vaerdi` | tal | værdien efter det sidste tastede kort |
| `rest` | tal | stik, spilførersiden får af resten (`stik` fra bridge.dk minus de tagne) |
| `differens` | tal | `slut − vaerdi`: hører til Held og uheld (utastet slutspil) |

### kortforloeb.sum

| Felt | Type | Indhold |
| --- | --- | --- |
| `udspil` | tal | udspillets ændring (udspilseffekten fra v1, ikke spilføring eller modspil) |
| `forloeb` | tal | summen af `delta` for kort 2 og frem |
| `differens` | tal | 0 ved hele spil, ellers `claim.differens` |
| `slut` | tal | `stik` fra bridge.dk |

## Fremdrift under analysen: `POST /api/fremdrift`

`/api/analyse` tager et valgfrit `job` (32 hex-tegn, valgt af appen). Imens svarer `POST /api/fremdrift` med `{"job": …}`: status 200 og `{"trin": "hent" | "dd" | "spil", "spil": i, "af": n}`, eller `{}`, når der ikke er noget at melde. Et ugyldigt job giver 400.

## Udspilsanalysen: `POST /api/udspil`

`SPEC-postmortem-5-udspilsanalyse.md` og `postmortem/udspil.py`. Kroppen har `haand`, `udspiller`, `trumf`, `krav` (pr. skjult plads `hp` og `S H D C` som `[mindst, højst]`) og `pakke` (0 til 7). Svaret har `giv` (250), `kort` (de 13 udspil) og `stik` (en tekst pr. kort: udspillersidens stik i hvert giv, ét hextegn pr. giv). Fejl er 400 (forespørgslen), 413 (over 4 kB), 422 (kravene passer næsten aldrig), 429 (egen tæller, 40 pakker pr. IP pr. 10 minutter; cachen tæller ikke) og 503 (tiden var ude).

## Dom på hvert kort: `POST /api/kortdom`

SPEC-postmortem-6-kortdom.md. Forespørgslen har `haender`, `trumf`, `spilfoerer` og `forloeb` som `/api/kortforloeb` (hele eller dele af forløbet), `side` (`NS` eller `EW`, de kort, der dømmes) og eventuelt `krav` pr. plads som `/api/udspil`. Fejl er 400, 413, 422 (kravene passer ikke med de spillede kort), 429 (egen tæller, 10 pr. IP pr. 10 minutter; cachen tæller ikke) og 503.

Svaret er `{"kort": [...]}` med ét objekt pr. kort fra `side`, hvor der var mere end ét valg: `nr` (nummer i forløbet, fra 1), `plads`, `kort`, `giv` (antal fordelinger) og `valg`: `[{"kort": [lige gode kort], "stik": "…"}]`, hvor `stik` er spilførersidens stik i alt i hver fordeling, ét hextegn pr. fordeling.

