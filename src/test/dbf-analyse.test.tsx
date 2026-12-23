// @vitest-environment jsdom
/** Direkte analyse fra DBf-listen (SPEC-dbf-opslag.md, trin 2): skjult, til funktionen er udrullet. */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DbfOpslag } from '../skaerme/DbfOpslag';
import { falskFetch, krop, PAR_URL, par, svar } from './hjaelp';

const LISTE = {
  handicap: '28,31',
  turneringer: [
    { dato: '14-12-2026', turnering: 'Mandagspar', klub: 'Klub A', aendring: '-0,02', handicap: '28,31', turnid: '900001', realbridge: false },
    { dato: '02-12-2026', turnering: 'Åbent hus', klub: 'RealBridge', aendring: '0,13', handicap: '28,56', turnid: '900005', realbridge: true },
  ],
};

async function sog(klar: boolean, onSvar = vi.fn()) {
  render(<DbfOpslag onSvar={onSvar} klar={klar} />);
  fireEvent.change(screen.getByLabelText('DBf-nummer'), { target: { value: '12345' } });
  fireEvent.click(screen.getByRole('button', { name: 'Find turneringer' }));
  await screen.findByText('Mandagspar');
  return onSvar;
}

describe('DBf-opslag: direkte analyse', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('knappen er skjult, så længe funktionen ikke er udrullet', async () => {
    falskFetch(svar(200, LISTE));
    await sog(false);
    expect(screen.queryByRole('button', { name: /^Analysér/ })).toBeNull();
  });

  it('finder regnskabet, kører analysen og giver svaret videre; RealBridge har ingen knap', async () => {
    const f = falskFetch(svar(200, LISTE), svar(200, { url: PAR_URL }), svar(200, par()));
    const onSvar = await sog(true);
    expect(screen.getAllByRole('button', { name: /^Analysér/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /^Analysér Mandagspar/ }));
    await waitFor(() => expect(onSvar).toHaveBeenCalled());
    expect(String(f.mock.calls[1][0])).toMatch(/\/api\/dbfregnskab$/);
    expect(krop(f, 1)).toEqual({ dbfnr: '12345', turnid: '900001' });
    expect(onSvar.mock.calls[0][0]).toBe(PAR_URL);
  });

  it('spørger om underklub, husker valget og prøver igen med klubben', async () => {
    const f = falskFetch(
      svar(200, LISTE),
      svar(200, { hovedklub: '9001', underklubber: [{ clubno: '14', navn: 'Klub A, mandag' }, { clubno: '15', navn: 'Klub A, tirsdag' }] }),
      svar(200, { url: PAR_URL }),
      svar(200, par()),
    );
    const onSvar = await sog(true);
    fireEvent.click(screen.getByRole('button', { name: /^Analysér Mandagspar/ }));
    const valg = await screen.findByRole('combobox', { name: 'Hvilken klub blev turneringen spillet i?' });
    fireEvent.change(valg, { target: { value: '14' } });
    fireEvent.click(screen.getByRole('button', { name: 'Fortsæt' }));
    await waitFor(() => expect(onSvar).toHaveBeenCalled());
    expect(krop(f, 2)).toEqual({ dbfnr: '12345', turnid: '900001', clubno: '14' });
    expect(sessionStorage.getItem('postmortem-underklub-9001')).toBe('14');
  });

  it('viser funktionens fejltekst ved rækken', async () => {
    falskFetch(svar(200, LISTE), svar(422, { fejl: 'Holdturneringer kan ikke analyseres direkte endnu.' }));
    await sog(true);
    fireEvent.click(screen.getByRole('button', { name: /^Analysér Mandagspar/ }));
    expect((await screen.findByRole('alert')).textContent).toContain('Holdturneringer');
  });

  it('en holdkamp med flere rækker spørger om rækken og åbner så kampens side uden valg af hold', async () => {
    const A = 'https://resultater.bridge.dk/template/multihold_bordresultater.php?filename=9003/MT204GT701.XML&tournament=204&section=6&round=6&half=2';
    const B = A.replace('GT701', 'GT702');
    const f = falskFetch(svar(200, LISTE), svar(200, { raekker: [{ navn: 'A-rækken', url: A }, { navn: 'B-rækken', url: B }] }), svar(200, par()));
    const onSvar = await sog(true);
    fireEvent.click(screen.getByRole('button', { name: /^Analysér Mandagspar/ }));
    const valg = await screen.findByRole('combobox', { name: 'Hvilken række spillede holdet i?' });
    fireEvent.change(valg, { target: { value: B } });
    fireEvent.click(screen.getByRole('button', { name: 'Fortsæt' }));
    await waitFor(() => expect(onSvar).toHaveBeenCalled());
    expect(krop(f, 2)).toEqual({ url: B, job: expect.stringMatching(/^[0-9a-f]{32}$/) });
    expect(onSvar.mock.calls[0][0]).toBe(B);
  });

  it('afviser rækker, der ikke peger på bridge.dk', async () => {
    falskFetch(svar(200, LISTE), svar(200, { raekker: [{ navn: 'A-rækken', url: 'https://example.com/x' }] }));
    await sog(true);
    fireEvent.click(screen.getByRole('button', { name: /^Analysér Mandagspar/ }));
    expect((await screen.findByRole('alert')).textContent).toBeTruthy();
  });
});
