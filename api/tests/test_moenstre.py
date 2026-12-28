"""SPEC-postmortem-9-moenstre.md, accepttest 1. Spillene er tilfældigt givne og uden navne; Syd er spilfører."""
import pytest

from postmortem import teknik

SPIL = {
    'omvendtTrumfning': ('H', '983.AKT875.7.Q96', 'A52.93.Q983.K742', 'KQ7.QJ42.T52.AJ3', 'JT64.6.AKJ64.T85', 2, 10),
    'taberPaaTaber': ('S', 'KT5.Q76.AQ3.9865', 'J.KT8532.5.KQJ43', 'AQ8762.A94.872.A', '943.J.KJT964.T72', 9, 11),
    'trumfkup': ('S', 'QT7653.Q96.4.AQ6', 'A4.J72.7652.KT53', 'K8.A43.AKJ983.J8', 'J92.KT85.QT.9742', 12, 11),
    'mortonsFork': ('S', 'A9852.K3.875.QJ2', 'J64.985.AQ962.T9', 'KQ7.T762.K3.AK83', 'T3.AQJ4.JT4.7654', 6, 11),
}


def analyser(trumf, n, e, s, w):
    return teknik.analyser({'N': n, 'E': e, 'S': s, 'W': w}, trumf, 'S')


@pytest.mark.parametrize('navn', SPIL)
def test_moenstret_maerkes(navn):
    *kort, stik, dd = SPIL[navn]
    svar = analyser(*kort)
    assert navn in svar['maerker']
    assert svar['teknik'][navn] == {'stik': stik, 'medTeknik': dd}


def test_undgaaelse_maerkes():
    svar = analyser('NT', 'K532.AQJ7.K93.J9', 'AQT86.2.Q87.KT75', 'J97.KT983.A.Q832', '4.654.JT6542.A64')
    t = svar['teknik']['undgaaelse']
    assert 'undgaaelse' in svar['maerker'] and set(t) == {'stik', 'medTeknik'}


@pytest.mark.parametrize('navn', ['omvendtTrumfning', 'taberPaaTaber', 'trumfkup'])
def test_farvemoenstrene_findes_ikke_i_sans(navn):
    _, *haender = SPIL[navn][:5]
    assert analyser('NT', *haender)['teknik'][navn] is None


def test_et_spil_uden_moenstre():
    svar = analyser('NT', 'AKQJ.AKQJ.AKQ.AK', '5432.432.432.432', 'T987.T98.JT98.QJ', '6.765.765.T98765')
    assert not set(svar['maerker']) & set(SPIL) | ({'undgaaelse'} & set(svar['maerker']))
