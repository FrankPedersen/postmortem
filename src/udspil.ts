/**
 * Udspilsanalysen (SPEC-postmortem-5-udspilsanalyse.md): forløbene, forespørgslen til funktionen og dommen over udspillet.
 * Ren regning uden DOM. Funktionen sender giv i pakker; her lægges de sammen.
 */
import type { Kuloer, Plads, Spil } from './typer';

export const KULOERER: readonly Kuloer[] = ['S', 'H', 'D', 'C'];
export const MIN_PAKKER = 2;
export const MAKS_PAKKER = 8;
/** Mindste forskel til det bedste udspil, der regnes: stik i parturnering, andel bedte giv i holdturnering. */
export const GRAENSE = { par: 0.1, hold: 0.03 } as const;

const RUNDT: readonly Plads[] = ['N', 'E', 'S', 'W'];
const naeste = (p: Plads, n: number) => RUNDT[(RUNDT.indexOf(p) + n) % 4];

export type Interval = [number, number];
export type HaandKrav = { hp: Interval } & Record<Kuloer, Interval>;
export type Krav = Partial<Record<Plads, HaandKrav>>;

export interface Spillet {
  niveau: number;
  trumf: Kuloer | 'NT';
  spilfoerer: Plads;
  udspiller: Plads;
  bordet: Plads;
  makker: Plads;
  haand: string;
  udspil: string;
  /** Stik, udspillet kostede med åbne kort. */
  kostede: number;
}

/** Det, analysen skal bruge; null, når parret ikke spillede ud, eller udspillet ikke er kendt. */
export function udspilsSpil(s: Spil): Spillet | null {
  const m = s.spillet && s.kontrakt ? /^([1-7])(NT|[CDHS])/.exec(s.kontrakt) : null;
  if (!m || !s.spilfoerer || !s.udspil || !s.udspilseffekt || s.udspilseffekt.ukendt || s.udspilseffekt.udspilAf !== 'parret') return null;
  if (s.ddFoer === null || s.ddEfter === null) return null;
  const udspiller = naeste(s.spilfoerer, 1);
  return {
    niveau: Number(m[1]),
    trumf: m[2] as Spillet['trumf'],
    spilfoerer: s.spilfoerer,
    udspiller,
    bordet: naeste(s.spilfoerer, 2),
    makker: naeste(s.spilfoerer, 3),
    haand: s.haender[udspiller],
    udspil: s.udspil,
    kostede: Math.max(0, s.ddEfter - s.ddFoer),
  };
}

export const udenKrav = (): HaandKrav => ({ hp: [0, 37], S: [0, 13], H: [0, 13], D: [0, 13], C: [0, 13] });

export type ForloebId = '1NT-3NT' | 'major-udgang' | '1H-3NT' | '1S-3NT' | 'egne';

/** De faste forløb, der passer til kontrakten; "egne" er altid med (specens tabel med kilder). */
export function forloebTil(s: Pick<Spillet, 'niveau' | 'trumf'>): ForloebId[] {
  if (s.niveau === 3 && s.trumf === 'NT') return ['1NT-3NT', '1H-3NT', '1S-3NT', 'egne'];
  if (s.niveau === 4 && (s.trumf === 'H' || s.trumf === 'S')) return ['major-udgang', 'egne'];
  return ['egne'];
}

export function kravFor(id: ForloebId, s: Spillet, aabner: 'spilfoerer' | 'bordet'): Krav {
  const a = udenKrav();
  const b = udenKrav();
  const jaevn = (k: HaandKrav) => KULOERER.forEach((f) => (k[f] = [2, 5]));
  if (id === '1NT-3NT') {
    a.hp = [15, 17];
    jaevn(a);
    b.hp = [10, 15];
    b.S = [0, 3];
    b.H = [0, 3];
  } else if (id === 'major-udgang') {
    const t = s.trumf as Kuloer;
    a.hp = [13, 20];
    a[t] = [5, 13];
    b.hp = [10, 12];
    b[t] = [3, 13];
  } else if (id === '1H-3NT' || id === '1S-3NT') {
    const t: Kuloer = id === '1H-3NT' ? 'H' : 'S';
    a.hp = [13, 20];
    a[t] = [5, 13];
    jaevn(b);
    b.hp = [15, 17];
    b[t] = [2, 2];
  }
  const [aa, sv] = aabner === 'spilfoerer' ? [s.spilfoerer, s.bordet] : [s.bordet, s.spilfoerer];
  return { [aa]: a, [sv]: b, [s.makker]: udenKrav() };
}

/** Kun de krav, der siger noget, sendes. */
export function forespoergsel(s: Spillet, krav: Krav, pakke: number) {
  const ud: Partial<Record<Plads, Partial<HaandKrav>>> = {};
  for (const [p, k] of Object.entries(krav) as [Plads, HaandKrav][]) {
    const alt = udenKrav();
    const felter = (Object.keys(alt) as (keyof HaandKrav)[]).filter((f) => k[f][0] !== alt[f][0] || k[f][1] !== alt[f][1]);
    if (felter.length) ud[p] = Object.fromEntries(felter.map((f) => [f, k[f]]));
  }
  return { haand: s.haand, udspiller: s.udspiller, trumf: s.trumf, krav: ud, pakke };
}

export type Forespoergsel = ReturnType<typeof forespoergsel>;

export interface Pakke {
  giv: number;
  kort: string[];
  stik: string[];
}

export const laegSammen = (a: Pakke | null, b: Pakke): Pakke =>
  a === null ? b : { giv: a.giv + b.giv, kort: a.kort, stik: a.stik.map((t, i) => t + b.stik[i]) };

export type Dom = 'godt' | 'uheld' | 'held' | 'fejl';

export interface Raekke {
  /** Lige gode kort i samme farve: samme stik i hvert giv. */
  kort: string[];
  stik: number;
  bedet: number;
  jeres: boolean;
}

export interface Resultat {
  giv: number;
  raekker: Raekke[];
  bedste: Raekke;
  jeres: Raekke;
  /** Det bedste udspil minus jeres i parturneringens eller holdturneringens mål. */
  forskel: number;
  usikkerhed: number;
  daarligere: boolean;
  /** Falsk, når flere giv stadig kan ændre dommen. */
  klar: boolean;
  dom: Dom;
}

export function regnResultat(s: Spillet, p: Pakke, form: 'par' | 'hold'): Resultat {
  const skal = 8 - s.niveau; // udspillersidens stik for at bede kontrakten
  const alle = p.kort.map((kort, i) => {
    const tal = Array.from(p.stik[i], (c) => parseInt(c, 16));
    const bedet = tal.map((t) => (t >= skal ? 1 : 0) as number);
    const snit = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
    return { kort, stik: snit(tal), bedet: snit(bedet), maal: form === 'par' ? tal : bedet, raa: p.stik[i] };
  });
  const maalSnit = (a: (typeof alle)[number]) => (form === 'par' ? a.stik : a.bedet);
  const andet = (a: (typeof alle)[number]) => (form === 'par' ? a.bedet : a.stik);
  const sorteret = [...alle].sort((a, b) => maalSnit(b) - maalSnit(a) || andet(b) - andet(a));
  const bedst = sorteret[0];
  const mit = alle.find((a) => a.kort === s.udspil)!;
  const d = bedst.maal.map((v, i) => v - mit.maal[i]);
  const forskel = d.reduce((a, b) => a + b, 0) / d.length;
  const usikkerhed = Math.sqrt(d.reduce((a, b) => a + (b - forskel) ** 2, 0) / d.length / d.length);
  const graense = GRAENSE[form];
  const daarligere = forskel >= graense && forskel > 2 * usikkerhed;
  const klar = daarligere || forskel + 2 * usikkerhed < graense;
  const grupper = new Map<string, Raekke>();
  for (const a of sorteret) {
    const noegle = a.kort[0] + a.raa;
    const g = grupper.get(noegle) ?? { kort: [], stik: a.stik, bedet: a.bedet, jeres: false };
    g.kort.push(a.kort);
    g.jeres ||= a.kort === s.udspil;
    grupper.set(noegle, g);
  }
  const raekker = [...grupper.values()];
  const dom: Dom = daarligere ? (s.kostede ? 'fejl' : 'held') : s.kostede ? 'uheld' : 'godt';
  return { giv: p.giv, raekker, bedste: raekker[0], jeres: raekker.find((r) => r.jeres)!, forskel, usikkerhed, daarligere, klar, dom };
}

/** Der hentes flere pakker, til dommen er klar, dog mindst MIN_PAKKER og højst MAKS_PAKKER. */
export const faerdig = (antal: number, r: Resultat) => antal >= MAKS_PAKKER || (antal >= MIN_PAKKER && r.klar);
