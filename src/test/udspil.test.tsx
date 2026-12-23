// @vitest-environment jsdom
// Accepttest 3 (SPEC-postmortem-5-udspilsanalyse.md): de fire domme, stopreglen, forløbene, og at kortet kun vises, når
// parret spillede ud.
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { faerdig, forespoergsel, forloebTil, kravFor, laegSammen, regnResultat, udspilsSpil, type Pakke } from '../udspil';
import { par, svar, vis } from './hjaelp';

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const spil12 = () => udspilsSpil(par().spil.find((s) => s.nummer === 12)!)!;
/** Et svar fra funktionen: ♣7 giver `mit` stik og alle andre `andre` stik i hvert giv. */
const pakke = (mit: string, andre: string): Pakke => {
  const kort = ['S8', 'S7', 'S4', 'S3', 'H9', 'H8', 'H7', 'D9', 'D7', 'D6', 'D4', 'D2', 'C7'];
  return { giv: mit.length, kort, stik: kort.map((k) => (k === 'C7' ? mit : andre)) };
};

describe('udspilsanalysen', () => {
  it('finder udspilleren og de skjulte hænder', () => {
    expect(spil12()).toMatchObject({ udspiller: 'S', spilfoerer: 'E', bordet: 'W', makker: 'N', udspil: 'C7', kostede: 1, niveau: 3, trumf: 'NT' });
    expect(par().spil.filter((s) => udspilsSpil(s)).every((s) => s.udspilseffekt!.udspilAf === 'parret')).toBe(true);
  });

  it('giver de fire domme efter forskellen og det, udspillet kostede', () => {
    const daarlig = pakke('2'.repeat(100), '3'.repeat(100));
    const god = pakke('3'.repeat(100), '3'.repeat(100));
    expect(regnResultat(spil12(), daarlig, 'par').dom).toBe('fejl');
    expect(regnResultat({ ...spil12(), kostede: 0 }, daarlig, 'par').dom).toBe('held');
    expect(regnResultat(spil12(), god, 'par').dom).toBe('uheld');
    expect(regnResultat({ ...spil12(), kostede: 0 }, god, 'par').dom).toBe('godt');
  });

  it('bruger stik i parturnering og bedte giv i holdturnering', () => {
    // Et stik færre uden at nå de fem, der skal til for at bede 3NT: dårligere i par, ikke i hold.
    const p = pakke('2'.repeat(100), '3'.repeat(100));
    expect(regnResultat(spil12(), p, 'par').daarligere).toBe(true);
    expect(regnResultat(spil12(), p, 'hold').daarligere).toBe(false);
  });

  it('henter flere giv, til dommen er klar, mindst 2 og højst 8 pakker', () => {
    const klar = regnResultat(spil12(), pakke('2'.repeat(100), '3'.repeat(100)), 'par');
    const taet = regnResultat(spil12(), pakke('22222222223333333333', '33333333333333322222'), 'par');
    expect([klar.klar, taet.klar]).toEqual([true, false]);
    expect([faerdig(1, klar), faerdig(2, klar), faerdig(2, taet), faerdig(8, taet)]).toEqual([false, true, false, true]);
    expect(laegSammen(pakke('2', '3'), pakke('4', '5')).stik.at(-1)).toBe('24');
  });

  it('samler lige gode kort i samme farve og markerer jeres', () => {
    const r = regnResultat(spil12(), pakke('2', '3'), 'par');
    expect(r.raekker.map((x) => x.kort.join())).toEqual(['S8,S7,S4,S3', 'H9,H8,H7', 'D9,D7,D6,D4,D2', 'C7']);
    expect(r.jeres.kort).toEqual(['C7']);
  });

  it('har faste forløb til udgangene, og krav der følger åbneren', () => {
    expect(forloebTil({ niveau: 3, trumf: 'NT' })).toEqual(['1NT-3NT', '1H-3NT', '1S-3NT', 'egne']);
    expect(forloebTil({ niveau: 4, trumf: 'S' })).toEqual(['major-udgang', 'egne']);
    expect(forloebTil({ niveau: 2, trumf: 'S' })).toEqual(['egne']);
    const k = kravFor('1NT-3NT', spil12(), 'bordet');
    expect(k.W!.hp).toEqual([15, 17]);
    expect(forespoergsel(spil12(), k, 0).krav.E).toEqual({ hp: [10, 15], S: [0, 3], H: [0, 3] });
    expect(forespoergsel(spil12(), kravFor('egne', spil12(), 'spilfoerer'), 3)).toMatchObject({ krav: {}, pakke: 3, udspiller: 'S' });
  });

  it('viser kortet, henter to pakker og viser dommen', async () => {
    const p = pakke('2'.repeat(250), '3'.repeat(250));
    const kald = vi.fn(async (_url: string, _init: RequestInit) => svar(200, p));
    vi.stubGlobal('fetch', kald);
    vis('#/spil/12', par());
    fireEvent.click(screen.getByRole('button', { name: 'Undersøg udspillet' }));
    expect(await screen.findByText('Fejl')).toBeTruthy();
    expect(kald).toHaveBeenCalledTimes(2);
    expect(kald.mock.calls.map((c) => JSON.parse(c[1].body as string).pakke)).toEqual([0, 1]);
    expect(screen.getByText(/500 mulige giv/)).toBeTruthy();
  });

  it('viser funktionens fejltekst', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => svar(422, { fejl: 'Kravene passer næsten aldrig.' })));
    vis('#/spil/12', par());
    fireEvent.click(screen.getByRole('button', { name: 'Undersøg udspillet' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Kravene passer næsten aldrig.');
  });

  it('vises ikke, når modparten spillede ud', () => {
    const s = par().spil.find((x) => x.spillet && x.udspilseffekt?.udspilAf === 'modparten')!;
    vis(`#/spil/${s.nummer}`, par());
    expect(screen.queryByRole('heading', { name: 'Var udspillet godt?' })).toBeNull();
  });
});
