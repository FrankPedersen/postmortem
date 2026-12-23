"""Laver src/test/data/dom-452.json af funktionen: dommen for spillene med tastet forløb i kort-452.json."""
import json
import pathlib

from postmortem import kortdom

DATA = pathlib.Path(__file__).resolve().parents[2] / 'src' / 'test' / 'data'
analyse = json.loads((DATA / 'par-452.json').read_text(encoding='utf-8'))
kort = json.loads((DATA / 'kort-452.json').read_text(encoding='utf-8'))
ud = {}
for nr, g in kort.items():
    s = next(x for x in analyse['spil'] if x['nummer'] == int(nr))
    trumf = s['kontrakt'][1:3] if s['kontrakt'][1:3] == 'NT' else s['kontrakt'][1]
    ud[nr] = kortdom.regn({'haender': s['haender'], 'trumf': trumf, 'spilfoerer': s['spilfoerer'], 'forloeb': g['forloeb'],
                           'side': 'NS' if s['retning'] == 'NS' else 'EW'})
(DATA / 'dom-452.json').write_text(json.dumps(ud, separators=(',', ':')) + '\n', encoding='utf-8')
