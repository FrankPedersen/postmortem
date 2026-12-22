"""DBf-opslaget, trin 2: fra en turnering på spillerlisten til linket til Personligt regnskab (postmortem/dbfregnskab.py).
Siderne i tests/data/dbf/ er opdigtede, men har samme opbygning som siderne på bridge.dk."""
import datetime
import json
import urllib.parse

import pytest

from conftest import DATA
from postmortem import cache as cache_modul
from postmortem import dbfregnskab as d

SIDER = DATA / 'dbf'


def side(navn):
    return (SIDER / navn).read_text(encoding='utf-8')


class Net:
    """Falsk hentning: svarer med de gemte sider og husker adresserne (så antallet af hentninger kan tælles)."""

    def __init__(self, turnid='800001', overview=None):
        self.adresser = []
        self.turnid = turnid
        self.overview = overview or 'overview-9001.html'

    def medlem(self, url):
        self.adresser.append(url)
        assert url.startswith('https://medlemmer.bridge.dk/LookUpTURN.php?TurnID=')
        return side({'800001': 'lookupturn-800001.html', '800003': 'lookupturn-800003.html', '800004': 'lookupturn-800004.html', '800005': 'lookupturn-800005.html'}[url.rsplit('=', 1)[1]])

    def resultater(self, url):
        self.adresser.append(url)
        dele = urllib.parse.urlsplit(url)
        assert dele.hostname == 'resultater.bridge.dk'
        navn = dele.path.rsplit('/', 1)[-1]
        q = urllib.parse.parse_qs(dele.query)
        if q.get('mainclubno') == ['9003']:
            if navn == 'overview.php':
                return side('overview-9003-tom.html')
            assert q['clubno'] == ['1']
            return side('overview-club-9003-1.html') if navn == 'overview_club.php' else side('turnering-9200.html')
        if navn == 'overview.php':
            return side(self.overview)
        if navn == 'overview_club.php' and self.overview == 'overview-8800-findes-ikke.html':
            return 'Data blev ikke fundet!'
        if navn == 'overview_club.php':
            assert q['clubno'] == ['14']
            return side('overview-club-9001-14.html')
        if navn == 'turnering.php':
            assert q['tournament'] == ['9100']
            return side('turnering-9100.html')
        if navn == 'resultater.php':
            return side({'9001/MT9100GT230.XML': 'resultater-9100-GT230.html', '9001/MT9100GT231.XML': 'resultater-9100-GT231.html'}[q['filename'][0]])
        raise AssertionError(url)


def typer(net):
    return [urllib.parse.urlsplit(a).path.rsplit('/', 1)[-1] for a in net.adresser]


def kør(krop, net=None, cache=None):
    net = net or Net()
    return d.find(krop, hent_medlem=net.medlem, hent=net.resultater, cache=cache), net


def test_uden_underklub_vælger_brugeren_fra_listen():
    (status, svar), net = kør({'dbfnr': '100013', 'turnid': '800001'})
    assert status == 200
    assert svar == {'hovedklub': '9001', 'underklubber': [{'clubno': '7', 'navn': 'Hjerter 1'}, {'clubno': '14', 'navn': 'Klør 1'}, {'clubno': '21', 'navn': 'Spar 1'}]}
    assert len(net.adresser) == 2  # LookUpTURN og overview.php


def test_regnskabet_findes_på_nummeret_i_den_anden_serie():
    (status, svar), net = kør({'dbfnr': '100013', 'turnid': '800001', 'clubno': '14'})
    assert status == 200
    assert svar == {'url': 'https://resultater.bridge.dk/template/personligt_regnskab.php?filename=9001/MT9100GT231.XML&tournament=9100&section=4&pairno=1'}
    # LookUpTURN, overview, overview_club, turnering, og to resultatsider (den første serie har ikke nummeret)
    assert typer(net) == ['LookUpTURN.php', 'overview.php', 'overview_club.php', 'turnering.php', 'resultater.php', 'resultater.php']


def test_nummeret_i_den_første_serie_giver_kun_én_resultatside_og_substitut_tæller_med():
    (status, svar), net = kør({'dbfnr': '100003', 'turnid': '800001', 'clubno': '14'})
    assert (status, svar['url'].endswith('GT230.XML&tournament=9100&section=4&pairno=4')) == (200, True)
    assert typer(net).count('resultater.php') == 1


def test_nummeret_er_ikke_med_i_aftenen():
    (status, svar), _ = kør({'dbfnr': '999999', 'turnid': '800001', 'clubno': '14'})
    assert (status, svar) == (404, {'fejl': d.IKKE_FUNDET})


def test_forkert_underklub_giver_ikke_fundet_og_ukendt_underklub_afvises():
    class Anden(Net):
        def resultater(self, url):
            if 'overview_club' in url and 'clubno=7' in url:
                return '<html></html>'
            return super().resultater(url)
    (status, _), _ = kør({'dbfnr': '100013', 'turnid': '800001', 'clubno': '7'}, net=Anden())
    assert status == 404
    (status, svar), _ = kør({'dbfnr': '100013', 'turnid': '800001', 'clubno': '99'})
    assert (status, svar) == (400, {'fejl': d.UGYLDIGT})


def test_holdturnering_og_realbridge_har_egne_beskeder():
    (status, svar), net = kør({'dbfnr': '1', 'turnid': '800005'})
    assert (status, svar) == (422, {'fejl': d.HOLD})
    assert len(net.adresser) == 1
    net = Net(overview='overview-8800-findes-ikke.html')
    (status, svar), _ = kør({'dbfnr': '1', 'turnid': '800003'}, net=net)
    assert (status, svar) == (422, {'fejl': d.IKKE_PAA_RESULTATER})


@pytest.mark.parametrize('krop', [None, {}, {'dbfnr': 'a', 'turnid': '1'}, {'dbfnr': '1', 'turnid': '1/../2'}, {'dbfnr': '12345678', 'turnid': '1'},
                                  {'dbfnr': '1', 'turnid': '1', 'clubno': 'x'}, {'dbfnr': True, 'turnid': '1'}])
def test_ugyldig_krop_giver_400_uden_hentning(krop):
    net = Net()
    (status, svar), _ = kør(krop, net=net)
    assert (status, svar) == (400, {'fejl': d.UGYLDIGT}) and net.adresser == []


def test_cachen_har_serien_men_aldrig_dbf_nummer_eller_parnummer():
    c = cache_modul.HukommelsesCache()
    kør({'dbfnr': '100013', 'turnid': '800001', 'clubno': '14'}, cache=c)
    gemt = json.dumps(c.data, ensure_ascii=False)
    assert 'pairno' not in gemt and '100013' not in gemt and 'personligt_regnskab' not in gemt
    # andet kald (nummeret står i første serie): kun LookUpTURN og én resultatside; ingen overview-sider
    (status, svar), net = kør({'dbfnr': '100003', 'turnid': '800001', 'clubno': '14'}, cache=c)
    assert status == 200 and svar['url'].endswith('pairno=4')
    assert typer(net) == ['LookUpTURN.php', 'resultater.php']


def test_datoer_og_parserne():
    assert d.datoer('Mandag d. 14. dec. 2026 kl. 19:00') == [datetime.date(2026, 12, 14)]
    assert d.datoer('Mandag d. 23. november 2026 til mandag d. 14. december 2026  kl. 19:00') == [datetime.date(2026, 11, 23), datetime.date(2026, 12, 14)]
    assert d.datoer('Mandag d. 23. marts 2026 til mandag d. 27. april 2026') == [datetime.date(2026, 3, 23), datetime.date(2026, 4, 27)]
    assert d.datoer('Torsdag d. 7. maj 2026') == [datetime.date(2026, 5, 7)]
    t = d.laes_lookupturn(side('lookupturn-800001.html'))
    assert t == {'navn': 'Vinterpar', 'hovedklub': '9001', 'dato': datetime.date(2026, 12, 14), 'hold': False}
    assert [x['tournament'] for x in d.laes_klubbens_turneringer(side('overview-club-9001-14.html'))] == ['9100', '9090', '9080', '9101']


def test_ingen_navne_i_svaret():
    (_, svar), _ = kør({'dbfnr': '100013', 'turnid': '800001', 'clubno': '14'})
    assert 'Spiller' not in json.dumps(svar)


def test_holdkamp_giver_siderne_for_hver_række_med_halvlegen():
    (status, svar), net = kør({'dbfnr': '100013', 'turnid': '800004'})
    assert status == 200
    assert [r['navn'] for r in svar['raekker']] == ['A-rækken', 'B-rækken']
    q = urllib.parse.parse_qs(urllib.parse.urlsplit(svar['raekker'][1]['url']).query)
    assert urllib.parse.urlsplit(svar['raekker'][0]['url']).path.endswith('/multihold_bordresultater.php')
    assert q == {'filename': ['9003/MT204GT702.XML'], 'tournament': ['204'], 'section': ['6'], 'round': ['6'], 'half': ['2']}
    # En klub uden underklubber: ingen liste, ingen spørgsmål om klub, og højst fem hentninger i alt
    assert typer(net) == ['LookUpTURN.php', 'overview.php', 'overview_club.php', 'overview_club.php', 'turnering.php']


def test_holdkamp_uden_halvleg_i_navnet_får_en_klar_tekst():
    (status, svar), _ = kør({'dbfnr': '100013', 'turnid': '800005'})
    assert status == 422 and svar == {'fejl': d.HOLD}


def test_holdkampens_cache_rummer_ingen_numre_og_spares_næste_gang():
    c = cache_modul.HukommelsesCache()
    kør({'dbfnr': '100013', 'turnid': '800004'}, cache=c)
    assert '100013' not in json.dumps(c.__dict__, default=str)
    (status, svar), net = kør({'dbfnr': '100013', 'turnid': '800004'}, cache=c)
    assert status == 200 and len(svar['raekker']) == 2
    assert typer(net) == ['LookUpTURN.php']


def test_navn_og_halvleg():
    assert d.hold_navn_og_halvleg('serie-hold (Kamp 4 - 2. halvleg)') == ('serie-hold', 2)
    assert d.hold_navn_og_halvleg('Holdturnering (Kamp 6)') == ('Holdturnering', None)
