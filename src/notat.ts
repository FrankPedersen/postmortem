/**
 * Spilnotatet (SPEC-postmortem-2b-spilnotater.md, afsnit 1 og 2): typerne, de 13 kategorier, forslagene til beslutning og
 * årsag, grupperne til "Aftenens læring" og nøglen til en aften. Alt regnes af svaret, intet sendes til serveren.
 */
import type { Analyse, Spil, VaerdMaerke } from './typer';

export type Beslutning = 'rigtigGodt' | 'rigtigDaarligt' | 'forkertGodt' | 'forkertDaarligt';
export type Aftale = 'klar' | 'uklar' | 'ingen';

export const AARSAGER = [
  'meldeteknik',
  'manglendeSystem',
  'misforstaaelse',
  'haandvurdering',
  'konkurrerende',
  'spilleplan',
  'tekniskSpilfoering',
  'udspil',
  'modspil',
  'signaler',
  'matchpoint',
  'koncentration',
  'ingenFejl',
] as const;
export type Aarsag = (typeof AARSAGER)[number];

export const GRUPPER = ['system', 'melding', 'spilleplan', 'modspil', 'andet', 'ingenFejl'] as const;
export type Gruppe = (typeof GRUPPER)[number];

/** Fund 5 i specen: hvilken gruppe en årsag hører til i "Hvor lå fejlene?". */
export const GRUPPE: Record<Aarsag, Gruppe> = {
  manglendeSystem: 'system',
  misforstaaelse: 'system',
  meldeteknik: 'melding',
  haandvurdering: 'melding',
  konkurrerende: 'melding',
  spilleplan: 'spilleplan',
  tekniskSpilfoering: 'spilleplan',
  udspil: 'modspil',
  modspil: 'modspil',
  signaler: 'modspil',
  matchpoint: 'andet',
  koncentration: 'andet',
  ingenFejl: 'ingenFejl',
};

export interface Notat {
  beslutning?: Beslutning;
  aftale?: Aftale;
  aarsag?: Aarsag;
  melderMente?: string;
  makkerTroede?: string;
  nyAftale?: string;
  naesteGang?: string;
  erAftale?: boolean;
  stjerne?: boolean;
  /** Kortene tastet kort for kort (SPEC-postmortem-2c-kort-for-kort.md): kun, når aftenen er gemt, og kun kortene, ingen navne. */
  forloeb?: string[];
  /** Dom på hvert kort (SPEC-postmortem-6-kortdom.md): kort, dom og point (procentpoint af aftenens top eller imp). */
  domme?: { nr: number; kort: string; dom: import('./udspil').Dom; point: number }[];
}

export type Noter = Record<number, Notat>;

/** Et notat uden indhold er ikke et notat. */
export function tomt(n: Notat | undefined): boolean {
  if (!n) return true;
  return !(
    n.beslutning ||
    n.aftale ||
    n.aarsag ||
    n.melderMente?.trim() ||
    n.makkerTroede?.trim() ||
    n.nyAftale?.trim() ||
    n.naesteGang?.trim() ||
    n.erAftale ||
    n.stjerne
  );
}

/** Notatets "Næste gang gør vi …", hvis der står noget. */
export const naesteGang = (n: Notat | undefined) => n?.naesteGang?.trim() || '';

// ---------------------------------------------------------------------------------------------------------------------
// Forslag
// ---------------------------------------------------------------------------------------------------------------------

const FASTE: VaerdMaerke[] = ['udgangMisset', 'slemMisset', 'udgangUdenDaekning', 'slemUdenDaekning', 'strafdobling', 'udspil'];

/**
 * Appens forslag til beslutning og resultat (fund 4): resultatet er godt ved mindst 50 % (ved imp 0 eller mere), og
 * beslutningen foreslås rigtig, når spillets omkostning er 0 og intet fast mærke er sat. Dobbeltdummy ser ikke, hvad I
 * vidste ved bordet; derfor er det kun et forslag, og intet vælges på forhånd.
 */
export function foreslaaBeslutning(a: Analyse, s: Spil): Beslutning | null {
  if (!s.spillet || !s.vaerd) return null;
  const godt = a.turnering.form === 'par' ? (s.procent ?? 0) >= 50 : (s.point ?? 0) >= 0;
  const rigtig = s.vaerd.omkostning === 0 && !s.vaerd.maerker.some((m) => FASTE.includes(m.maerke));
  return rigtig ? (godt ? 'rigtigGodt' : 'rigtigDaarligt') : godt ? 'forkertGodt' : 'forkertDaarligt';
}

/** Højst to forslag til årsag, regnet af v2a's mærker og faktorer (specens tabel). Kan data ikke skelne, står begge. */
export function foreslaaAarsager(s: Spil): Aarsag[] {
  const v = s.vaerd;
  if (!s.spillet || !v) return [];
  const har = (...m: VaerdMaerke[]) => v.maerker.some((x) => m.includes(x.maerke));
  const ud: Aarsag[] = [];
  const læg = (...a: Aarsag[]) => {
    for (const x of a) if (!ud.includes(x)) ud.push(x);
  };
  if (har('udspil')) læg('udspil');
  if (har('udgangMisset', 'slemMisset')) læg('meldeteknik', 'haandvurdering');
  if (har('udgangUdenDaekning', 'slemUdenDaekning')) læg('haandvurdering', 'meldeteknik');
  if (har('spilfoering')) læg('spilleplan', 'tekniskSpilfoering');
  if (har('modspil') && !har('udspil')) læg('modspil');
  if (har('meldinger') && s.meldesamtale?.ejer.konkurrence) læg('konkurrerende');
  if (ud.length === 0 && v.omkostning === 0 && !v.maerker.some((m) => FASTE.includes(m.maerke))) læg('ingenFejl');
  return ud.slice(0, 2);
}

// ---------------------------------------------------------------------------------------------------------------------
// Aftenens læring
// ---------------------------------------------------------------------------------------------------------------------

export interface Punkt {
  spil: number;
  tekst: string;
  stjerne: boolean;
}

/**
 * "Næste gang gør vi …" i rækkefølge: de stjernemarkerede først, derefter spil med forkert beslutning og dårligt resultat,
 * så resten; inden for en gruppe efter spilnummer. De tre første er "De 3 vigtigste".
 */
export function naesteGangListe(noter: Noter): Punkt[] {
  const rang = (n: Notat) => (n.stjerne ? 0 : n.beslutning === 'forkertDaarligt' ? 1 : 2);
  return Object.entries(noter)
    .map(([nr, n]) => ({ spil: Number(nr), n }))
    .filter(({ n }) => naesteGang(n))
    .sort((x, y) => rang(x.n) - rang(y.n) || x.spil - y.spil)
    .map(({ spil, n }) => ({ spil, tekst: naesteGang(n), stjerne: !!n.stjerne }));
}

export function nyeAftaler(noter: Noter): Punkt[] {
  return Object.entries(noter)
    .map(([nr, n]) => ({ spil: Number(nr), n }))
    .filter(({ n }) => n.erAftale && (n.nyAftale?.trim() || naesteGang(n)))
    .sort((x, y) => x.spil - y.spil)
    .map(({ spil, n }) => ({ spil, tekst: n.nyAftale?.trim() || naesteGang(n), stjerne: !!n.stjerne }));
}

export function fejlGrupper(noter: Noter): Record<Gruppe, number> {
  const tael = Object.fromEntries(GRUPPER.map((g) => [g, 0])) as Record<Gruppe, number>;
  for (const n of Object.values(noter)) if (n.aarsag) tael[GRUPPE[n.aarsag]]++;
  return tael;
}

export function aftaleTal(noter: Noter): Record<Aftale, number> {
  const tael: Record<Aftale, number> = { klar: 0, uklar: 0, ingen: 0 };
  for (const n of Object.values(noter)) if (n.aftale) tael[n.aftale]++;
  return tael;
}

/** 2×2-tabellen: antal notater i hver af de fire felter. */
export function beslutningTal(noter: Noter): Record<Beslutning, number> {
  const tael: Record<Beslutning, number> = { rigtigGodt: 0, rigtigDaarligt: 0, forkertGodt: 0, forkertDaarligt: 0 };
  for (const n of Object.values(noter)) if (n.beslutning) tael[n.beslutning]++;
  return tael;
}

// ---------------------------------------------------------------------------------------------------------------------
// Nøglen til en aften
// ---------------------------------------------------------------------------------------------------------------------

const K = Uint32Array.from(
  '428a2f98 71374491 b5c0fbcf e9b5dba5 3956c25b 59f111f1 923f82a4 ab1c5ed5 d807aa98 12835b01 243185be 550c7dc3 72be5d74 80deb1fe 9bdc06a7 c19bf174 e49b69c1 efbe4786 0fc19dc6 240ca1cc 2de92c6f 4a7484aa 5cb0a9dc 76f988da 983e5152 a831c66d b00327c8 bf597fc7 c6e00bf3 d5a79147 06ca6351 14292967 27b70a85 2e1b2138 4d2c6dfc 53380d13 650a7354 766a0abb 81c2c92e 92722c85 a2bfe8a1 a81a664b c24b8b70 c76c51a3 d192e819 d6990624 f40e3585 106aa070 19a4c116 1e376c08 2748774c 34b0bcb5 391c0cb3 4ed8aa4a 5b9cca4f 682e6ff3 748f82ee 78a5636f 84c87814 8cc70208 90befffa a4506ceb bef9a3f7 c67178f2'
    .split(' ')
    .map((h) => parseInt(h, 16)),
);

/** SHA-256 af en tekst som hex; synkron, så nøglen kan regnes uden `crypto.subtle` (som jsdom ikke har). */
export function sha256(tekst: string): string {
  const bytes = new TextEncoder().encode(tekst);
  const n = bytes.length;
  const len = (((n + 9 + 63) >> 6) << 6);
  const m = new Uint8Array(len);
  m.set(bytes);
  m[n] = 0x80;
  const v = new DataView(m.buffer);
  v.setUint32(len - 4, (n * 8) >>> 0);
  v.setUint32(len - 8, Math.floor((n * 8) / 2 ** 32));
  const h = Uint32Array.of(0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19);
  const w = new Uint32Array(64);
  const rotr = (x: number, k: number) => (x >>> k) | (x << (32 - k));
  for (let i = 0; i < len; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = v.getUint32(i + t * 4);
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const t1 = (hh + S1 + ((e & f) ^ (~e & g)) + K[t] + w[t]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  return [...h].map((x) => x.toString(16).padStart(8, '0')).join('');
}

/**
 * Nøglen til en aften (fund 8): 16 tegn af SHA-256 af turnerings-id, sektion, runde, halvleg og deltager. Samme aften
 * giver samme nøgle, og der står intet, der kan læses som et navn.
 */
export function aftenNoegle(a: Analyse): string {
  const t = a.turnering;
  const d = a.deltager;
  return sha256(JSON.stringify([t.id, t.sektion, t.runde, t.halvleg, d.type, d.nummer ?? null, d.id ?? null, d.retning ?? null, d.bord ?? null])).slice(0, 16);
}
