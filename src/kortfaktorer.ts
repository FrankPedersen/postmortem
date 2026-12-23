/**
 * Faktorerne "kort for kort" (SPEC-postmortem-2c-kort-for-kort.md, Franks svar 2): for et spil med tastet forløb erstatter
 * de nye tal v1's Spilføring og Modspil, mens Meldinger og summen af de tre andre er uændrede. Ændringen i stik efter hvert
 * kort regnes om til point med samme skala som funktionen (`point.ts`): jeres kort giver Spilføring (eller Modspil), modpartens
 * kort og et claim (differensen) giver Held og uheld, udspillet er som i v1 Held og uheld for spilfører og Modspil for modspil.
 */
import type { KortSvar } from './kort';
import type { Domme } from './kortdom';
import { spilfoerersSide } from './kort';
import { laesKontrakt, punkter } from './point';
import type { Analyse, Faktorer, Plads, Spil } from './typer';

export interface KortGemt {
  /** Kortene fra udspillet og frem, som tastet. */
  forloeb: string[];
  svar: KortSvar;
  /** Dom på hvert kort (SPEC-postmortem-6-kortdom.md), når brugeren har bedt om den. */
  domme?: Domme;
}

/** Spillets nye faktorer og v1's, eller null, når spillet ikke kan regnes om. */
export function kortFaktorer(a: Analyse, s: Spil, g: KortGemt): { ny: Faktorer; v1: Faktorer } | null {
  const P = punkter(a, s);
  const k = laesKontrakt(s.kontrakt, s.spilfoerer);
  if (!P || !k || !s.faktorer || s.stik !== g.svar.slut) return null;
  const vores: Plads[] = s.retning === 'NS' ? ['N', 'S'] : ['E', 'W'];
  const parretSpilfoerer = spilfoerersSide(k.spilfoerer).some((p) => vores.includes(p));
  const { dd, kort } = g.svar;
  const udspil = P(g.svar.v0) - P(g.svar.ddFoer);
  // Jeres kort efter udspillet: ændringen i point, når kortet blev spillet (højst 0). Modpartens kort og claim-differensen
  // lander i Held og uheld sammen med resten (se nedenfor).
  let vore = 0;
  for (let i = 1; i < kort.length; i++) if (vores.includes(kort[i].plads)) vore += P(dd[i + 1]) - P(dd[i]);
  const v1 = s.faktorer;
  const ny: Faktorer = { ...v1 };
  if (parretSpilfoerer) {
    ny.spilfoering = vore;
    ny.modspil = 0;
  } else {
    ny.modspil = vore + udspil;
    ny.spilfoering = 0;
  }
  // Held og uheld tager resten, så de fire faktorer lægger op til det samme som før.
  const iAlt = v1.meldinger + v1.spilfoering + v1.modspil + v1.held;
  ny.held = iAlt - ny.meldinger - ny.spilfoering - ny.modspil;
  return { ny, v1 };
}

/** Svaret med de nye faktorer for spillene med tastet forløb; spillene får `kortForKort` med v1's tal. */
export function medKortForKort(a: Analyse, kort: Record<number, KortGemt> | undefined): Analyse {
  if (!kort) return a;
  let aendret = false;
  const faktorer: Faktorer = { ...a.faktorer };
  const spil = a.spil.map((s) => {
    const g = kort[s.nummer];
    const r = g && kortFaktorer(a, s, g);
    if (!g || !r) return s;
    aendret = true;
    for (const f of Object.keys(faktorer) as (keyof Faktorer)[]) faktorer[f] += r.ny[f] - r.v1[f];
    return { ...s, faktorer: r.ny, kortForKort: { ...g, v1: r.v1 } };
  });
  if (!aendret) return a;
  const kandidater = (['meldinger', 'spilfoering', 'modspil'] as const).filter((f) => faktorer[f] < 0);
  const stoerste = kandidater.length ? kandidater.reduce((m, f) => (faktorer[f] < faktorer[m] ? f : m)) : null;
  return { ...a, faktorer, stoersteForbedring: stoerste, spil };
}
