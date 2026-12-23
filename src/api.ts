/**
 * Kaldet til funktionen. Adressen står kun her. Under udvikling går kaldet gennem Vites proxy (vite.config.ts), så
 * funktionens CORS ikke skal ændres.
 */
import { T } from './tekster';
import type { KortSvar } from './kort';
import type { KortDomSvar } from './kortdom';
import type { Forespoergsel, Krav, Pakke } from './udspil';
import type { Analyse, DbfListe, Periode, VaelgSvar } from './typer';

export const ADRESSE = 'https://kontraktbridge-postmortem.azurewebsites.net/api/analyse';
const MÅL = import.meta.env.DEV ? '/api/analyse' : ADRESSE;

export type Resultat =
  | { type: 'analyse'; svar: Analyse }
  | { type: 'vaelg'; svar: VaelgSvar }
  | { type: 'fejl'; tekst: string };

/** Linket skal begynde med https://resultater.bridge.dk/, før det sendes. */
export function erBridgeDk(url: string): boolean {
  const u = url.trim();
  if (!u.startsWith('https://resultater.bridge.dk/')) return false;
  try {
    return new URL(u).hostname === 'resultater.bridge.dk';
  } catch {
    return false;
  }
}

const fejl = (tekst: string): Resultat => ({ type: 'fejl', tekst });

// Fremdriften (SPEC-postmortem-4-fremdrift.md): mens analysen kører, spørges funktionen hvert sekund.
const FREMDRIFT_ADRESSE = ADRESSE.replace(/\/analyse$/, '/fremdrift');
const FREMDRIFT_MÅL = import.meta.env.DEV ? '/api/fremdrift' : FREMDRIFT_ADRESSE;

export interface Fremdrift {
  trin: 'hent' | 'dd' | 'spil';
  spil: number | null;
  af: number | null;
}

const nytJob = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

/** Spørger, til `stop()` kaldes. En funktion uden fremdrift (404) eller tre fejl i træk stopper spørgsmålene. */
function følg(job: string, på: (f: Fremdrift) => void): () => void {
  let stoppet = false;
  let fejlIgen = 0;
  let ur: ReturnType<typeof setTimeout>;
  const spørg = async () => {
    try {
      const r = await fetch(FREMDRIFT_MÅL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ job }) });
      if (r.status === 404) return;
      if (!r.ok) throw new Error(String(r.status));
      const f = (await r.json()) as Partial<Fremdrift>;
      fejlIgen = 0;
      if (!stoppet && (f.trin === 'hent' || f.trin === 'dd' || f.trin === 'spil')) på(f as Fremdrift);
    } catch {
      fejlIgen += 1;
    }
    if (!stoppet && fejlIgen < 3) ur = setTimeout(spørg, 1000);
  };
  ur = setTimeout(spørg, 1000);
  return () => {
    stoppet = true;
    clearTimeout(ur);
  };
}

export async function analysér(url: string, hold?: string, påFremdrift?: (f: Fremdrift) => void): Promise<Resultat> {
  if (!url.trim()) return fejl(T.fejl.tomt);
  if (!erBridgeDk(url)) return fejl(T.fejl.ikkeBridgeDk);
  let svar: Response;
  const job = påFremdrift ? nytJob() : undefined;
  const stop = job ? følg(job, påFremdrift!) : undefined;
  try {
    svar = await fetch(MÅL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url.trim(), hold, job }),
    });
  } catch {
    return fejl(T.fejl.net);
  } finally {
    stop?.();
  }
  if (svar.status === 429) return fejl(T.fejl.forMange);
  let krop: { fejl?: unknown; vaelg?: unknown; spil?: unknown } | null = null;
  try {
    krop = await svar.json();
  } catch {
    krop = null;
  }
  // Funktionens fejltekster vises, som de er (api/SVAR.md).
  if (!svar.ok) return fejl(typeof krop?.fejl === 'string' ? krop.fejl : T.fejl.net);
  if (krop?.vaelg) return { type: 'vaelg', svar: krop as unknown as VaelgSvar };
  if (Array.isArray(krop?.spil)) return { type: 'analyse', svar: krop as unknown as Analyse };
  return fejl(T.fejl.net);
}

// Kort for kort (SPEC-postmortem-2c-kort-for-kort.md): hele det tastede forløb i ét kald til den anden funktion.
const KORT_ADRESSE = ADRESSE.replace(/\/analyse$/, '/kortforloeb');
const KORT_MÅL = import.meta.env.DEV ? '/api/kortforloeb' : KORT_ADRESSE;

export type KortResultat = { type: 'svar'; svar: KortSvar } | { type: 'fejl'; tekst: string };

export interface KortForespoergsel {
  haender: Record<string, string>;
  trumf: string;
  spilfoerer: string;
  forloeb: string[];
  stik: number;
}

export async function kortForKort(krop: KortForespoergsel): Promise<KortResultat> {
  let svar: Response;
  try {
    svar = await fetch(KORT_MÅL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(krop) });
  } catch {
    return { type: 'fejl', tekst: T.kort.fejl.net };
  }
  if (svar.status === 429) return { type: 'fejl', tekst: T.fejl.forMange };
  // Funktionen er ikke udrullet, eller adressen findes ikke: en venlig tekst, og forløbet bevares i appen.
  if (svar.status === 404) return { type: 'fejl', tekst: T.kort.fejl.ikkeKlar };
  if (svar.status === 503) return { type: 'fejl', tekst: T.kort.fejl.tid };
  let ud: (Partial<KortSvar> & { fejl?: unknown }) | null = null;
  try {
    ud = await svar.json();
  } catch {
    ud = null;
  }
  if (!svar.ok) return { type: 'fejl', tekst: typeof ud?.fejl === 'string' ? ud.fejl : T.kort.fejl.net };
  if (!ud || !Array.isArray(ud.dd) || !Array.isArray(ud.kort)) return { type: 'fejl', tekst: T.kort.fejl.net };
  return { type: 'svar', svar: ud as KortSvar };
}

// DBf-opslaget (SPEC-dbf-opslag.md): nummeret sendes i kroppen (ikke i adressen) til funktionen, som henter spillersiden.
const DBF_ADRESSE = ADRESSE.replace(/\/analyse$/, '/dbfliste');
const DBF_MÅL = import.meta.env.DEV ? '/api/dbfliste' : DBF_ADRESSE;

export type DbfResultat = { type: 'liste'; liste: DbfListe } | { type: 'fejl'; tekst: string };

export const erDbfNummer = (s: string) => /^[0-9]{1,7}$/.test(s.trim());

/** Periodevalget vises først, når /api/dbfliste med `fra` og `til` er udrullet (SPEC-dbf-opslag.md). */
export const DBF_PERIODE_KLAR = true;

export async function dbfListe(nummer: string, periode?: Periode): Promise<DbfResultat> {
  if (!erDbfNummer(nummer)) return { type: 'fejl', tekst: T.dbf.fejl.ugyldigt };
  let svar: Response;
  try {
    svar = await fetch(DBF_MÅL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dbfnr: nummer.trim(), ...periode }) });
  } catch {
    return { type: 'fejl', tekst: T.dbf.fejl.net };
  }
  if (svar.status === 429) return { type: 'fejl', tekst: T.dbf.fejl.forMange };
  let krop: (Partial<DbfListe> & { fejl?: unknown }) | null = null;
  try {
    krop = await svar.json();
  } catch {
    krop = null;
  }
  // Funktionens egne fejltekster vises; et svar uden dem (fx 404 fra en funktion, der ikke er udrullet endnu) er "ikke klar".
  if (!svar.ok) {
    if (typeof krop?.fejl === 'string') return { type: 'fejl', tekst: krop.fejl };
    return { type: 'fejl', tekst: svar.status === 404 ? T.dbf.fejl.ikkeKlar : T.dbf.fejl.net };
  }
  if (!krop || typeof krop.handicap !== 'string' || !Array.isArray(krop.turneringer)) return { type: 'fejl', tekst: T.dbf.fejl.net };
  // En funktion uden periodevalg svarer med de seneste ti; de må ikke vises som perioden.
  if (periode && !krop.periode) return { type: 'fejl', tekst: T.dbf.fejl.periodeIkkeKlar };
  return { type: 'liste', liste: krop as DbfListe };
}

// DBf-opslaget, trin 2: fra en række på listen til linket til Personligt regnskab (postmortem/dbfregnskab.py).
const REG_ADRESSE = ADRESSE.replace(/\/analyse$/, '/dbfregnskab');
const REG_MÅL = import.meta.env.DEV ? '/api/dbfregnskab' : REG_ADRESSE;

/** Knappen Analysér på listen vises først, når funktionen /api/dbfregnskab er udrullet (SPEC-dbf-opslag.md). */
export const DBF_ANALYSE_KLAR = true;

export interface Underklub {
  clubno: string;
  navn: string;
}

/** En holdturnering kan have flere rækker (A-rækken, B-rækken); hver har sin side hos bridge.dk. */
export interface Raekke {
  navn: string;
  url: string;
}

export type RegnskabResultat =
  | { type: 'url'; url: string }
  | { type: 'vaelg'; hovedklub: string; underklubber: Underklub[] }
  | { type: 'raekker'; raekker: Raekke[] }
  | { type: 'fejl'; tekst: string };

export async function dbfRegnskab(dbfnr: string, turnid: string, clubno?: string): Promise<RegnskabResultat> {
  let svar: Response;
  try {
    svar = await fetch(REG_MÅL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(clubno ? { dbfnr, turnid, clubno } : { dbfnr, turnid }),
    });
  } catch {
    return { type: 'fejl', tekst: T.dbf.fejl.net };
  }
  if (svar.status === 429) return { type: 'fejl', tekst: T.dbf.fejl.forMange };
  let krop: { url?: unknown; hovedklub?: unknown; underklubber?: unknown; raekker?: unknown; fejl?: unknown } | null = null;
  try {
    krop = await svar.json();
  } catch {
    krop = null;
  }
  if (!svar.ok) {
    if (typeof krop?.fejl === 'string') return { type: 'fejl', tekst: krop.fejl };
    return { type: 'fejl', tekst: svar.status === 404 ? T.dbf.fejl.ikkeKlar : T.dbf.fejl.net };
  }
  if (typeof krop?.url === 'string' && erBridgeDk(krop.url)) return { type: 'url', url: krop.url };
  if (Array.isArray(krop?.raekker)) {
    const raekker = (krop.raekker as Raekke[]).filter((r) => r && typeof r.navn === 'string' && typeof r.url === 'string' && erBridgeDk(r.url));
    if (raekker.length > 0) return { type: 'raekker', raekker };
  }
  if (typeof krop?.hovedklub === 'string' && Array.isArray(krop.underklubber)) {
    return { type: 'vaelg', hovedklub: krop.hovedklub, underklubber: krop.underklubber as Underklub[] };
  }
  return { type: 'fejl', tekst: T.dbf.fejl.net };
}

// Udspilsanalysen (SPEC-postmortem-5-udspilsanalyse.md): en pakke giv pr. kald. Kun egen hånd, plads, trumf og krav sendes.
const UDSPIL_ADRESSE = ADRESSE.replace(/\/analyse$/, '/udspil');
const UDSPIL_MÅL = import.meta.env.DEV ? '/api/udspil' : UDSPIL_ADRESSE;

export type UdspilResultat = { type: 'pakke'; pakke: Pakke } | { type: 'fejl'; tekst: string };

export async function udspilPakke(krop: Forespoergsel, signal?: AbortSignal): Promise<UdspilResultat> {
  let svar: Response;
  try {
    svar = await fetch(UDSPIL_MÅL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(krop), signal });
  } catch {
    return { type: 'fejl', tekst: T.udspil.fejl.net };
  }
  if (svar.status === 429) return { type: 'fejl', tekst: T.fejl.forMange };
  let ud: (Partial<Pakke> & { fejl?: unknown }) | null = null;
  try {
    ud = await svar.json();
  } catch {
    ud = null;
  }
  if (!svar.ok) {
    if (typeof ud?.fejl === 'string') return { type: 'fejl', tekst: ud.fejl };
    return { type: 'fejl', tekst: svar.status === 404 ? T.udspil.fejl.ikkeKlar : T.udspil.fejl.net };
  }
  if (!ud || typeof ud.giv !== 'number' || !Array.isArray(ud.kort) || !Array.isArray(ud.stik)) return { type: 'fejl', tekst: T.udspil.fejl.net };
  return { type: 'pakke', pakke: ud as Pakke };
}

// Dom på hvert kort (SPEC-postmortem-6-kortdom.md): ét kald pr. spil med hænder, kontrakt, forløb, parrets side og krav.
const DOM_ADRESSE = ADRESSE.replace(/\/analyse$/, '/kortdom');
const DOM_MÅL = import.meta.env.DEV ? '/api/kortdom' : DOM_ADRESSE;

export type KortDomResultat = { type: 'dom'; svar: KortDomSvar } | { type: 'fejl'; tekst: string };

export async function kortDom(
  krop: { haender: Record<string, string>; trumf: string; spilfoerer: string; forloeb: string[]; side: 'NS' | 'EW'; krav: Krav },
  signal?: AbortSignal,
): Promise<KortDomResultat> {
  let svar: Response;
  try {
    svar = await fetch(DOM_MÅL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(krop), signal });
  } catch {
    return { type: 'fejl', tekst: T.kortdom.fejl.net };
  }
  if (svar.status === 429) return { type: 'fejl', tekst: T.fejl.forMange };
  let ud: (Partial<KortDomSvar> & { fejl?: unknown }) | null = null;
  try {
    ud = await svar.json();
  } catch {
    ud = null;
  }
  if (!svar.ok) {
    if (typeof ud?.fejl === 'string') return { type: 'fejl', tekst: ud.fejl };
    return { type: 'fejl', tekst: svar.status === 404 ? T.kortdom.fejl.ikkeKlar : T.kortdom.fejl.net };
  }
  if (!ud || !Array.isArray(ud.kort)) return { type: 'fejl', tekst: T.kortdom.fejl.net };
  return { type: 'dom', svar: ud as KortDomSvar };
}
