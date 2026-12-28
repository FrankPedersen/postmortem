"""SPEC-postmortem-8-krydstrumfning.md, accepttest 1. Spillene er tilfældigt givne og uden navne; Syd er spilfører."""
import pytest

from postmortem import teknik

POSITIVE = [
    ('H', '5.QT32.AKT32.AJ2', 'KJ86.A5.J965.KQT', 'AQ74.KJ874.8.765', 'T932.96.Q74.9843', 7, 11),
    ('S', 'KQJ8742.65.J.Q63', '6.Q942.9743.AJ97', 'T3.AKJ3.AQT852.8', 'A95.T87.K6.KT542', 2, 11),
]


def analyser(trumf, n, e, s, w):
    return teknik.analyser({'N': n, 'E': e, 'S': s, 'W': w}, trumf, 'S')


@pytest.mark.parametrize('trumf,n,e,s,w,stik,dd', POSITIVE)
def test_krydstrumfning_maerkes(trumf, n, e, s, w, stik, dd):
    svar = analyser(trumf, n, e, s, w)
    assert 'krydstrumfning' in svar['maerker']
    assert svar['teknik']['krydstrumfning'] == {'stik': stik, 'antal': 5, 'medTeknik': dd}


def test_intet_maerke_i_sans():
    svar = analyser('NT', *POSITIVE[0][1:5])
    assert svar['teknik']['krydstrumfning'] is None


def test_intet_maerke_naar_en_haand_ikke_kan_trumfe():
    """Spilfører har alle honnører i trumf, og begge hænder har samme fordeling: der er intet at trumfe."""
    svar = analyser('S', '5432.432.432.432', '.AQJT9.KQJT.QJT9', 'AKQJ.765.765.765', 'T9876.K8.A98.AK8')
    assert 'krydstrumfning' not in svar['maerker']
