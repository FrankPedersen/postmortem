/**
 * Point for en score, som funktionen regner dem (api/postmortem/regn.py): bruges til at fordele ændringerne i stik fra
 * "kort for kort" på Spilføring, Modspil og Held og uheld (SPEC-postmortem-2c-kort-for-kort.md). Testen
 * `kortfaktorer.test.ts` holder tallene op mod `point` og `faktorer` i svaret.
 */
import type { Analyse, Plads, Spil } from './typer';

/** Scoren for spilførersiden efter § 77, positiv når kontrakten vinder (regn.py `score`). */
export function score(niveau: number, farve: string, doblet: number, stik: number, zonen: boolean): number {
  if (niveau === 0) return 0;
  const noedvendige = niveau + 6;
  if (stik < noedvendige) {
    const bet = noedvendige - stik;
    if (doblet === 0) return -bet * (zonen ? 100 : 50);
    const straf = zonen ? 200 + 300 * (bet - 1) : [100, 200, 200].slice(0, bet).reduce((a, b) => a + b, 0) + 300 * Math.max(0, bet - 3);
    return -straf * doblet;
  }
  const prTraek = farve === 'C' || farve === 'D' ? 20 : 30;
  const traekvaerdi = (prTraek * niveau + (farve === 'NT' ? 10 : 0)) * [1, 2, 4][doblet];
  let point = traekvaerdi + (traekvaerdi >= 100 ? (zonen ? 500 : 300) : 50);
  if (niveau === 6) point += zonen ? 750 : 500;
  if (niveau === 7) point += zonen ? 1500 : 1000;
  point += [0, 50, 100][doblet];
  point += (stik - noedvendige) * (doblet === 0 ? prTraek : (zonen ? 200 : 100) * doblet);
  return point;
}

const IMP_SKALA = [20, 50, 90, 130, 170, 220, 270, 320, 370, 430, 500, 600, 750, 900, 1100, 1300, 1500, 1750, 2000, 2250, 2500, 3000, 3500, 4000];

/** Imp for en forskel i spilpoint (§ 78B). */
export function imp(forskel: number): number {
  const n = IMP_SKALA.filter((g) => Math.abs(forskel) >= g).length;
  return forskel >= 0 ? n : -n;
}

/** Parpoint efter § 78A skaleret til toppen med Neubergs formel (regn.py `parpoint`). */
export function parpoint(s: number, felt: number[], N: number): number {
  const mp = felt.reduce((a, f) => a + (s > f ? 2 : s === f ? 1 : 0), 0);
  const n = felt.length + 1;
  return n === N ? mp : ((mp + 1) * N) / n - 1;
}

export interface Kontrakt {
  niveau: number;
  farve: string;
  doblet: number;
  spilfoerer: Plads;
}

export function laesKontrakt(k: string | null, spilfoerer: Plads | null): Kontrakt | null {
  const m = k && /^([1-7])(NT|[CDHS])(X{0,2})$/.exec(k);
  return m && spilfoerer ? { niveau: Number(m[1]), farve: m[2], doblet: m[3].length, spilfoerer } : null;
}

const iZonen = (zone: Spil['zone'], p: Plads) => zone === 'All' || (zone === 'NS' && 'NS'.includes(p)) || (zone === 'EW' && 'EW'.includes(p));

/**
 * Pointene (set fra parret eller holdet) for et antal stik til spilførersiden: `P(n)`. Par: parpoint mod feltet med
 * toppen 2·(N−1); hold: imp for scoren plus holdkammeraternes. Null, når spillet ikke kan regnes.
 */
export function punkter(a: Analyse, s: Spil): ((stik: number) => number) | null {
  const k = laesKontrakt(s.kontrakt, s.spilfoerer);
  if (!k) return null;
  const parretSpilfoerer = ('NS'.includes(k.spilfoerer)) === (s.retning === 'NS');
  const fortegn = parretSpilfoerer ? 1 : -1;
  const zonen = iZonen(s.zone, k.spilfoerer);
  const S = (stik: number) => fortegn * score(k.niveau, k.farve, k.doblet, stik, zonen);
  if (a.turnering.form === 'par') {
    if (!s.top) return null;
    const N = s.top / 2 + 1;
    return (stik) => parpoint(S(stik), s.felt, N);
  }
  if (s.holdkammerater === null) return null;
  const T = s.holdkammerater;
  return (stik) => imp(S(stik) + T);
}
