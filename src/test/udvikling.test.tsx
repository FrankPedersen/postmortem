// @vitest-environment jsdom
// Accepttest 6 i SPEC-postmortem-2b-spilnotater.md (v2b-2): udvalg, glidende gennemsnit, før og efter, makkerfelt,
// træningsmærker og skærmen Udvikling.
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aftener, eksporter, gemAftenen, importer, LAGER_NOEGLE, makkerVedAften, sletAlt, tilfoejTraening, traeningsmaerker, fjernTraening, type GemtAften } from '../lager-aftener';
import { foerEfter, glidende, makkere, udvalg } from '../udvikling';
import { PAR_3287_URL, par3287, tekst, vis } from './hjaelp';

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const aften = (dato: string, mod: number, o: Partial<GemtAften> = {}): GemtAften => ({
  noegle: `${dato.replace(/-/g, '')}00000000`.slice(0, 16),
  dato,
  form: 'par',
  skala: 'matchpoint',
  antalSpil: 24,
  procent: 50,
  imp: null,
  faktorer: { meldinger: -1, spilfoering: -1, modspil: mod, held: 0 },
  spil: [],
  noter: {},
  gemt: '2026-12-01T00:00:00Z',
  ...o,
});

/** Seks syntetiske aftener: modspil −3, −3, −3 før 2. nov. og −2, −1, 0 efter (gennemsnit −3 og −1). */
const SEKS = [
  aften('2026-09-21', -3),
  aften('2026-10-05', -3),
  aften('2026-10-19', -3),
  aften('2026-11-02', -2, { makker: 'Makker 1' }),
  aften('2026-11-09', -1, { makker: 'makker 1' }),
  aften('2026-11-16', 0, { makker: 'Makker 2' }),
];

function læg(aftenerne: GemtAften[], mærker: { dato: string; navn: string }[] = []) {
  localStorage.setItem(LAGER_NOEGLE, JSON.stringify({ version: 1, aftener: Object.fromEntries(aftenerne.map((x) => [x.noegle, x])), traening: mærker }));
}

describe('Regning', () => {
  it('glidende gennemsnit over 3 turneringer; null til der er 3', () => {
    expect(glidende([1, 2, 3, 4, 8])).toEqual([null, null, 2, 3, 5]);
    expect(glidende([1, 2])).toEqual([null, null]);
  });

  it('udvalg tager kun én form, sorterer efter dato og filtrerer på makker uden hensyn til store og små bogstaver', () => {
    const blandet = [...SEKS, aften('2026-11-23', 0, { form: 'hold', skala: 'imp', noegle: 'ffffffffffffffff' })].reverse();
    expect(udvalg(blandet, 'par').map((x) => x.dato)).toEqual(SEKS.map((x) => x.dato));
    expect(udvalg(blandet, 'hold')).toHaveLength(1);
    expect(udvalg(blandet, 'par', 'Makker 1').map((x) => x.dato)).toEqual(['2026-11-02', '2026-11-09']);
    expect(makkere(blandet, 'par')).toEqual(['Makker 1', 'Makker 2']);
    expect(makkere(blandet, 'hold')).toEqual([]);
  });

  it('før og efter regnes først ved mindst 3 turneringer på hver side', () => {
    const r = foerEfter(SEKS, { dato: '2026-11-02', navn: 'Modspil-træneren' }, 'modspil')!;
    expect(r.antalFoer).toBe(3);
    expect(r.antalEfter).toBe(3);
    expect(r.foer).toBeCloseTo(-3, 10);
    expect(r.efter).toBeCloseTo(-1, 10);
    expect(r.forskel).toBeCloseTo(2, 10);
    expect(foerEfter(SEKS, { dato: '2026-10-19', navn: 'x' }, 'modspil')).toBeNull();
    expect(foerEfter(SEKS, { dato: '2026-11-09', navn: 'x' }, 'modspil')).toBeNull();
  });
});

describe('Lager: makker og træningsmærker', () => {
  it('makkeren gemmes ved Gem turneringen, bevares ved gem igen, og står ikke i mail eller udskrift', () => {
    const a = par3287();
    expect(gemAftenen(a, '  Makker 1 ')).toBe(true);
    expect(makkerVedAften(a)).toBe('Makker 1');
    gemAftenen(a);
    expect(makkerVedAften(a)).toBe('Makker 1');
    gemAftenen(a, '');
    expect(makkerVedAften(a)).toBe('');
  });

  it('træningsmærker: tilføj, ingen dubletter, ugyldigt afvises, fjern, med i eksport og import', () => {
    expect(tilfoejTraening({ dato: '2026-11-02', navn: ' Modspil-træneren ' })).toBe(true);
    expect(tilfoejTraening({ dato: '2026-11-02', navn: 'Modspil-træneren' })).toBe(true);
    expect(tilfoejTraening({ dato: '2. nov', navn: 'x' })).toBe(false);
    expect(tilfoejTraening({ dato: '2026-11-03', navn: '  ' })).toBe(false);
    expect(traeningsmaerker()).toEqual([{ dato: '2026-11-02', navn: 'Modspil-træneren' }]);
    const a = par3287();
    gemAftenen(a, 'Makker 1');
    const ud = eksporter();
    expect(JSON.parse(ud).traening).toHaveLength(1);
    sletAlt();
    expect(traeningsmaerker()).toEqual([]);
    expect(importer(ud, false)).toMatchObject({ ok: true, nye: 1 });
    expect(traeningsmaerker()).toHaveLength(1);
    expect(aftener()[0].makker).toBe('Makker 1');
    importer(ud, true);
    expect(traeningsmaerker()).toHaveLength(1);
    fjernTraening({ dato: '2026-11-02', navn: 'Modspil-træneren' });
    expect(traeningsmaerker()).toEqual([]);
  });

  it('en ugyldig makker i en import afvises', () => {
    const x = { ...SEKS[0], makker: 5 };
    expect(importer(JSON.stringify({ app: 'postmortem', version: 1, aftener: [x] }), true)).toEqual({ ok: false });
  });
});

describe('Skærmen Udvikling (#/udvikling)', () => {
  it('uden gemte turneringer står en forklaring', () => {
    vis('#/udvikling');
    expect(screen.getByRole('heading', { level: 1, name: 'Udvikling' })).toBeTruthy();
    expect(screen.getByText(/Ingen gemte turneringer endnu/)).toBeTruthy();
  });

  it('med for få turneringer står teksten i stedet for kurver, og før og efter venter', () => {
    læg(SEKS.slice(0, 2), [{ dato: '2026-10-05', navn: 'Modspil-træneren' }]);
    vis('#/udvikling');
    expect(screen.getByText(/Der skal mindst 3 gemte turneringer til en kurve\. Der er 2\./)).toBeTruthy();
    expect(screen.queryAllByRole('img')).toHaveLength(0);
    expect(tekst(screen.getByRole('group', { name: /Før og efter/ }))).toContain('For få turneringer endnu');
  });

  it('med seks turneringer vises fire kurver, søjler, træningsmærke og før og efter med forskel i procentpoint', () => {
    læg(SEKS, [{ dato: '2026-11-02', navn: 'Modspil-træneren' }]);
    vis('#/udvikling');
    expect(screen.getAllByRole('img')).toHaveLength(4);
    expect(screen.getByRole('img', { name: /Modspil: gennemsnit fra −3,0 til −1,0, bedre/ })).toBeTruthy();
    expect(screen.getByRole('img', { name: /Held og uheld.*jeres beslutninger afgør ikke held/ })).toBeTruthy();
    expect(screen.getByText(/så kurverne viser en retning, ikke et bevis/)).toBeTruthy();
    const fe = screen.getByRole('group', { name: 'Før og efter 2. november' });
    expect(tekst(fe)).toContain('Før (3 turneringer)');
    expect(tekst(within(fe).getByRole('row', { name: /Modspil/ }))).toContain('+2,0 procentpoint');
    expect(tekst(screen.getByRole('heading', { name: 'Hvor lå fejlene?' }).closest('section'))).toContain('Ingen af de valgte turneringer har notater');
  });

  it('makkerknapperne laves af de skrevne navne og filtrerer turneringerne', () => {
    læg(SEKS);
    vis('#/udvikling');
    const gruppe = screen.getByRole('group', { name: 'Makker' });
    expect(within(gruppe).getAllByRole('button').map((b) => tekst(b))).toEqual(['Alle', 'Makker 1', 'Makker 2']);
    expect(screen.getByText(/6 gemte turneringer/)).toBeTruthy();
    fireEvent.click(within(gruppe).getByRole('button', { name: 'Makker 1' }));
    expect(screen.getByText(/2 gemte turneringer/)).toBeTruthy();
    expect(screen.getByText(/Der skal mindst 3 gemte turneringer til en kurve/)).toBeTruthy();
  });

  it('et træningsmærke tilføjes med valg fra trænerlisten og fjernes igen', () => {
    læg(SEKS);
    vis('#/udvikling');
    fireEvent.click(screen.getByRole('button', { name: 'Tilføj træningsmærke' }));
    const form = screen.getByRole('group', { name: 'Tilføj træningsmærke' });
    expect(within(form).getAllByRole('option').map((o) => tekst(o))).toEqual(['Modspil-træneren', 'Håndevaluering', 'Pointregnskab', 'Konventionstræneren', 'Andet (skriv selv)']);
    fireEvent.change(within(form).getByLabelText('Dato'), { target: { value: '2026-11-02' } });
    fireEvent.change(within(form).getByLabelText('Hvad blev taget i brug?'), { target: { value: 'Andet (skriv selv)' } });
    fireEvent.change(within(form).getByLabelText('Navn på træningen'), { target: { value: 'Tælletræning' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Gem mærket' }));
    expect(traeningsmaerker()).toEqual([{ dato: '2026-11-02', navn: 'Tælletræning' }]);
    expect(screen.getByText(/Tælletræning taget i brug/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Fjern Tælletræning/ }));
    expect(traeningsmaerker()).toEqual([]);
  });

  it('Gem turneringen har et makkerfelt, og Udvikling er nået med et link', () => {
    vis('#/aften', par3287(), PAR_3287_URL);
    fireEvent.change(screen.getByLabelText('Makker (valgfrit)'), { target: { value: 'Makker 1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Gem turneringen' }));
    expect(aftener()[0].makker).toBe('Makker 1');
    expect(screen.getByRole('link', { name: 'Udvikling' }).getAttribute('href')).toBe('#/udvikling');
    act(() => {
      window.location.hash = '#/udvikling';
    });
  });
});
