// @vitest-environment jsdom
// Accepttest 4 (SPEC-postmortem-6-kortdom.md): de fire domme, stillingen ved tryk, gem og Udvikling, og en funktion, der
// ikke er udrullet.
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { domTal, regnDomme, type KortDomSvar } from '../kortdom';
import { kortFaktorer, medKortForKort, type KortGemt } from '../kortfaktorer';
import { gemAftenen, aftener } from '../lager-aftener';
import { T } from '../tekster';
import domData from './data/dom-452.json';
import kortData from './data/kort-452.json';
import { falskFetch, krop, par, svar, tekst, visMedKort } from './hjaelp';

const kort = kortData as unknown as Record<string, KortGemt>;
const doms = domData as unknown as Record<string, KortDomSvar>;
const g = kort['1'];

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const spil1 = () => par().spil.find((s) => s.nummer === 1)!;

describe('dommen', () => {
  it('giver de fire domme efter forskellen og det, kortet kostede', () => {
    const s = spil1();
    const d = doms['1'].kort[0];
    const lav = (mit: number, anden: number, kostede: number) => {
      const svar: KortDomSvar = {
        kort: [{ ...d, giv: 50, valg: [{ kort: [d.kort], stik: mit.toString(16).repeat(50) }, { kort: ['ZZ'], stik: anden.toString(16).repeat(50) }] }],
      };
      const ks = g.svar.kort.map((k) => (k.nr === d.nr ? { ...k, kostede } : k));
      return regnDomme(par(), s, { ...g, svar: { ...g.svar, kort: ks } }, svar)![0].dom;
    };
    // Spilførersidens stik: for modspillet er færre bedre.
    const spilfoerer = [s.spilfoerer, ({ N: 'S', S: 'N', E: 'W', W: 'E' } as const)[s.spilfoerer!]].includes(d.plads);
    const [godt, daarligt] = spilfoerer ? [10, 8] : [8, 10];
    expect(lav(godt, godt, 0)).toBe('godt');
    expect(lav(godt, godt, 1)).toBe('uheld');
    expect(lav(daarligt, godt, 0)).toBe('held');
    expect(lav(daarligt, godt, 1)).toBe('fejl');
  });

  it('kun parrets kort dømmes, og hvert kort, der kostede, koster point eller intet', () => {
    const s = spil1();
    const linjer = regnDomme(par(), s, g, doms['1'])!;
    const vores = s.retning === 'NS' ? ['N', 'S'] : ['E', 'W'];
    expect(linjer.every((l) => vores.includes(l.plads))).toBe(true);
    for (const k of g.svar.kort) if (k.kostede > 0 && vores.includes(k.plads)) expect(linjer.some((l) => l.nr === k.nr)).toBe(true);
    expect(linjer.every((l) => l.point >= 0 && (l.kostede > 0 || l.point === 0))).toBe(true);
    expect(Object.values(domTal(linjer)).reduce((a, x) => a + x.antal, 0)).toBe(linjer.length);
  });

  it('gemmes ved aftenen uden hænder', () => {
    const s = spil1();
    const linjer = regnDomme(par(), s, g, doms['1'])!;
    const a = medKortForKort(par(), { 1: { ...g, domme: { krav: {}, linjer } } });
    expect(kortFaktorer(par(), s, g)).not.toBeNull();
    expect(gemAftenen(a)).toBe(true);
    const n = aftener()[0].noter[1];
    expect(n.domme!.length).toBe(linjer.length);
    expect(Object.keys(n.domme![0]).sort()).toEqual(['dom', 'kort', 'nr', 'point']);
  });
});

describe('Fejl eller uheld?', () => {
  it('sender hænder, forløb, parrets side og ingen krav, og viser dommene og stillingen', async () => {
    const f = falskFetch(svar(200, doms['1']));
    visMedKort('#/kort/1', par(), { 1: g });
    fireEvent.click(screen.getByRole('button', { name: T.kortdom.start }));
    const tabel = await screen.findByRole('table', { name: T.kortdom.opgoerelse });
    expect(within(tabel).getAllByRole('row')).toHaveLength(4);
    const b = krop(f, 0);
    expect(b.krav).toEqual({});
    expect(b.forloeb).toEqual(g.forloeb);
    expect(b.side).toBe(spil1().retning === 'NS' ? 'NS' : 'EW');
    const knapper = screen.queryAllByRole('button', { expanded: false }).filter((x) => x.classList.contains('kd-linje'));
    const linjer = regnDomme(par(), spil1(), g, doms['1'])!.filter((l) => l.dom !== 'godt');
    expect(knapper).toHaveLength(linjer.length);
    if (knapper.length) {
      fireEvent.click(knapper[0]);
      expect(tekst(document.querySelector('.kd-stilling'))).toContain(T.kortdom.stilling);
      expect(document.querySelectorAll('.kd-stilling .kfk-haand')).toHaveLength(4);
    }
    expect(JSON.parse(sessionStorage.getItem('postmortem')!).kort['1'].domme.linjer.length).toBeGreaterThan(0);
  });

  it('sender forløbets krav', async () => {
    const f = falskFetch(svar(200, doms['1']));
    visMedKort('#/kort/1', par(), { 1: g });
    const chips = screen.getByRole('group', { name: T.kortdom.forloebLabel });
    const sidste = within(chips).getAllByRole('button').at(-2)!;
    if (sidste.textContent !== T.kortdom.ingen) fireEvent.click(sidste);
    fireEvent.click(screen.getByRole('button', { name: T.kortdom.start }));
    await screen.findByRole('table', { name: T.kortdom.opgoerelse });
    expect(typeof krop(f, 0).krav).toBe('object');
  });

  it('viser en besked, når funktionen ikke er udrullet', async () => {
    falskFetch(svar(404, {}));
    visMedKort('#/kort/1', par(), { 1: g });
    fireEvent.click(screen.getByRole('button', { name: T.kortdom.start }));
    expect(tekst(await screen.findByRole('alert'))).toContain(T.kortdom.fejl.ikkeKlar);
  });
});
