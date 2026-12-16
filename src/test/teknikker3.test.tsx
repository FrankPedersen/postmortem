// @vitest-environment jsdom
// SPEC-postmortem-3-flere-teknikker.md, del B: dyk, hold-up og eliminering mulig i analysevinduet.
import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { Analyse } from '../typer';
import { HOLD_URL, hold, par, tekst, vaelg, vis } from './hjaelp';

const spil = (a: Analyse, nr: number) => a.spil.find((s) => s.nummer === nr)!;

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

const afsnit = (navn: string) => screen.getByRole('region', { name: navn });

describe('Eliminering mulig, 452 spil 18', () => {
  it('står som mærke og blok med de eliminerede farver, og siger, at den ikke er bevist', () => {
    vis('#/spil/18', par());
    const r = afsnit('Råd til spilføringen');
    expect(within(r).getByRole('heading', { level: 3, name: 'Eliminering mulig mod Øst' })).toBeTruthy();
    expect(tekst(r)).toContain('Spilførersiden har spillet ♠ og ♣ ud, til Øst var tom i farven.');
    expect(tekst(r)).toContain('Eliminering er kun mulig');
    expect(within(r).getAllByRole('link').map(tekst)).toContain('Eliminering i ordbogen');
  });
});

describe('Hold-up og dyk', () => {
  it('452 spil 4: hold-up af spilføringen står i Råd til spilføringen, med stikkene med og uden', () => {
    vis('#/spil/4', par());
    const s = spil(par(), 4);
    expect(s.teknik!.holdup).toMatchObject({ side: 'spilfoering', stik: 1, haand: 'E', kort: 'H3', medTeknik: 9, udenTeknik: 8 });
    expect(s.spilfoerer).toBe('W');   // parret var i modspil: afsnittet hedder Spilførerens spil (modparten)
    const r = afsnit('Spilførerens spil (modparten)');
    expect(within(r).getByRole('heading', { level: 3, name: 'Hold-up i ♥' })).toBeTruthy();
    expect(tekst(r)).toContain('Spilførersiden får 9 stik, når der dykkes, og 8, hvis stikket vindes.');
    expect(tekst(r)).toContain('♥3');
    expect(within(r).getAllByRole('link').map(tekst)).toContain('Hold-up i ordbogen');
  });

  it('452 spil 10: dyk af spilføringen', () => {
    vis('#/spil/10', par());
    const r = afsnit('Råd til spilføringen');
    expect(within(r).getByRole('heading', { level: 3, name: 'Dyk i ♥' })).toBeTruthy();
    expect(within(r).getAllByRole('link').map(tekst)).toContain('Dyk i ordbogen');
    expect(within(r).getByRole('figure', { name: /^Stillingen før stik 7/ })).toBeTruthy();
  });

  it('450 spil 14: modspillets hold-up står i Råd til modspillet', () => {
    vis('#/spil/14', hold(), HOLD_URL, vaelg());
    const r = afsnit('Råd til modspillet');
    expect(within(r).getByRole('heading', { level: 3, name: 'Hold-up i ♦' })).toBeTruthy();
    expect(tekst(r)).toContain('Modspillet:');
  });
});
