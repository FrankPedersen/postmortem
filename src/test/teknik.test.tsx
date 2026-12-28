// @vitest-environment jsdom
// Accepttest for del B (SPEC-postmortem-1b-maerker.md): aftenens oversigt med kortet "Teknikker i aftenens spil",
// filtrene "Skvis · n" og "Indspil · n" og mærkerne i spillisten. Skrevet før appen blev ændret.
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Analyse } from '../typer';
import { hold, HOLD_URL, par, tekst, vaelg, vis } from './hjaelp';

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

const spilListe = () => within(screen.getByRole('list', { name: 'Spillene' })).queryAllByRole('link');
const kortet = () => screen.getByRole('region', { name: 'Teknikker i turneringens spil' });
const viSpillede = (s: Analyse['spil'][number]) => s.spilfoerer !== null && (s.retning === 'NS') === (s.spilfoerer === 'N' || s.spilfoerer === 'S');

describe('Testsvarene', () => {
  it('har de nye felter fra funktionen (SVAR.md, vindue 1b)', () => {
    for (const a of [par(), hold()]) {
      expect(Object.keys(a.teknikker!).sort()).toEqual(['dyk', 'eliminering', 'holdup', 'indspil', 'krydstrumfning', 'mortonsFork', 'omvendtTrumfning', 'skvis', 'spilfoerer', 'taberPaaTaber', 'trumfkup', 'undgaaelse']);
      for (const s of a.spil) {
        expect(s.teknik!.beregnet).toBe(true);
        expect(s.linje).toHaveLength(13);
        expect(s.raad!.udspil.bedste.length).toBeGreaterThan(0);
        expect(s.maerker.every((m) => ['skvis', 'indspil', 'eliminering', 'dyk', 'holdup', 'krydstrumfning', 'omvendtTrumfning', 'taberPaaTaber', 'undgaaelse', 'trumfkup', 'mortonsFork'].includes(m))).toBe(true);
      }
    }
    // De tre mærker fra Afklaret: 452 spil 3 (skvis), 452 spil 18 (indspil) og 450 spil 9 (indspil mod holdet); dertil
    // vindue 8: krydstrumfning i 452 spil 11 og 22;
    // vindue 3: eliminering mulig i 452 spil 18 og 450 spil 9, dyk i 452 spil 10 og hold-up i 452 spil 4 og 450 spil 14.
    expect(par().spil.filter((s) => s.maerker.length).map((s) => [s.nummer, s.maerker])).toEqual([
      [3, ['skvis']],
      [4, ['holdup']],
      [10, ['dyk']],
      [11, ['krydstrumfning']],
      [13, ['omvendtTrumfning']],
      [18, ['indspil', 'eliminering']],
      [22, ['krydstrumfning']],
      [25, ['undgaaelse']],
      [26, ['taberPaaTaber']],
    ]);
    expect(hold().spil.filter((s) => s.maerker.length).map((s) => [s.nummer, s.maerker])).toEqual([[6, ['taberPaaTaber']], [9, ['indspil', 'eliminering']], [14, ['holdup']]]);
  });
});

describe('Teknikker i turneringens spil', () => {
  it('452: kortet viser Skvis 1 og Indspil 1 og linjen "Taget ved jeres bord: 2 af 2"', () => {
    vis('#/aften', par());
    const k = kortet();
    expect(tekst(within(k).getByText('Skvis').closest('li'))).toBe('Skvis 1');
    expect(tekst(within(k).getByText('Indspil').closest('li'))).toBe('Indspil 1');
    expect(tekst(within(k).getByText('Eliminering').closest('li'))).toBe('Eliminering 1');
    expect(tekst(within(k).getByText('Dyk').closest('li'))).toBe('Dyk 1');
    expect(tekst(within(k).getByText('Hold-up').closest('li'))).toBe('Hold-up 1');
    // Parret var spilfører i begge spil og tog DD-stikkene i begge (kun skvis og indspil tæller med her).
    const a = par();
    const klassisk = (s: (typeof a.spil)[number]) => s.maerker.filter((m) => m === 'skvis' || m === 'indspil');
    const egne = a.spil.filter((s) => klassisk(s).length && viSpillede(s));
    const taget = egne.filter((s) => klassisk(s).every((m) => s.stik! >= s.teknik![m]!.medTeknik));
    expect([taget.length, egne.length]).toEqual([2, 2]);
    expect(tekst(within(k).getByText('Taget ved jeres bord').closest('li'))).toBe('Taget ved jeres bord 2 af 2');
    expect(tekst(k)).toContain('mulige med åbne kort');
    expect(tekst(k)).toContain('de sidste seks stik');
  });

  it('450: Skvis 0 og Indspil 1; linjen om jeres bord står der ikke, når holdet ikke var spilfører i spillet', () => {
    vis('#/aften', hold(), HOLD_URL, vaelg());
    const k = kortet();
    expect(tekst(within(k).getByText('Skvis').closest('li'))).toBe('Skvis 0');
    expect(tekst(within(k).getByText('Indspil').closest('li'))).toBe('Indspil 1');
    expect(within(k).queryByText('Taget ved jeres bord')).toBeNull();
  });

  it('uden mærker vises hverken kortet eller teknikfiltrene (SPEC-postmortem-7-overskuelighed.md)', () => {
    const a = par();
    for (const s of a.spil) {
      s.maerker = [];
      s.teknik = { ...s.teknik!, skvis: null, indspil: null, eliminering: null, dyk: null, holdup: null, krydstrumfning: null, omvendtTrumfning: null, taberPaaTaber: null, undgaaelse: null, trumfkup: null, mortonsFork: null, kastIndSkvis: false };
    }
    a.teknikker = { ...a.teknikker!, skvis: { spil: 0, somSpilfoerer: 0, taget: 0 }, indspil: { spil: 0, somSpilfoerer: 0, taget: 0 } };
    vis('#/aften', a);
    expect(screen.queryByRole('region', { name: 'Teknikker i turneringens spil' })).toBeNull();
    expect(within(screen.getByRole('group', { name: 'Filter' })).getAllByRole('button')).toHaveLength(3);
  });

  it('kortet står mellem faktorerne og spillene', () => {
    vis('#/aften', par());
    const overskrifter = screen.getAllByRole('heading', { level: 2 }).map(tekst);
    // Fra SPEC-postmortem-2a står kortet "Spil værd at se på" først (skærm 1); resten er som før.
    expect(overskrifter.slice(0, 4)).toEqual(['Spil værd at se på', 'Hvor gik pointene?', 'Teknikker i turneringens spil', 'Spillene']);
  });
});

describe('Filtrene', () => {
  it('tre ens felter med antal, og teknikkerne på deres egen række', () => {
    vis('#/aften', par());
    const knapper = within(screen.getByRole('group', { name: 'Filter' })).getAllByRole('button').map(tekst);
    expect(knapper[0]).toBe('32 Alle spil');
    expect(knapper[1]).toMatch(/^\d+ Værd at se på$/);
    expect(knapper[2]).toMatch(/^\d+ Tabte point$/);
    expect(knapper.slice(3)).toEqual(['Skvis · 1', 'Indspil · 1', 'Eliminering · 1', 'Dyk · 1', 'Hold-up · 1', 'Krydstrumfning · 2', 'Omvendt trumfning · 1', 'Taber på taber · 1', 'Undgåelsesspil · 1']);
  });

  it('"Skvis · 1" og "Indspil · 1" viser kun spillene med mærket, og Alle viser dem igen', () => {
    vis('#/aften', par());
    const skvis = screen.getByRole('button', { name: 'Skvis · 1' });
    const indspil = screen.getByRole('button', { name: 'Indspil · 1' });
    fireEvent.click(skvis);
    expect(skvis.getAttribute('aria-pressed')).toBe('true');
    expect(spilListe().map((l) => l.getAttribute('href'))).toEqual(['#/spil/3']);
    fireEvent.click(indspil);
    expect(skvis.getAttribute('aria-pressed')).toBe('false');
    expect(indspil.getAttribute('aria-pressed')).toBe('true');
    expect(spilListe().map((l) => l.getAttribute('href'))).toEqual(['#/spil/18']);
    fireEvent.click(screen.getByRole('button', { name: '32 Alle spil' }));
    expect(spilListe()).toHaveLength(32);
  });

  it('450: Skvis med 0 spil vises ikke, og "Indspil · 1" viser spil 9', () => {
    vis('#/aften', hold(), HOLD_URL, vaelg());
    expect(screen.queryByRole('button', { name: /^Skvis/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Indspil · 1' }));
    expect(spilListe().map((l) => l.getAttribute('href'))).toEqual(['#/spil/9']);
  });
});

describe('Mærkerne i spillisten', () => {
  const teknikMærker = (link: Element) => [...link.querySelectorAll('.teknik-maerke')].map(tekst);

  it('452: krydstrumfning i 11 og 22, skvis i spil 3, hold-up i 4, dyk i 10 og indspil med eliminering mulig i 18; de andre spil har intet teknikmærke', () => {
    vis('#/aften', par());
    const links = spilListe();
    for (const [i, s] of par().spil.entries()) {
      const ventet =
        s.nummer === 3 ? ['Skvis mulig'] : s.nummer === 4 ? ['Hold-up'] : s.nummer === 10 ? ['Dyk'] : s.nummer === 18 ? ['Indspil muligt', 'Eliminering mulig'] : s.nummer === 11 || s.nummer === 22 ? ['Krydstrumfning'] : s.nummer === 13 ? ['Omvendt trumfning'] : s.nummer === 25 ? ['Undgåelsesspil'] : s.nummer === 26 ? ['Taber på taber'] : [];
      expect(teknikMærker(links[i]), `spil ${s.nummer}`).toEqual(ventet);
      // Mærket fra vindue 1c (spillets mest negative faktor) står der stadig, én gang.
      expect(links[i].querySelectorAll('.maerke')).toHaveLength(1);
    }
  });

  it('450: spil 9 har "Indspil muligt mod jer", fordi holdet var i modspil', () => {
    vis('#/aften', hold(), HOLD_URL, vaelg());
    const s = hold().spil.find((x) => x.nummer === 9)!;
    expect(viSpillede(s)).toBe(false);
    const links = spilListe();
    expect(teknikMærker(links[8])).toEqual(['Indspil muligt mod jer', 'Eliminering mulig mod jer']);
    expect(links.flatMap(teknikMærker)).toEqual(['Taber på taber', 'Indspil muligt mod jer', 'Eliminering mulig mod jer', 'Hold-up']);
  });

  it('en skvis mod parret hedder "Skvis mulig mod jer"', () => {
    // Samme spil set fra den anden side: parret sidder Øst–Vest, og Nord er stadig spilfører.
    const a = par();
    const s = a.spil.find((x) => x.nummer === 3)!;
    s.retning = 'OV';
    vis('#/aften', a);
    expect(teknikMærker(spilListe()[2])).toEqual(['Skvis mulig mod jer']);
  });
});

describe('Et svar uden de nye felter', () => {
  it('vises som før: ingen kort om teknikker, ingen filtre for mærker og ingen teknikmærker', () => {
    // Et svar fra før vindue 1b kan ligge i sessionStorage i en åben fane.
    const a = par();
    delete a.teknikker;
    // Et svar fra før vindue 1b har heller ikke felterne fra v2a (SPEC-postmortem-2a).
    delete a.vaerdAtSePaa;
    for (const s of a.spil) {
      s.maerker = [];
      delete s.teknik;
      delete s.raad;
      delete s.linje;
      delete s.meldesamtale;
      delete s.vaerd;
    }
    vis('#/aften', a);
    expect(screen.queryByRole('region', { name: 'Teknikker i turneringens spil' })).toBeNull();
    expect(within(screen.getByRole('group', { name: 'Filter' })).getAllByRole('button')).toHaveLength(2);
    expect(document.querySelectorAll('.teknik-maerke')).toHaveLength(0);
    expect(spilListe()).toHaveLength(32);
    cleanup();
    vis('#/spil/3', a);
    expect(screen.getByRole('figure', { name: /^Bordet/ })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Råd til spilføringen' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Råd til modspillet' })).toBeNull();
  });
});
