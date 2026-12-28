"""Laver src/test/data/plan-eksempler.json: de to eksempler, Frank godkendte til "Sådan spilles den" og "Sådan forsvares
den" (SPEC-postmortem-7-overskuelighed.md), med funktionens linje, mærker og råd. Giv uden navne,
turnering eller dato.
Kør fra api/: python tests/lav_plan_testdata.py"""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from postmortem import teknik  # noqa: E402

ROD = pathlib.Path(__file__).resolve().parents[2]

# kontrakt, spilfører, udspil, hænderne, retningen for den side, der læser
EKSEMPLER = {
    'spilfoering': ('4S', 'N', 'CK', {'N': 'KQT7.AKJ3.85.A52', 'E': 'J65.Q.QJ62.KQT63', 'S': 'A982.975.K97.J84', 'W': '43.T8642.AT43.97'}, 'NS'),
    'modspil': ('3NT', 'S', 'SQ', {'N': '74.953.86.KQJ976', 'E': '852.J764.JT3.AT4', 'S': 'AK63.AK2.AKQ5.52', 'W': 'QJT9.QT8.9742.83'}, 'OV'),
}


def lav(kontrakt, spilfoerer, udspil, haender, retning):
    svar = teknik.analyser(haender, kontrakt[1:], spilfoerer, udspil=udspil)
    dd = sum(x['vinder'] in ('NS' if spilfoerer in 'NS' else 'EW') for x in svar['linje'])
    return {'haender': haender, 'kontrakt': kontrakt, 'spilfoerer': spilfoerer, 'udspil': udspil, 'retning': retning,
            'spillet': True, 'ddEfter': dd, **svar}


if __name__ == '__main__':
    ud = {navn: lav(*x) for navn, x in EKSEMPLER.items()}
    (ROD / 'src/test/data/plan-eksempler.json').write_text(json.dumps(ud, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
