"""Aftener uden kortfordeling (klubben har ikke lagt hænderne ind): 422 med en klar tekst i stedet for en fejl i DDS."""
import re

from conftest import HOLD_URL, PAR_URL, GemteSider, side
from postmortem.analyse import INGEN_KORT, analyser


def uden_hænder_par():
    """Kortfordelingen fra den gemte parside med alle kort fjernet (kulørsymbolerne står tilbage, som på bridge.dk)."""
    return re.sub(r'(&(?:spades|hearts|diams|clubs);</span>)[^<]*', r'\1 ', side('kortfordeling-452.html'))


def uden_hænder_hold():
    """Bordresultaterne uden hænder i både diagrammet og Bridge Solver-linket."""
    s = re.sub(r'(&(?:spades|hearts|diams|clubs);</span>)[^<]*', r'\1 ', side('bordresultater-450.html'))
    return re.sub(r'(north|east|south|west)=[^&"]*', r'\1=', s)


def test_parturnering_uden_kort_giver_422_med_klar_tekst():
    status, svar = analyser({'url': PAR_URL}, hent=GemteSider({'kortfordeling.php': uden_hænder_par()}))
    assert (status, svar) == (422, {'fejl': INGEN_KORT})


def test_holdturnering_uden_kort_giver_422_med_klar_tekst():
    status, svar = analyser({'url': HOLD_URL, 'hold': '2-NS'}, hent=GemteSider({'multihold_bordresultater.php': uden_hænder_hold()}))
    assert (status, svar) == (422, {'fejl': INGEN_KORT})


def test_holdlisten_uden_kort_giver_samme_besked():
    status, svar = analyser({'url': HOLD_URL}, hent=GemteSider({'multihold_bordresultater.php': uden_hænder_hold()}))
    assert (status, svar) == (422, {'fejl': INGEN_KORT})
