"""Kort for kort (SPEC-postmortem-2c-kort-for-kort.md, afsnit 1): dobbeltdummy før og efter hvert kort i et spil, brugeren har
tastet, og de kort, der kostede et stik.

Forløbet er alle kortene fra udspillet og frem, i rækkefølge ('SA', 'HT', 'C3': farve og rang). Det er enten hele spillet
(52 kort) eller en række hele stik, hvor resten er et claim: spilførersidens stik i alt (`stik`, fra bridge.dk) giver
resten. Værdierne er spilførersidens stik i alt, som i `linje.py`.

- `ddFoer` er værdien før udspillet og `v0` værdien efter udspillet. Udspillets ændring (`udspil`) er udspilseffekten
  fra v1 og regnes ikke som spilføring eller modspil.
- Hvert kort efter udspillet har `delta` for spilførersiden (≤ 0 for spilførersidens kort, ≥ 0 for modpartens) og
  `kostede` (stik, 0 eller mere) for siden, der spillede kortet.
- Teleskopsummen: `ddFoer + udspil + sum(delta for kort 2 ...) + differens = stik`. `differens` er 0 ved hele spil; ved et
  claim efter stik k er den `stik − værdien efter kort 4k` og hører til Held og uheld (utastet slutspil).
- Kort, der kun er ét valg (ét kort, eller kort i følge uden andet kort imellem), giver ingen ændring og regnes ikke med
  DDS. `holdt` står kun, når kortet kostede et stik, eller når kun ét valg holdt tallet.
"""
import hashlib
import json
import re
import time

from .linje import PLADSER, Linje, laes_haender
from .slutloeser import TidenUde

FRIST = 25.0        # sekunder til hele forløbet
KORT = re.compile(r'[SHDC][2-9TJQKA]')
TRUMF = ('S', 'H', 'D', 'C', 'NT')


class Ugyldigt(Exception):
    """Forespørgslen er forkert eller forløbet er ulovligt; teksten er til brugeren."""


def _tjek(krop):
    if not isinstance(krop, dict):
        raise Ugyldigt('Forespørgslen mangler')
    haender, trumf, spilfoerer, forloeb, stik = (krop.get(k) for k in ('haender', 'trumf', 'spilfoerer', 'forloeb', 'stik'))
    if not isinstance(haender, dict) or set(haender) != set(PLADSER) or not all(isinstance(v, str) for v in haender.values()):
        raise Ugyldigt('Hænderne mangler')
    try:
        alle = laes_haender(haender)
    except (ValueError, KeyError):
        raise Ugyldigt('Hænderne kan ikke læses')
    kort = [k for p in PLADSER for k in alle[p]]
    if (any(len(alle[p]) != 13 for p in PLADSER) or len(set(kort)) != 52 or not all(KORT.fullmatch(k) for k in kort)
            or any(h.count('.') != 3 for h in haender.values())):
        raise Ugyldigt('Hænderne skal være 13 forskellige kort hver')
    if trumf not in TRUMF or spilfoerer not in PLADSER:
        raise Ugyldigt('Kontrakten mangler')
    if not isinstance(forloeb, list) or not 4 <= len(forloeb) <= 52 or not all(isinstance(k, str) and KORT.fullmatch(k) for k in forloeb):
        raise Ugyldigt('Forløbet skal være mindst ét stik')
    if isinstance(stik, bool) or not isinstance(stik, int) or not 0 <= stik <= 13:
        raise Ugyldigt('Stikkene fra bridge.dk mangler')
    return haender, trumf, spilfoerer, forloeb, stik


def noegle(krop):
    """Cachens nøgle: et fingeraftryk af hænder, kontrakt, forløb og stik. Ingen navne."""
    h, t, s, f, st = _tjek(krop)
    return 'kortforloeb:' + hashlib.sha256(json.dumps([h, t, s, f, st], sort_keys=True).encode('utf-8')).hexdigest()


def regn(krop, frist=FRIST):
    """Svaret for forløbet, eller `Ugyldigt`. Kaster `TidenUde`, når DDS bruger mere end `frist` sekunder."""
    haender, trumf, spilfoerer, forloeb, stik = _tjek(krop)
    udspiller = PLADSER[(PLADSER.index(spilfoerer) + 1) % 4]
    slut = time.perf_counter() + frist
    l = Linje(haender, trumf, spilfoerer, udspiller, frist=slut)
    dd, kort, cur = [], [], None
    for i, k in enumerate(forloeb):
        plads = l.i_tur
        if k not in l.haender[plads]:
            raise Ugyldigt(f'Kort {i + 1}: {k} er ikke på {plads}s hånd')
        if k not in l.lovlige(plads):
            raise Ugyldigt(f'Kort {i + 1}: {plads} skal bekende farven')
        muligheder = l.muligheder(plads)
        vaerdier = None
        if cur is not None and len(muligheder) == 1:
            foer = efter = cur                      # ét valg: ingen ændring
        else:
            vaerdier = l.vaerdier()
            siden = l.er_spilfoerer(plads)
            foer = max(vaerdier.values()) if siden else min(vaerdier.values())
            efter = vaerdier[k]
            if cur is not None and foer != cur:
                raise RuntimeError('værdien før kortet stemmer ikke med værdien efter det forrige')
        if cur is None:
            dd.append(foer)
        dd.append(efter)
        delta = efter - foer
        post = {'nr': i + 1, 'stik': i // 4 + 1, 'plads': plads, 'kort': k, 'delta': delta, 'kostede': abs(delta)}
        if vaerdier is not None and len(muligheder) > 1:
            holder = [g for g in muligheder if vaerdier[g[0]] == foer]
            if delta != 0 or len(holder) == 1:
                post['holdt'] = [c for g in holder for c in g]
        kort.append(post)
        l.spil_kort(k, vaerdier)
        cur = efter
    antal = len(forloeb)
    claim = None
    if antal == 52:
        if l.vundet != stik:
            raise Ugyldigt(f'Forløbet giver {l.vundet} stik til spilførersiden, men bridge.dk siger {stik}')
    elif antal % 4 == 0:
        rest = stik - l.vundet
        if not 0 <= rest <= l.rest:
            raise Ugyldigt(f'Spilførersiden har {l.vundet} stik efter {antal // 4} stik og kan ikke nå {stik}')
        claim = {'efterStik': antal // 4, 'vaerdi': cur, 'rest': rest, 'differens': stik - cur}
    else:
        raise Ugyldigt('Forløbet skal stoppe efter et helt stik')
    differens = claim['differens'] if claim else 0
    delta_efter = sum(p['delta'] for p in kort[1:])
    assert dd[0] + kort[0]['delta'] + delta_efter + differens == stik, 'teleskopsummen går ikke op'
    return {
        'dd': dd, 'ddFoer': dd[0], 'v0': dd[1], 'kort': kort, 'stikTaget': l.vundet, 'slut': stik, 'claim': claim,
        'sum': {'udspil': kort[0]['delta'], 'forloeb': delta_efter, 'differens': differens, 'slut': stik},
    }
