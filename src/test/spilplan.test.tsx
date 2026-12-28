// @vitest-environment jsdom
// Accepttest 4 i SPEC-postmortem-7-overskuelighed.md: "Sådan spilles den" og "Sådan forsvares den" bygges af den bedste
// linje. Alle spil i testsvarene læses fra begge sider: stikregnskabet passer med DDS, teksten nævner kun kort fra den
// hånd eller side, der har dem, og de to eksempler, Frank godkendte, giver de ventede teknikker.
import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FLEST_LINJER, spilplan } from '../spilplan';
import { BYDEFORMER } from '../sprog/bydeform';
import { fund } from '../sprog/fagord';
import type { Plads, Spil } from '../typer';
import eksempler from './data/plan-eksempler.json';
import { hold, par, par3287, PAR_3287_URL, tekst, vis } from './hjaelp';

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

const alleSpil = () => [...par().spil, ...par3287().spil, ...hold().spil];
const vend = (s: Spil): Spil => ({ ...s, retning: s.retning === 'NS' ? 'OV' : 'NS' });
const side = (p: Plads) => (p === 'N' || p === 'S' ? 'NS' : 'OV');
const RANG: Record<string, string> = { E: 'A', K: 'K', D: 'Q', B: 'J' };
const FARVE: Record<string, number> = { '♠': 0, '♥': 1, '♦': 2, '♣': 3 };

/** Kortene i en sætning: "♠EK og ♦10" → [[0, 'A'], [0, 'K'], [2, 'T']]. */
const kortI = (t: string) =>
  [...t.matchAll(/([♠♥♦♣])((?:10|[EKDB2-9])+)/g)].flatMap(([, f, r]) => [...r.replace(/10/g, 'T')].map((k) => [FARVE[f], RANG[k] ?? k] as const));
const NAVNE: Record<string, Plads> = { Nord: 'N', Øst: 'E', Syd: 'S', Vest: 'W' };
const har = (s: Spil, p: Plads, [f, k]: readonly [number, string]) => s.haender[p].split('.')[f].includes(k);

describe('Planen for alle spil i testsvarene, set fra begge sider', () => {
  const planer = alleSpil().flatMap((s) => [s, vend(s)]).map((s) => ({ s, p: spilplan(s)! }));

  it('har en til seks linjer og et stikregnskab, der passer med DDS og kontrakten', () => {
    expect(planer).toHaveLength(160);
    for (const { s, p } of planer) {
      expect(p.linjer.length, `spil ${s.nummer}`).toBeGreaterThan(0);
      expect(p.linjer.length, `spil ${s.nummer}`).toBeLessThanOrEqual(FLEST_LINJER);
      expect(p.stik).toBe(s.linje!.filter((x) => side(x.vinder) === side(s.spilfoerer!)).length);
      if (s.ddEfter !== null) expect(p.stik, `spil ${s.nummer}`).toBe(s.ddEfter);
      expect(p.modspil).toBe(side(s.spilfoerer!) !== s.retning);
      const [led, sum] = p.regnskab.replace(/^Spilfører: /, '').split(' = ');
      expect(led.split(' + ').reduce((n, x) => n + Number(x.split(' ')[0]), 0)).toBe(p.stik);
      expect(sum.startsWith(`${p.stik} stik. `)).toBe(true);
      const mangler = Number(s.kontrakt![0]) + 6 - p.stik;
      expect(sum.endsWith(mangler > 0 ? `Kontrakten går ${mangler} ned.` : mangler < 0 ? `Kontrakten går hjem med ${-mangler} overstik.` : 'Kontrakten går hjem.')).toBe(true);
    }
  });

  it('linjerne står i stikkenes rækkefølge, i beskrivende form og med husets ord', () => {
    for (const { s, p } of planer) {
      expect(p.linjer.map((l) => l.stik)).toEqual(p.linjer.map((l) => l.stik).sort((a, b) => a - b));
      for (const t of [...p.linjer.map((l) => l.tekst), p.regnskab, p.udspil ?? '']) {
        expect(fund(t), t).toEqual([]);
        expect(t, `spil ${s.nummer}`).not.toMatch(/undefined|null|NaN| {2}|\btopning|rejsning/i);
        for (const saetning of t.split(/\. /)) expect(BYDEFORMER.has(saetning.split(' ')[0].toLowerCase()), saetning).toBe(false);
      }
    }
  });

  it('det, teksten siger om hænderne, passer: hvem der har de højere kort, og hvem der får stikkene', () => {
    let set = 0;
    for (const { s, p } of planer) {
      for (const l of p.linjer) {
        const t = `spil ${s.nummer}: ${l.tekst}`;
        // "fordi Øst har ♠K" og "gennem Syd, der har ♦E": pladsen har kortene fra start.
        for (const [, hvem, kortene] of l.tekst.matchAll(/(?:fordi|gennem) (Nord|Øst|Syd|Vest),?(?: der)? har ([^.]*?)(?:,|\.)/g)) {
          for (const k of kortI(kortene)) expect(har(s, NAVNE[hvem], k), t).toBe(true);
          set++;
        }
        // "Så giver ♦D og ♦9 stik" og "giver stik undervejs": kortene er på den side, der læser, og tager et stik på linjen.
        const gode = /[Ss]å giver (.*?) stik/.exec(l.tekst)?.[1] ?? (l.tag === 'sikre' ? l.tekst : /, så (.*?) giver stik/.exec(l.tekst)?.[1]);
        if (!gode) continue;
        set++;
        for (const [f, k] of kortI(gode)) {
          const stik = s.linje!.find((x) => x.kort.includes('SHDC'[f] + k))!;
          const i = stik.kort.indexOf('SHDC'[f] + k);
          const plads = ('NESW'[('NESW'.indexOf(stik.udspiller) + i) % 4]) as Plads;
          expect(stik.vinder, t).toBe(plads);
          expect(side(plads) === s.retning, t).toBe(true);
        }
      }
    }
    expect(set).toBeGreaterThan(150);
  });

  it('et spil, der er meldt pas, ikke er spillet eller mangler linjen, har ingen plan', () => {
    const s = par().spil[0];
    expect(spilplan({ ...s, kontrakt: 'Pas', spilfoerer: null })).toBeNull();
    expect(spilplan({ ...s, spillet: false })).toBeNull();
    expect(spilplan({ ...s, linje: undefined })).toBeNull();
    expect(spilplan({ ...s, linje: s.linje!.slice(0, 12) })).toBeNull();
  });
});

describe('De to eksempler, Frank godkendte', () => {
  it('4♠ af Nord med udspil ♣K: toppe, trumftræk og trumfninger giver 10 stik, et mere end før udspillet', () => {
    const p = spilplan(eksempler.spilfoering as unknown as Spil)!;
    expect(p.linjer.map((l) => l.tag)).toEqual(['udspil', 'toppe', 'trumftraek', 'trumfning', 'sikre']);
    expect(p.linjer[0].tekst).toBe('♣K vindes med ♣E på hånden.');
    expect(p.linjer[1].tekst).toBe('♥D falder i farvens 1. runde, så ♥B giver stik.');
    expect(p.regnskab).toBe('3 trumfstik + 2 trumfninger + 3 hjerter + 2 klør = 10 stik. Kontrakten går hjem.');
    expect(p.udspil).toMatch(/^Udspillet ♣K kostede modparten 1 stik\. Bedre var .+, som holder jer på 9 stik\.$/);
  });

  it('3NT af Syd: Øst holder ♣E tilbage, til Syd ikke har flere klør, og spilfører får 8 stik i stedet for 12', () => {
    const p = spilplan(eksempler.modspil as unknown as Spil)!;
    expect(p.modspil).toBe(true);
    const h = p.linjer.find((l) => l.tag === 'holdup')!;
    expect(h.tekst).toContain('I stik 2 lægges ♣4 hos Øst, selv om stikket kan vindes. Vindes det, får spilfører 12 stik i stedet for 8.');
    expect(h.tekst).toContain('♣E får først stik 3, og så har Syd ikke flere ♣. Nord har ingen høje kort i de andre farver.');
    expect(p.regnskab).toBe('Spilfører: 2 spar + 2 hjerter + 3 ruder + 1 klør = 8 stik. Kontrakten går 1 ned.');
  });
});

describe('Kortet i analysevinduet', () => {
  it('hedder "Sådan spilles den", når parret spillede kontrakten, og siger, at det bygger på åbne kort', () => {
    vis('#/spil/1', par3287(), PAR_3287_URL);
    const k = screen.getByRole('region', { name: 'Sådan spilles den' });
    const p = spilplan(par3287().spil[0])!;
    expect([...k.querySelectorAll('.plan-linjer li')]).toHaveLength(p.linjer.length);
    expect(tekst(k)).toContain('med åbne kort');
    expect(tekst(k)).toContain('Ved bordet kan en anden vej være den rigtige');
    expect(tekst(k)).toContain(p.regnskab);
    expect(within(k).getByText('Stik for stik').closest('details')!.open).toBe(false);
  });

  it('hedder "Sådan forsvares den", når parret var i modspil', () => {
    vis('#/spil/1', par());
    expect(screen.getByRole('region', { name: 'Sådan forsvares den' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Sådan spilles den' })).toBeNull();
  });
});
