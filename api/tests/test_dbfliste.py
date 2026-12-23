"""DBf-opslaget: nummer ind, de 10 seneste turneringer ud, uden navne (postmortem/dbfliste.py)."""
import json

import pytest

from conftest import DATA
from postmortem import dbfliste
from postmortem.hent import IkkeBridgeDk, er_bridge_dk

SIDE = (DATA / 'spillerside-dbf.html').read_text(encoding='utf-8')


def hent_siden(adresser=None):
    def hent(url):
        if adresser is not None:
            adresser.append(url)
        return SIDE
    return hent


def test_de_ti_seneste_i_rækkefølge_med_aktuelt_handicap():
    adresser = []
    status, svar = dbfliste.liste({'dbfnr': '12345'}, hent=hent_siden(adresser))
    assert status == 200
    assert adresser == ['https://medlemmer.bridge.dk/LookupHAC.php?DBFNr=12345']  # én hentning
    assert svar['handicap'] == '28,31'
    t = svar['turneringer']
    assert len(t) == 10
    assert t[0] == {'dato': '14-12-2026', 'turnering': 'Mandagspar', 'klub': 'Klub A', 'aendring': '-0,02',
                    'handicap': '28,31', 'turnid': '900001', 'realbridge': False}
    assert [x['turnid'] for x in t] == [str(900001 + i) for i in range(10)]


def test_realbridge_og_positiv_ændring():
    _, svar = dbfliste.liste({'dbfnr': 12345}, hent=hent_siden())
    rb = [x for x in svar['turneringer'] if x['realbridge']]
    assert [x['turnid'] for x in rb] == ['900005', '900007']
    assert next(x for x in svar['turneringer'] if x['turnid'] == '900005')['aendring'] == '0,13'


def test_svaret_har_ingen_navne():
    _, svar = dbfliste.liste({'dbfnr': '1'}, hent=hent_siden())
    assert 'Spiller 1' not in json.dumps(svar, ensure_ascii=False)
    assert set(svar) == {'handicap', 'turneringer'}


@pytest.mark.parametrize('krop', [None, {}, {'dbfnr': ''}, {'dbfnr': 'abc'}, {'dbfnr': '12345678'}, {'dbfnr': '12 3'},
                                  {'dbfnr': '1/../2'}, {'dbfnr': 'https://x'}, {'dbfnr': True}, {'dbfnr': -5}, [1]])
def test_ugyldigt_nummer_giver_400_uden_hentning(krop):
    adresser = []
    status, svar = dbfliste.liste(krop, hent=hent_siden(adresser))
    assert (status, svar) == (400, {'fejl': dbfliste.UGYLDIGT})
    assert adresser == []


def test_ukendt_nummer_giver_404():
    side = '<html><body><h4>Intet medlem med nummer 9999999<h4></body></html>'
    assert dbfliste.liste({'dbfnr': '9999999'}, hent=lambda u: side) == (404, {'fejl': dbfliste.FINDES_IKKE})


def test_side_uden_rækker_giver_422():
    assert dbfliste.liste({'dbfnr': '1'}, hent=lambda u: '<html></html>') == (422, {'fejl': dbfliste.INGEN_TURNERINGER})


def test_bridge_dk_svarer_ikke_giver_502():
    def hent(url):
        raise TimeoutError()
    assert dbfliste.liste({'dbfnr': '1'}, hent=hent) == (502, {'fejl': dbfliste.SVARER_IKKE})


def test_kun_medlemsværten():
    assert er_bridge_dk('https://medlemmer.bridge.dk/LookupHAC.php?DBFNr=1', 'medlemmer.bridge.dk')
    assert not er_bridge_dk('https://medlemmer.bridge.dk.example.com/x', 'medlemmer.bridge.dk')
    assert not er_bridge_dk('https://resultater.bridge.dk/x', 'medlemmer.bridge.dk')
    assert not er_bridge_dk('https://medlemmer.bridge.dk/x')  # analysen tager stadig kun resultater.bridge.dk
    from postmortem.hent import hent_medlemsside
    with pytest.raises(IkkeBridgeDk):
        hent_medlemsside('https://resultater.bridge.dk/x')


def test_appens_testsvar_er_funktionens_svar():
    """src/test/data/dbf-liste.json er funktionens svar på den gemte side (som de andre testsvar i README)."""
    fil = DATA.parents[2] / 'src' / 'test' / 'data' / 'dbf-liste.json'
    assert json.loads(fil.read_text(encoding='utf-8')) == dbfliste.liste({'dbfnr': '1'}, hent=hent_siden())[1]


def test_periode_giver_kun_månederne_og_det_aktuelle_handicap():
    adresser = []
    status, svar = dbfliste.liste({'dbfnr': '1', 'fra': '2026-11', 'til': '2026-11'}, hent=hent_siden(adresser))
    assert status == 200
    assert len(adresser) == 1  # stadig én hentning
    assert svar['periode'] == {'fra': '2026-11', 'til': '2026-11'}
    assert svar['handicap'] == '28,31'
    assert svar['antal'] == len(svar['turneringer']) > 0
    assert all(x['dato'][3:] == '11-2026' for x in svar['turneringer'])


def test_periode_henter_også_rækker_efter_de_ti_første():
    _, alle = dbfliste.liste({'dbfnr': '1', 'fra': '2000-01', 'til': '2099-12'}, hent=hent_siden())
    assert alle['antal'] == len(alle['turneringer']) == len(dbfliste.laes_spillerside(SIDE, antal=None)) > 10


def test_periode_uden_turneringer_giver_tom_liste():
    status, svar = dbfliste.liste({'dbfnr': '1', 'fra': '2001-01', 'til': '2001-02'}, hent=hent_siden())
    assert (status, svar['turneringer'], svar['antal']) == (200, [], 0)


@pytest.mark.parametrize('periode', [{'fra': '2026-09'}, {'til': '2026-09'}, {'fra': '2026-10', 'til': '2026-09'},
                                     {'fra': '2026-13', 'til': '2026-13'}, {'fra': 202609, 'til': 202609}])
def test_ugyldig_periode_giver_400_uden_hentning(periode):
    adresser = []
    status, svar = dbfliste.liste({'dbfnr': '1', **periode}, hent=hent_siden(adresser))
    assert (status, svar) == (400, {'fejl': dbfliste.UGYLDIG_PERIODE})
    assert adresser == []
