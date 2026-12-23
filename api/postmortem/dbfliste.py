"""DBf-opslaget (SPEC: docs/specs/SPEC-dbf-opslag.md): et DBf-nummer ind, de 10 seneste turneringer ud, eller alle i en periode
(`fra` og `til` som "ÅÅÅÅ-MM", begge måneder med; højst PERIODE_MAKS rækker, `antal` er alle i perioden).

Én hentning: spillersiden `https://medlemmer.bridge.dk/LookupHAC.php?DBFNr=<nr>`. Navne læses aldrig: siden har spillerens
navn i overskrifterne, men det er ikke i svaret. Nummeret skrives ikke i loggen (function_app.py logger kun status og antal).
"""
import html
import http.client
import re
import urllib.error

from .hent import IkkeBridgeDk, hent_medlemsside

ANTAL = 10
PERIODE_MAKS = 100
UGYLDIG_PERIODE = 'Perioden er ugyldig.'
SIDE = 'https://medlemmer.bridge.dk/LookupHAC.php?DBFNr={}'
UGYLDIGT = 'Et DBf-nummer består kun af 1 til 7 cifre.'
FINDES_IKKE = 'Nummeret findes ikke hos bridge.dk.'
INGEN_TURNERINGER = 'Nummeret har ingen turneringer hos bridge.dk.'
SVARER_IKKE = 'bridge.dk svarer ikke lige nu'


class Ugyldigt(ValueError):
    pass


def nummer(krop):
    """DBf-nummeret som tekst, eller Ugyldigt. Kun cifre (ingen fri adresse fra klienten)."""
    n = krop.get('dbfnr') if isinstance(krop, dict) else None
    if isinstance(n, int) and not isinstance(n, bool):
        n = str(n)
    if not isinstance(n, str) or not re.fullmatch(r'[0-9]{1,7}', n.strip()):
        raise Ugyldigt(UGYLDIGT)
    return n.strip()


def periode(krop):
    """(fra, til) som "ÅÅÅÅ-MM", eller None uden periode; Ugyldigt, når kun den ene er der, eller de ikke er måneder i rækkefølge."""
    fra, til = krop.get('fra'), krop.get('til')
    if fra is None and til is None:
        return None
    for m in (fra, til):
        if not isinstance(m, str) or not re.fullmatch(r'20[0-9]{2}-(?:0[1-9]|1[0-2])', m):
            raise Ugyldigt(UGYLDIG_PERIODE)
    if fra > til:
        raise Ugyldigt(UGYLDIG_PERIODE)
    return fra, til


def _celle(tekst):
    return html.unescape(re.sub(r'<[^>]+>', '', tekst)).replace('\xa0', ' ').strip()


def laes_spillerside(side, antal=ANTAL):
    """De første rækker i tabellen: [{dato, turnering, klub, aendring, handicap, turnid, realbridge}]. Ingen navne."""
    ud = []
    for raekke in re.findall(r'<TR class="MasterPoint(?:Odd|Equal)Row">(.*?)</TR>', side, re.S | re.I):
        celler = re.findall(r'<TD[^>]*>(.*?)</TD>', raekke, re.S | re.I)
        if len(celler) < 5:
            continue
        dato = _celle(celler[0])
        id_ = re.search(r"TurnID=(\d+)", celler[1])
        if not re.fullmatch(r'\d{2}-\d{2}-\d{4}', dato) or not id_:
            continue
        klub = _celle(celler[2])
        ud.append({'dato': dato, 'turnering': _celle(celler[1]), 'klub': klub, 'aendring': _celle(celler[3]),
                   'handicap': _celle(celler[4]), 'turnid': id_.group(1), 'realbridge': klub.lower() == 'realbridge'})
        if antal is not None and len(ud) == antal:
            break
    return ud


def liste(krop, hent=None):
    """(statuskode, svar). `hent` henter medlemssiden som tekst (testene giver en gemt side)."""
    hent = hent or hent_medlemsside
    try:
        n = nummer(krop)
        p = periode(krop)
    except Ugyldigt as e:
        return 400, {'fejl': str(e)}
    try:
        side = hent(SIDE.format(n))
    except (IkkeBridgeDk, urllib.error.URLError, TimeoutError, OSError, http.client.HTTPException):
        return 502, {'fejl': SVARER_IKKE}
    if re.search(r'Intet medlem med nummer', side):
        return 404, {'fejl': FINDES_IKKE}
    raekker = laes_spillerside(side, antal=None)
    if not raekker:
        return 422, {'fejl': INGEN_TURNERINGER}
    handicap = raekker[0]['handicap']  # det aktuelle, også når perioden er ældre
    if p is None:
        return 200, {'handicap': handicap, 'turneringer': raekker[:ANTAL]}
    fra, til = p
    i_perioden = [r for r in raekker if fra <= f"{r['dato'][6:]}-{r['dato'][3:5]}" <= til]
    return 200, {'handicap': handicap, 'turneringer': i_perioden[:PERIODE_MAKS], 'periode': {'fra': fra, 'til': til},
                 'antal': len(i_perioden)}
