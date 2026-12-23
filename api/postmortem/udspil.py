"""Udspilsanalyse (SPEC-postmortem-5-udspilsanalyse.md): mange giv, der passer til udspillerens hånd og kravene til de tre
skjulte hænder, løst dobbeltdummy, så hvert af de 13 udspil får et stiktal pr. giv.

Givene kommer i pakker á `PAKKE`. Pakkens seed er forespørgslens fingeraftryk, så samme spil og krav giver samme svar.
Appen lægger pakkerne sammen og afgør selv, hvornår der er regnet nok. Ingen navne og intet link kommer herind.
"""
import hashlib
import json
import random
import time

from endplay.dds import solve_all_boards
from endplay.types import Deal

from .regn import BOGSTAV, FARVER, SPILLERE, _LAAS

PLADSER = 'NESW'
RANG = '23456789TJQKA'
FARVE = 'SHDC'
PAKKE = 250          # giv pr. kald
PAKKER = 8           # højst 2.000 giv
BID = 50             # giv pr. DDS-kald, så låsen slippes undervejs
MAKS_FORSOEG = 200_000
FRIST = 90.0         # sekunder; funktionens egen grænse er 2 minutter (host.json)
UMULIGE = 'Kravene passer næsten aldrig. Løsere krav giver et svar.'


class Ugyldigt(Exception):
    """Forespørgslen er forkert; teksten er til brugeren."""


class Umulige(Exception):
    """Kravene passer for sjældent (eller aldrig) til, at der kan findes giv nok."""


class TidenUde(Exception):
    pass


def _kort(haand):
    """'8743.987.97642.7' → kortene som tal 0–51 (farve * 13 + rang)."""
    dele = haand.split('.')
    if len(dele) != 4 or any(r not in RANG for d in dele for r in d):
        raise Ugyldigt('Hånden kan ikke læses')
    kort = [s * 13 + RANG.index(r) for s, d in enumerate(dele) for r in d]
    if len(kort) != 13 or len(set(kort)) != 13:
        raise Ugyldigt('Hånden skal være 13 forskellige kort')
    return kort


def _haand(kort):
    return '.'.join(''.join(RANG[k % 13] for k in sorted(kort, reverse=True) if k // 13 == s) for s in range(4))


def _interval(v, hoejst):
    if (not isinstance(v, list) or len(v) != 2 or any(isinstance(x, bool) or not isinstance(x, int) for x in v)
            or not 0 <= v[0] <= v[1] <= hoejst):
        raise Ugyldigt('Et krav kan ikke læses')
    return v[0], v[1]


def tjek(krop):
    """(hånd som tal, udspiller, trumf, [(plads, hp-interval, [fire længdeintervaller])], pakke)."""
    if not isinstance(krop, dict):
        raise Ugyldigt('Forespørgslen mangler')
    haand, udspiller, trumf, krav, pakke = (krop.get(k) for k in ('haand', 'udspiller', 'trumf', 'krav', 'pakke'))
    if not isinstance(haand, str):
        raise Ugyldigt('Hånden mangler')
    egne = _kort(haand)
    if not isinstance(udspiller, str) or udspiller not in SPILLERE or not isinstance(trumf, str) or trumf not in FARVER:
        raise Ugyldigt('Kontrakten mangler')
    if isinstance(pakke, bool) or not isinstance(pakke, int) or not 0 <= pakke < PAKKER:
        raise Ugyldigt('Pakken findes ikke')
    skjulte = [p for p in PLADSER if p != udspiller]
    if not isinstance(krav, dict) or not set(krav) <= set(skjulte):
        raise Ugyldigt('Kravene kan ikke læses')
    ud = []
    for p in skjulte:
        k = krav.get(p, {})
        if not isinstance(k, dict) or not set(k) <= {'hp', *FARVE}:
            raise Ugyldigt('Kravene kan ikke læses')
        ud.append((p, _interval(k.get('hp', [0, 37]), 37), [_interval(k.get(f, [0, 13]), 13) for f in FARVE]))
    return egne, udspiller, trumf, ud, pakke


def noegle(krop):
    """Cachens nøgle: et fingeraftryk af forespørgslen."""
    egne, udspiller, trumf, krav, pakke = tjek(krop)
    raa = json.dumps([sorted(egne), udspiller, trumf, krav, pakke])
    return 'udspil:' + hashlib.sha256(raa.encode('utf-8')).hexdigest()


def _passer(h, hp, laengder):
    if not hp[0] <= sum(max(0, k % 13 - 8) for k in h) <= hp[1]:
        return False
    antal = [0, 0, 0, 0]
    for k in h:
        antal[k // 13] += 1
    return all(lo <= n <= hi for n, (lo, hi) in zip(antal, laengder))


def fordel(krop, antal=PAKKE, maks=MAKS_FORSOEG):
    """`antal` giv som PBN ('N:…'), der opfylder kravene."""
    egne, udspiller, trumf, krav, pakke = tjek(krop)
    rnd = random.Random(int(noegle(krop).split(':')[1], 16))
    rest = [k for k in range(52) if k not in set(egne)]
    giv = []
    for _ in range(maks):
        rnd.shuffle(rest)
        haender = {udspiller: egne}
        for i, (p, hp, laengder) in enumerate(krav):
            h = rest[13 * i:13 * i + 13]
            if not _passer(h, hp, laengder):
                break
            haender[p] = h
        else:
            giv.append('N:' + ' '.join(_haand(haender[p]) for p in PLADSER))
            if len(giv) == antal:
                return giv
    raise Umulige(UMULIGE)


def regn(krop, antal=PAKKE, frist=FRIST, ur=time.perf_counter):
    """{'giv', 'kort', 'stik'}: for hvert af de 13 udspil udspillersidens stik i hvert giv, ét hextegn pr. giv."""
    _, udspiller, trumf, _, _ = tjek(krop)
    slut = ur() + frist
    giv = fordel(krop, antal)
    stik = {}
    for i in range(0, len(giv), BID):
        if ur() > slut:
            raise TidenUde()
        deals = []
        for pbn in giv[i:i + BID]:
            d = Deal(pbn)
            d.trump = FARVER[trumf]
            d.first = SPILLERE[udspiller]
            deals.append(d)
        with _LAAS:
            for loest in solve_all_boards(deals):
                for kort, n in loest:
                    stik.setdefault((BOGSTAV[kort.suit], kort.rank.abbr[-1]), []).append(format(n, 'x'))
    kort = sorted(stik, key=lambda k: (FARVE.index(k[0]), -RANG.index(k[1])))
    return {'giv': len(giv), 'kort': [f + r for f, r in kort], 'stik': [''.join(stik[k]) for k in kort]}
