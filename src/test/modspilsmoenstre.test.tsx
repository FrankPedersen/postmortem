// @vitest-environment jsdom
// Accepttest 4-6 i SPEC-postmortem-10-modspilsmoenstre.md: modspillets seks mærker i "Sådan forsvares den", i rådene, på
// oversigten og i filtrene, og et svar fra en ældre funktion uden felterne.
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spilplan } from '../spilplan';
import { BYDEFORMER } from '../sprog/bydeform';
import { fund } from '../sprog/fagord';
import { T } from '../tekster';
import type { Analyse, ModspilsMoenster, Spil } from '../typer';
import { MODSPILS_MOENSTRE } from '../udledt';
import eksempler from './data/modspil-eksempler.json';
import { par, tekst, vis } from './hjaelp';

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

const NAVNE = MODSPILS_MOENSTRE as readonly ModspilsMoenster[];
/** Eksemplet lagt i spil 1 på en aften, set fra modspillet. */
const aften = (navn: ModspilsMoenster, retning = 'OV'): Analyse => {
  const a = par();
  a.spil[0] = { ...a.spil[0], ...(eksempler[navn] as unknown as Partial<Spil>), retning: retning as Spil['retning'], stik: null };
  return a;
};
const eks = (navn: ModspilsMoenster, retning = 'OV') => aften(navn, retning).spil[0];
const RAEKKE: Record<ModspilsMoenster, string> = {
  trumfforfremmelse: 'Trumfforfremmelse', trumfpres: 'Trumfpres', merrimac: 'Merrimac-kup', deschapelles: 'Deschapelles-kup', krokodillekup: 'Krokodillekup', afblokering: 'Afblokering',
};

describe.each(NAVNE)('%s', (navn) => {
  it('står i "Sådan forsvares den" og ikke i "Sådan spilles den"', () => {
    const linje = spilplan(eks(navn))!.linjer.find((l) => l.tag === navn);
    expect(linje?.tekst).toBe(T.plan.moenster[navn](eks(navn).teknik![navn]!.stik));
    expect(spilplan(eks(navn, 'NS'))!.linjer.some((l) => l.tag === navn)).toBe(false);
  });

  it('teksterne følger husets ord og beskrivende form', () => {
    for (const t of [T.plan.moenster[navn](3), T.raad.spot[navn]]) {
      expect(fund(t), t).toEqual([]);
      expect(t).not.toMatch(/indkomst|blindemand|slås/);
      for (const s of t.split(/[.:] /)) expect(BYDEFORMER.has(s.split(' ')[0].toLowerCase()), s).toBe(false);
    }
  });

  it('står i Råd til modspillet med link til ordbogen, ikke i Råd til spilføringen', () => {
    vis('#/spil/1', aften(navn));
    const modspil = screen.getByRole('region', { name: 'Råd til modspillet', hidden: true });
    expect(within(modspil).getByRole('heading', { level: 3, name: RAEKKE[navn], hidden: true })).toBeTruthy();
    const link = within(modspil).getByRole('link', { name: `${RAEKKE[navn] === 'Trumfpres' ? 'Trumfpres' : RAEKKE[navn]} i ordbogen`, hidden: true });
    expect(link.getAttribute('href')).toBe(T.raad.ordbogLink[navn]);
    for (const h of screen.queryAllByRole('region', { name: /Råd til spilføringen/, hidden: true })) expect(tekst(h)).not.toContain(RAEKKE[navn]);
  });

  it('har en række på oversigten og et filter', () => {
    vis('#/aften', aften(navn));
    const kort = screen.getByRole('region', { name: 'Teknikker i turneringens spil' });
    expect(tekst(within(kort).getByText(RAEKKE[navn]).closest('li'))).toBe(`${RAEKKE[navn]} 1`);
    fireEvent.click(screen.getByRole('button', { name: `${RAEKKE[navn]} · 1` }));
    expect(within(screen.getByRole('list', { name: 'Spillene' })).getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual(['#/spil/1']);
  });
});

describe('Et svar fra en ældre funktion', () => {
  it('uden de seks felter vises som før, uden rækker og filtre for dem', () => {
    const a = par();
    for (const n of NAVNE) {
      delete a.teknikker![n];
      for (const s of a.spil) delete s.teknik![n];
    }
    vis('#/aften', a);
    const kort = screen.getByRole('region', { name: 'Teknikker i turneringens spil' });
    for (const n of NAVNE) expect(within(kort).queryByText(RAEKKE[n])).toBeNull();
    expect(within(kort).getByText('Trumfkup')).toBeTruthy();
  });
});
