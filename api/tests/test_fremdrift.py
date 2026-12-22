"""Accepttest 1 (SPEC-postmortem-4-fremdrift.md)."""
import json

import azure.functions as func

import function_app
from conftest import HOLD_URL, PAR_URL
from postmortem import cache as cache_modul
from postmortem import fremdrift
from postmortem.analyse import analyser

JOB = '0123456789abcdef' * 2


def test_trinnene_kommer_i_raekkefoelge_og_svaret_er_uaendret(gemte_sider):
    for krop in ({'url': PAR_URL}, {'url': HOLD_URL, 'hold': '2-NS'}):
        set_ = []
        status, svar = analyser(krop, hent=gemte_sider, meld=lambda *a: set_.append(a))
        assert status == 200
        assert (status, svar) == analyser(krop, hent=gemte_sider)
        n = len(svar['spil'])
        assert set_ == [('hent',), ('dd',)] + [('spil', i, n) for i in range(1, n + 1)]


def _kald(funktion, krop):
    req = func.HttpRequest('POST', '/api/x', body=json.dumps(krop).encode(), headers={})
    r = funktion.build().get_user_function()(req)
    return r.status_code, json.loads(r.get_body())


def test_ruten_afviser_ugyldige_job(monkeypatch):
    monkeypatch.setattr(function_app, '_cache', cache_modul.HukommelsesCache())
    for krop in ({}, {'job': 'x'}, {'job': JOB + '0'}, {'job': 7}, []):
        assert _kald(function_app.fremdrift, krop)[0] == 400
    assert _kald(function_app.fremdrift, {'job': JOB}) == (200, {})


def test_tallene_kan_laeses_undervejs_og_slettes_bagefter(monkeypatch, gemte_sider):
    c = cache_modul.HukommelsesCache()
    monkeypatch.setattr(function_app, '_cache', c)
    monkeypatch.setattr(function_app, 'GRAENSE', None)
    monkeypatch.setattr(function_app, '_graense_hentet', True)
    set_ = []

    def hent(url):
        set_.append(_kald(function_app.fremdrift, {'job': JOB})[1])
        return gemte_sider(url)

    monkeypatch.setattr(function_app, 'HENT', hent)
    assert _kald(function_app.analyse, {'url': PAR_URL, 'job': JOB})[0] == 200
    assert set_[0] == {'trin': 'hent', 'spil': None, 'af': None}
    assert fremdrift.hent(c, JOB) == {}


def test_filcachen_kan_slette(tmp_path):
    c = cache_modul.FilCache(tmp_path)
    fremdrift.melder(c, JOB)('spil', 1, 2)
    assert fremdrift.hent(c, JOB) == {'trin': 'spil', 'spil': 1, 'af': 2}
    fremdrift.slet(c, JOB)
    fremdrift.slet(c, JOB)
    assert fremdrift.hent(c, JOB) == {}
