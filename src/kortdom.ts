/**
 * Dom på hvert kort (SPEC-postmortem-6-kortdom.md): funktionen giver for hvert af parrets kort med et valg spilførersidens
 * stik i mange mulige fordelinger for hvert muligt kort; her afgøres dommen (Godt, Uheld, Held, Fejl), og hvad kortet
 * kostede i point. Ren regning uden DOM.
 */
import type { KortGemt } from './kortfaktorer';
import { opsaetning, spilfoerersSide } from './kort';
import { laesKontrakt, punkter } from './point';
import type { Analyse, Plads, Spil } from './typer';
import { GRAENSE, type Dom, type Krav } from './udspil';

export interface KortDomSvar {
  kort: { nr: number; plads: Plads; kort: string; giv: number; valg: { kort: string[]; stik: string }[] }[];
}

export interface Valg {
  /** Lige gode kort i samme farve. */
  kort: string[];
  /** Sidens snit af stik og andelen af fordelinger, hvor siden vinder (spilfører) eller beder (modspil) kontrakten. */
  stik: number;
  andel: number;
  spillet: boolean;
}

export interface KortDomLinje {
  nr: number;
  plads: Plads;
  kort: string;
  dom: Dom;
  /** Stik, kortet kostede med åbne kort, og de point, det kostede parret (0 eller mere). */
  kostede: number;
  point: number;
  /** Bedst først. */
  valg: Valg[];
  forskel: number;
  /** Falsk, når forskellen ligger så tæt på grænsen, at dommen er usikker. */
  klar: boolean;
  giv: number;
}

export interface Domme {
  krav: Krav;
  linjer: KortDomLinje[];
}

const snit = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;

/** Dommene for spillet, eller null, når spillet ikke kan regnes. */
export function regnDomme(a: Analyse, s: Spil, g: KortGemt, svar: KortDomSvar): KortDomLinje[] | null {
  const k = laesKontrakt(s.kontrakt, s.spilfoerer);
  const P = punkter(a, s);
  const o = opsaetning(s);
  if (!k || !P || !o) return null;
  const side = spilfoerersSide(o.spilfoerer);
  const form = a.turnering.form;
  return svar.kort.flatMap((d) => {
    const kf = g.svar.kort[d.nr - 1];
    if (!kf || kf.kort !== d.kort) return [];
    const spilf = side.includes(d.plads);
    const vinder = (t: number) => (spilf ? t >= k.niveau + 6 : t < k.niveau + 6);
    const alle = d.valg.map((v) => {
      const raa = Array.from(v.stik, (c) => parseInt(c, 16));
      const egne = raa.map((t) => (spilf ? t : 13 - t));
      const med = raa.map((t) => (vinder(t) ? 1 : 0) as number);
      return { kort: v.kort, stik: snit(egne), andel: snit(med), maal: form === 'par' ? egne : med, spillet: v.kort.includes(d.kort) };
    });
    const mit = alle.find((v) => v.spillet);
    if (!mit) return [];
    const maal = (v: (typeof alle)[number]) => (form === 'par' ? v.stik : v.andel);
    const andet = (v: (typeof alle)[number]) => (form === 'par' ? v.andel : v.stik);
    const sorteret = [...alle].sort((x, y) => maal(y) - maal(x) || andet(y) - andet(x));
    const forskelle = sorteret[0].maal.map((v, i) => v - mit.maal[i]);
    const forskel = snit(forskelle);
    const fejlmargin = 2 * Math.sqrt(snit(forskelle.map((x) => (x - forskel) ** 2)) / forskelle.length);
    const graense = GRAENSE[form];
    const daarligere = forskel >= graense && forskel > fejlmargin;
    const dom: Dom = daarligere ? (kf.kostede ? 'fejl' : 'held') : kf.kostede ? 'uheld' : 'godt';
    // Point parret tabte: værdien før kortet minus værdien efter (dd[nr-1] og dd[nr]).
    const point = kf.kostede ? Math.max(0, P(g.svar.dd[d.nr - 1]) - P(g.svar.dd[d.nr])) : 0;
    return [{
      nr: d.nr,
      plads: d.plads,
      kort: d.kort,
      dom,
      kostede: kf.kostede,
      point,
      valg: sorteret.map(({ kort, stik, andel, spillet }) => ({ kort, stik, andel, spillet })),
      forskel,
      klar: daarligere || forskel + fejlmargin < graense,
      giv: d.giv,
    }];
  });
}

export const DOMME: readonly Dom[] = ['fejl', 'uheld', 'held', 'godt'];

export function domTal(linjer: { dom: Dom; point: number }[]): Record<Dom, { antal: number; point: number }> {
  const ud = { fejl: { antal: 0, point: 0 }, uheld: { antal: 0, point: 0 }, held: { antal: 0, point: 0 }, godt: { antal: 0, point: 0 } };
  for (const l of linjer) {
    const x = ud[l.dom];
    if (!x) continue;
    x.antal++;
    x.point += l.point;
  }
  return ud;
}
