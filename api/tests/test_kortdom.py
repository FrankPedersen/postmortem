"""SPEC-postmortem-6-kortdom.md, accepttest 1–3."""
import json
import random

import azure.functions as func
import pytest
from endplay.dds import solve_board
from endplay.types import Deal

import function_app
from postmortem import cache as cache_modul
from postmortem import graense as graense_modul
from postmortem import kortdom
from postmortem.linje import PLADSER, Linje, laes_haender

HAENDER = {'N': 'KJ74.J8.AKJ5.AQ6', 'E': 'A.AQT94.82.KT932', 'S': 'Q532.763.T93.875', 'W': 'T986.K52.Q764.J4'}
KROP = {'haender': HAENDER, 'trumf': 'H', 'spilfoerer': 'S', 'forloeb': ['HK', 'H8', 'HT', 'H3'], 'side': 'NS'}


def tilfaeldigt_forloeb(haender, trumf, spilfoerer, antal, frø):
    rnd = random.Random(frø)
    l = Linje(haender, trumf, spilfoerer, PLADSER[(PLADSER.index(spilfoerer) + 1) % 4])
    forloeb = []
    for _ in range(antal):
        k = rnd.choice(l.lovlige(l.i_tur))
        forloeb.append(k)
        l.spil_kort(k)
    return forloeb


def test_kun_parrets_kort_med_et_valg():
    ud = kortdom.regn(KROP, antal=20)
    assert [k['plads'] for k in ud['kort']] == ['N', 'S']
    n = ud['kort'][0]
    assert n['giv'] == 20 and all(len(v['stik']) == 20 for v in n['valg'])
    assert sorted(c for v in n['valg'] for c in v['kort']) == ['H8', 'HJ']


def test_samme_forespoergsel_giver_samme_svar():
    assert kortdom.regn(KROP, antal=20) == kortdom.regn(dict(KROP), antal=20)


@pytest.mark.parametrize('frø', [1, 2])
def test_tallene_er_dds_naar_de_skjulte_kort_er_de_rigtige(monkeypatch, frø):
    """Med de rigtige hænder som eneste fordeling skal hvert muligt kort have DDS' tal (egne stikvindere)."""
    forloeb = tilfaeldigt_forloeb(HAENDER, 'H', 'S', 52, frø)
    virkelige = {}

    def rigtige(rnd, skjulte, usete, antal_pr, renonce, spillet, krav, antal=1):
        return [{p: [c for c in virkelige['l'].haender[p]] for p in skjulte}]

    gammel = kortdom.Linje

    def linje(*a):
        virkelige['l'] = gammel(*a)
        return virkelige['l']

    monkeypatch.setattr(kortdom, 'Linje', linje)
    monkeypatch.setattr(kortdom, 'fordel', rigtige)
    ud = kortdom.regn({**KROP, 'forloeb': forloeb})
    facit = Linje(HAENDER, 'H', 'S', 'W')
    efter = {k['nr']: k for k in ud['kort']}
    for i, c in enumerate(forloeb):
        if i + 1 in efter:
            v = facit.vaerdier()
            for valg in efter[i + 1]['valg']:
                assert int(valg['stik'], 16) == v[valg['kort'][0]], (i + 1, valg)
        facit.spil_kort(c)


def test_fordelingerne_holder_renoncer_og_krav():
    usete = laes_haender(HAENDER)['E'] + laes_haender(HAENDER)['W']
    krav = kortdom._krav({'E': {'hp': [10, 16], 'H': [4, 13]}})
    giv = kortdom.fordel(random.Random(1), ['E', 'W'], usete, {'E': 13, 'W': 13}, {p: set() for p in PLADSER} | {'W': {'C'}},
                         {p: [] for p in PLADSER}, krav, antal=50)
    for g in giv:
        assert len(g['E']) == len(g['W']) == 13 and sorted(g['E'] + g['W']) == sorted(usete)
        assert not any(k[0] == 'C' for k in g['W'])
        assert 10 <= sum(kortdom.HP.get(k[1], 0) for k in g['E']) <= 16
        assert sum(k[0] == 'H' for k in g['E']) >= 4


def test_knibning_der_taber_har_bedre_snit_end_at_tage_esset():
    """Bordet har ♠A-Q, og kongen sidder bag saksen. Damen (knibningen) har det bedste snit på det, spilfører ser, men
    koster et stik på de rigtige kort: det er Uheld og ikke Fejl."""
    haender = {'N': 'AQ.A632.A32.A432', 'E': 'K.987.T9876.JT98', 'S': '532.K54.K54.K765', 'W': 'JT98764.QJT.QJ.Q'}
    spil = {'haender': haender, 'trumf': 'NT', 'spilfoerer': 'S',
            'forloeb': ['HQ', 'H2', 'H7', 'HK', 'S2', 'S8', 'SQ', 'SK'], 'side': 'NS'}
    nord = next(k for k in kortdom.regn(spil)['kort'] if k['nr'] == 7)
    snit = {v['kort'][0]: sum(int(c, 16) for c in v['stik']) / nord['giv'] for v in nord['valg']}
    assert snit['SQ'] > snit['SA'] + 0.3
    facit = Linje(haender, 'NT', 'S', 'W')
    for k in spil['forloeb'][:6]:
        facit.spil_kort(k)
    virkelig = facit.vaerdier()
    assert virkelig['SQ'] < virkelig['SA']


@pytest.mark.parametrize('aendring', [
    {'haender': None}, {'trumf': 'UT'}, {'spilfoerer': 'NS'}, {'side': 'N'}, {'forloeb': ['HK']}, {'forloeb': ['HK', 'HK', 'HT', 'H3']},
    {'krav': None}, {'krav': {'E': {'hp': [14, 10]}}}, {'krav': {'E': {'navn': 'x'}}},
])
def test_forkerte_forespoergsler_afvises(aendring):
    with pytest.raises(kortdom.Ugyldigt):
        kortdom.tjek({**KROP, **aendring})


def test_umulige_krav():
    with pytest.raises(kortdom.Umulige):
        kortdom.regn({**KROP, 'krav': {'E': {'hp': [37, 37]}}}, antal=5)


class Lager(dict):
    def set(self, k, v):
        self[k] = v


def kald(krop):
    raa = krop if isinstance(krop, bytes) else json.dumps(krop).encode()
    return function_app.kortdom.build().get_user_function()(func.HttpRequest('POST', '/api/kortdom', headers={}, body=raa))


def test_ruten(monkeypatch):
    monkeypatch.setattr(function_app, '_cache', Lager())
    assert kald(b'x' * 5000).status_code == 413
    assert kald({**KROP, 'side': 'N'}).status_code == 400
    assert kald({**KROP, 'krav': {'E': {'hp': [37, 37]}}}).status_code == 422
    ud = kald(KROP)
    assert ud.status_code == 200 and json.loads(ud.get_body())['kort'][0]['giv'] == kortdom.GIV
    assert kald(KROP).get_body() == ud.get_body()
