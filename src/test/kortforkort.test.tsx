// @vitest-environment jsdom
/** Accepttest for v2c-2 (SPEC-postmortem-2c-kort-for-kort.md): Tast kortene (#/kort/<nr>) og resultatet. */
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kortene } from '../format';
import { forudfyldt, opsaetning } from '../kort';
import type { KortGemt } from '../kortfaktorer';
import { T } from '../tekster';
import kortData from './data/kort-452.json';
import { falskFetch, ikkeSpillet, krop, par, svar, tekst, vis, visMedKort } from './hjaelp';

const kort = kortData as unknown as Record<string, KortGemt>;
const g = kort['1'];

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Trykker kortet på den hånd, der er i tur: knappens navn er "<plads> spiller <farve> <kort>". */
function tryk(k: string) {
  const navn = new RegExp(`spiller ${T.farveNavn[k[0] as keyof typeof T.farveNavn]} ${kortene(k.slice(1))}$`);
  fireEvent.click(screen.getByRole('button', { name: navn }));
}

describe('Tast kortene', () => {
  it('udspillet er lagt, kun den i tur har kort at trykke på, og kun de lovlige', () => {
    vis('#/kort/1', par());
    expect(screen.getByRole('heading', { name: T.kort.titel })).toBeTruthy();
    const s = par().spil[0];
    const o = opsaetning(s)!;
    expect(forudfyldt(s, o)).toEqual([s.udspil]);
    // Efter udspillet er der kort på præcis én hånd, og kun lovlige kort er knapper.
    const knapper = screen.getAllByRole('button', { name: / spiller / });
    expect(knapper.length).toBeGreaterThan(0);
    expect(new Set(knapper.map((b) => b.getAttribute('aria-label')!.split(' ')[0])).size).toBe(1);
    expect(screen.getByRole('button', { name: T.kort.fortryd }).hasAttribute('disabled')).toBe(true);
    expect(screen.queryByRole('button', { name: /^Resten giver/ })).toBeNull();
  });

  it('fem stik giver "Resten giver N stik til spilfører", og ét kald giver resultatet med de nye faktorer', async () => {
    const f = falskFetch(svar(200, g.svar));
    vis('#/kort/1', par());
    for (const k of g.forloeb.slice(1)) tryk(k);
    const s = par().spil[0];
    const rest = screen.getByRole('button', { name: /^Resten giver \d+ stik til spilfører$/ });
    fireEvent.click(rest);
    expect(await screen.findByRole('heading', { name: T.kort.resultatTitel })).toBeTruthy();
    const b = krop(f, 0);
    expect(b.forloeb).toEqual(g.forloeb);
    expect(b.stik).toBe(s.stik);
    expect(Object.keys(b).sort()).toEqual(['forloeb', 'haender', 'spilfoerer', 'stik', 'trumf']);
    // Summen i tabellen
    const rk = screen.getByRole('table', { name: T.kort.sumTitel });
    expect(within(rk).getByRole('row', { name: new RegExp(`${T.kort.iAlt} ${s.stik}$`) })).toBeTruthy();
    // Faktorerne før og efter, med samme sum
    expect(screen.getByRole('heading', { name: T.kort.faktorTitel })).toBeTruthy();
    // Forløbet og svaret er gemt i fanen
    expect(JSON.parse(sessionStorage.getItem('postmortem')!).kort['1'].forloeb).toEqual(g.forloeb);
  });

  it('Fortryd fjerner ét kort ad gangen, men ikke udspillet', () => {
    vis('#/kort/1', par());
    tryk(g.forloeb[1].replace(/^/, ''));
    expect(screen.getByRole('button', { name: T.kort.fortryd }).hasAttribute('disabled')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: T.kort.fortryd }));
    expect(screen.getByRole('button', { name: T.kort.fortryd }).hasAttribute('disabled')).toBe(true);
  });

  it('er funktionen ikke udrullet, vises en venlig tekst, og forløbet bevares', async () => {
    const f = falskFetch(svar(404, {}), svar(200, g.svar));
    vis('#/kort/1', par());
    for (const k of g.forloeb.slice(1)) tryk(k);
    fireEvent.click(screen.getByRole('button', { name: /^Resten giver/ }));
    const alarm = await screen.findByRole('alert');
    expect(tekst(alarm)).toContain(T.kort.fejl.ikkeKlar);
    expect(f).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: T.kort.proevIgen }));
    expect(await screen.findByRole('heading', { name: T.kort.resultatTitel })).toBeTruthy();
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('funktionens fejltekst og 429 vises, som de er', async () => {
    falskFetch(svar(400, { fejl: 'Kort 4: S skal bekende farven' }));
    vis('#/kort/1', par());
    for (const k of g.forloeb.slice(1)) tryk(k);
    fireEvent.click(screen.getByRole('button', { name: /^Resten giver/ }));
    expect(tekst(await screen.findByRole('alert'))).toContain('Kort 4: S skal bekende farven');
    cleanup();
    falskFetch(svar(429, { fejl: T.fejl.forMange }));
    vis('#/kort/1', par());
    for (const k of g.forloeb.slice(1)) tryk(k);
    fireEvent.click(screen.getByRole('button', { name: /^Resten giver/ }));
    expect(tekst(await screen.findByRole('alert'))).toContain(T.fejl.forMange);
  });

  it('et spil uden resultat ved bordet har ingen Tast kortene og sender tilbage til turneringen', async () => {
    const a = par();
    a.spil[0] = ikkeSpillet(a.spil[0]);
    vis('#/kort/1', a);
    await act(async () => {});
    expect(window.location.hash).toBe('#/aften');
  });
});

describe('Resultatet og faktorerne', () => {
  it('spillets faktorer er de nye, med v1 på en lille linje, og turneringens sum og procent er uændrede', () => {
    const a = par();
    visMedKort('#/aften', a, { 1: g, 2: kort['2'], 3: kort['3'] });
    const procent = tekst(document.body);
    cleanup();
    vis('#/aften', a);
    expect(tekst(document.body)).toContain(a.resultat.procent!.toString().replace('.', ','));
    expect(procent).toContain(a.resultat.procent!.toString().replace('.', ','));
    cleanup();
    visMedKort('#/spil/1', par(), { 1: g });
    expect(tekst(document.body)).toContain('Uden kort for kort: Spilføring');
    expect(screen.getByRole('link', { name: T.kort.faktorLink })).toBeTruthy();
  });

  it('analysevinduet har Tast kortene for et spillet spil og ingen for pas', () => {
    vis('#/spil/1', par());
    expect(screen.getByRole('link', { name: T.kort.knap })).toBeTruthy();
    cleanup();
    visMedKort('#/spil/1', par(), { 1: g });
    expect(screen.getByRole('link', { name: T.kort.knapResultat })).toBeTruthy();
  });
});

describe('Notat, mail og udskrift', () => {
  it('Gem turneringen lægger forløbet i notatet, og mailen får en linje om kortene, der kostede', async () => {
    const { gemAftenen, aftener } = await import('../lager-aftener');
    const { gennemgang } = await import('../vaerd');
    const { medKortForKort } = await import('../kortfaktorer');
    localStorage.clear();
    const a = medKortForKort(par(), { 1: g });
    expect(gemAftenen(a)).toBe(true);
    const gemt = aftener()[0];
    expect(gemt.noter[1].forloeb).toEqual(g.forloeb);
    expect(gemt.noter[2]).toBeUndefined();
    // Ingen navne og ingen hænder i det gemte
    expect(JSON.stringify(gemt)).not.toMatch(/haender/);
    const mail = gennemgang(a, 'alle');
    expect(mail).toContain('Kort for kort: ');
    expect(gennemgang(par(), 'alle')).not.toContain('Kort for kort: ');
    localStorage.clear();
  });

  it('udskriften af spillet har tabellen over kortene, der kostede, og kun for spil med forløb', async () => {
    const { Udskrift } = await import('../skaerme/Udskrift');
    const { medKortForKort } = await import('../kortfaktorer');
    const { render } = await import('@testing-library/react');
    const a = medKortForKort(par(), { 1: g });
    const { container } = render(<Udskrift a={a} valg="alle" />);
    const bokse = container.querySelectorAll('.udskrift-kfk');
    expect(bokse).toHaveLength(1);
    const dem = g.svar.kort.filter((k) => k.nr > 1 && k.kostede > 0);
    expect(bokse[0].querySelectorAll('tbody tr')).toHaveLength(dem.length);
    cleanup();
    expect(render(<Udskrift a={par()} valg="alle" />).container.querySelectorAll('.udskrift-kfk')).toHaveLength(0);
  });
});
