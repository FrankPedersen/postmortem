"""Accepttest 1-4 i SPEC-postmortem-3-flere-teknikker.md, skrevet før svaret blev udvidet: dyk, hold-up og
eliminering mulig. (Trumfkup er ikke med; se Afklaret i specen.)"""
import pytest

from pbnfil import HELE_SPIL, TESTSPIL, felter, haender, laes
from postmortem import teknik

NYE = ('eliminering', 'dyk', 'holdup')
SPIL = laes('teknikker.pbn')


def helt_spil(sp):
    return teknik.analyser(haender(sp['Deal']), sp['Contract'][1:].rstrip('X'), sp['Declarer'], udspil=sp['Lead'])


@pytest.mark.parametrize('sp', SPIL, ids=lambda sp: sp['Board'])
def test_maerkerne_i_testsaettet(sp):
    svar = helt_spil(sp)
    t = svar['teknik']
    assert t['beregnet'] is True and t['udspilAntaget'] is False
    assert [m for m in svar['maerker'] if m in NYE + ('indspil',)] == sp['Maerker'].split()
    for navn in NYE:
        fundet = t[navn]
        if navn not in svar['maerker']:
            assert fundet is None
            continue
        forventet = felter(sp[navn.capitalize()])
        assert fundet['mod' if navn == 'eliminering' else 'side'] == forventet.get('mod', forventet.get('side'))
        assert fundet['stik'] == int(forventet['stik'])
        if navn == 'eliminering':
            assert ''.join(fundet['farver']) == forventet['farver']
        else:
            assert (fundet['haand'], fundet['kort']) == (forventet['haand'], forventet['kort'])
            assert fundet['antal'] == int(forventet['antal'])
            assert fundet['farve'] == forventet['kort'][0]
        assert (fundet['medTeknik'], fundet['udenTeknik']) == (int(forventet['med']), int(forventet['uden']))


def test_dyk_og_holdup_skelnes_efter_hvem_der_foerte_stikket():
    """Hold-up i en farve, modparten fører (stikket ledet af modparten), dyk i en farve, egen side fører."""
    for sp in SPIL:
        svar = helt_spil(sp)
        for navn in ('dyk', 'holdup'):
            x = svar['teknik'][navn]
            if x is None:
                continue
            stik = svar['linje'][x['stik'] - 1]
            side = 'NS' if sp['Declarer'] in 'NS' else 'EW'
            spilfoerer_side = x['side'] == 'spilfoering'
            egen = (stik['udspiller'] in side) == spilfoerer_side
            assert egen is (navn == 'dyk'), (sp['Board'], navn)


def test_dykket_er_kun_nodvendigt_naar_kortet_vinder_sikkert():
    """NE1: Vest kan vinde med kongen over spiller to, men bordets es slår den: det er ikke et dyk."""
    sp = next(s for s in SPIL if s['Board'] == 'NE1')
    assert helt_spil(sp)['maerker'] == []


def test_testsaettet_har_alle_tre_mærker_og_negative():
    maerker = {m for sp in SPIL for m in sp['Maerker'].split()}
    assert {'dyk', 'holdup', 'eliminering'} <= maerker
    assert sum(1 for sp in SPIL if not set(sp['Maerker'].split()) & set(NYE)) >= 2     # negative


@pytest.mark.parametrize('sp', HELE_SPIL + [s for s in TESTSPIL if 'Deal' in s], ids=lambda sp: sp.get('Board', '?'))
def test_eksisterende_spil_faar_kun_de_forventede_nye_maerker(sp):
    """De gamle testspil: ingen nye mærker ud over dem, de er skrevet med (H3 og H4: eliminering mulig)."""
    if 'Lead' not in sp:
        pytest.skip('uden udspil')
    svar = helt_spil(sp)
    forventet = ['eliminering'] if 'Eliminering' in sp else []
    forventet += [m for m in ('dyk', 'holdup') if m.capitalize() in sp]
    fundet = [m for m in svar['maerker'] if m in NYE]
    if 'Maerker' in sp or 'Eliminering' in sp:
        assert fundet == forventet
