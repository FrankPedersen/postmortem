// @vitest-environment jsdom
// Accepttest 2 (SPEC-postmortem-4-fremdrift.md): bjælken under analysen.
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PAR_URL, par, svar, tekst, vis } from './hjaelp';

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** fetch, hvor analysen venter, og hvert spørgsmål om fremdrift får det næste svar. */
function start(...fremdrift: Response[]) {
  let færdig!: (r: Response) => void;
  const analyse = new Promise<Response>((ok) => (færdig = ok));
  const f = vi.fn(async (url: string, _init?: RequestInit) => (url.endsWith('/fremdrift') ? (fremdrift.shift() ?? svar(200, {})) : analyse));
  vi.stubGlobal('fetch', f);
  vi.useFakeTimers();
  vis('#/');
  fireEvent.change(screen.getByLabelText('Link til resultatsiden'), { target: { value: PAR_URL } });
  fireEvent.click(screen.getByRole('button', { name: 'Analysér' }));
  return { f, færdig };
}
const sekund = () => act(() => vi.advanceTimersByTimeAsync(1000));
const værdi = () => screen.getByRole('progressbar').getAttribute('aria-valuenow');
const spørgsmål = (f: ReturnType<typeof start>['f']) => f.mock.calls.filter(([u]) => u.endsWith('/fremdrift'));

describe('Fremdrift', () => {
  it('følger funktionens tal, uden procent før det første, og stopper med at spørge bagefter', async () => {
    const { f, færdig } = start(svar(200, { trin: 'hent' }), svar(200, { trin: 'spil', spil: 16, af: 30 }));
    expect(værdi()).toBeNull();
    expect(tekst(screen.getByRole('status'))).toBe('Regner turneringens spil …');
    await sekund();
    expect(tekst(screen.getByRole('status'))).toBe('Henter spillene fra bridge.dk …');
    expect(værdi()).toBe('5');
    await sekund();
    expect(tekst(screen.getByRole('status'))).toBe('Regner spil 16 af 30 …');
    expect(værdi()).toBe('58');
    expect(screen.getByText('2 sek.')).toBeTruthy();
    const job = JSON.parse(String(f.mock.calls[0][1]?.body)).job;
    expect(JSON.parse(String(spørgsmål(f)[0][1]?.body))).toEqual({ job });
    færdig(svar(200, par()));
    await sekund();
    const antal = spørgsmål(f).length;
    await sekund();
    expect(spørgsmål(f)).toHaveLength(antal);
    expect(window.location.hash).toBe('#/aften');
  });

  it('holder op med at spørge en funktion uden fremdrift (404) og viser stadig, at der arbejdes', async () => {
    const { f } = start(svar(404, {}));
    await sekund();
    await sekund();
    await sekund();
    expect(spørgsmål(f)).toHaveLength(1);
    expect(værdi()).toBeNull();
    expect(screen.getByText('3 sek.')).toBeTruthy();
  });
});
