/**
 * Kort for kort, appens del (SPEC-postmortem-2c-kort-for-kort.md): hvem der er i tur, hvilke kort der er lovlige, hvem
 * der tager stikket, og fortryd. Alt regnes i browseren af hænderne og de tastede kort; dobbeltdummy kommer fra
 * funktionen (`POST /api/kortforloeb`, `api/SVAR.md`).
 */
import type { Plads, Spil } from './typer';

export const PLADSER: readonly Plads[] = ['N', 'E', 'S', 'W'];
export const FARVER = ['S', 'H', 'D', 'C'] as const;
const RANGER = '23456789TJQKA';

export interface KortSvar {
  dd: number[];
  ddFoer: number;
  v0: number;
  kort: { nr: number; stik: number; plads: Plads; kort: string; delta: number; kostede: number; holdt?: string[] }[];
  stikTaget: number;
  slut: number;
  claim: { efterStik: number; vaerdi: number; rest: number; differens: number } | null;
  sum: { udspil: number; forloeb: number; differens: number; slut: number };
}

/** "KJ74.J8.AKJ5.AQ6" → ["SK", "SJ", "S7", …] */
export function haandKort(haand: string): string[] {
  return haand.split('.').flatMap((f, i) => [...f].map((r) => FARVER[i] + r));
}

export const rang = (k: string) => RANGER.indexOf(k[1]);
export const naeste = (p: Plads): Plads => PLADSER[(PLADSER.indexOf(p) + 1) % 4];
export const venstre = naeste;

export interface Stand {
  /** Kortene, der er tilbage på hver hånd. */
  haender: Record<Plads, string[]>;
  /** De afsluttede stik: udspiller, kortene i rækkefølge og vinderen. */
  stik: { udspiller: Plads; kort: string[]; vinder: Plads }[];
  /** Stikket i gang: kortene lagt indtil nu. */
  igang: string[];
  /** Den, der skal spille næste kort. */
  iTur: Plads;
  udspiller: Plads;
  /** Stik taget af spilførersiden (spilfører og makker). */
  tagetSpilfoerer: number;
  tagetModparten: number;
}

export interface Opsaetning {
  haender: Record<Plads, string>;
  /** Trumffarven eller 'NT'. */
  trumf: string;
  spilfoerer: Plads;
}

export function opsaetning(s: Spil): Opsaetning | null {
  const m = s.kontrakt && /^[1-7](NT|[CDHS])/.exec(s.kontrakt);
  if (!s.spillet || !m || !s.spilfoerer) return null;
  return { haender: s.haender, trumf: m[1], spilfoerer: s.spilfoerer };
}

export const spilfoerersSide = (spilfoerer: Plads): Plads[] => [spilfoerer, PLADSER[(PLADSER.indexOf(spilfoerer) + 2) % 4]];

function vinderAf(stik: string[], udspiller: Plads, trumf: string): Plads {
  const farve = stik[0][0];
  let bedst = 0;
  const styrke = (k: string) => (trumf !== 'NT' && k[0] === trumf ? 100 + rang(k) : k[0] === farve ? rang(k) : -1);
  stik.forEach((k, i) => {
    if (styrke(k) > styrke(stik[bedst])) bedst = i;
  });
  let p = udspiller;
  for (let i = 0; i < bedst; i++) p = naeste(p);
  return p;
}

/** Lovlige kort for den i tur: i farven, hvis hånden har den, ellers alle. */
export function lovlige(st: Stand): string[] {
  const h = st.haender[st.iTur];
  if (!st.igang.length) return h;
  const i = h.filter((k) => k[0] === st.igang[0][0]);
  return i.length ? i : h;
}

/** Standen efter forløbet, eller en tekst om det første ulovlige kort. */
export function afspil(o: Opsaetning, forloeb: string[]): Stand | { fejl: string; nr: number } {
  const udspiller = naeste(o.spilfoerer);
  const st: Stand = {
    haender: { N: haandKort(o.haender.N), E: haandKort(o.haender.E), S: haandKort(o.haender.S), W: haandKort(o.haender.W) },
    stik: [],
    igang: [],
    iTur: udspiller,
    udspiller,
    tagetSpilfoerer: 0,
    tagetModparten: 0,
  };
  const side = spilfoerersSide(o.spilfoerer);
  for (let i = 0; i < forloeb.length; i++) {
    const k = forloeb[i];
    if (!lovlige(st).includes(k)) return { fejl: st.haender[st.iTur].includes(k) ? 'bekend' : 'findes ikke', nr: i + 1 };
    st.haender[st.iTur] = st.haender[st.iTur].filter((x) => x !== k);
    st.igang.push(k);
    if (st.igang.length === 4) {
      const vinder = vinderAf(st.igang, st.udspiller, o.trumf);
      st.stik.push({ udspiller: st.udspiller, kort: st.igang, vinder });
      if (side.includes(vinder)) st.tagetSpilfoerer++;
      else st.tagetModparten++;
      st.igang = [];
      st.udspiller = st.iTur = vinder;
    } else st.iTur = naeste(st.iTur);
  }
  return st;
}

/** Udspillet fra bridge.dk, hvis det er et lovligt udspil fra den rigtige hånd; ellers ingen forudfyldning. */
export function forudfyldt(s: Spil, o: Opsaetning): string[] {
  if (!s.udspil) return [];
  const st = afspil(o, [s.udspil]);
  return 'fejl' in st ? [] : [s.udspil];
}

/**
 * "Resten giver N stik til spilfører" (N = bridge.dks stik minus de tagne), når et helt stik er spillet. Null, når N ikke
 * kan nås, eller når alle stik er tastet.
 */
export function restTilSpilfoerer(st: Stand, stikIAlt: number | null): number | null {
  if (stikIAlt === null || st.igang.length || !st.stik.length || st.stik.length >= 13) return null;
  const n = stikIAlt - st.tagetSpilfoerer;
  return n >= 0 && n <= 13 - st.stik.length ? n : null;
}

/** Kortene, der kostede et stik, for siden, der spillede dem (til notat, mail og udskrift). */
export const kostede = (svar: KortSvar) => svar.kort.filter((k) => k.kostede > 0 && k.nr > 1);
