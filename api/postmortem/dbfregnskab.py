"""DBf-opslaget, trin 2 (SPEC-dbf-opslag.md): fra en turnering på spillerlisten til linket til Personligt regnskab.

Vejen (set 22. dec. 2026, alle sider er åbne): `LookUpTURN.php` (hovedklubnummer, dato, navn) → `overview.php`
(underklubberne; brugeren vælger én) → `overview_club.php` (turneringens navn og datointerval) → `turnering.php`
(række pr. dato, kolonne pr. serie med `filename` og `section`) → `resultater.php` pr. serie (hvert spillernavn er et link
med DBf-nummeret, så parnummeret findes på nummeret og aldrig på navne) → `personligt_regnskab.php`.

Navne læses aldrig. Siderne hentes én ad gangen; en serie hentes kun, til nummeret er fundet. `pairno` caches aldrig
(det hører til nummeret); kun turnering → serie og hovedklub → underklubber gemmes (ingen personoplysninger).
"""
import datetime
import html
import http.client
import re
import urllib.error
import urllib.parse

from .hent import IkkeBridgeDk, er_bridge_dk, hent_medlemsside, hent_side

RESULTATER = 'https://resultater.bridge.dk/template/'
LOOKUPTURN = 'https://medlemmer.bridge.dk/LookUpTURN.php?TurnID={}'

UGYLDIGT = 'Forespørgslen er ugyldig.'
HOLD = 'Holdkampen kunne ikke åbnes direkte. Åbn turneringen på resultater.bridge.dk, og sæt linket ind ovenfor.'
IKKE_PAA_RESULTATER = 'Turneringen findes ikke på resultater.bridge.dk (fx RealBridge). Brug linket til turneringen på bridge.dk.'
IKKE_FUNDET = 'Linket til turneringens regnskab kunne ikke findes. Åbn turneringen på resultater.bridge.dk, og sæt linket ind ovenfor.'
SVARER_IKKE = 'bridge.dk svarer ikke lige nu'

MAANEDER = {'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'maj': 5, 'jun': 6, 'jul': 7, 'aug': 8, 'sep': 9, 'okt': 10, 'nov': 11, 'dec': 12}
FILNAVN = re.compile(r'\d{1,4}/MT\d+GT\d+\.XML')
MAKS_KANDIDATER = 4   # turneringer med samme navn og dato, der prøves
MAKS_SERIER = 4       # resultatsider, der hentes pr. turnering


class Ugyldigt(ValueError):
    pass


def _cifre(krop, felt, maks):
    v = krop.get(felt) if isinstance(krop, dict) else None
    if isinstance(v, int) and not isinstance(v, bool):
        v = str(v)
    if not isinstance(v, str) or not re.fullmatch(r'[0-9]{1,%d}' % maks, v.strip()):
        raise Ugyldigt(UGYLDIGT)
    return v.strip()


def laes_krop(krop):
    """(dbfnr, turnid, clubno eller None); Ugyldigt ved alt andet end cifre."""
    clubno = krop.get('clubno') if isinstance(krop, dict) else None
    return _cifre(krop, 'dbfnr', 7), _cifre(krop, 'turnid', 9), (_cifre(krop, 'clubno', 5) if clubno not in (None, '') else None)


def _tekst(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s)).replace('\xa0', ' ').strip()


def datoer(tekst):
    """Alle danske datoer i teksten ("Mandag d. 14. dec. 2026", "23. november 2026") som date-objekter."""
    ud = []
    for d, m, aar in re.findall(r'(\d{1,2})\.\s+([A-Za-zæøåÆØÅ]+)\.?\s+(\d{4})', tekst):
        maaned = MAANEDER.get(m.lower()[:3])
        if maaned:
            try:
                ud.append(datetime.date(int(aar), maaned, int(d)))
            except ValueError:
                pass
    return ud


def laes_lookupturn(side):
    """{'navn', 'hovedklub', 'dato', 'hold'} fra LookUpTURN.php, uden navne på spillere. None, når siden ikke ligner."""
    h3 = [_tekst(x) for x in re.findall(r'<h3>(.*?)</h3>', side, re.S | re.I)]
    klub = re.match(r'(\d{3,5})\s', h3[1]) if len(h3) > 1 else None
    dato = re.search(r'Spilledato:\s*</TD>\s*<TD>(\d{2})-(\d{2})-(\d{4})', side, re.S | re.I)
    if not h3 or not klub or not dato:
        return None
    return {'navn': h3[0], 'hovedklub': klub.group(1), 'dato': datetime.date(int(dato.group(3)), int(dato.group(2)), int(dato.group(1))),
            'hold': bool(re.search(r'<TD[^>]*>\s*Holdnummer', side, re.I))}


def hold_navn_og_halvleg(navn):
    """('Holdturnering', 2) af 'Holdturnering (Kamp 6 - 2. halvleg)'; halvlegen er None, når navnet ikke angiver den."""
    halv = re.search(r'(\d)\.\s*halvleg', navn, re.I)
    rent = re.sub(r'\s*\((?:Kamp|Runde)\b[^)]*\)\s*$', '', navn, flags=re.I).strip()
    return rent, (int(halv.group(1)) if halv else None)


def laes_underklubber(side):
    """[{'clubno', 'navn'}] fra overview.php."""
    return [{'clubno': c, 'navn': _tekst(n)} for c, n in re.findall(r'overview_club\.php\?mainclubno=\d+&(?:amp;)?clubno=(\d+)"[^>]*>(.*?)</a>', side, re.S)]


def laes_klubbens_turneringer(side):
    """[{'tournament', 'fra', 'til', 'navn'}] fra overview_club.php: datointervallet står i linket, navnet i den anden kolonne."""
    ud = []
    for blok in re.findall(r'<li>(.*?)</li>', side, re.S):
        m = re.search(r'turnering\.php\?[^"]*tournament=(\d+)"[^>]*>(.*?)</a>(.*)', blok, re.S)
        if not m:
            continue
        d = datoer(_tekst(m.group(2)))
        navn = _tekst(m.group(3))
        if d and navn:
            ud.append({'tournament': m.group(1), 'fra': min(d), 'til': max(d), 'navn': navn})
    return ud


def laes_serier(side, dato):
    """[(filename, tournament, section)] for datoens række i turnering.php: en pr. serie (Hvid, Rød, Gul …)."""
    for blok in re.findall(r'<li>(.*?)</li>', side, re.S):
        foerste = _tekst(blok.split('<a ', 1)[0])
        if dato in datoer(foerste):
            ud = []
            for fn, t, s in re.findall(r'resultater\.php\?filename=([^&"]+)&(?:amp;)?tournament=(\d+)&(?:amp;)?section=(\d+)', blok):
                if FILNAVN.fullmatch(fn):
                    ud.append((fn, t, s))
            return ud
    return []


def laes_hold_raekker(side, dato):
    """[(rækkens navn, filename, tournament, section, round)] fra datoens række i turnering.php for en holdturnering:
    en række (A-rækken, B-rækken …) pr. kolonne, hver med et link til kampresultat.php."""
    navne = [_tekst(x) for x in re.findall(r'<div class="uk-text-center"[^>]*>(.*?)</div>', side.split('<ul', 1)[0], re.S)]
    navne = [n for n in navne if n and n != 'Dato']
    for blok in re.findall(r'<li>(.*?)</li>', side, re.S):
        dele = re.split(r'<div class="uk-text-center"', blok)
        if len(dele) < 3 or dato not in datoer(_tekst(dele[1])):
            continue
        ud = []
        for i, kolonne in enumerate(dele[2:]):
            m = re.search(r'kampresultat\.php\?filename=([^&"]+)&(?:amp;)?tournament=(\d+)&(?:amp;)?section=(\d+)&(?:amp;)?round=(\d+)', kolonne)
            if m and FILNAVN.fullmatch(m.group(1)):
                ud.append((navne[i] if i < len(navne) else f'Række {i + 1}', m.group(1), m.group(2), m.group(3), m.group(4)))
        return ud
    return []


def holdkamp_url(filename, tournament, section, runde, halvleg):
    q = urllib.parse.urlencode({'filename': filename, 'tournament': tournament, 'section': section, 'round': runde, 'half': halvleg}, safe='/')
    return RESULTATER + 'multihold_bordresultater.php?' + q


def find_parnummer(side, dbfnr):
    """Parnummeret for DBf-nummeret på en resultatside, eller None. Kun links læses, ikke navne."""
    pairno = None
    for m in re.finditer(r'personligt_regnskab\.php\?[^"]*?pairno=(\d+)"|LookupHAC\.php\?DBFNr=(\d+)', side):
        if m.group(1):
            pairno = m.group(1)
        elif m.group(2) == dbfnr and pairno is not None:
            return pairno
    return None


def regnskabs_url(filename, tournament, section, pairno):
    q = urllib.parse.urlencode({'filename': filename, 'tournament': tournament, 'section': section, 'pairno': pairno}, safe='/')
    return RESULTATER + 'personligt_regnskab.php?' + q


def find(krop, hent_medlem=None, hent=None, cache=None):
    """(statuskode, svar): {'url': …} når regnskabet er fundet, {'underklubber': […]} når brugeren skal vælge klub."""
    hent_medlem = hent_medlem or hent_medlemsside
    hent = hent or hent_side
    try:
        dbfnr, turnid, clubno = laes_krop(krop)
    except Ugyldigt as e:
        return 400, {'fejl': str(e)}
    try:
        return _find(dbfnr, turnid, clubno, hent_medlem, hent, cache)
    except (IkkeBridgeDk, urllib.error.URLError, TimeoutError, OSError, http.client.HTTPException):
        return 502, {'fejl': SVARER_IKKE}


def _find(dbfnr, turnid, clubno, hent_medlem, hent, cache):
    t = laes_lookupturn(hent_medlem(LOOKUPTURN.format(turnid)))
    if t is None:
        return 404, {'fejl': IKKE_FUNDET}
    hovedklub = t['hovedklub']
    navn = t['navn']
    halvleg = None
    if t['hold']:
        navn, halvleg = hold_navn_og_halvleg(navn)
        if halvleg is None:
            return 422, {'fejl': HOLD}
    nøgle_klubber = f'dbfklubber:{hovedklub}'
    klubber = cache.get(nøgle_klubber) if cache else None
    if klubber is None:
        side = hent(RESULTATER + f'overview.php?mainclubno={hovedklub}')
        klubber = laes_underklubber(side)
        if not klubber:
            # En klub uden underklubber har ingen liste; dens turneringer ligger under klubnummer 1.
            if 'Turneringer i klubben' not in hent(RESULTATER + f'overview_club.php?mainclubno={hovedklub}&clubno=1'):
                return 422, {'fejl': IKKE_PAA_RESULTATER}
            klubber = [{'clubno': '1', 'navn': ''}]
        if cache:
            cache.set(nøgle_klubber, klubber)
    if clubno is None and len(klubber) == 1:
        clubno = klubber[0]['clubno']
    if clubno is None:
        return 200, {'hovedklub': hovedklub, 'underklubber': klubber}
    if not any(k['clubno'] == clubno for k in klubber):
        return 400, {'fejl': UGYLDIGT}

    if t['hold']:
        return _holdkamp(t, navn, halvleg, hovedklub, clubno, turnid, hent, cache)

    nøgle_serie = f'dbfserier:{turnid}:{clubno}'
    serier = cache.get(nøgle_serie) if cache else None
    if serier is None:
        side = hent(RESULTATER + f'overview_club.php?mainclubno={hovedklub}&clubno={clubno}')
        kandidater = [x for x in laes_klubbens_turneringer(side)
                      if x['navn'].casefold() == navn.casefold() and x['fra'] <= t['dato'] <= x['til']]
        serier = []
        for k in kandidater[:MAKS_KANDIDATER]:
            side = hent(RESULTATER + f'turnering.php?mainclubno={hovedklub}&clubno={clubno}&tournament={k["tournament"]}')
            serier += [list(s) for s in laes_serier(side, t['dato'])]
        if serier and cache:
            cache.set(nøgle_serie, serier)  # serien er ikke personlig: ingen DBf-numre og ingen pairno
    for filename, tournament, section in serier[:MAKS_SERIER]:
        side = hent(RESULTATER + 'resultater.php?' + urllib.parse.urlencode({'filename': filename, 'tournament': tournament, 'section': section}, safe='/'))
        pairno = find_parnummer(side, dbfnr)
        if pairno:
            return 200, {'url': regnskabs_url(filename, tournament, section, pairno)}
    return 404, {'fejl': IKKE_FUNDET}


def _holdkamp(t, navn, halvleg, hovedklub, clubno, turnid, hent, cache):
    """Holdkampens side hos bridge.dk (uden valg af hold): en pr. række, og brugeren vælger række, når der er flere.
    Rækkerne står ikke på spillersiden, og holdsiderne har ingen DBf-numre, så holdet vælges bagefter som i dag."""
    nøgle = f'dbfhold:{turnid}:{clubno}'
    raekker = cache.get(nøgle) if cache else None
    if raekker is None:
        side = hent(RESULTATER + f'overview_club.php?mainclubno={hovedklub}&clubno={clubno}')
        kandidater = [x for x in laes_klubbens_turneringer(side) if x['navn'].casefold() == navn.casefold() and x['fra'] <= t['dato'] <= x['til']]
        raekker = []
        for k in kandidater[:MAKS_KANDIDATER]:
            side = hent(RESULTATER + f'turnering.php?mainclubno={hovedklub}&clubno={clubno}&tournament={k["tournament"]}')
            raekker += [list(r) for r in laes_hold_raekker(side, t['dato'])]
        if raekker and cache:
            cache.set(nøgle, raekker)  # ingen DBf-numre og ingen spillere
    if not raekker:
        return 404, {'fejl': IKKE_FUNDET}
    valg = [{'navn': r[0], 'url': holdkamp_url(r[1], r[2], r[3], r[4], halvleg)} for r in raekker[:MAKS_SERIER]]
    if len(valg) == 1:
        return 200, {'url': valg[0]['url']}
    return 200, {'raekker': valg}
