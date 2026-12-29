// @vitest-environment jsdom
// Accepttest 1, 2, 3 og 5 i SPEC-postmortem-7-overskuelighed.md: filtrene, Held og uheld i tre dele med mærket
// "Modparten", tjeklisten til spillet og mailen med alle notater og stjernerne først.
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { medKortForKort, type KortGemt } from '../kortfaktorer';
import { gemNotat } from '../lager-aftener';
import type { Analyse } from '../typer';
import { heldDele, modpartenGav, spilHeld } from '../udledt';
import { gennemgang } from '../vaerd';
import kortData from './data/kort-452.json';
import { hold, HOLD_URL, ikkeSpillet, par, par3287, PAR_3287_URL, tekst, vaelg, vis } from './hjaelp';

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(cleanup);

const rund = (n: number, d: number) => Number(n.toFixed(d));
const knapper = () => within(screen.getByRole('group', { name: 'Filter' })).getAllByRole('button').map(tekst);

describe('Filtrene over Spillene', () => {
  it('16. november: tre felter med tallet først og kun de teknikker, der er i spillene', () => {
    vis('#/aften', par3287(), PAR_3287_URL);
    expect(knapper().slice(0, 2)).toEqual(['32 Alle spil', '8 Værd at se på']);
    expect(knapper()[2]).toMatch(/^\d+ Tabte point$/);
    expect(knapper().slice(3)).toEqual(['Hold-up · 1', 'Krydstrumfning · 3', 'Taber på taber · 1', 'Undgåelsesspil · 1', 'Trumfkup · 1', 'Trumfpres · 2']);
    expect(tekst(document.querySelector('.spillene'))).not.toContain('Hele rækken er et link');
    fireEvent.click(screen.getByRole('button', { name: 'Hold-up · 1' }));
    expect(within(screen.getByRole('list', { name: 'Spillene' })).getAllByRole('link')).toHaveLength(1);
  });
});

describe('Held og uheld i tre dele', () => {
  const kort = kortData as unknown as Record<number, KortGemt>;
  const justeret = (): Analyse => {
    // bridge.dk har justeret spil 5: point uden kontrakt; i svaret står det kun i summen af held.
    const a = par3287();
    const s = a.spil[4];
    a.faktorer.held += 8 - 7 - Object.values(s.faktorer!).reduce((x, y) => x + y, 0);
    a.spil[4] = { ...ikkeSpillet(s), point: 8, top: 14, procent: 57.1 };
    return a;
  };

  it.each([
    ['4. november', par],
    ['16. november', par3287],
    ['holdturneringen', hold],
    ['med tastet forløb', () => medKortForKort(par(), kort)],
    ['med en justeret score', justeret],
  ] as const)('%s: de tre tal lægger op til Held og uheld', (_navn, data) => {
    const a = data();
    const d = a.turnering.form === 'par' ? 1 : 2;
    const del = heldDele(a);
    expect(rund(del.spil + del.udspil + del.borde, d)).toBe(rund(a.faktorer.held, d));
    for (const s of a.spil) {
      if (!s.faktorer) continue;
      const h = spilHeld(s);
      expect(h.spil + h.udspil + h.borde).toBeCloseTo(s.faktorer.held, 9);
      expect(h.udspil === 0 || s.udspilseffekt!.udspilAf === 'modparten').toBe(true);
    }
  });

  it('et tastet forløb flytter kun Modpartens spil, ikke de andre borde', () => {
    const foer = par();
    const efter = medKortForKort(par(), kort);
    let aendret = 0;
    for (const [i, s] of efter.spil.entries()) {
      if (!s.kortForKort) continue;
      aendret++;
      expect(spilHeld(s).borde).toBeCloseTo(spilHeld(foer.spil[i]).borde, 9);
      expect(spilHeld(s).udspil).toBe(spilHeld(foer.spil[i]).udspil);
    }
    expect(aendret).toBeGreaterThan(0);
  });

  it.each([
    ['par', par3287, PAR_3287_URL, undefined, 'over eller under middel'],
    ['hold', hold, HOLD_URL, vaelg, 'mod jeres andet bord'],
  ] as const)('%s: oversigten viser tre talfelter og forklaringen, og mærket Modparten kommer fra 2', (_navn, data, url, liste, forklaring) => {
    vis('#/aften', data(), url, liste?.());
    const felter = within(screen.getByRole('list', { name: 'Held og uheld består af' })).getAllByRole('listitem').map(tekst);
    expect(felter.map((t) => t.replace(/^\S+ /, ''))).toEqual(['Modpartens spil', 'Modpartens udspil', 'De andre borde']);
    const omraade = tekst(screen.getByRole('region', { name: 'Hvor gik pointene?' }));
    expect(omraade).toContain('De andre borde: ');
    expect(omraade).toContain(forklaring);
    const links = within(screen.getByRole('list', { name: 'Spillene' })).getAllByRole('link');
    let antal = 0;
    for (const [i, s] of data().spil.entries()) {
      const h = spilHeld(s);
      const maerke = links[i].querySelector('.modparten-maerke');
      expect(!!maerke, `spil ${s.nummer}`).toBe(h.spil + h.udspil >= 2);
      if (maerke) {
        antal++;
        expect(tekst(maerke)).toMatch(/^Modparten \+\d+(,\d)?$/);
        expect(modpartenGav(s)).toBe(h.spil + h.udspil);
      }
    }
    expect(antal).toBeGreaterThan(0);
  });
});

describe('Tjeklisten i notatet', () => {
  const aabn = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Dybdeanalyse' }));
    fireEvent.click(screen.getByRole('button', { name: /Næste gang gør vi/ }));
    return [...document.querySelectorAll('.notat-tjek h3, .notat-tjek li strong')].map(tekst);
  };

  it('spilleplan, når parret spillede kontrakten', () => {
    vis('#/spil/1', par3287(), PAR_3287_URL);
    expect(aabn()).toEqual(['Tjekliste: spilleplan', 'Pausen:', 'Regnskabet:', 'Tempoet:', 'Forbindelserne:', 'Chancerne:']);
  });

  it('modspil, når parret var i modspil', () => {
    vis('#/spil/1', par());
    expect(aabn()).toEqual(['Tjekliste: modspil', 'Udspillet:', 'Tællingen:', 'Markeringerne:', 'Indkomsterne:', 'Reflekserne:']);
  });

  it('ingen, når spillet blev meldt pas', () => {
    const a = par();
    Object.assign(a.spil[0], { kontrakt: 'Pas', spilfoerer: null });
    vis('#/spil/1', a);
    expect(aabn()).toEqual([]);
  });
});

describe('Mailen', () => {
  it('spil med notat er med under egen overskrift, også når de ikke er blandt de 8, og kun én gang', () => {
    const a = par3287();
    const t = gennemgang(a, 'vaerd', { 1: { naesteGang: 'Slem først' }, 3: { aarsag: 'udspil' }, 12: {}, 26: { forloeb: ['S2'] } });
    expect(t).toContain('SPIL VÆRD AT SE PÅ (8)');
    expect(t).toContain('\nSPIL MED NOTAT (1)\n\nSpil 3 · ');
    expect(t).toContain('Årsag: Udspil');
    expect(t.match(/^Spil \d+ · /gm)).toHaveLength(9);
    expect(t.match(/^Spil 1 · /gm)).toHaveLength(1);
    expect(gennemgang(a, 'alle', { 3: { aarsag: 'udspil' } })).not.toContain('SPIL MED NOTAT');
    expect(gennemgang(a, 'vaerd')).not.toContain('SPIL MED NOTAT');
  });

  it('de stjernemarkerede står øverst under "Næste gang gør vi …" med ★', () => {
    const a = par3287();
    gemNotat(a, 1, { naesteGang: 'Slem først' });
    gemNotat(a, 8, { naesteGang: 'Trumf tælles', stjerne: true });
    vis('#/mail', a, PAR_3287_URL);
    expect(document.querySelector('pre')!.textContent).toContain('NÆSTE GANG GØR VI …\n- ★ Trumf tælles (spil 8)\n- Slem først (spil 1)\n');
  });
});
