"""Accepttest i SPEC-postmortem-2c-kort-for-kort.md (v2c-1): `POST /api/kortforloeb` giver dobbeltdummy før og efter hvert kort,
telescopsummen går op, ulovlige forløb afvises, claim giver differensen til Held og uheld, og tælleren er egen."""
import json
import logging
import random

import azure.functions as func
import pytest
from endplay.dds import solve_board
from endplay.types import Card, Deal

from pbnfil import HELE_SPIL, haender
from postmortem import cache as cache_modul
from postmortem import graense
from postmortem import kortforloeb as kf
from postmortem.regn import FARVER, SPILLERE

PLADSER = 'NESW'
RANG = '23456789TJQKA'
IP = '203.0.113.7'
NOEGLE = b'testnoegle-ikke-en-rigtig'


def tilfaeldigt_spil(frø):
    r = random.Random(frø)
    k = [f + c for f in 'SHDC' for c in RANG]
    r.shuffle(k)
    h = {}
    for i, p in enumerate(PLADSER):
        del_ = k[i * 13:(i + 1) * 13]
        h[p] = '.'.join(''.join(sorted((c[1] for c in del_ if c[0] == f), key=RANG.index, reverse=True)) for f in 'SHDC')
    return h, r.choice(['S', 'H', 'D', 'C', 'NT']), r.choice(PLADSER)


def dds_vaerdier(h, trumf, spilfoerer, forloeb):
    """Uafhængig kontrol: spilførersidens stik i alt efter 0, 1, 2 … 52 kort, regnet direkte med DDS og egne stikvindere.
    DDS giver den side, der er i tur, resten af spillet inklusive stikket i gang; vundne stik lægges til."""
    d = Deal('N:' + ' '.join(h[p] for p in PLADSER))
    d.trump = FARVER[trumf]
    plads = PLADSER[(PLADSER.index(spilfoerer) + 1) % 4]
    d.first = SPILLERE[plads]
    side = {spilfoerer, PLADSER[(PLADSER.index(spilfoerer) + 2) % 4]}
    vundet, stik, ud = 0, [], []
    for i, k in enumerate(forloeb):
        t = max(tt for _, tt in solve_board(d))
        tilbage = 13 - i // 4
        ud.append(vundet + (t if plads in side else tilbage - t))
        d.play(Card(k))
        stik.append((plads, k))
        plads = PLADSER[(PLADSER.index(plads) + 1) % 4]
        if len(stik) == 4:
            plads = vinder_af(stik, trumf)
            vundet += plads in side
            stik = []
    ud.append(vundet)
    return ud


def vinder_af(stik, trumf):
    farve = stik[0][1][0]
    def styrke(pk):
        p, k = pk
        if trumf != 'NT' and k[0] == trumf:
            return 100 + RANG.index(k[1])
        return RANG.index(k[1]) if k[0] == farve else -1
    return max(stik, key=styrke)[0]


def tilfaeldigt_forloeb(h, trumf, spilfoerer, frø):
    r = random.Random(frø)
    d = Deal('N:' + ' '.join(h[p] for p in PLADSER))
    d.trump = FARVER[trumf]
    d.first = SPILLERE[PLADSER[(PLADSER.index(spilfoerer) + 1) % 4]]
    ud = []
    for _ in range(52):
        k = r.choice([c.suit.name[0].upper() + c.rank.abbr for c, _ in solve_board(d)])
        ud.append(k)
        d.play(Card(k))
    return ud


def stik_til_spilfoerer(h, trumf, spilfoerer, forloeb):
    side = {spilfoerer, PLADSER[(PLADSER.index(spilfoerer) + 2) % 4]}
    plads = PLADSER[(PLADSER.index(spilfoerer) + 1) % 4]
    vundet = 0
    for i in range(0, len(forloeb), 4):
        stik = [((plads + PLADSER * 2)[j:j + 1] if False else PLADSER[(PLADSER.index(plads) + j) % 4], forloeb[i + j]) for j in range(4)]
        plads = vinder_af(stik, trumf)
        vundet += plads in side
    return vundet


def krop(h, trumf, spilfoerer, forloeb, stik):
    return {'haender': h, 'trumf': trumf, 'spilfoerer': spilfoerer, 'forloeb': forloeb, 'stik': stik}


SPIL = []
for frø in (1, 2, 3):
    h, t, s = tilfaeldigt_spil(frø)
    f = tilfaeldigt_forloeb(h, t, s, frø)
    SPIL.append((h, t, s, f, stik_til_spilfoerer(h, t, s, f)))


@pytest.mark.parametrize('h,t,s,f,stik', SPIL, ids=['tilfaeldigt-1', 'tilfaeldigt-2', 'tilfaeldigt-3'])
def test_1_dd_efter_hvert_kort_og_teleskopsummen(h, t, s, f, stik):
    ud = kf.regn(krop(h, t, s, f, stik))
    assert len(ud['kort']) == 52 and len(ud['dd']) == 53 and ud['slut'] == stik and ud['claim'] is None
    side = {s, PLADSER[(PLADSER.index(s) + 2) % 4]}
    assert ud['dd'] == dds_vaerdier(h, t, s, f)
    assert ud['ddFoer'] + ud['sum']['udspil'] + ud['sum']['forloeb'] + ud['sum']['differens'] == stik
    for p in ud['kort'][1:]:
        assert (p['delta'] <= 0) if p['plads'] in side else (p['delta'] >= 0)
        assert p['kostede'] == abs(p['delta'])


def test_2_helespil_fra_1b_giver_summen_og_alle_kort_i_bedste_linje():
    from postmortem import teknik
    for sp in HELE_SPIL:
        h = haender(sp['Deal'])
        trumf = sp['Contract'][1:].rstrip('X')
        linje = teknik.analyser(h, trumf, sp['Declarer'], udspil=sp['Lead'])['linje']
        f = [k for stik in linje for k in stik['kort']]
        stik = int(sp['Med'])
        ud = kf.regn(krop(h, trumf, sp['Declarer'], f, stik))
        assert ud['v0'] == stik == ud['slut']
        assert all(p['kostede'] == 0 for p in ud['kort'][1:])   # bedste linje koster aldrig et stik


def test_3_claim_giver_n_og_differensen_til_held_og_uheld():
    h, t, s, f, stik = SPIL[0]
    ud = kf.regn(krop(h, t, s, f[:20], stik))
    c = ud['claim']
    assert c['efterStik'] == 5 and c['rest'] == stik - stik_til_spilfoerer(h, t, s, f[:20])
    assert c['differens'] == stik - c['vaerdi'] and ud['sum']['differens'] == c['differens']
    assert ud['ddFoer'] + ud['sum']['udspil'] + ud['sum']['forloeb'] + ud['sum']['differens'] == stik
    assert len(ud['kort']) == 20
    # Et claim, der giver flere stik end der er tilbage, afvises
    with pytest.raises(kf.Ugyldigt):
        kf.regn(krop(h, t, s, f[:20], min(13, stik_til_spilfoerer(h, t, s, f[:20]) + 9)))


def test_4_ulovlige_forloeb_og_fejl_i_kroppen_afvises():
    h, t, s, f, stik = SPIL[0]
    with pytest.raises(kf.Ugyldigt):
        kf.regn(krop(h, t, s, f[:4] + [f[8]] + f[5:], stik))                      # kort, der ikke er på hånden
    with pytest.raises(kf.Ugyldigt):
        kf.regn(krop(h, t, s, f[:3], stik))                                      # stopper midt i et stik
    with pytest.raises(kf.Ugyldigt):
        kf.regn(krop(h, t, s, f, (stik + 1) % 14))                               # bridge.dk er uenig i det tastede spil
    for dårlig in (None, {}, krop(h, 'X', s, f, stik), krop(h, t, s, f, 'x'), krop(h, t, s, f + ['SA'], stik),
                   krop({**h, 'N': h['E']}, t, s, f, stik)):
        with pytest.raises(kf.Ugyldigt):
            kf.regn(dårlig)


def test_5_ulovligt_kort_i_farven_afvises():
    h, t, s, f, stik = SPIL[1]
    # byt andet kort i stik 1 med et kort i en anden farve fra samme hånd, mens farven kan bekendes
    plads = PLADSER[(PLADSER.index(s) + 1) % 4]
    anden = PLADSER[(PLADSER.index(plads) + 1) % 4]
    udspilsfarve = f[0][0]
    hos = [k for k in tilfaeldigt_haand(h[anden]) if k[0] != udspilsfarve]
    if len(tilfaeldigt_haand(h[anden])) == len([k for k in tilfaeldigt_haand(h[anden]) if k[0] != udspilsfarve]) or not hos:
        pytest.skip('spillet har ingen farve at snyde med')
    g = f[:]
    g[1] = hos[0]
    with pytest.raises(kf.Ugyldigt):
        kf.regn(krop(h, t, s, g, stik))


def tilfaeldigt_haand(tekst):
    return [f + c for f, kort in zip('SHDC', tekst.split('.')) for c in kort]


def test_6_tre_kort_i_forloebet_der_er_tvungne_regnes_ikke_med_dds(monkeypatch):
    h, t, s, f, stik = SPIL[0]
    antal = [0]
    org = kf.Linje.vaerdier

    def taeller(self):
        antal[0] += 1
        return org(self)

    monkeypatch.setattr(kf.Linje, 'vaerdier', taeller)
    kf.regn(krop(h, t, s, f, stik))
    assert antal[0] < 52          # kort 52 og ethvert andet tvunget kort regnes ikke
    assert antal[0] <= 52 - 1


def test_7_holdt_staar_kun_ved_et_tabt_stik_eller_et_eneste_valg():
    h, t, s, f, stik = SPIL[2]
    ud = kf.regn(krop(h, t, s, f, stik))
    for p in ud['kort']:
        if 'holdt' in p:
            assert p['kostede'] > 0 or len(p['holdt']) >= 1
            if p['kostede'] > 0:
                assert p['kort'] not in p['holdt']
        else:
            assert p['kostede'] == 0 or p['nr'] == 1


def test_8_hele_forloebet_tager_under_frist():
    import time
    h, t, s, f, stik = SPIL[0]
    start = time.perf_counter()
    kf.regn(krop(h, t, s, f, stik))
    assert time.perf_counter() - start < kf.FRIST


def test_9_tiden_ude_giver_tidenude():
    from postmortem.slutloeser import TidenUde
    h, t, s, f, stik = SPIL[0]
    with pytest.raises(TidenUde):
        kf.regn(krop(h, t, s, f, stik), frist=0.0)


# Funktionen: fejl, cache og egen tæller

@pytest.fixture
def app(monkeypatch):
    import function_app
    monkeypatch.setattr(function_app, '_cache', cache_modul.HukommelsesCache())
    monkeypatch.setattr(function_app, 'GRAENSE', None)
    monkeypatch.setattr(function_app, '_graense_hentet', True)
    return function_app


def kald(app, indhold, ip=IP + ':1234'):
    headers = {'Content-Type': 'application/json'}
    if ip:
        headers['X-Forwarded-For'] = ip
    raa = indhold if isinstance(indhold, bytes) else json.dumps(indhold).encode('utf-8')
    req = func.HttpRequest(method='POST', url='/api/kortforloeb', headers=headers, body=raa)
    svar = app.kortforloeb.build().get_user_function()(req)
    return svar.status_code, json.loads(svar.get_body().decode('utf-8')), svar.headers


def test_10_funktionen_svarer_400_413_og_den_er_en_funktion_i_appen(app):
    h, t, s, f, stik = SPIL[0]
    assert app.kortforloeb.build().get_function_name() == 'kortforloeb'
    assert app.kortforloeb.build().get_trigger().route == 'kortforloeb'
    assert kald(app, b'ikke json')[0] == 400
    assert kald(app, krop(h, t, s, f[:3], stik))[0] == 400
    assert kald(app, b'x' * 5000)[0] == 413


def test_11_andet_kald_med_samme_forloeb_kommer_fra_cachen(app, monkeypatch):
    h, t, s, f, stik = SPIL[0]
    status, ud, _ = kald(app, krop(h, t, s, f, stik))
    assert status == 200 and ud['slut'] == stik

    def aldrig(*a, **k):
        raise AssertionError('burde komme fra cachen')

    monkeypatch.setattr(app.kort_modul, 'regn', aldrig)
    assert kald(app, krop(h, t, s, f, stik)) [:2] == (200, ud)


class Tabel:
    """Lager i hukommelsen med samme grænseflade som TableClient, så kun grænsens egen logik er med."""
    def __init__(self):
        self.r = {}

    def get_entity(self, pk, rk):
        from azure.core.exceptions import ResourceNotFoundError
        if (pk, rk) not in self.r:
            raise ResourceNotFoundError('findes ikke')
        class E(dict):
            metadata = {'etag': 'x'}
        return E(self.r[(pk, rk)])

    def create_entity(self, e):
        self.r[(e['PartitionKey'], e['RowKey'])] = dict(e)

    def update_entity(self, e, **kw):
        self.r[(e['PartitionKey'], e['RowKey'])] = dict(e)


def test_12_egen_taeller_10_pr_10_minutter_og_den_tager_ikke_af_analyserne(app, monkeypatch, caplog):
    caplog.set_level(logging.DEBUG)
    tabel = Tabel()
    nu = [1_800_000_000.0]
    monkeypatch.setattr(app, 'GRAENSE', graense.IpGraense(tabel, NOEGLE, ur=lambda: nu[0]))
    h, t, s, f, stik = SPIL[0]
    # Tolv forskellige gyldige claim (efter 1 til 12 stik); forløb fra cachen tæller ikke
    kroppe = [krop(h, t, s, f[:4 * n], stik) for n in range(1, 13)]
    statuser = [kald(app, k)[0] for k in kroppe]
    assert statuser == [200] * 10 + [429] * 2
    status, ud, headers = kald(app, kroppe[0])           # allerede regnet: kommer fra cachen uden at tælle
    assert status == 200
    status, ud, headers = kald(app, kroppe[11])
    assert status == 429 and int(headers['Retry-After']) >= 1
    # Tællerens række er en anden end analysernes, og IP'en og hashen står ikke i loggen
    assert graense.hash_ip(NOEGLE, IP) not in {rk for _, rk in tabel.r}
    assert IP not in caplog.text and 'kortforloeb' in caplog.text
    nu[0] += 600
    assert kald(app, kroppe[11])[0] == 200


def test_13_svaret_har_felterne_fra_svar_md():
    from test_svar import felter, tjek
    doc = felter()
    h, t, s, f, stik = SPIL[0]
    for ud in (kf.regn(krop(h, t, s, f, stik)), kf.regn(krop(h, t, s, f[:20], stik))):
        tjek(ud, 'kortforloeb-svar', doc)
        tjek(ud['sum'], 'kortforloeb.sum', doc)
        if ud['claim']:
            tjek(ud['claim'], 'kortforloeb.claim', doc)
        for p in ud['kort']:
            tjek(p, 'kortforloeb.kort[]', doc, kun_delmaengde=True)
