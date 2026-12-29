"""Laver src/test/data/modspil-eksempler.json: ét spil pr. mærke i SPEC-postmortem-10-modspilsmoenstre.md med funktionens
linje, mærker og råd, set fra modspillet. Kør fra api/: python tests/lav_modspil_testdata.py"""
import json

from lav_plan_testdata import ROD, lav
from test_modspilsmoenstre import SPIL, analyser

if __name__ == '__main__':
    ud = {}
    for navn, (trumf, n, e, s, w, _, dd) in SPIL.items():
        udspil = analyser(trumf, n, e, s, w)['linje'][0]['kort'][0]
        ud[navn] = lav(f'{max(1, dd - 5)}{trumf}', 'S', udspil, {'N': n, 'E': e, 'S': s, 'W': w}, 'OV')
        assert navn in ud[navn]['maerker'], navn
    (ROD / 'src/test/data/modspil-eksempler.json').write_text(json.dumps(ud, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
