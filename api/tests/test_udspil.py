"""SPEC-postmortem-5-udspilsanalyse.md, accepttest 1–2."""
import json

import azure.functions as func
import pytest
from endplay.dds import solve_board
from endplay.types import Deal

import function_app
from postmortem import cache as cache_modul
from postmortem import graense as graense_modul
from postmortem import udspil
from postmortem.regn import BOGSTAV, FARVER, SPILLERE

# par-452, spil 12: Syd spiller ud mod Østs 3NT.
KROP = {'haand': '8743.987.97642.7', 'udspiller': 'S', 'trumf': 'NT',
        'krav': {'E': {'hp': [10, 14], 'H': [0, 3]}, 'W': {'hp': [14, 18], 'H': [5, 13]}}, 'pakke': 0}


def test_givene_opfylder_kravene_og_egen_haand_er_uaendret():
    giv = udspil.fordel(KROP, antal=100)
    assert len(giv) == 100 and len(set(giv)) == 100
    for pbn in giv:
        n, e, s, w = pbn[2:].split()
        assert s == KROP['haand']
        hp = lambda h: sum({'J': 1, 'Q': 2, 'K': 3, 'A': 4}.get(k, 0) for k in h)
        assert 10 <= hp(e) <= 14 and len(e.split('.')[1]) <= 3
        assert 14 <= hp(w) <= 18 and len(w.split('.')[1]) >= 5
        assert len({(i, k) for h in (n, e, s, w) for i, f in enumerate(h.split('.')) for k in f}) == 52


def test_samme_forespoergsel_giver_samme_svar_og_ny_pakke_nye_giv():
    assert udspil.fordel(KROP, antal=20) == udspil.fordel(dict(KROP), antal=20)
    assert udspil.fordel(KROP, antal=20) != udspil.fordel({**KROP, 'pakke': 1}, antal=20)


def test_stikkene_er_endplays():
    ud = udspil.regn(KROP, antal=60)
    assert ud['giv'] == 60 and len(ud['kort']) == 13 and all(len(s) == 60 for s in ud['stik'])
    assert ud['kort'][:4] == ['S8', 'S7', 'S4', 'S3']
    for i, pbn in enumerate(udspil.fordel(KROP, antal=60)):
        d = Deal(pbn)
        d.trump, d.first = FARVER['NT'], SPILLERE['S']
        facit = {BOGSTAV[k.suit] + k.rank.abbr[-1]: n for k, n in solve_board(d)}
        assert {k: int(ud['stik'][j][i], 16) for j, k in enumerate(ud['kort'])} == facit


@pytest.mark.parametrize('aendring', [
    {'haand': None}, {'haand': '8743.987.97642'}, {'haand': '8743.987.97642.8743'}, {'udspiller': 'X'}, {'trumf': 'UT'},
    {'pakke': 8}, {'pakke': True}, {'krav': None}, {'krav': {'S': {}}}, {'krav': {'E': {'hp': [14, 10]}}},
    {'krav': {'E': {'H': [0, 14]}}}, {'krav': {'E': {'navn': 'x'}}},
])
def test_forkerte_forespoergsler_afvises(aendring):
    with pytest.raises(udspil.Ugyldigt):
        udspil.tjek({**KROP, **aendring})


def test_umulige_krav():
    with pytest.raises(udspil.Umulige):
        udspil.fordel({**KROP, 'krav': {'E': {'hp': [37, 37]}}}, maks=200)


def _kald(krop, ip='203.0.113.5'):
    return function_app.udspil.build().get_user_function()(func.HttpRequest(
        method='POST', url='/api/udspil', headers={'x-forwarded-for': ip},
        body=json.dumps(krop).encode('utf-8')))


@pytest.fixture
def uden_graense(monkeypatch):
    monkeypatch.setattr(function_app, '_cache', cache_modul.HukommelsesCache())
    monkeypatch.setattr(function_app, 'GRAENSE', None)
    monkeypatch.setattr(function_app, '_graense_hentet', True)
    monkeypatch.setattr(udspil, 'regn', lambda krop: {'giv': 1, 'kort': [], 'stik': []})


def test_kaldet_svarer_og_husker(uden_graense, monkeypatch):
    r = _kald(KROP)
    assert r.status_code == 200 and json.loads(r.get_body())['giv'] == 1
    monkeypatch.setattr(udspil, 'regn', lambda krop: pytest.fail('skulle komme fra cachen'))
    assert _kald(KROP).status_code == 200
    assert _kald({**KROP, 'trumf': 'UT'}).status_code == 400


def test_graensen_har_sin_egen_taeller(uden_graense, monkeypatch, ny_tabel):
    from azure.data.tables import TableServiceClient
    forbindelse, navn = ny_tabel
    tabel = TableServiceClient.from_connection_string(forbindelse).get_table_client(navn)
    monkeypatch.setattr(function_app, 'GRAENSE', graense_modul.IpGraense(tabel, b'n', maks=10, ur=lambda: 1_000_000.0))
    monkeypatch.setattr(function_app, 'UDSPIL_MAKS', 2)
    assert [_kald({**KROP, 'pakke': i}).status_code for i in range(3)] == [200, 200, 429]
