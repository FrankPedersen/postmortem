// @vitest-environment jsdom
/** DBf-opslaget på startskærmen (SPEC-dbf-opslag.md): nummer ind, liste ud, uden navne; nummeret huskes kun, hvis brugeren vil. */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { DbfOpslag } from '../skaerme/DbfOpslag';
import { DBF_NOEGLE } from '../lager-dbf';
import { falskFetch, krop, svar } from './hjaelp';

const LISTE = {
  handicap: '28,31',
  turneringer: [
    { dato: '14-12-2026', turnering: 'Mandagspar', klub: 'Klub A', aendring: '-0,02', handicap: '28,31', turnid: '900001', realbridge: false },
    { dato: '02-12-2026', turnering: 'Åbent hus', klub: 'RealBridge', aendring: '0,13', handicap: '28,56', turnid: '900005', realbridge: true },
  ],
};

function åbn() {
  window.location.hash = '#/';
  sessionStorage.clear();
  return render(<App />);
}

describe('DBf-opslag', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('henter listen med nummeret i kroppen og viser dato, turnering, klub, ændring, handicap og link', async () => {
    const f = falskFetch(svar(200, LISTE));
    åbn();
    fireEvent.change(screen.getByLabelText('DBf-nummer'), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Find turneringer' }));
    await screen.findByText('Mandagspar');
    expect(f).toHaveBeenCalledTimes(1);
    expect(String(f.mock.calls[0][0])).toMatch(/\/api\/dbfliste$/); // nummeret står ikke i adressen
    expect(krop(f, 0)).toEqual({ dbfnr: '12345' });
    expect(screen.getByText('Aktuelt handicap 28,31')).toBeTruthy();
    const links = screen.getAllByRole('link', { name: /Se turnering på bridge\.dk:/ });
    expect(links).toHaveLength(2);
    expect(links[0].getAttribute('href')).toBe('https://medlemmer.bridge.dk/LookUpTURN.php?TurnID=900001');
    expect(links[0].getAttribute('target')).toBe('_blank');
    expect(links[0].getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('nummeret huskes kun med flueben, og fjernes igen, når fluebenet fjernes', async () => {
    falskFetch(svar(200, LISTE));
    åbn();
    const flueben = screen.getByRole('checkbox', { name: 'Nummeret huskes i denne browser' }) as HTMLInputElement;
    expect(flueben.checked).toBe(false);
    fireEvent.change(screen.getByLabelText('DBf-nummer'), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Find turneringer' }));
    await screen.findByText('Mandagspar');
    expect(localStorage.getItem(DBF_NOEGLE)).toBeNull(); // uden flueben gemmes intet

    cleanup();
    falskFetch(svar(200, LISTE));
    åbn();
    fireEvent.change(screen.getByLabelText('DBf-nummer'), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Find turneringer' }));
    await screen.findByText('Mandagspar');
    expect(localStorage.getItem(DBF_NOEGLE)).toBe('12345');

    cleanup();
    åbn(); // næste besøg: nummeret står i feltet, men der slås intet op, før man trykker
    expect((screen.getByLabelText('DBf-nummer') as HTMLInputElement).value).toBe('12345');
    expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(localStorage.getItem(DBF_NOEGLE)).toBeNull();
  });

  it('et nummer med andet end cifre afvises uden kald', async () => {
    const f = falskFetch();
    åbn();
    fireEvent.change(screen.getByLabelText('DBf-nummer'), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Find turneringer' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Et DBf-nummer består kun af 1 til 7 cifre.');
    expect(f).not.toHaveBeenCalled();
  });

  it.each([
    [404, { fejl: 'Nummeret findes ikke hos bridge.dk.' }, 'Nummeret findes ikke hos bridge.dk.'],
    [429, { fejl: 'For mange opslag lige nu. Prøv igen om lidt.' }, 'For mange opslag lige nu. Prøv igen om lidt.'],
    [502, { fejl: 'bridge.dk svarer ikke lige nu' }, 'bridge.dk svarer ikke lige nu'],
    [404, null, 'Opslaget er ikke klar endnu. Linket til resultatsiden kan stadig sættes ind.'],
    [500, null, 'Opslaget kunne ikke hentes lige nu. Prøv igen om lidt.'],
  ])('fejl %i vises som tekst', async (status, krop_, tekst) => {
    falskFetch(krop_ ? svar(status, krop_) : new Response('', { status }));
    åbn();
    fireEvent.change(screen.getByLabelText('DBf-nummer'), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Find turneringer' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(tekst));
  });

  it('en netfejl giver en venlig tekst', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    åbn();
    fireEvent.change(screen.getByLabelText('DBf-nummer'), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Find turneringer' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Opslaget kunne ikke hentes lige nu. Prøv igen om lidt.');
  });
});

describe('DBf-opslag: periode', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 23) }));
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function søg(svarFraFunktionen: unknown, fra: string, til?: string) {
    const f = falskFetch(svar(200, svarFraFunktionen));
    render(<DbfOpslag periodeKlar />);
    fireEvent.change(screen.getByLabelText('DBf-nummer'), { target: { value: '12345' } });
    fireEvent.change(screen.getByLabelText('Fra måned'), { target: { value: fra } });
    if (til) fireEvent.change(screen.getByLabelText('Til måned'), { target: { value: til } });
    fireEvent.click(screen.getByRole('button', { name: 'Find turneringer' }));
    return f;
  }

  it('periodevalget er skjult, så længe funktionen ikke er udrullet', () => {
    render(<DbfOpslag periodeKlar={false} />);
    expect(screen.queryByLabelText('Fra måned')).toBeNull();
  });

  it('en måned sendes som fra og til og står i overskriften', async () => {
    const f = await søg({ ...LISTE, periode: { fra: '2026-09', til: '2026-09' }, antal: 2 }, '2026-09');
    await screen.findByRole('heading', { name: 'Turneringer september 2026' });
    expect(krop(f, 0)).toEqual({ dbfnr: '12345', fra: '2026-09', til: '2026-09' });
  });

  it('flere måneder og flere turneringer end vist', async () => {
    const f = await søg({ ...LISTE, periode: { fra: '2026-09', til: '2026-11' }, antal: 130 }, '2026-09', '2026-11');
    await screen.findByRole('heading', { name: 'Turneringer september 2026 til november 2026' });
    expect(krop(f, 0)).toEqual({ dbfnr: '12345', fra: '2026-09', til: '2026-11' });
    expect(screen.getByText('Viser de 2 seneste af 130 turneringer i perioden.')).toBeTruthy();
  });

  it('en tom periode siges med tekst', async () => {
    await søg({ handicap: '28,31', turneringer: [], periode: { fra: '2026-01', til: '2026-01' }, antal: 0 }, '2026-01');
    expect(await screen.findByText('Ingen turneringer i perioden.')).toBeTruthy();
  });

  it('en funktion uden periodevalg må ikke vise de seneste ti som perioden', async () => {
    await søg(LISTE, '2026-09');
    expect((await screen.findByRole('alert')).textContent).toBe('Periodevalget er ikke klar endnu. Uden periode vises de ti seneste.');
    expect(screen.queryByText('Mandagspar')).toBeNull();
  });
});
