/** Det, appen udleder af svaret: middel, summer, mærker, feltets grupper og hp. Ingen beregning af bridge her. */
import { decimaler, kontrakt, kort, medFortegn, parKontrakt } from './format';
import { T } from './tekster';
import type { Analyse, DykMaerke, KrydsMaerke, Moenster, MoensterMaerke, Faktorer, Maerke, Plads, Spil, TeknikMaerke } from './typer';
import { FAKTORER } from './typer';

export const PLADSER: readonly Plads[] = ['N', 'E', 'S', 'W'];

/** Parret eller holdet var spilfører. */
export const viSpillede = (s: Pick<Spil, 'spilfoerer' | 'retning'>) =>
  s.spilfoerer !== null && (s.retning === 'NS') === (s.spilfoerer === 'N' || s.spilfoerer === 'S');

export const faktorSum = (f: Faktorer) => FAKTORER.reduce((sum, k) => sum + f[k], 0);

/** Spillets sum af faktorerne = P(S_faktisk) − middel (SVAR.md). Null, når spillet ikke er spillet. */
export const spilSum = (s: Spil) => (s.spillet && s.faktorer ? faktorSum(s.faktorer) : null);

/** Middel for aftenen: halv top på hvert spil med point i parturnering (også et spil med justeret score), 0 i holdturnering. */
export const middel = (a: Analyse) =>
  a.turnering.form === 'par' ? a.spil.filter((s) => s.top !== null).reduce((sum, s) => sum + (s.top ?? 0) / 2, 0) : 0;

/** Holdets navn fra holdlisten, hvis den er der. */
export function holdNavn(a: Analyse, vaelg?: { vaelg: { hold: { id: string; hold: string }[] } }) {
  return vaelg?.vaelg.hold.find((h) => h.id === a.deltager.id)?.hold ?? null;
}

export type Art = 'miss' | 'ok' | 'neutral';

/** Stik efter udspillet med åbne kort; med ukendt udspil max før udspil (som scorer.ddEfter i SVAR.md). */
const efterUdspil = (s: Spil) => s.ddEfter ?? s.ddFoer;

/** Udspillet står forkert på bridge.dk: siden viser et kort, udspilleren ikke har (udspilseffekt.ukendt med et udspil). */
export const forkertUdspil = (s: Spil) => !!s.udspil && !!s.udspilseffekt?.ukendt;

/** Udspillet, som det vises alle steder: "♥3", eller "♥3 (står forkert på bridge.dk)". Null uden udspil. */
export function udspilTekst(s: Spil): string | null {
  if (!s.udspil) return null;
  return forkertUdspil(s) ? T.spil.forkertUdspil(kort(s.udspil)) : kort(s.udspil);
}

/** Held og uheld i tre dele (SPEC-postmortem-7-overskuelighed.md). */
export interface HeldDele {
  spil: number;
  udspil: number;
  borde: number;
}

/**
 * Spillets held i tre dele: modpartens spil (fejlene, og med et tastet forløb også det, modpartens kort og claimet
 * flyttede i forhold til v1), modpartens udspil mod parrets kontrakt og resten, som kommer fra de andre borde.
 */
export function spilHeld(s: Spil): HeldDele {
  if (!s.faktorer) return { spil: 0, udspil: 0, borde: 0 };
  const spil = (s.modpartensFejl ?? 0) + (s.kortForKort ? s.faktorer.held - s.kortForKort.v1.held : 0);
  const udspil = s.udspilseffekt?.udspilAf === 'modparten' ? s.udspilseffekt.point : 0;
  return { spil, udspil, borde: s.faktorer.held - spil - udspil };
}

/**
 * Turneringens held i tre dele, afrundet, så de viste tal lægger op til det viste Held og uheld. Resten har også de
 * justerede scorer, som står i summen uden at være på et spil med faktorer.
 */
export function heldDele(a: Analyse): HeldDele {
  const d = decimaler(a.turnering.form);
  const rund = (n: number) => Number(n.toFixed(d));
  const l = a.spil.map(spilHeld);
  const spil = rund(l.reduce((n, x) => n + x.spil, 0));
  const udspil = rund(l.reduce((n, x) => n + x.udspil, 0));
  return { spil, udspil, borde: rund(rund(a.faktorer.held) - spil - udspil) };
}

/** Mindst så mange point eller imp skal modparten have givet, før spillet får mærket. */
const MODPARTEN_MINDST = 2;

/** Det, modpartens spil og udspil gav på spillet, når det er nok til et mærke ("Modparten +4"); ellers null. */
export function modpartenGav(s: Spil): number | null {
  const { spil, udspil } = spilHeld(s);
  return spil + udspil >= MODPARTEN_MINDST ? spil + udspil : null;
}

/**
 * Mærket i spillisten (SPEC-postmortem-1c-app.md, skærm 3 og Afklaret): den mest negative af spilføring, udspil, resten
 * af modspillet og meldinger; er ingen negativ, Bedste kontrakt eller Bedste modspil. Spilføring og modspil er aldrig
 * positive: det, modparten gav væk, står under held og uheld og i mærket fra `modpartenGav`.
 */
export function maerke(s: Spil): { tekst: string; art: Art } {
  if (!s.spillet || !s.faktorer) return { tekst: T.maerke.ikkeSpillet, art: 'neutral' };
  const f = s.faktorer;
  const udspil = s.udspilseffekt?.udspilAf === 'parret' ? s.udspilseffekt.point : 0;
  const dele: ['spilfoering' | 'udspil' | 'modspil' | 'meldinger', number][] = [
    ['spilfoering', f.spilfoering], ['udspil', udspil], ['modspil', f.modspil - udspil], ['meldinger', f.meldinger],
  ];
  const mindst = dele.reduce((m, d) => (d[1] < m[1] ? d : m));
  const efter = efterUdspil(s);
  const kendt = s.stik !== null && efter !== null;
  if (mindst[1] < 0) {
    if (mindst[0] === 'meldinger') return { tekst: T.maerke.meldinger(parTekstKort(s)), art: 'miss' };
    if (mindst[0] === 'spilfoering' && kendt) return { tekst: T.maerke.spilfoering(medFortegn(s.stik! - efter!)), art: 'miss' };
    if (mindst[0] === 'udspil' && s.ddFoer !== null && efter !== null) return { tekst: T.maerke.udspil(medFortegn(s.ddFoer - efter)), art: 'miss' };
    if (mindst[0] === 'modspil' && kendt) return { tekst: T.maerke.modspil(medFortegn(efter! - s.stik!)), art: 'miss' };
  }
  return { tekst: viSpillede(s) || s.kontrakt === 'Pas' ? T.maerke.bedsteKontrakt : T.maerke.bedsteModspil, art: 'ok' };
}

/** Par-kontrakten kort til mærket: "1NT", og med siden, når det er modpartens kontrakt. */
function parTekstKort(s: Spil): string {
  const p = s.par.kontrakter[0];
  if (!p) return kontrakt('Pas');
  const { kontrakt: k, side } = parKontrakt(p);
  return side && side !== s.retning ? `${T.retningKort[side]} ${k}` : k;
}

/** Procent eller imp for spillet som art: under 40 % eller negativ imp er tab, over 60 % eller positiv er gevinst. */
export function resultatArt(a: Analyse, s: Spil): Art {
  if (!s.spillet) return 'neutral';
  if (a.turnering.form === 'par') return s.procent! < 40 ? 'miss' : s.procent! > 60 ? 'ok' : 'neutral';
  return s.point! < 0 ? 'miss' : s.point! > 0 ? 'ok' : 'neutral';
}

/** Feltets scorer med jeres egen, fra højeste til laveste, samlet med antal. */
export function feltGrupper(s: Spil): { score: number; antal: number; jer: boolean }[] {
  if (s.score === null) return [];
  const alle = [...s.felt, s.score].sort((x, y) => y - x);
  const ud: { score: number; antal: number; jer: boolean }[] = [];
  for (const v of alle) {
    const sidste = ud.at(-1);
    if (sidste && sidste.score === v) sidste.antal++;
    else ud.push({ score: v, antal: 1, jer: v === s.score });
  }
  return ud;
}

/** Honnørpoint i en hånd i PBN: E 4, K 3, D 2, B 1. */
export function hp(haand: string): number {
  const v: Record<string, number> = { A: 4, K: 3, Q: 2, J: 1 };
  return [...haand].reduce((sum, k) => sum + (v[k] ?? 0), 0);
}

// Vindue 1b, del B: mærkerne Skvis mulig og Indspil muligt og stillingen ved skvis- og indspilsstikket.

/** Parret eller holdet var i modspil mod en kontrakt (ikke pas). */
export const viVarIModspil = (s: Spil) => s.spilfoerer !== null && !viSpillede(s);

/** Modspillets mønstre (vindue 10): de står i rådene til modspillet og i "Sådan forsvares den". */
export const MODSPILS_MOENSTRE: readonly Maerke[] = ['trumfforfremmelse', 'trumfpres', 'merrimac', 'deschapelles', 'krokodillekup', 'afblokering'];
/** Mærkerne i svarets rækkefølge. */
export const ALLE_MAERKER: Maerke[] = ['skvis', 'indspil', 'eliminering', 'dyk', 'holdup', 'krydstrumfning', 'omvendtTrumfning', 'taberPaaTaber', 'undgaaelse', 'trumfkup', 'mortonsFork', ...MODSPILS_MOENSTRE];
/** Skvis, indspil og eliminering mulig: slutspil i de sidste seks stik, med en modspiller, mærket er mod. */
export type SlutspilNavn = 'skvis' | 'indspil' | 'eliminering';
export type Fundet = { navn: SlutspilNavn; m: TeknikMaerke } | { navn: 'dyk' | 'holdup'; m: DykMaerke } | { navn: 'krydstrumfning'; m: KrydsMaerke } | { navn: Moenster; m: MoensterMaerke };
export const MOENSTRE: readonly Maerke[] = ['krydstrumfning', 'omvendtTrumfning', 'taberPaaTaber', 'undgaaelse', 'trumfkup', 'mortonsFork', ...MODSPILS_MOENSTRE];
/** Mønstrene på linjen: ingen modspiller, mærket er mod, og ingen "uden teknikken". */
export const erMoenster = (x: Fundet): x is Extract<Fundet, { navn: 'krydstrumfning' | Moenster }> => MOENSTRE.includes(x.navn);
export const erModspilsMoenster = (x: Fundet) => MODSPILS_MOENSTRE.includes(x.navn);
export const erDyk = (x: Fundet): x is { navn: 'dyk' | 'holdup'; m: DykMaerke } => x.navn === 'dyk' || x.navn === 'holdup';

/** Spillets mærker med detaljerne fra teknik, i svarets rækkefølge (skvis, indspil, eliminering, dyk, hold-up). */
export function teknikMaerker(s: Spil): Fundet[] {
  const t = s.teknik;
  if (!s.spillet || !t?.beregnet) return [];
  return ALLE_MAERKER.flatMap((navn) => {
    const m = t[navn];
    return m ? [{ navn, m } as Fundet] : [];
  });
}

/** Mærket som tekst: "Skvis mulig", "Indspil muligt mod jer", med stikket, når det ønskes: "Skvis mulig · stik 9". */
export function teknikTekst(s: Spil, navn: Maerke, medStik = false): string {
  const tekst = T.teknik.maerke[navn] + (viVarIModspil(s) && navn !== 'dyk' && navn !== 'holdup' && !MOENSTRE.includes(navn) ? T.teknik.modJer : '');
  const stik = s.teknik?.[navn]?.stik ?? null;
  return medStik && stik !== null ? T.teknik.medStik(tekst, stik) : tekst;
}

/** "Taget ved jeres bord": spil med et mærke, hvor parret var spilfører, og hvor mange af dem de tog stikkene i. */
export function tagetVedBordet(a: Analyse): { taget: number; af: number } {
  // Kun skvis og indspil: tallet gælder, om spilfører tog stikkene med teknikken (ikke dyk og hold-up, der også kan være modspillets).
  const klassisk = (s: Spil) => teknikMaerker(s).filter((x) => x.navn === 'skvis' || x.navn === 'indspil');
  const egne = a.spil.filter((s) => viSpillede(s) && klassisk(s).length > 0);
  const taget = egne.filter((s) => s.stik !== null && klassisk(s).every(({ m }) => s.stik! >= m.medTeknik));
  return { taget: taget.length, af: egne.length };
}

/** Hænderne før et stik på linjen (PBN: spar.hjerter.ruder.klør): de kort, der ikke er spillet i de tidligere stik. */
export function stillingFoer(s: Spil, stik: number): Record<Plads, string> {
  const spillet = new Set((s.linje ?? []).slice(0, stik - 1).flatMap((x) => x.kort));
  const ud = {} as Record<Plads, string>;
  for (const p of PLADSER) {
    ud[p] = s.haender[p]
      .split('.')
      .map((farve, i) => [...farve].filter((k) => !spillet.has('SHDC'[i] + k)).join(''))
      .join('.');
  }
  return ud;
}

/** Pladsen, der lagde kortet i stikket på linjen. */
export function lagdeKortet(s: Spil, stik: number, kortet: string): Plads | null {
  const x = s.linje?.[stik - 1];
  const i = x ? x.kort.indexOf(kortet) : -1;
  return x && i >= 0 ? PLADSER[(PLADSER.indexOf(x.udspiller) + i) % 4] : null;
}
