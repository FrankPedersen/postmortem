// @vitest-environment jsdom
// Accepttest 1–5 i SPEC-postmortem-2b-spilnotater.md (v2b-1): lageret, spilnotatet, aftenens læring, mail og udskrift.
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aftalerSomTekst, aftener, eksporter, gemAftenen, gemNotat, importer, LAGER_NOEGLE, noter, sletAlt } from '../lager-aftener';
import { aftenNoegle, AARSAGER, fejlGrupper, foreslaaAarsager, foreslaaBeslutning, naesteGangListe, sha256 } from '../notat';
import { gennemgang } from '../vaerd';
import { PAR_3287_URL, par3287, tekst, vis } from './hjaelp';

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const spil = (a: ReturnType<typeof par3287>, n: number) => a.spil.find((s) => s.nummer === n)!;

describe('Lageret (turneringens nøgle, gem, eksport og import)', () => {
  it('sha256 giver de kendte værdier, og nøglen er 16 tegn og den samme for samme turnering', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    const a = par3287();
    expect(aftenNoegle(a)).toMatch(/^[0-9a-f]{16}$/);
    expect(aftenNoegle(a)).toBe(aftenNoegle(par3287()));
    const andet = par3287();
    andet.deltager = { ...andet.deltager, nummer: 2 };
    expect(aftenNoegle(andet)).not.toBe(aftenNoegle(a));
  });

  it('notater uden gemt turnering står i kladden (sessionStorage), og Gem turneringen flytter dem til lageret', () => {
    const a = par3287();
    gemNotat(a, 1, { aarsag: 'meldeteknik', naesteGang: 'Undersøg slem først' });
    expect(localStorage.getItem(LAGER_NOEGLE)).toBeNull();
    expect(noter(a)[1]?.aarsag).toBe('meldeteknik');
    expect(gemAftenen(a)).toBe(true);
    sessionStorage.clear();
    expect(noter(a)[1]?.naesteGang).toBe('Undersøg slem først');
    expect(aftener()).toHaveLength(1);
    // Efter gem skrives et nyt notat direkte i lageret.
    gemNotat(a, 4, { aarsag: 'udspil' });
    expect(JSON.parse(localStorage.getItem(LAGER_NOEGLE)!).aftener[aftenNoegle(a)].noter[4].aarsag).toBe('udspil');
    // Et tomt notat fjernes.
    gemNotat(a, 4, {});
    expect(noter(a)[4]).toBeUndefined();
  });

  it('gemmer igen overskriver tallene og beholder notaterne; faktorerne er procentpoint af toppen', () => {
    const a = par3287();
    gemAftenen(a);
    gemNotat(a, 1, { naesteGang: 'x' });
    gemAftenen(a);
    const [x] = aftener();
    expect(aftener()).toHaveLength(1);
    expect(x.noter[1].naesteGang).toBe('x');
    expect(x.antalSpil).toBe(a.spil.length);
    expect(x.procent).toBe(a.resultat.procent);
    const top = a.resultat.top!;
    expect(x.faktorer.meldinger).toBeCloseTo(Math.round((a.faktorer.meldinger / top) * 1000) / 10, 5);
  });

  it('ingen navne og ingen hænder i lageret eller eksporten', () => {
    const a = par3287();
    gemAftenen(a);
    const rå = localStorage.getItem(LAGER_NOEGLE)! + eksporter();
    expect(rå).not.toMatch(/Spiller \d|Hold \d/);
    expect(rå).not.toContain(a.turnering.navn);
    expect(rå).not.toContain(spil(a, 1).haender.N);
  });

  it('eksport og import giver de samme data; ugyldige filer afvises; findes turneringen, overskrives den kun efter bekræftelse', () => {
    const a = par3287();
    gemAftenen(a);
    gemNotat(a, 1, { naesteGang: 'Før' });
    const ud = eksporter();
    sletAlt();
    expect(aftener()).toHaveLength(0);
    expect(importer(ud, false)).toEqual({ ok: true, nye: 1, findes: [] });
    expect(eksporter()).toBe(ud);
    gemNotat(a, 1, { naesteGang: 'Efter' });
    expect(importer(ud, false)).toEqual({ ok: true, nye: 0, findes: [aftenNoegle(a)] });
    expect(noter(a)[1].naesteGang).toBe('Efter');
    importer(ud, true);
    expect(noter(a)[1].naesteGang).toBe('Før');
    for (const dårlig of ['ikke json', '{}', '{"app":"andet","version":1,"aftener":[]}', '{"app":"postmortem","version":1,"aftener":[{"noegle":"x"}]}']) {
      expect(importer(dårlig, true)).toEqual({ ok: false });
    }
    expect(aftener()).toHaveLength(1);
  });

  it('Slet alt tømmer lager og kladde; et fuldt eller blokeret lager giver falsk og ændrer intet', () => {
    const a = par3287();
    gemNotat(a, 1, { naesteGang: 'k' });
    gemAftenen(a);
    sletAlt();
    expect(localStorage.getItem(LAGER_NOEGLE)).toBeNull();
    expect(noter(a)).toEqual({});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('fuldt', 'QuotaExceededError');
    });
    expect(gemAftenen(a)).toBe(false);
    expect(importer(JSON.stringify({ app: 'postmortem', version: 1, aftener: [] }), true)).toEqual({ ok: false });
  });
});

describe('Forslag og grupper (turneringen 16. november)', () => {
  it('forslag til årsag og beslutning følger mærkerne; ingen forslag er forhåndsvalgt', () => {
    const a = par3287();
    expect(foreslaaAarsager(spil(a, 1))).toEqual(['meldeteknik', 'haandvurdering']);
    expect(foreslaaAarsager(spil(a, 14))).toContain('udspil');
    expect(foreslaaAarsager(spil(a, 24))).toEqual(['modspil', 'konkurrerende']);
    expect(foreslaaAarsager(spil(a, 19))).not.toContain('ingenFejl');
    expect(foreslaaBeslutning(a, spil(a, 1))).toBe('forkertDaarligt');
    for (const s of a.spil) expect(foreslaaAarsager(s).length).toBeLessThanOrEqual(2);
  });

  it('der er 13 kategorier, og grupperne tæller som i specen', () => {
    expect(AARSAGER).toHaveLength(13);
    const g = fejlGrupper({ 1: { aarsag: 'manglendeSystem' }, 2: { aarsag: 'misforstaaelse' }, 3: { aarsag: 'meldeteknik' }, 4: { aarsag: 'signaler' }, 5: { aarsag: 'koncentration' }, 6: { aarsag: 'ingenFejl' } });
    expect(g).toEqual({ system: 2, melding: 1, spilleplan: 0, modspil: 1, andet: 1, ingenFejl: 1 });
  });

  it('de 3 vigtigste: stjerne først, så forkert beslutning med dårligt resultat, så resten', () => {
    const l = naesteGangListe({
      1: { naesteGang: 'a' },
      2: { naesteGang: 'b', beslutning: 'forkertDaarligt' },
      3: { naesteGang: 'c', stjerne: true },
      4: { naesteGang: '  ' },
    });
    expect(l.map((p) => p.spil)).toEqual([3, 2, 1]);
  });
});

describe('Spilnotatet i analysevinduet', () => {
  it('viser fem punkter, de 13 årsager og ingenting forhåndsvalgt; valget gemmes i kladden og huskes', () => {
    vis('#/spil/1', par3287(), PAR_3287_URL);
    expect(screen.getByRole('heading', { name: 'Jeres notat' })).toBeTruthy();
    expect(screen.getAllByRole('button', { expanded: false }).length + screen.getAllByRole('button', { expanded: true }).length).toBeGreaterThanOrEqual(5);
    fireEvent.click(screen.getByRole('button', { name: /Beslutning eller resultat/ }));
    const forslag = screen.getByText(/^Appens forslag: forkert beslutning, dårligt resultat/);
    expect(forslag).toBeTruthy();
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
    fireEvent.click(screen.getByRole('radio', { name: 'Forkert beslutning, dårligt resultat' }));
    fireEvent.click(screen.getByRole('button', { name: /Primær årsag/ }));
    expect(within(screen.getByRole('group', { name: 'Primær årsag' })).getAllByRole('radio')).toHaveLength(13);
    expect(tekst(screen.getByRole('radio', { name: /^Meldeteknik/ }).closest('label'))).toContain('forslag');
    fireEvent.click(screen.getByRole('radio', { name: /^Meldeteknik/ }));
    expect(noter(par3287())[1]).toMatchObject({ beslutning: 'forkertDaarligt', aarsag: 'meldeteknik' });
    expect(localStorage.getItem(LAGER_NOEGLE)).toBeNull();
    expect(screen.getByText(/Turneringen er ikke gemt endnu/)).toBeTruthy();
  });

  it('uklar aftale åbner aftalefelterne, og næste gang og ny aftale gemmes', () => {
    vis('#/spil/1', par3287(), PAR_3287_URL);
    fireEvent.click(screen.getByRole('button', { name: /Aftalestatus/ }));
    expect(screen.queryByLabelText('Melderen mente')).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: 'Uklar aftale' }));
    fireEvent.change(screen.getByLabelText('Melderen mente'), { target: { value: '4♠ er minimum' } });
    fireEvent.change(screen.getByLabelText('Makker troede'), { target: { value: 'kan være stærk' } });
    fireEvent.click(screen.getByRole('button', { name: /Næste gang gør vi/ }));
    fireEvent.change(screen.getByLabelText('Næste gang gør vi …'), { target: { value: 'Slem først' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /ny aftale/ }));
    expect(noter(par3287())[1]).toMatchObject({ aftale: 'uklar', melderMente: '4♠ er minimum', makkerTroede: 'kan være stærk', naesteGang: 'Slem først', erAftale: true });
  });

  it('Dybdeanalyse viser tjeklisten til spillet, Hurtig gør ikke', () => {
    vis('#/spil/1', par3287(), PAR_3287_URL);
    fireEvent.click(screen.getByRole('button', { name: /Næste gang gør vi/ }));
    expect(screen.queryByText('Tjekliste: spilleplan')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Dybdeanalyse' }));
    expect(screen.getByText('Tjekliste: spilleplan')).toBeTruthy();
    // Spil 1: Nord spillede 4♠ (SPEC-postmortem-7-overskuelighed.md: kun den, der passer).
    expect(screen.queryByText('Tjekliste: modspil')).toBeNull();
  });
});

describe('Gem turneringen, læring, Mine turneringer, mail og udskrift', () => {
  it('Gem turneringen på oversigten gemmer turneringen; Mine turneringer viser den og Slet alt kræver bekræftelse', async () => {
    vis('#/aften', par3287(), PAR_3287_URL);
    fireEvent.click(screen.getByRole('button', { name: 'Gem turneringen' }));
    expect(aftener()).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Mine turneringer' }).getAttribute('href')).toBe('#/aftener');
    act(() => {
      window.location.hash = '#/aftener';
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Mine turneringer' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Slet turneringen/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Slet alt' }));
    expect(aftener()).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Ja, slet alt' }));
    expect(aftener()).toHaveLength(0);
  });

  it('Turneringens læring tæller notaterne og viser nye aftaler', () => {
    const a = par3287();
    gemNotat(a, 1, { beslutning: 'forkertDaarligt', aarsag: 'manglendeSystem', aftale: 'uklar', naesteGang: 'Slem først', erAftale: true, nyAftale: 'Minimum er 4♠' });
    gemNotat(a, 24, { beslutning: 'rigtigDaarligt', aarsag: 'udspil', aftale: 'klar', naesteGang: 'O/E ved første afkast' });
    vis('#/laering', a, PAR_3287_URL);
    expect(screen.getByRole('heading', { level: 1, name: 'Turneringens læring' })).toBeTruthy();
    const fejl = tekst(screen.getByRole('heading', { name: 'Hvor lå fejlene?' }).closest('section'));
    expect(fejl).toMatch(/Systemfejl[^0-9]*1/);
    expect(fejl).toMatch(/Modspilsfejl[^0-9]*1/);
    expect(tekst(screen.getByRole('heading', { name: 'Nye aftaler i dag' }).closest('section'))).toContain('Minimum er 4♠');
    expect(tekst(screen.getByRole('heading', { name: 'Næste gang gør vi …' }).closest('section'))).toContain('Slem først (spil 1)');
    expect(screen.getByRole('link', { name: 'Send til makker' }).getAttribute('href')).toBe('#/mail');
    expect(aftalerSomTekst()).toBe('');
  });

  it('uden notater er mailteksten som før, og med notater står de under spillet og til sidst', () => {
    const a = par3287();
    expect(gennemgang(a, 'vaerd', {})).toBe(gennemgang(a, 'vaerd'));
    const t = gennemgang(a, 'vaerd', { 1: { beslutning: 'forkertDaarligt', aftale: 'uklar', aarsag: 'meldeteknik', nyAftale: 'Minimum', naesteGang: 'Slem først' } });
    expect(t).toContain('Beslutning: forkert, dårligt\nAftale: uklar aftale\nÅrsag: Meldeteknik\nNy aftale: Minimum\nNæste gang: Slem først\nKommentar:');
    expect(t).toContain('NÆSTE GANG GØR VI …\n- Slem først (spil 1)');
    expect(t).not.toMatch(/Spiller|Hold \d/);
  });

  it('udskriften krydser af i rammen og skriver næste gang, når der er et notat', () => {
    const a = par3287();
    gemNotat(a, 1, { beslutning: 'forkertDaarligt', aftale: 'uklar', aarsag: 'meldeteknik', naesteGang: 'Slem først' });
    const { container } = vis('#/aften', a, PAR_3287_URL);
    const side = [...container.querySelectorAll('.udskrift-spil')].find((e) => tekst(e.querySelector('h2')) === 'Spil 1')!;
    const ramme = tekst(side.querySelector('.udskrift-ramme'));
    expect(ramme).toContain('☒ Forkert, dårligt');
    expect(ramme).toContain('☒ Uklar aftale');
    expect(ramme).toContain('Meldeteknik');
    expect(tekst(side.querySelector('.udskrift-aftale'))).toContain('Slem først');
    const anden = [...container.querySelectorAll('.udskrift-spil')].find((e) => tekst(e.querySelector('h2')) === 'Spil 4')!;
    expect(tekst(anden.querySelector('.udskrift-ramme'))).not.toContain('☒');
  });
});
