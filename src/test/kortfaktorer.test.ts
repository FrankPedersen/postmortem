/** Accepttest for v2c-2 (SPEC-postmortem-2c-kort-for-kort.md): pointene, faktorerne kort for kort og reglerne ved bordet. */
import { describe, expect, it } from 'vitest';
import { afspil, forudfyldt, lovlige, opsaetning, restTilSpilfoerer, type Stand } from '../kort';
import { kortFaktorer, medKortForKort, type KortGemt } from '../kortfaktorer';
import { punkter } from '../point';
import { FAKTORER } from '../typer';
import kortData from './data/kort-452.json';
import { hold, par, par3287 } from './hjaelp';

const kort = kortData as unknown as Record<string, KortGemt>;
const sum = (f: Record<string, number>) => FAKTORER.reduce((a, k) => a + f[k], 0);

describe('point.ts holdes op mod funktionens point', () => {
  for (const [navn, lav] of [['par 452', par], ['par 3287', par3287], ['hold 450', hold]] as const) {
    it(`P(stik) er spillets point i ${navn}`, () => {
      const a = lav();
      let regnet = 0;
      for (const s of a.spil.filter((x) => x.spillet && x.kontrakt !== 'Pas' && x.faktorer)) {
        const P = punkter(a, s);
        expect(P, `spil ${s.nummer}`).not.toBeNull();
        expect(P!(s.stik!)).toBeCloseTo(s.point!, 9);
        regnet++;
      }
      expect(regnet).toBeGreaterThan(5);
    });
  }
});

describe('faktorerne kort for kort', () => {
  it('summen af faktorerne og Meldinger er uændrede, og Spilføring og Modspil er højst 0', () => {
    const a = par();
    for (const [nr, g] of Object.entries(kort)) {
      const s = a.spil.find((x) => x.nummer === Number(nr))!;
      const r = kortFaktorer(a, s, g)!;
      expect(r, `spil ${nr}`).not.toBeNull();
      expect(sum(r.ny)).toBeCloseTo(sum(r.v1), 9);
      expect(r.ny.meldinger).toBe(r.v1.meldinger);
      expect(r.ny.spilfoering).toBeLessThanOrEqual(1e-9);
    }
  });

  it('medKortForKort ændrer kun spillene med forløb, turneringens faktorer følger med, og summen og procenten er uændrede', () => {
    const a = par();
    const b = medKortForKort(a, kort);
    expect(b.spil.filter((s) => s.kortForKort).map((s) => s.nummer)).toEqual(Object.keys(kort).map(Number));
    expect(sum(b.faktorer)).toBeCloseTo(sum(a.faktorer), 9);
    expect(b.resultat).toEqual(a.resultat);
    expect(b.faktorer.meldinger).toBeCloseTo(a.faktorer.meldinger, 9);
    for (const s of b.spil) {
      const f = FAKTORER.reduce((t, k) => t + (s.faktorer?.[k] ?? 0), 0);
      const f0 = a.spil.find((x) => x.nummer === s.nummer)!;
      expect(f).toBeCloseTo(FAKTORER.reduce((t, k) => t + (f0.faktorer?.[k] ?? 0), 0), 9);
      if (!s.kortForKort) expect(s).toBe(f0);
    }
    // aftenens faktorer = summen af spillenes
    for (const k of FAKTORER) expect(b.faktorer[k]).toBeCloseTo(b.spil.reduce((t, s) => t + (s.spillet && s.faktorer ? s.faktorer[k] : 0), 0), 9);
  });

  it('uden forløb, og når forløbets stik ikke er bridge.dks, er svaret uændret', () => {
    const a = par();
    expect(medKortForKort(a, undefined)).toBe(a);
    expect(medKortForKort(a, {})).toBe(a);
    const s = a.spil.find((x) => x.nummer === 1)!;
    const forkert = { ...kort['1'], svar: { ...kort['1'].svar, slut: kort['1'].svar.slut + 1 } };
    expect(kortFaktorer(a, s, forkert)).toBeNull();
  });
});

describe('reglerne ved bordet', () => {
  const a = par();
  const s = a.spil.find((x) => x.nummer === 1)!;
  const o = opsaetning(s)!;

  it('udspillet fra bridge.dk er forudfyldt, hvis det er lovligt', () => {
    expect(forudfyldt(s, o)).toEqual([s.udspil]);
    expect(forudfyldt({ ...s, udspil: null }, o)).toEqual([]);
  });

  it('kun lovlige kort kan tastes, og stikkets vinder spiller ud', () => {
    const g = kort['1'].forloeb;
    const st = afspil(o, g) as Stand;
    expect(st.stik).toHaveLength(5);
    expect(st.igang).toEqual([]);
    expect(st.tagetSpilfoerer + st.tagetModparten).toBe(5);
    expect(st.iTur).toBe(st.stik.at(-1)!.vinder);
    for (let i = 1; i < st.stik.length; i++) expect(st.stik[i].udspiller).toBe(st.stik[i - 1].vinder);
    // et kort, der ikke findes på hånden, afvises
    expect(afspil(o, [...g.slice(0, 1), g[0]])).toMatchObject({ nr: 2 });
    // følge farven: har hånden farven, er kun den lovlig
    const midt = afspil(o, g.slice(0, 1)) as Stand;
    const farve = g[0][0];
    const har = midt.haender[midt.iTur].filter((k) => k[0] === farve);
    expect(lovlige(midt)).toEqual(har.length ? har : midt.haender[midt.iTur]);
  });

  it('"Resten giver N stik" regnes af bridge.dks stik og kun ved et helt stik', () => {
    const g = kort['1'].forloeb;
    const st = afspil(o, g) as Stand;
    expect(restTilSpilfoerer(st, s.stik)).toBe(s.stik! - st.tagetSpilfoerer);
    expect(restTilSpilfoerer(afspil(o, g.slice(0, 5)) as Stand, s.stik)).toBeNull();
    expect(restTilSpilfoerer(st, null)).toBeNull();
    expect(restTilSpilfoerer(st, st.tagetSpilfoerer - 1)).toBeNull();
  });
});
