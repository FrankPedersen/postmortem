"""Dom på hvert kort (SPEC-postmortem-6-kortdom.md): for hvert af parrets kort, hvor der var et valg, fordeles de kort,
den, der afgør kortet, ikke kunne se, mange gange, og hvert muligt kort løses dobbeltdummy i hver fordeling. Appen lægger
tallene sammen og afgør dommen. Ingen navne og intet link kommer herind.

Den, der afgør kortet, ser egen hånd, bordet (efter udspillet) og de spillede kort; spilfører ser begge sine hænder.
Fordelingerne overholder viste renoncer og brugerens krav (hp og farvelængder i den oprindelige hånd). Seed er
forespørgslens fingeraftryk, så samme forespørgsel giver samme svar.
"""
import hashlib
import json
import random
import time

from endplay.dds import solve_all_boards
from endplay.types import Card, Deal

from .kortforloeb import KORT, TRUMF
from .linje import PLADSER, RANG, Linje, laes_haender, skriv_haender
from .regn import _LAAS, FARVER, SPILLERE
from .udspil import Ugyldigt as UgyldigtKrav, _interval

GIV = 200            # fordelinger pr. kort
BID = 40             # fordelinger pr. DDS-kald, så låsen slippes undervejs
MAKS_FORSOEG = 100   # forsøg pr. ønsket fordeling
FRIST = 90.0         # sekunder til hele forløbet (funktionens egen grænse er 2 minutter, host.json)
UMULIGE = 'Kravene passer ikke med de spillede kort. Løsere krav giver et svar.'
HP = {'J': 1, 'Q': 2, 'K': 3, 'A': 4}


class Ugyldigt(Exception):
    """Forespørgslen er forkert eller forløbet er ulovligt; teksten er til brugeren."""


class Umulige(Exception):
    pass


class TidenUde(Exception):
    pass


def _krav(krav):
    """{plads: (hp-interval, {farve: længdeinterval})}."""
    if not isinstance(krav, dict) or not set(krav) <= set(PLADSER):
        raise Ugyldigt('Kravene kan ikke læses')
    ud = {}
    for p, k in krav.items():
        if not isinstance(k, dict) or not set(k) <= {'hp', 'S', 'H', 'D', 'C'}:
            raise Ugyldigt('Kravene kan ikke læses')
        try:
            ud[p] = (_interval(k.get('hp', [0, 37]), 37), {f: _interval(k.get(f, [0, 13]), 13) for f in 'SHDC'})
        except UgyldigtKrav as e:
            raise Ugyldigt(str(e))
    return ud


def tjek(krop):
    if not isinstance(krop, dict):
        raise Ugyldigt('Forespørgslen mangler')
    haender, trumf, spilfoerer, forloeb, side = (krop.get(k) for k in ('haender', 'trumf', 'spilfoerer', 'forloeb', 'side'))
    if not isinstance(haender, dict) or set(haender) != set(PLADSER) or not all(isinstance(v, str) and v.count('.') == 3 for v in haender.values()):
        raise Ugyldigt('Hænderne mangler')
    try:
        alle = laes_haender(haender)
    except (ValueError, KeyError):
        raise Ugyldigt('Hænderne kan ikke læses')
    kort = [k for p in PLADSER for k in alle[p]]
    if any(len(alle[p]) != 13 for p in PLADSER) or len(set(kort)) != 52 or not all(KORT.fullmatch(k) for k in kort):
        raise Ugyldigt('Hænderne skal være 13 forskellige kort hver')
    if trumf not in TRUMF or not isinstance(spilfoerer, str) or spilfoerer not in tuple(PLADSER):
        raise Ugyldigt('Kontrakten mangler')
    if side not in ('NS', 'EW'):
        raise Ugyldigt('Siden mangler')
    if (not isinstance(forloeb, list) or not 4 <= len(forloeb) <= 52
            or not all(isinstance(k, str) and KORT.fullmatch(k) for k in forloeb) or len(set(forloeb)) != len(forloeb)):
        raise Ugyldigt('Forløbet skal være mindst ét stik')
    return haender, trumf, spilfoerer, forloeb, side, _krav(krop.get('krav', {}))


def noegle(krop):
    """Cachens nøgle: et fingeraftryk af forespørgslen."""
    raa = json.dumps(list(tjek(krop)), sort_keys=True)
    return 'kortdom:' + hashlib.sha256(raa.encode('utf-8')).hexdigest()


def _passer(kort, krav):
    hp, laengder = krav
    if not hp[0] <= sum(HP.get(k[1], 0) for k in kort) <= hp[1]:
        return False
    return all(lo <= sum(1 for k in kort if k[0] == f) <= hi for f, (lo, hi) in laengder.items())


def fordel(rnd, skjulte, usete, antal_pr, renonce, spillet, krav, antal=GIV):
    """`antal` fordelinger {plads: kort} af de usete kort på de skjulte pladser. Kort, kun én plads kan have (renoncer),
    lægges fast, og resten blandes; krav og renoncer tjekkes på hver fordeling."""
    fast = {p: [] for p in skjulte}
    frie = []
    for k in usete:
        mulige = [p for p in skjulte if k[0] not in renonce[p]]
        if len(mulige) == 1:
            fast[mulige[0]].append(k)
        else:
            frie.append(k)
    if any(len(fast[p]) > antal_pr[p] for p in skjulte):
        raise Umulige(UMULIGE)
    ud = []
    for _ in range(antal * MAKS_FORSOEG):
        rnd.shuffle(frie)
        haender, i = {}, 0
        for p in skjulte:
            n = antal_pr[p] - len(fast[p])
            h = fast[p] + frie[i:i + n]
            i += n
            if any(k[0] in renonce[p] for k in h) or (p in krav and not _passer(h + spillet[p], krav[p])):
                break
            haender[p] = h
        else:
            ud.append(haender)
            if len(ud) == antal:
                return ud
    raise Umulige(UMULIGE)


def _loes(l, fordelinger, repr_, slut, ur):
    """{kort: [spilførersidens stik i alt i hver fordeling]} for kortene i `repr_`."""
    spiller = l.i_tur
    stik = {k: [] for k in repr_}
    deals = []
    for f in fordelinger:
        haender = {p: list(f.get(p, l.haender[p])) for p in PLADSER}
        for p, k in l.igang:                    # kortene i stikket lægges tilbage og spilles igen
            haender[p].append(k)
        d = Deal('N:' + ' '.join(skriv_haender(haender)[p] for p in PLADSER))
        d.trump = FARVER[l.trumf]
        d.first = SPILLERE[l.udspiller]
        for _, k in l.igang:
            d.play(Card(k))
        deals.append(d)
    for i in range(0, len(deals), BID):
        if ur() > slut:
            raise TidenUde()
        with _LAAS:
            for loest in solve_all_boards(deals[i:i + BID]):
                tal = {c.suit.name[0].upper() + c.rank.abbr[-1]: t for c, t in loest}
                for k in repr_:
                    stik[k].append(l.vundet + (tal[k] if l.er_spilfoerer(spiller) else l.rest - tal[k]))
    return stik


def regn(krop, antal=GIV, frist=FRIST, ur=time.perf_counter):
    """{'kort': [{'nr', 'plads', 'kort', 'giv', 'valg': [{'kort', 'stik'}]}]} for parrets kort med et valg."""
    haender, trumf, spilfoerer, forloeb, side, krav = tjek(krop)
    bordet = PLADSER[(PLADSER.index(spilfoerer) + 2) % 4]
    udspiller = PLADSER[(PLADSER.index(spilfoerer) + 1) % 4]
    slut = ur() + frist
    seed = int(noegle(krop).split(':')[1], 16)
    l = Linje(haender, trumf, spilfoerer, udspiller)
    renonce = {p: set() for p in PLADSER}
    spillet = {p: [] for p in PLADSER}
    ud = []
    for i, k in enumerate(forloeb):
        plads = l.i_tur
        if k not in l.haender[plads]:
            raise Ugyldigt(f'Kort {i + 1}: {k} er ikke på {plads}s hånd')
        if k not in l.lovlige(plads):
            raise Ugyldigt(f'Kort {i + 1}: {plads} skal bekende farven')
        muligheder = l.muligheder(plads)
        if plads in side and len(muligheder) > 1:
            ser = {spilfoerer, bordet} if l.er_spilfoerer(plads) else {plads}
            if i > 0:
                ser.add(bordet)
            skjulte = [p for p in PLADSER if p not in ser]
            usete = sorted((c for p in skjulte for c in l.haender[p]), key=lambda c: ('SHDC'.index(c[0]), RANG.index(c[1])))
            fordelinger = fordel(random.Random(seed + i), skjulte, usete, {p: len(l.haender[p]) for p in skjulte},
                                 renonce, spillet, krav, antal)
            repr_ = [g[0] for g in muligheder]
            stik = _loes(l, fordelinger, repr_, slut, ur)
            ud.append({'nr': i + 1, 'plads': plads, 'kort': k, 'giv': len(fordelinger),
                       'valg': [{'kort': list(g), 'stik': ''.join(format(n, 'x') for n in stik[g[0]])} for g in muligheder]})
        if l.igang and k[0] != l.igang[0][1][0]:
            renonce[plads].add(l.igang[0][1][0])
        spillet[plads].append(k)
        l.spil_kort(k)
    return {'kort': ud}
