"""Laver src/test/data/kort-*.json: et tastet forløb (tilfældigt lovlige kort efter udspillet, derefter claim med bridge.dk's
stik) og funktionens svar for udvalgte spil i src/test/data/par-452.json. Se README. Kør fra api/: python tests/lav_kortforloeb_testdata.py"""
import json
import pathlib
import random
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from endplay.dds import solve_board  # noqa: E402
from endplay.types import Card, Deal  # noqa: E402

from postmortem import kortforloeb as kf  # noqa: E402
from postmortem.regn import FARVER, SPILLERE  # noqa: E402

ROD = pathlib.Path(__file__).resolve().parents[2]
PLADSER = 'NESW'


def lav(spil, antal_kort, frø):
    h = spil['haender']
    k = spil['kontrakt']
    trumf = k[1:].rstrip('X') if k[1] != 'N' else 'NT'
    trumf = 'NT' if k[1:3] == 'NT' else k[1]
    sf = spil['spilfoerer']
    r = random.Random(frø)
    d = Deal('N:' + ' '.join(h[p] for p in PLADSER))
    d.trump = FARVER[trumf]
    d.first = SPILLERE[PLADSER[(PLADSER.index(sf) + 1) % 4]]
    ud = []
    for i in range(antal_kort):
        valg = [c.suit.name[0].upper() + c.rank.abbr for c, _ in solve_board(d)]
        kort = spil['udspil'] if i == 0 and spil['udspil'] in valg else r.choice(valg)
        ud.append(kort)
        d.play(Card(kort))
    return trumf, sf, ud


def main():
    a = json.loads((ROD / 'src/test/data/par-452.json').read_text(encoding='utf-8'))
    ud = {}
    for spil in a['spil']:
        if not spil['spillet'] or spil['kontrakt'] == 'Pas' or not spil['udspil'] or spil['faktorer'] is None:
            continue
        for frø in range(40):
            trumf, sf, forloeb = lav(spil, 20, frø)
            try:
                svar = kf.regn({'haender': spil['haender'], 'trumf': trumf, 'spilfoerer': sf, 'forloeb': forloeb, 'stik': spil['stik']})
            except kf.Ugyldigt:
                continue
            ud[str(spil['nummer'])] = {'forloeb': forloeb, 'svar': svar}
            break
        if len(ud) >= 3:
            break
    (ROD / 'src/test/data/kort-452.json').write_text(json.dumps(ud, ensure_ascii=False, indent=1), encoding='utf-8')
    print(sorted(ud))


main()
