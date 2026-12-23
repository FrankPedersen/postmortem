/**
 * Gemte aftener i browserens lager (SPEC-postmortem-2b-spilnotater.md, afsnit 2). Intet sendes til serveren, og der gemmes
 * ingen navne og ingen hænder: kun dato, tal, faktorer og brugerens egne notater. Notater, der er skrevet, før aftenen er
 * gemt, ligger i sessionStorage og flyttes til lageret, når brugeren trykker "Gem aftenen" (appen gemmer kun det,
 * brugeren trykker på).
 */
import { aftenNoegle, tomt, type Noter } from './notat';
import type { Analyse, Faktorer } from './typer';
import { FAKTORER } from './typer';
import { kortLinje, resultatTekst } from './vaerd';

export const LAGER_NOEGLE = 'postmortem-aftener';
const KLADDE_NOEGLE = 'postmortem-noter';
export const VERSION = 1;

export interface GemtSpil {
  nummer: number;
  /** "N 4♠ · 11 stik · +450" og "28,6 %"; ingen navne. */
  linje: string;
  resultat: string;
  /** Faktorerne for spillet: procentpoint af toppen ved parturnering, imp ved holdturnering. */
  faktorer: Faktorer | null;
}

export interface GemtAften {
  noegle: string;
  dato: string;
  form: 'par' | 'hold';
  skala: 'matchpoint' | 'imp';
  antalSpil: number;
  procent: number | null;
  imp: number | null;
  /** Faktorerne for aftenen som procentpoint af aftenens top (par) eller imp (hold): hvor mange point af procenten de gav. */
  faktorer: Faktorer;
  spil: GemtSpil[];
  noter: Noter;
  gemt: string;
  /** Makkerens navn, som brugeren selv har skrevet (valgfrit); kun i denne browser, aldrig i udskrift eller mail. */
  makker?: string;
}

/** Et træningsmærke: datoen (ÅÅÅÅ-MM-DD), hvor en træning blev taget i brug, og hvad den hedder. */
export interface Traening {
  dato: string;
  navn: string;
}

export interface Eksport {
  app: 'postmortem';
  version: number;
  aftener: GemtAften[];
  traening?: Traening[];
}

type Lager = Record<string, GemtAften>;

function læsHele(): { aftener: Lager; traening: Traening[] } {
  try {
    const l = JSON.parse(localStorage.getItem(LAGER_NOEGLE) ?? 'null');
    if (l && typeof l === 'object' && l.version === VERSION && l.aftener) {
      return { aftener: l.aftener as Lager, traening: Array.isArray(l.traening) ? (l.traening as Traening[]) : [] };
    }
  } catch {
    // Ingen læsbar kopi.
  }
  return { aftener: {}, traening: [] };
}

const læs = (): Lager => læsHele().aftener;

/** Skriver lageret; falsk, når det er fuldt eller blokeret (privat vindue), og intet er ændret. */
function skriv(aftener: Lager, traening: Traening[] = læsHele().traening): boolean {
  try {
    localStorage.setItem(LAGER_NOEGLE, JSON.stringify({ version: VERSION, aftener, traening }));
    return true;
  } catch {
    return false;
  }
}

const sæt = (g: (k: (typeof FAKTORER)[number]) => number): Faktorer => ({ meldinger: g('meldinger'), spilfoering: g('spilfoering'), modspil: g('modspil'), held: g('held') });

/** Aftenens tal som de gemmes: faktorerne i procentpoint af toppen (fund 2), så aftener kan sammenlignes. */
export function resume(a: Analyse): Omit<GemtAften, 'noter' | 'gemt'> {
  const par = a.turnering.form === 'par';
  const top = a.resultat.top ?? 0;
  const pct = (v: number, t: number) => (par && t > 0 ? Math.round((v / t) * 1000) / 10 : v);
  return {
    noegle: aftenNoegle(a),
    dato: a.turnering.dato,
    form: a.turnering.form,
    skala: a.turnering.skala,
    antalSpil: a.spil.length,
    procent: a.resultat.procent,
    imp: a.resultat.imp,
    faktorer: sæt((k) => pct(a.faktorer[k], top)),
    spil: a.spil.map((s) => ({
      nummer: s.nummer,
      linje: kortLinje(s),
      resultat: resultatTekst(a, s),
      faktorer: s.faktorer ? sæt((k) => pct(s.faktorer![k], s.top ?? top)) : null,
    })),
  };
}

// Kladden: notater, før aftenen er gemt.

function læsKladde(): Record<string, Noter> {
  try {
    return JSON.parse(sessionStorage.getItem(KLADDE_NOEGLE) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

function skrivKladde(k: Record<string, Noter>) {
  try {
    sessionStorage.setItem(KLADDE_NOEGLE, JSON.stringify(k));
  } catch {
    // Appen virker stadig, indtil siden genindlæses.
  }
}

// Offentlige funktioner

export const aftener = (): GemtAften[] => Object.values(læs()).sort((x, y) => y.dato.localeCompare(x.dato));

export const erGemt = (a: Analyse): boolean => aftenNoegle(a) in læs();

/** Makkeren, som brugeren har skrevet ved den gemte aften (tom, hvis intet). */
export const makkerVedAften = (a: Analyse): string => læs()[aftenNoegle(a)]?.makker ?? '';

/** Notaterne til aftenen: fra lageret, hvis aftenen er gemt, ellers fra kladden. */
export function noter(a: Analyse): Noter {
  const n = aftenNoegle(a);
  return læs()[n]?.noter ?? læsKladde()[n] ?? {};
}

/** Gemmer notatet; i lageret, hvis aftenen er gemt, ellers i kladden. Et tomt notat fjernes. */
export function gemNotat(a: Analyse, spil: number, notat: Noter[number]): void {
  const n = aftenNoegle(a);
  const l = læs();
  const ny = { ...(l[n]?.noter ?? læsKladde()[n] ?? {}) };
  if (tomt(notat)) delete ny[spil];
  else ny[spil] = notat;
  if (l[n]) {
    l[n] = { ...l[n], noter: ny };
    skriv(l);
  } else {
    skrivKladde({ ...læsKladde(), [n]: ny });
  }
}

/** "Gem aftenen": tal og notater i lageret. Gemmes igen, overskrives aftenen. Falsk, hvis lageret ikke kan skrives. */
export function gemAftenen(a: Analyse, makker?: string): boolean {
  const l = læs();
  const r = resume(a);
  const navn = (makker ?? l[r.noegle]?.makker ?? '').trim();
  // Et forløb tastet kort for kort gemmes sammen med notatet (SPEC-postmortem-2c-kort-for-kort.md, Franks svar 5).
  const noterne: Noter = { ...(l[r.noegle]?.noter ?? læsKladde()[r.noegle] ?? {}) };
  const top = a.turnering.form === 'par' ? (a.resultat.top ?? 0) : 0;
  const pct = (v: number) => (top > 0 ? Math.round((v / top) * 1000) / 10 : v);
  for (const s of a.spil) {
    if (!s.kortForKort) continue;
    const domme = s.kortForKort.domme?.linjer.map((l) => ({ nr: l.nr, kort: l.kort, dom: l.dom, point: pct(l.point) }));
    noterne[s.nummer] = { ...noterne[s.nummer], forloeb: s.kortForKort.forloeb, domme };
  }
  const ok = skriv({
    ...l,
    [r.noegle]: { ...r, noter: noterne, gemt: new Date().toISOString(), ...(navn ? { makker: navn } : {}) },
  });
  if (ok && typeof navigator !== 'undefined' && navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  return ok;
}

export function sletAften(noegle: string): void {
  const l = læs();
  delete l[noegle];
  skriv(l);
}

// Træningsmærker

export const traeningsmaerker = (): Traening[] => [...læsHele().traening].sort((x, y) => x.dato.localeCompare(y.dato));

/** Tilføjer et mærke; falsk ved ugyldig dato eller tomt navn eller når lageret ikke kan skrives. */
export function tilfoejTraening(t: Traening): boolean {
  const navn = t.navn.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.dato) || !navn) return false;
  const h = læsHele();
  if (h.traening.some((x) => x.dato === t.dato && x.navn === navn)) return true;
  return skriv(h.aftener, [...h.traening, { dato: t.dato, navn }]);
}

export function fjernTraening(t: Traening): void {
  const h = læsHele();
  skriv(h.aftener, h.traening.filter((x) => !(x.dato === t.dato && x.navn === t.navn)));
}

/** "Slet alt": lager og kladde. */
export function sletAlt(): void {
  try {
    localStorage.removeItem(LAGER_NOEGLE);
    sessionStorage.removeItem(KLADDE_NOEGLE);
  } catch {
    // Intet at slette.
  }
}

// Eksport og import (JSON)

export function eksporter(): string {
  const e: Eksport = { app: 'postmortem', version: VERSION, aftener: aftener(), traening: traeningsmaerker() };
  return JSON.stringify(e, null, 2);
}

const erTal = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
const erFaktorer = (x: unknown) => !!x && typeof x === 'object' && FAKTORER.every((k) => erTal((x as Record<string, unknown>)[k]));

function gyldigAften(x: unknown): x is GemtAften {
  const o = x as GemtAften;
  return (
    !!o &&
    typeof o === 'object' &&
    typeof o.noegle === 'string' &&
    /^[0-9a-f]{16}$/.test(o.noegle) &&
    typeof o.dato === 'string' &&
    (o.form === 'par' || o.form === 'hold') &&
    erTal(o.antalSpil) &&
    erFaktorer(o.faktorer) &&
    (o.makker === undefined || typeof o.makker === 'string') &&
    Array.isArray(o.spil) &&
    !!o.noter &&
    typeof o.noter === 'object'
  );
}

export type ImportSvar = { ok: true; nye: number; findes: string[] } | { ok: false };

/**
 * Importerer en eksport. Aftener med en ny nøgle lægges til; en aften, der findes, overskrives kun, når `overskriv` er
 * sand. Svaret nævner de nøgler, der findes. Alt, der ikke er en eksport fra appen, afvises, og intet ændres.
 */
export function importer(tekst: string, overskriv: boolean): ImportSvar {
  let e: Eksport;
  try {
    e = JSON.parse(tekst);
  } catch {
    return { ok: false };
  }
  if (!e || e.app !== 'postmortem' || e.version !== VERSION || !Array.isArray(e.aftener) || !e.aftener.every(gyldigAften)) return { ok: false };
  const h = læsHele();
  const l = h.aftener;
  const findes = e.aftener.filter((x) => x.noegle in l).map((x) => x.noegle);
  let nye = 0;
  for (const x of e.aftener) {
    if (x.noegle in l && !overskriv) continue;
    if (!(x.noegle in l)) nye++;
    l[x.noegle] = x;
  }
  const mærker = [...h.traening];
  for (const t of Array.isArray(e.traening) ? e.traening : []) {
    if (t && typeof t.dato === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.dato) && typeof t.navn === 'string' && t.navn.trim() && !mærker.some((x) => x.dato === t.dato && x.navn === t.navn.trim())) {
      mærker.push({ dato: t.dato, navn: t.navn.trim() });
    }
  }
  return skriv(l, mærker) ? { ok: true, nye, findes } : { ok: false };
}

/** Alle aftaler på tværs af aftener som ren tekst (til "Alle aftaler"). */
export function aftalerSomTekst(): string {
  const linjer: string[] = [];
  for (const x of aftener()) {
    for (const [nr, n] of Object.entries(x.noter)) {
      if (n.erAftale && (n.nyAftale?.trim() || n.naesteGang?.trim())) linjer.push(`${x.dato} · spil ${nr}: ${n.nyAftale?.trim() || n.naesteGang?.trim()}`);
    }
  }
  return linjer.join('\n');
}
