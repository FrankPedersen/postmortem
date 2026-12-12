/**
 * Udvikling over aftener (SPEC-postmortem-2b-spilnotater.md, del 3): glidende gennemsnit over 3 aftener, før og efter et
 * træningsmærke og valget af aftener. Ren regning af de gemte aftener; par og hold blandes aldrig.
 */
import type { GemtAften, Traening } from './lager-aftener';
import type { Faktor } from './typer';

/** Mindst så mange aftener skal der være til en kurve og på hver side af et træningsmærke. */
export const MINDST = 3;

export type Form = GemtAften['form'];

/** Aftenerne for en form (og en makker, hvis valgt), ældste først. */
export function udvalg(aftener: GemtAften[], form: Form, makker: string | null = null): GemtAften[] {
  return aftener
    .filter((x) => x.form === form && (makker === null || (x.makker ?? '').trim().toLocaleLowerCase('da') === makker.trim().toLocaleLowerCase('da')))
    .sort((x, y) => x.dato.localeCompare(y.dato));
}

/** De makkernavne, brugeren selv har skrevet for formen, uden dubletter (store og små bogstaver er ens). */
export function makkere(aftener: GemtAften[], form: Form): string[] {
  const set = new Map<string, string>();
  for (const x of [...aftener].sort((a, b) => a.dato.localeCompare(b.dato))) {
    const n = (x.makker ?? '').trim();
    if (x.form === form && n && !set.has(n.toLocaleLowerCase('da'))) set.set(n.toLocaleLowerCase('da'), n);
  }
  return [...set.values()].sort((a, b) => a.localeCompare(b, 'da'));
}

/** Glidende gennemsnit over de seneste 3 aftener; null, til der er 3. */
export function glidende(v: number[]): (number | null)[] {
  return v.map((_, i) => (i < MINDST - 1 ? null : v.slice(i - MINDST + 1, i + 1).reduce((s, x) => s + x, 0) / MINDST));
}

export const middel = (v: number[]): number => v.reduce((s, x) => s + x, 0) / v.length;

export interface FoerEfter {
  foer: number;
  efter: number;
  forskel: number;
  antalFoer: number;
  antalEfter: number;
}

/**
 * Gennemsnittet af en faktor før og efter et træningsmærke: aftener før datoen er "før", aftener fra og med datoen er
 * "efter". Null, når der er under 3 aftener på en af siderne.
 */
export function foerEfter(aftener: GemtAften[], mærke: Traening, faktor: Faktor): FoerEfter | null {
  const foer = aftener.filter((x) => x.dato.slice(0, 10) < mærke.dato).map((x) => x.faktorer[faktor]);
  const efter = aftener.filter((x) => x.dato.slice(0, 10) >= mærke.dato).map((x) => x.faktorer[faktor]);
  if (foer.length < MINDST || efter.length < MINDST) return null;
  const f = middel(foer);
  const e = middel(efter);
  return { foer: f, efter: e, forskel: e - f, antalFoer: foer.length, antalEfter: efter.length };
}
