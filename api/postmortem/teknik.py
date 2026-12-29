"""Mærkerne skvis, indspil, eliminering, dyk og hold-up, nøglebeslutningerne og udspillet for ét spil
(SPEC-postmortem-1b-maerker.md og SPEC-postmortem-3-flere-teknikker.md).

En teknik er nødvendig, når stiktallet falder uden den. Fra stillingen `P` på den bedste linje, når der er `N` stik
tilbage, regner slutstillingsløseren to tænkte spil:

- uden afkasttvang (modspillerne må passe, når de ikke kan bekende): falder tallet, er en skvis nødvendig;
- uden udspilstvang (modspillerne må give udspillet fra sig): falder tallet, er et indspil nødvendigt.

Vindue 3 lægger tre mærker oven på: dyk og hold-up (`_dyk_og_holdup`: kun det at lade være holder DD-tallet, og
et kort, der slår stikket sikkert) og eliminering mulig (et nødvendigt indspil, hvor modspilleren er tom i en
sidefarve, spilførersiden har spillet i). Trumfkup er ikke med: se Afklaret i SPEC-postmortem-3-flere-teknikker.md.

Krydstrumfning (SPEC-postmortem-8-krydstrumfning.md) er et mønster på linjen (Franks regler): hver hånd hos
spilførersiden trumfer mindst to stik, og en modspiller har stadig trumf før stik 6.

`analyser` giver felterne `maerker`, `teknik`, `raad` og `linje`, som de står i svaret (SVAR.md). Ingen navne.
"""
import copy
import time

from . import slutloeser
from .linje import PLADSER, Linje, rang, skriv_haender
from .slutloeser import TidenUde

N = 6               # teknikker findes i de sidste N stik
FRIST = 10.0        # sekunder pr. spil; derover beregnet: false med grunden "tid"
HOEJST = 3          # nøglebeslutninger pr. side

HUSK_HOEJST = 2000  # så mange analyser husker processen, før den begynder forfra
_HUSKET = {}        # færdige analyser i denne proces
TIDER = {}          # sekunder pr. analyse, der blev regnet (til målingen af ydeevnen)

TILVALG = {'skvis': 'pas_ved_afkast', 'indspil': 'giv_udspil'}


def glem():
    """Glemmer de analyser, processen husker (til testene af ydeevnen og af, at linjen er den samme hver gang)."""
    _HUSKET.clear()
    TIDER.clear()


def ikke_beregnet(grund):
    return {
        'maerker': [],
        'teknik': {'beregnet': False, 'grund': grund, 'udspilAntaget': None, 'stikFoerP': None, 'skvis': None,
                   'indspil': None, 'eliminering': None, 'dyk': None, 'holdup': None,
                   'krydstrumfning': None,
                   **{navn: None for navn, _ in MOENSTRE}, 'kastIndSkvis': False},
        'raad': None,
        'linje': None,
    }


def analyser(haender, trumf, spilfoerer, udspil=None, udspiller=None, frist=FRIST):
    """Analysen af ét spil i én kontrakt.

    haender: {'N': 'Q43.AJ43.AT83.A6', ...}; trumf: 'NT', 'S', 'H', 'D' eller 'C'; udspil: det faktiske udspil ('D7')
    eller None. Et helt spil spilles ud af spilførers venstre hånd; står udspillet forkert (ikke på udspillerens
    hånd), bruges modspillets bedste udspil, og svaret siger `udspilAntaget`. En slutstilling (færre end 13 kort)
    har intet udspil: `udspiller` er den, der er inde.
    """
    noegle = (tuple(haender[p] for p in PLADSER), trumf, spilfoerer, udspil, udspiller)
    if noegle not in _HUSKET:
        start = time.perf_counter()
        try:
            svar = _analyser(haender, trumf, spilfoerer, udspil, udspiller, start + frist)
        except TidenUde:
            return ikke_beregnet('tid')
        if len(_HUSKET) >= HUSK_HOEJST:
            glem()
        TIDER[noegle] = time.perf_counter() - start
        _HUSKET[noegle] = svar
    return copy.deepcopy(_HUSKET[noegle])


def _analyser(haender, trumf, spilfoerer, udspil, udspiller, frist):
    if time.perf_counter() >= frist:
        raise TidenUde()
    helt_spil = udspiller is None
    if helt_spil:
        udspiller = PLADSER[(PLADSER.index(spilfoerer) + 1) % 4]
    linje = Linje(haender, trumf, spilfoerer, udspiller, frist)
    modspillere = [p for p in PLADSER if not linje.er_spilfoerer(p)]

    # Udspillet: DD-tallet for hvert muligt udspil (ét DDS-kald)
    udspilsraad, antaget = None, False
    if helt_spil:
        v = linje.vaerdier()
        bedst = min(v.values())
        bedste = [g for g in linje.muligheder(udspiller) if v[g[0]] == bedst]
        if udspil in v:
            udspilsraad = {'faktisk': udspil, 'pris': v[udspil] - bedst, 'bedste': bedste}
            linje.spil_kort(udspil, v, givet=True)
        else:
            antaget = True
            udspilsraad = {'faktisk': None, 'pris': None, 'bedste': bedste}
            linje.spil_kort(linje.vaelg([k for g in bedste for k in g]), v, givet=True)

    # Linjen frem til P og DD-tallet (spilførersidens stik i alt; linjen holder det hele vejen)
    linje.spil_til(N)
    stik_foer_p = len(linje.stik)
    v = linje.vaerdier()
    i_alt = max(v.values()) if linje.er_spilfoerer(linje.i_tur) else min(v.values())
    p = {'haender': skriv_haender(linje.haender), 'udspiller': linje.udspiller, 'vundet': linje.vundet}
    V = i_alt - p['vundet']

    def rest():
        tilbage = frist - time.perf_counter()
        if tilbage <= 0:
            raise TidenUde()
        return tilbage

    # Mærkerne: falder tallet fra P i de to tænkte spil?
    stilling = slutloeser.Stilling(p['haender'], trumf, p['udspiller'], spilfoerer)
    fund = {}
    for navn, tilvalg in TILVALG.items():
        if stilling.mindst(V, frist=rest(), **{tilvalg: modspillere}):
            continue
        uden = stilling.stik(frist=rest(), hoejst=V - 1, **{tilvalg: modspillere})
        hver = [m for m in modspillere if not stilling.mindst(V, frist=rest(), **{tilvalg: [m]})]
        mod = hver[0] if len(hver) == 1 else 'begge' if len(hver) == 2 else 'en af dem'
        fund[navn] = {'mod': mod, 'saet': hver if len(hver) == 1 else modspillere, 'tilvalg': tilvalg,
                      'uden': p['vundet'] + uden}

    # Resten af linjen. Modspillerne holder igen, så længe de kan: blandt de kort, der holder DD-tallet, vælger de
    # et, hvorefter teknikken stadig er nødvendig (ellers udløses en skvis før tid, eller indspillet forsvinder).
    def foretraek(l, holder, maal):
        bedst, valgt = 0, None
        for gruppe in l.grupper(l.i_tur):
            if gruppe[0] not in holder:
                continue
            efter = {q: [k for k in l.haender[q] if k != gruppe[0]] for q in PLADSER}
            st = slutloeser.Stilling(skriv_haender(efter), trumf, l.udspiller, spilfoerer,
                                     igang=[k for _, k in l.igang] + [gruppe[0]])
            behov = maal - l.vundet
            noedvendige = sum(1 for f in fund.values()
                              if not st.mindst(behov, frist=rest(), **{f['tilvalg']: f['saet']}))
            if noedvendige > bedst:
                bedst, valgt = noedvendige, list(gruppe)
            elif noedvendige == bedst and valgt is not None:
                valgt += gruppe
        return valgt

    linje.spil_til(0, foretraek if fund else None)

    def falder(q, f):
        st = slutloeser.Stilling(skriv_haender(q['haender']), trumf, q['udspiller'], spilfoerer)
        return not st.mindst(i_alt - q['vundet'], frist=rest(), **{f['tilvalg']: f['saet']})

    skvis = indspil = None
    if 'skvis' in fund:
        f = fund['skvis']
        skvis = {'mod': f['mod'], 'stik': None, 'kort': None, 'farver': [], 'medTeknik': i_alt, 'udenTeknik': f['uden']}
        # Skvisstikket: det sidste stik efter P, hvor den skviste modspiller ikke kan bekende, og hvor tallet stadig
        # falder, hvis han må passe fra det stik og frem.
        for t in range(stik_foer_p, len(linje.stik)):
            q, stik = linje.stillinger[t], linje.stik[t]
            farve = stik['kort'][0][0]
            kan_ikke = [m for m in f['saet'] if m != stik['udspiller'] and not any(k[0] == farve for k in q['haender'][m])]
            if kan_ikke and falder(q, f):
                holdt = {k[0] for m in kan_ikke for k in q['haender'][m]}
                skvis.update(stik=t + 1, kort=stik['kort'][0], farver=[x for x in 'SHDC' if x in holdt])
    if 'indspil' in fund:
        f = fund['indspil']
        indspil = {'mod': f['mod'], 'stik': None, 'kort': None, 'medTeknik': i_alt, 'udenTeknik': f['uden']}

        def indspilskort(stik):
            """Det første kort, spilførersiden lagde i stikket."""
            start = PLADSER.index(stik['udspiller'])
            return next(k for n, k in enumerate(stik['kort']) if linje.er_spilfoerer(PLADSER[(start + n) % 4]))

        # Indspilsstikket: det sidste stik efter P, som modspilleren vinder (uden selv at have spillet ud) og derefter
        # skal spille ud fra, og hvor tallet stadig falder, hvis han må give udspillet fra sig fra det stik og frem.
        for t in range(stik_foer_p, len(linje.stik) - 1):
            stik = linje.stik[t]
            if stik['vinder'] in f['saet'] and stik['udspiller'] != stik['vinder'] and falder(linje.stillinger[t], f):
                indspil.update(stik=t + 1, kort=indspilskort(stik))
        # Er modspilleren allerede inde ved P, er han sat ind i stikket lige før.
        if indspil['stik'] is None and stik_foer_p and p['udspiller'] in f['saet']:
            foer = linje.stik[stik_foer_p - 1]
            if foer['udspiller'] != foer['vinder']:
                indspil.update(stik=stik_foer_p, kort=indspilskort(foer))

    kast_ind_skvis = bool(skvis and indspil and skvis['mod'] == indspil['mod'] and skvis['mod'] in PLADSER
                          and skvis['stik'] is not None and indspil['stik'] is not None
                          and skvis['stik'] < indspil['stik'])
    eliminering = _eliminering(linje, indspil, fund.get('indspil'))
    dyk, holdup = _dyk_og_holdup(linje, trumf)
    kryds = _krydstrumfning(linje, trumf)
    moenstre = {navn: find(linje, trumf) for navn, find in MOENSTRE}
    raad = _noeglebeslutninger(linje, trumf, stik_foer_p, skvis, indspil)
    raad['udspil'] = udspilsraad
    return {
        'maerker': [m for m, x in (('skvis', skvis), ('indspil', indspil),
                                   ('eliminering', eliminering), ('dyk', dyk), ('holdup', holdup),
                                   ('krydstrumfning', kryds),
                                   *moenstre.items()) if x],
        'teknik': {'beregnet': True, 'grund': None, 'udspilAntaget': antaget, 'stikFoerP': stik_foer_p,
                   'skvis': skvis, 'indspil': indspil, 'eliminering': eliminering,
                   'dyk': dyk, 'holdup': holdup, 'krydstrumfning': kryds, **moenstre,
                   'kastIndSkvis': kast_ind_skvis},
        'raad': raad,
        'linje': linje.stik,
    }


# Vindue 3: eliminering, dyk og hold-up

def _spillere(stik):
    """[(plads, kort)] i spillerækkefølge for et færdigt stik."""
    start = PLADSER.index(stik['udspiller'])
    return [(PLADSER[(start + n) % 4], k) for n, k in enumerate(stik['kort'])]


def _eliminering(linje, indspil, fund):
    """Eliminering mulig: indspillet er nødvendigt, og for hver indspillet modspiller findes en sidefarve, hvor han
    havde kort ved udspillet, er tom ved indspilsstikket, og spilførersiden har spillet mindst to kort i efter
    udspillet. Ikke bevist nødvendig (løseren når kun de sidste seks stik)."""
    if not indspil or indspil['stik'] is None:
        return None
    t = indspil['stik'] - 1
    start, nu = linje.stillinger[0]['haender'], linje.stillinger[t]['haender']
    spillet = {f: 0 for f in 'SHDC'}
    for stik in linje.stik[:t]:
        for p, k in _spillere(stik):
            if linje.er_spilfoerer(p):
                spillet[k[0]] += 1
    farver = set()
    for m in fund['saet']:
        e = {f for f in 'SHDC' if f != linje.trumf and any(k[0] == f for k in start[m])
             and not any(k[0] == f for k in nu[m]) and spillet[f] >= 2}
        if not e:
            return None
        farver |= e
    return {'mod': indspil['mod'], 'stik': indspil['stik'], 'farver': [f for f in 'SHDC' if f in farver],
            'medTeknik': indspil['medTeknik'], 'udenTeknik': indspil['udenTeknik']}


def _krydstrumfning(linje, trumf):
    """Krydstrumfning efter Franks regler (SPEC-postmortem-8): farvekontrakt, spilførersiden trækker ikke trumfen
    tidligt (en modspiller har trumf før stik 6), og hver af de to hænder vinder mindst to stik med trumf i en
    sidefarve. Mærket kræver ikke, at teknikken var nødvendig."""
    if trumf == 'NT' or len(linje.stillinger) < 6:
        return None
    side = linje.side
    ruf = {p: [] for p in side}
    for nr, stik in enumerate(linje.stik, 1):
        kort = dict(_spillere(stik))
        v = stik['vinder']
        if v in ruf and kort[v][0] == trumf and stik['kort'][0][0] != trumf:
            ruf[v].append(nr)
    modspillere = [p for p in PLADSER if p not in side]
    ude = linje.stillinger[5]['haender']
    if min(len(r) for r in ruf.values()) < 2 or not any(k[0] == trumf for p in modspillere for k in ude[p]):
        return None
    alle = sorted(nr for r in ruf.values() for nr in r)
    return {'stik': alle[0], 'antal': len(alle), 'medTeknik': sum(1 for s in linje.stik if s['vinder'] in side)}


# Mønstrene fra Franks noter (vindue 9). De læser kun linjen; ingen af dem beviser, at teknikken var nødvendig.

_HONNOER = 'JQKA'


def _stik(linje):
    """[(nr, stik, {plads: kort}, hænderne før stikket)]."""
    for nr, (stik, foer) in enumerate(zip(linje.stik, linje.stillinger), 1):
        yield nr, stik, dict(_spillere(stik)), foer['haender']


def _med(linje, nr, **felter):
    return {'stik': nr, **felter, 'medTeknik': sum(1 for s in linje.stik if s['vinder'] in linje.side)}


def _antal(haand, farve):
    return sum(1 for k in haand if k[0] == farve)


def _omvendt_trumfning(linje, trumf):
    """Den lange trumfhånd trumfer, til den er kortere end den korte, den korte trækker modpartens sidste trumf, og
    spilførersiden får flere trumfstik, end den lange hånd havde trumfer."""
    if trumf == 'NT':
        return None
    start = linje.stillinger[0]['haender']
    a, b = linje.side
    if _antal(start[a], trumf) == _antal(start[b], trumf):
        return None
    lang, kort = (a, b) if _antal(start[a], trumf) > _antal(start[b], trumf) else (b, a)
    modspillere = [p for p in PLADSER if p not in linje.side]
    trumfstik, ruf, foerste, traek = 0, 0, None, False
    for nr, stik, lagt, foer in _stik(linje):
        v, led = stik['vinder'], stik['kort'][0][0]
        if v in linje.side and lagt[v][0] == trumf:
            trumfstik += 1
        if lagt[lang][0] == trumf and led != trumf:
            ruf += 1
            foerste = foerste or nr
        efter = {p: _antal([k for k in foer[p] if k != lagt[p]], trumf) for p in PLADSER}
        if (ruf and led == trumf and v == kort and efter[lang] < _antal(foer[kort], trumf)
                and any(lagt[p][0] == trumf for p in modspillere) and not any(efter[p] for p in modspillere)):
            traek = True
    if not traek or trumfstik <= _antal(start[lang], trumf):
        return None
    return _med(linje, foerste)


def _taber_paa_taber(linje, trumf):
    """Et stik, modparten har, hvor tredje eller fjerde hånd hos spilfører er renonce, har trumf og i stedet kaster et
    kort i en anden sidefarve, der ikke er en vinder, og modparten får stikket."""
    if trumf == 'NT':
        return None
    for nr, stik, lagt, foer in _stik(linje):
        if stik['vinder'] in linje.side:
            continue
        orden = _spillere(stik)
        led = orden[0][1][0]
        for i in (2, 3):
            p, k = orden[i]
            if p not in linje.side or led == trumf or _antal(foer[p], led) or not _antal(foer[p], trumf):
                continue
            if _har_stikket(orden[:i], trumf)[0] in linje.side or k[0] in (trumf, led):
                continue
            if any(rang(x) > rang(k) for q in PLADSER if q != p for x in foer[q] if x[0] == k[0]):
                return _med(linje, nr)
    return None


def _undgaaelse(linje, trumf):
    """Trusselsfarven er udspillets. En modspiller (den farlige) har et kort i den, der er højere end spilførersidens,
    og makker har ingen; bagefter fører spilfører en anden sidefarve, som den ufarlige vinder, og den farlige får
    ingen stik efter at være blevet farlig."""
    t = linje.stik[0]['kort'][0][0]
    if t == trumf or linje.stik[0]['udspiller'] in linje.side:
        return None
    modspillere = [p for p in PLADSER if p not in linje.side]
    for farlig in modspillere:
        ufarlig = next(p for p in modspillere if p != farlig)
        fra = None
        for nr, stik, lagt, foer in _stik(linje):
            egne = [rang(k) for p in linje.side for k in foer[p] if k[0] == t]
            er_farlig = (nr > 1 and not _antal(foer[ufarlig], t)
                         and sum(k[0] == t and rang(k) > max(egne, default=-1) for k in foer[farlig]) >= 2
                         and (trumf == 'NT' or all(_antal(foer[p], t) or not _antal(foer[p], trumf) for p in linje.side)))
            if er_farlig and fra is None:
                fra = nr
            if (fra is not None and nr >= fra and stik['udspiller'] in linje.side and stik['vinder'] == ufarlig
                    and stik['kort'][0][0] not in (t, trumf)
                    and not any(s['vinder'] == farlig for s in linje.stik[fra - 1:])):
                return _med(linje, nr)
    return None


def _trumfkup(linje, trumf):
    """Slutspillet (stik 11-13): den ene spilførerhånd spiller en sidefarve, den har ingen trumf til, modspilleren
    imellem må trumfe og overtrumfes; han havde en trumfhonnør, og den overtrumfende hånd har trumfet før og forkortet
    sig selv, mens den havde flere trumf end modspilleren."""
    if trumf == 'NT':
        return None
    for nr, stik, lagt, foer in _stik(linje):
        orden = _spillere(stik)
        (fra, ud), (mod, m), (bag, b) = orden[0], orden[1], orden[2]
        if (nr < 11 or fra not in linje.side or ud[0] == trumf or _antal(foer[fra], trumf)
                or mod in linje.side or m[0] != trumf or b[0] != trumf or stik['vinder'] != bag):
            continue
        laengere = False
        for tidligere, s, gl, haender in _stik(linje):
            if tidligere >= nr:
                break
            if (_antal(haender[bag], trumf) > _antal(haender[mod], trumf)
                    and any(k[0] == trumf and k[1] in _HONNOER for k in haender[mod])):
                laengere = True
            if laengere and gl[bag][0] == trumf and s['kort'][0][0] != trumf:
                return _med(linje, nr)
    return None


def _mortons_fork(linje, trumf):
    """Et lille kort op mod en konge eller dame, single eller anden, hos makker; modspilleren imellem har esset, og
    begge hans valg (es eller småt) giver samme DD-stik. Dykker han, forsvinder spilførers sidste taber i farven uden at
    give et stik væk; stikker han, kastes der senere et kort på farven."""
    for tr in linje.traek:
        if tr['givet'] or len(tr['igang']) != 1 or tr['haand'] in linje.side:
            continue
        fra, lagt = tr['igang'][0]
        f = lagt[0]
        makker = PLADSER[(PLADSER.index(fra) + 2) % 4]
        mine = [k for k in tr['haender'][tr['haand']] if k[0] == f]
        hos = [k for k in tr['haender'][makker] if k[0] == f]
        if (fra not in linje.side or f == trumf or rang(lagt) > 8 or f + 'A' not in mine or len(mine) < 2
                or len(hos) > 2 or not any(k[1] in 'KQ' for k in hos)):
            continue
        v = tr['vaerdier']
        if all(v[k] != v[f + 'A'] for k in mine if k != f + 'A'):
            continue
        nr = tr['stik']
        senere = linje.stik[nr:]
        if tr['kort'] == f + 'A':
            vaek = any(s['kort'][0][0] == f and any(p in linje.side and k[0] not in (f, trumf) for p, k in _spillere(s))
                       for s in senere)
        else:
            rest = [k for p in (fra, makker) for k in tr['haender'][p] if k[0] == f and k != lagt]
            vaek = bool(rest) and not any(s['vinder'] not in linje.side and s['kort'][0][0] == f for s in senere)
        if vaek:
            return _med(linje, nr)
    return None


# Modspillets mønstre (vindue 10, SPEC-postmortem-10-modspilsmoenstre.md). Merrimac, Deschapelles, krokodillekup og
# afblokering kræver, at kortet er det eneste, der holder dobbeltdummys tal; de to trumfmønstre læses kun af linjen.

def _makker(plads):
    return PLADSER[(PLADSER.index(plads) + 2) % 4]


def _kun_kortet(tr):
    """Modspillerens kort er det eneste (sammen med de ligeværdige kort ved siden af det), der holder DD-tallet."""
    if tr['givet'] or len(tr['muligheder']) < 2:
        return False
    v = tr['vaerdier']
    bedst = min(v.values())
    return v[tr['kort']] == bedst and sum(v[g[0]] == bedst for g in tr['muligheder']) == 1


def _trumfforfremmelse(linje, trumf):
    """En modspiller spiller en sidefarve, makker trumfer med 9 eller højere, spilførersiden overtrumfer med es, konge
    eller dame, og modspillet får senere et stik med en trumf."""
    if trumf == 'NT':
        return None
    for nr, stik, lagt, _ in _stik(linje):
        u, v = stik['udspiller'], stik['vinder']
        if u in linje.side or stik['kort'][0][0] == trumf or v not in linje.side:
            continue
        m, over = lagt[_makker(u)], lagt[v]
        if (m[0] == trumf and rang(m) >= rang(trumf + '9') and over[0] == trumf and over[1] in 'AKQ'
                and any(s['vinder'] not in linje.side and dict(_spillere(s))[s['vinder']][0] == trumf
                        for s in linje.stik[nr:])):
            return _med(linje, nr)
    return None


def _trumfpres(linje, trumf):
    """Modspillerne spiller den samme sidefarve, så den lange trumfhånd trumfer mindst to gange, og en modspiller har
    derefter flere trumf end den; `stik` er den første af trumfningerne."""
    if trumf == 'NT':
        return None
    start = linje.stillinger[0]['haender']
    lang = max(linje.side, key=lambda p: _antal(start[p], trumf))
    ruf = {}
    for nr, stik, lagt, foer in _stik(linje):
        led = stik['kort'][0][0]
        if stik['udspiller'] in linje.side or led == trumf or stik['vinder'] != lang or lagt[lang][0] != trumf:
            continue
        ruf.setdefault(led, []).append(nr)
        efter = {p: _antal(foer[p], trumf) - (lagt[p][0] == trumf) for p in PLADSER}
        if len(ruf[led]) >= 2 and any(efter[p] > efter[lang] for p in PLADSER if p not in linje.side):
            return _med(linje, ruf[led][0])
    return None


def _ofret_honnoer(linje, trumf):
    """(navn, stik) for hver konge uden damen eller dame uden knægten og kongen, en modspiller spiller ud i en
    sidefarve med mindst to kort, når spilførersiden har esset, og kun det kort holder tallet. Merrimac: bordets es tager stikket, og
    bordet har en anden sidefarve på mindst fire kort. Ellers Deschapelles, når makker senere vinder et stik i farven;
    det tæller også, når esset holdes tilbage."""
    for tr in linje.traek:
        fra, kort, nr = tr['haand'], tr['kort'], tr['stik']
        f = kort[0]
        if tr['igang'] or nr == 1 or fra in linje.side or f == trumf or kort[1] not in 'KQ':
            continue
        egne = tr['haender'][fra]
        es = next((p for p in linje.side if f + 'A' in tr['haender'][p]), None)
        if (es is None or _antal(egne, f) < 2 or f + {'K': 'Q', 'Q': 'J'}[kort[1]] in egne
                or [kort] not in tr['muligheder'] or not _kun_kortet(tr)):
            continue
        stik = linje.stik[nr - 1]
        lang = any(_antal(tr['haender'][es], g) >= 4 for g in 'SHDC' if g not in (f, trumf))
        if es == _makker(linje.spilfoerer) and lang and dict(_spillere(stik))[es] == f + 'A':
            yield 'merrimac', nr
        elif any(s['vinder'] == _makker(fra) and dict(_spillere(s))[_makker(fra)][0] == f for s in linje.stik[nr:]):
            yield 'deschapelles', nr


def _merrimac(linje, trumf):
    return next((_med(linje, nr) for navn, nr in _ofret_honnoer(linje, trumf) if navn == 'merrimac'), None)


def _deschapelles(linje, trumf):
    return next((_med(linje, nr) for navn, nr in _ofret_honnoer(linje, trumf) if navn == 'deschapelles'), None)


def _paa_makkers_stik(linje, trumf):
    """(navn, stik), når en modspiller lægger en honnør på et stik, makker har, i farven, og kun den holder tallet.
    Krokodillekup: den overtager makkers single honnør. Afblokering: es, konge eller dame fra mindst to kort, selv om
    et mindre kort lader makker beholde stikket."""
    for tr in linje.traek:
        p, kort = tr['haand'], tr['kort']
        if p in linje.side or len(tr['igang']) < 2 or not _kun_kortet(tr):
            continue
        hvem, bedste = _har_stikket(tr['igang'], trumf)
        f = tr['igang'][0][1][0]
        if hvem != _makker(p) or kort[0] != f or bedste[0] != f:
            continue
        mine = [k for k in tr['haender'][p] if k[0] == f]
        single = not any(k[0] == f and k != bedste for k in tr['haender'][hvem])
        if rang(kort) > rang(bedste) and bedste[1] in 'KQJ' and single:
            yield 'krokodillekup', tr['stik']
        elif (kort[1] in 'AKQ' and kort != min(mine, key=rang) and _sikker(tr, bedste, trumf, linje.side)):
            yield 'afblokering', tr['stik']


def _krokodillekup(linje, trumf):
    return next((_med(linje, nr) for navn, nr in _paa_makkers_stik(linje, trumf) if navn == 'krokodillekup'), None)


def _afblokering(linje, trumf):
    return next((_med(linje, nr) for navn, nr in _paa_makkers_stik(linje, trumf) if navn == 'afblokering'), None)


MOENSTRE = (('omvendtTrumfning', _omvendt_trumfning), ('taberPaaTaber', _taber_paa_taber),
            ('undgaaelse', _undgaaelse), ('trumfkup', _trumfkup), ('mortonsFork', _mortons_fork),
            ('trumfforfremmelse', _trumfforfremmelse), ('trumfpres', _trumfpres), ('merrimac', _merrimac),
            ('deschapelles', _deschapelles), ('krokodillekup', _krokodillekup), ('afblokering', _afblokering))


def _sikker(tr, kort, trumf, side):
    """Vinder kortet stikket, uanset hvad de modspillere, der endnu ikke har spillet, lægger? Et kort, som kun
    vinder, fordi modparten bagved ikke har et højere, tæller ikke som en mulighed for at vinde (kongen foran esset)."""
    spillet = {p for p, _ in tr['igang']} | {tr['haand']}
    for m in PLADSER:
        if m in spillet or (m in side) == (tr['haand'] in side):
            continue
        hand = tr['haender'][m]
        farve = tr['igang'][0][1][0]
        lovlige = [k for k in hand if k[0] == farve] or hand
        if any(_slaar(k, kort, trumf) for k in lovlige):
            return False
    return True


def _dyk_og_holdup(linje, trumf):
    """Dyk og hold-up på linjen: et valg, hvor spilleren kan vinde stikket, og kun at lade være holder DD-tallet.
    Hold-up i et stik ledet af modparten, dyk i et stik ledet af egen side. Det første stik vises, `antal` er alle."""
    ud = {'dyk': None, 'holdup': None}
    side = linje.side
    for tr in linje.traek:
        if tr['givet'] or not tr['igang']:
            continue
        v, muligheder = tr['vaerdier'], tr['muligheder']
        spilfoerer = tr['haand'] in side
        tal = [v[g[0]] for g in muligheder]
        bedst = max(tal) if spilfoerer else min(tal)
        holder = [g for g, x in zip(muligheder, tal) if x == bedst]
        if len(holder) == len(muligheder) or not _dyk(tr, muligheder, holder, trumf, side):
            continue
        plads, bedste = _har_stikket(tr['igang'], trumf)
        vindere = [x for g, x in zip(muligheder, tal) if _slaar(g[0], bedste, trumf)]
        if not any(_slaar(g[0], bedste, trumf) and _sikker(tr, g[0], trumf, side) for g in muligheder):
            continue        # intet af de kort, der slår stikket nu, vinder det sikkert
        hvis_vundet = max(vindere) if spilfoerer else min(vindere)
        navn = 'holdup' if (tr['igang'][0][0] in side) != spilfoerer else 'dyk'
        if ud[navn] is None:
            ud[navn] = {'side': 'spilfoering' if spilfoerer else 'modspil', 'antal': 0, 'stik': tr['stik'],
                        'haand': tr['haand'], 'kort': tr['kort'], 'farve': tr['igang'][0][1][0],
                        'medTeknik': bedst, 'udenTeknik': hvis_vundet}
        ud[navn]['antal'] += 1
    return ud['dyk'], ud['holdup']


# Nøglebeslutninger

def _slaar(kort, bedste, trumf):
    if kort[0] == bedste[0]:
        return rang(kort) > rang(bedste)
    return kort[0] == trumf


def _har_stikket(igang, trumf):
    bedst = igang[0]
    for plads, kort in igang[1:]:
        if _slaar(kort, bedst[1], trumf):
            bedst = (plads, kort)
    return bedst


def _triviel(tr, trumf, spilfoerer_side):
    """Den eneste rigtige mulighed er at bekende med det eneste kort, der vinder stikket, eller at trumfe et stik,
    der ellers tabes."""
    if not tr['igang']:
        return False
    plads, bedst = _har_stikket(tr['igang'], trumf)
    if (plads in spilfoerer_side) == (tr['haand'] in spilfoerer_side):
        return False        # makker har stikket
    kort = tr['kort']
    if not _slaar(kort, bedst, trumf):
        return False
    if kort[0] == tr['igang'][0][1][0]:
        return not any(_slaar(g[0], bedst, trumf) for g in tr['muligheder'] if kort not in g)
    return True             # trumfning af et stik, modparten har


def _topvinder(tr, kort, trumf, side):
    """Vinder kortet stikket som udspil, uanset hvad modparten lægger? (Farvens højeste kort hos modparten er
    lavere, og ingen af dem kan trumfe.)"""
    for m in PLADSER:
        if (m in side) == (tr['haand'] in side):
            continue
        i_farven = [k for k in tr['haender'][m] if k[0] == kort[0]]
        if i_farven:
            if any(rang(k) > rang(kort) for k in i_farven):
                return False
        elif trumf not in ('NT', kort[0]) and any(k[0] == trumf for k in tr['haender'][m]):
            return False
    return True


def _dyk(tr, muligheder, holder, trumf, side):
    """Valget mellem at vinde stikket og at dykke (frafald og hold-up): modparten har stikket, spilleren bekender og
    kan stikke over, og kun det at lade være holder DD-tallet. Det tæller, uanset hvor mange små kort hånden har."""
    if not tr['igang'] or tr['kort'][0] != tr['igang'][0][1][0]:
        return False
    plads, bedst = _har_stikket(tr['igang'], trumf)
    if (plads in side) == (tr['haand'] in side):
        return False        # makker har stikket
    vinder = [g for g in muligheder if _slaar(g[0], bedst, trumf)]
    dykker = [g for g in muligheder if not _slaar(g[0], bedst, trumf)]
    return bool(vinder and dykker) and not any(g in holder for g in vinder) and any(g in holder for g in dykker)


def _noeglebeslutninger(linje, trumf, stik_foer_p, skvis, indspil):
    """Et kort på linjen er en nøglebeslutning, når spilleren har mindst tre muligheder (kort på samme hånd regnes som
    ét, når intet kort uden for hånden ligger imellem dem), kun én holder DD-tallet, og den ikke er triviel. Med
    præcis to muligheder kun, når kortet hører til et mærke. Dertil (Franks ændringer 14. november 2026):

    - et dyk tæller altid, når kun det holder DD-tallet (`_dyk`), også med to muligheder eller flere små kort;
    - i udspil tæller et kort kun, når det ikke er en topvinder, eller når mindst ét andet kort også vinder stikket.
    """
    side = linje.side
    vindere = {n + 1: s['vinder'] for n, s in enumerate(linje.stik)}

    def maerke(tr):
        if tr['haand'] not in side:
            return None
        if skvis and skvis['stik'] is not None:
            if tr['stik'] == skvis['stik'] and not tr['igang']:
                return 'skvis'      # skviskortet
            if stik_foer_p < tr['stik'] < skvis['stik'] and vindere[tr['stik']] not in side:
                return 'skvis'      # tællingen rettes ved at afgive et stik
        if indspil and tr['stik'] == indspil['stik'] and tr['kort'] == indspil['kort']:
            return 'indspil'       # indspilskortet
        return None

    ud = {'spilfoering': [], 'modspil': []}
    for tr in linje.traek:
        if tr['givet']:
            continue
        v, muligheder = tr['vaerdier'], tr['muligheder']
        spilfoerer = tr['haand'] in side
        tal = [v[g[0]] for g in muligheder]
        bedst = max(tal) if spilfoerer else min(tal)
        holder = [g for g, x in zip(muligheder, tal) if x == bedst]
        if len(holder) == len(muligheder):
            continue
        m = maerke(tr)
        if _dyk(tr, muligheder, holder, trumf, side):
            pass
        elif len(holder) != 1:
            continue
        elif len(muligheder) == 2:
            if m is None:
                continue
        elif _triviel(tr, trumf, side):
            continue
        if not tr['igang'] and _topvinder(tr, tr['kort'], trumf, side) and not any(
                _topvinder(tr, g[-1], trumf, side) for g in muligheder if tr['kort'] not in g):
            continue        # en topvinder i udspil, og intet andet kort vinder stikket
        andre = sorted(((g, x) for g, x in zip(muligheder, tal) if x != bedst),
                       key=lambda gx: gx[1] if spilfoerer else -gx[1])    # de dyreste først
        ud['spilfoering' if spilfoerer else 'modspil'].append({
            'stik': tr['stik'], 'haand': tr['haand'], 'kort': tr['kort'], 'dd': bedst, 'maerke': m,
            'alternativer': [{'kort': g, 'dd': x} for g, x in andre[:2]],
        })
    for liste in ud.values():
        liste.sort(key=lambda n: (n['maerke'] is None, n['stik']))
        del liste[HOEJST:]
    return ud
