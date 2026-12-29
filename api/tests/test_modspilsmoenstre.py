"""SPEC-postmortem-10-modspilsmoenstre.md, accepttest 1-3. Spillene er tilfældigt givne og uden navne; Syd er spilfører.
Appens test (src/test/modspilsmoenstre.test.tsx) bruger de samme spil fra src/test/data/modspil-eksempler.json."""
import time

import pytest

from postmortem import teknik
from postmortem.linje import Linje

SPIL = {
    'trumfforfremmelse': ('H', 'AQ.Q76.K9832.A32', 'JT6.9.AQT7.KJ987', 'K974.A8542.J6.64', '8532.KJT3.54.QT5', 6, 8),
    'trumfpres': ('H', 'K52.AJ76.K6.K432', 'Q987.Q8.T75.J875', 'T6.T942.QJ3.AQ96', 'AJ43.K53.A9842.T', 4, 9),
    'merrimac': ('NT', 'A86.T42.AKQ96.J9', 'KQ54.AK965.J5.42', 'J7.QJ7.T42.AQT76', 'T932.83.873.K853', 2, 7),
    'deschapelles': ('NT', 'K982.KJ73.Q.KJT2', 'A.65.KJ9862.AQ83', 'JT3.AQ8.A74.9654', 'Q7654.T942.T53.7', 2, 5),
    'krokodillekup': ('NT', 'KT5.94.A98653.A6', 'Q9842.AQ763.42.3', 'AJ7.85.KQT7.QJT7', '63.KJT2.J.K98542', 4, 8),
    'afblokering': ('NT', '76.J532.AK654.32', 'A32.Q64.T7.J9754', 'K54.AK9.QJ9.KQT8', 'QJT98.T87.832.A6', 9, 9),
}
# Samme mønster, men et andet kort holder også tallet, eller spilleren har kun det ene kort (krokodillekup), så mærket
# ikke sættes (Franks valg).
IKKE_ENESTE = {
    'merrimac': ('NT', 'J4.A75.A963.AJ73', 'KT8.JT6.QT2.QT96', 'AQ973.KQ9.K874.2', '652.8432.J5.K854'),
    'deschapelles': ('H', 'KQ964.K863.92.K3', '8752.97.Q843.864', '.AQJ5.AJT.QJT972', 'AJT3.T42.K765.A5'),
    'krokodillekup': ('NT', '32.T94.AK973.KT7', 'AT8764.K2.J65.96', 'K95.AQ63.2.AQJ53', 'QJ.J875.QT84.842'),
}
# Makker trumfer højt og bliver overtrumfet, men modspillet får intet trumfstik; den lange trumfhånd trumfer to gange,
# men ingen modspiller har flere trumf bagefter.
NAESTEN = {
    'trumfforfremmelse': ('H', 'T5.94.AT85.AQT98', 'K43.QJ2.96432.32', 'A986.AKT753.J7.5', 'QJ72.86.KQ.KJ764'),
    'trumfpres': ('S', '9862.J762.Q.AT76', 'QJ.T83.96542.Q52', 'AKT75.KQ54.KJ3.4', '43.A9.AT87.KJ983'),
}


def analyser(trumf, n, e, s, w):
    return teknik.analyser({'N': n, 'E': e, 'S': s, 'W': w}, trumf, 'S')


@pytest.mark.parametrize('navn', SPIL)
def test_moenstret_maerkes(navn):
    *kort, stik, dd = SPIL[navn]
    svar = analyser(*kort)
    assert navn in svar['maerker']
    assert svar['teknik'][navn] == {'stik': stik, 'medTeknik': dd}


@pytest.mark.parametrize('navn', IKKE_ENESTE)
def test_kortet_skal_vaere_det_eneste_rigtige(navn, monkeypatch):
    assert analyser(*IKKE_ENESTE[navn])['teknik'][navn] is None
    monkeypatch.setattr(teknik, '_kun_kortet', lambda tr: not tr['givet'])
    teknik.glem()
    try:
        assert analyser(*IKKE_ENESTE[navn])['teknik'][navn] is not None
    finally:
        teknik.glem()


def test_tredje_haands_hoeje_kort_er_ikke_en_afblokering():
    # Makkers lille kort har stikket, men holder det ikke mod spilfører: kongen lægges for at vinde stikket.
    for navn in SPIL:
        svar = analyser(*SPIL[navn][:5])
        t = svar['teknik']['afblokering']
        if t:
            stik = svar['linje'][t['stik'] - 1]
            assert stik['vinder'] in 'EW'


@pytest.mark.parametrize('navn', NAESTEN)
def test_det_naesten_rigtige_maerkes_ikke(navn):
    assert analyser(*NAESTEN[navn])['teknik'][navn] is None


@pytest.mark.parametrize('navn', NAESTEN)
def test_trumfmoenstrene_findes_ikke_i_sans(navn):
    assert analyser('NT', *SPIL[navn][1:5])['teknik'][navn] is None


def test_moenstrene_koster_under_ti_procent_af_tiden():
    trumf, n, e, s, w = SPIL['trumfpres'][:5]
    start = time.perf_counter()
    linje = Linje({'N': n, 'E': e, 'S': s, 'W': w}, trumf, 'S', 'W')
    linje.spil_til(0)
    midt = time.perf_counter()
    for navn, find in teknik.MOENSTRE:
        if navn in SPIL:
            find(linje, trumf)
    assert time.perf_counter() - midt < 0.1 * (midt - start)
