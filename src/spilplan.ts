/**
 * "Sådan spilles den" og "Sådan forsvares den" (SPEC-postmortem-7-overskuelighed.md): den bedste linje med åbne kort
 * (`linje` i api/SVAR.md) skrevet som få linjer med et teknikmærke og et stikregnskab. Hvert stik klassificeres for den
 * side, der læser. Dyk, hold-up, skvis, indspil og eliminering kommer kun fra funktionens mærker, som DDS har bevist;
 * krydstrumfning og de øvrige mønstre fra vindue 8, 9 og 10 kommer
 * også fra funktionen, men læses af linjen uden bevis.
 * Her regnes ingen dobbeltdummy.
 */
import { kort, kortGruppe, opremsning, SYMBOL } from './format';
import { T } from './tekster';
import type { Kuloer, LinjeStik, Plads, Spil } from './typer';
import { erDyk, erModspilsMoenster, erMoenster, PLADSER, stillingFoer, teknikMaerker, viSpillede } from './udledt';

export type PlanTag = keyof typeof T.plan.tag;
export interface PlanLinje {
  tag: PlanTag;
  /** Det første stik, linjen handler om; linjerne står i den rækkefølge. */
  stik: number;
  tekst: string;
}
export interface Plan {
  modspil: boolean;
  /** Stik til spilførersiden på linjen. */
  stik: number;
  linjer: PlanLinje[];
  /** "3 trumfstik + 1 trumfning + 3 hjerter + 2 klør = 9 stik. Kontrakten går 1 ned." */
  regnskab: string;
  /** Hvad udspillet kostede, eller null. */
  udspil: string | null;
}

const RANG = '23456789TJQKA';
const rang = (k: string) => RANG.indexOf(k[1]);
const FARVER: Kuloer[] = ['S', 'H', 'D', 'C'];
const makker = (p: Plads): Plads => PLADSER[(PLADSER.indexOf(p) + 2) % 4];
/** Flest linjer i kortet. */
export const FLEST_LINJER = 6;
/** Er der flere, udgår de mindst lærerige i denne rækkefølge. */
const VIGER: PlanTag[] = ['sikre', 'udspil', 'skift', 'fortsaet', 'kortvalg', 'afkast', 'toppe', 'etablering'];

/** Hvordan et stik blev vundet. `god` er et kort, der blev højt uden at siden selv spillede farven god. */
type Vej = 'trumfning' | 'knibning' | 'toppe' | 'laengde' | 'etablering' | 'trumfetGod' | 'god' | 'sikre' | 'billigt';

interface Stik {
  nr: number;
  x: LinjeStik;
  farve: Kuloer;
  /** Hænderne, før stikket spilles. */
  foer: Record<Plads, string>;
  vinderkort: string;
  /** Vundet og spillet ud af den side, der læser. */
  vundet: boolean;
  egetUdspil: boolean;
  vej: Vej | null;
}

/** Kortene på en hånd (PBN) i en farve, højeste først. */
const iFarve = (haand: string, f: string) => [...haand.split('.')[FARVER.indexOf(f as Kuloer)]].map((r) => f + r);
const kortFra = (x: LinjeStik, p: Plads) => x.kort[(PLADSER.indexOf(p) - PLADSER.indexOf(x.udspiller) + 4) % 4];
/** Modsidens kort i farven, der er højere end kortet. */
const hoejere = (foer: Record<Plads, string>, mod: readonly Plads[], k: string) =>
  mod.flatMap((p) => iFarve(foer[p], k[0])).filter((m) => rang(m) > rang(k));
const naeste = (p: Plads): Plads => PLADSER[(PLADSER.indexOf(p) + 1) % 4];

/** Honnørerne hos modstanderen lige efter udspilleren, som vinderkortet slap forbi; tom, når det ikke er en knibning. */
function knebne(x: LinjeStik, foer: Record<Plads, string>, vinderkort: string): string[] {
  const f = x.kort[0][0];
  const over = (p: Plads) => iFarve(foer[p], f).filter((k) => rang(k) > rang(vinderkort));
  const foran = over(naeste(x.udspiller)).filter((k) => rang(k) >= RANG.indexOf('J'));
  if (vinderkort[0] !== f || !foran.length || over(makker(naeste(x.udspiller))).length) return [];
  if (x.vinder === makker(x.udspiller)) return foran;
  // Udspillet løb: makker skal have et kort, der kunne tage stikket, hvis modstanderen havde lagt på.
  const top = Math.max(...foran.map(rang));
  return x.vinder === x.udspiller && iFarve(foer[makker(x.udspiller)], f).some((k) => rang(k) > top) ? foran : [];
}

/** Linjens stik, som siden `vores` ser dem. */
function laesLinje(s: Spil, vores: readonly Plads[]): Stik[] {
  const mod = PLADSER.filter((p) => !vores.includes(p));
  const alle: Stik[] = [];
  for (const [i, x] of s.linje!.entries()) {
    const foer = stillingFoer(s, i + 1);
    const farve = x.kort[0][0] as Kuloer;
    const vinderkort = kortFra(x, x.vinder);
    const vundet = vores.includes(x.vinder);
    const egetUdspil = vores.includes(x.udspiller);
    let vej: Vej | null = null;
    if (vundet) {
      const fraStart = hoejere(s.haender, mod, vinderkort);
      // Stikkene i farven, hvor et af modpartens højere kort gik ud.
      const ud = alle.filter((t) => t.farve === vinderkort[0] && t.x.kort.some((k) => fraStart.includes(k)));
      if (vinderkort[0] !== farve) vej = 'trumfning';
      else if (egetUdspil && knebne(x, foer, vinderkort).length) vej = 'knibning';
      else if (hoejere(foer, mod, vinderkort).length) vej = 'billigt';
      else if (!fraStart.length) vej = 'sikre';
      else if (ud.some((t) => t.egetUdspil && fraStart.includes(t.vinderkort))) vej = 'etablering';
      else if (ud.some((t) => t.egetUdspil && t.vej === 'trumfning')) vej = 'trumfetGod';
      else if (ud.some((t) => t.egetUdspil && t.vundet)) {
        const faldne = ud.filter((t) => t.vundet).flatMap((t) => t.x.kort).filter((k) => fraStart.includes(k));
        vej = faldne.some((k) => rang(k) >= RANG.indexOf('J')) ? 'toppe' : 'laengde';
      } else vej = 'god';
    }
    alle.push({ nr: i + 1, x, farve, foer, vinderkort, vundet, egetUdspil, vej });
  }
  return alle;
}

const unikke = <X,>(l: X[]) => [...new Set(l)];
const faldende = (l: string[]) => unikke(l).sort((a, b) => rang(b) - rang(a));
/** Kort i flere farver, én gruppe pr. farve: "♠EK, ♦E og ♣D". */
const kortliste = (l: string[]) =>
  opremsning(FARVER.map((f) => l.filter((k) => k[0] === f)).filter((g) => g.length).map((g) => kortGruppe(faldende(g).reverse())));
const hver = (l: string[]) => opremsning(faldende(l).map(kort));
const numre = (l: number[]) => opremsning(unikke(l).map(String));

/** Sætningerne om hvert kort på linjen (se reglerne i specen). */
function linjerne(s: Spil, stik: Stik[], vores: readonly Plads[], vi: boolean, trumf: string): PlanLinje[] {
  const P = T.plan;
  const ud: PlanLinje[] = [];
  const tilfoej = (tag: PlanTag, nr: number, tekst: string) => ud.push({ tag, stik: nr, tekst });
  const mod = PLADSER.filter((p) => !vores.includes(p));
  // Spilførersiden hedder hånden og bordet; modspillerne hedder deres verdenshjørne.
  const paa = (p: Plads) => (!vi ? P.hos(T.plads[p]) : p === s.spilfoerer ? P.haanden : P.bordet);
  const fra = (p: Plads) => (!vi ? P.fraPlads(T.plads[p]) : p === s.spilfoerer ? P.fraHaanden : P.fraBordet);
  const af = (p: Plads) => (vi ? paa(p) : P.af(T.plads[p]));
  const ejer = vi ? P.modpartens : P.spilfoerers;
  const vej = (...v: Vej[]) => stik.filter((t) => t.vej && v.includes(t.vej));
  const farverI = (l: Stik[]) => unikke(l.map((t) => t.vinderkort[0] as Kuloer));
  const runde = (t: Stik) => stik.filter((y) => y.farve === t.farve && y.nr <= t.nr).length;

  // Udspillet, og et kort, som udspillet selv gjorde højt.
  const f = stik[0];
  const u = kort(f.x.kort[0]);
  if (vi) {
    const gavs = stik.slice(1).filter((t) => t.vundet && t.vinderkort[0] === f.farve && hoejere(s.haender, mod, t.vinderkort).length > 0
      && hoejere(stik[1].foer, mod, t.vinderkort).length === 0).map((t) => t.vinderkort);
    const tekst = !f.vundet ? P.udspilTabt(u, kort(f.vinderkort)) : f.vej === 'trumfning' ? P.udspilTrumfet(u, paa(f.x.vinder)) : P.udspilVundet(u, kort(f.vinderkort), paa(f.x.vinder));
    tilfoej('udspil', 1, tekst + (gavs.length ? P.udspilGav(hver(gavs), unikke(gavs).length) : ''));
  } else {
    tilfoej('udspil', 1, f.vundet ? P.modUdspilVundet(u, T.plads[f.x.udspiller], kort(f.vinderkort), f.x.vinder === f.x.udspiller) : P.modUdspil(u, T.plads[f.x.udspiller], kort(f.vinderkort)));
  }

  // Trumftræk: mindst to runder fra spilførersiden, eller én, der tager de sidste.
  // En honnør, der falder i trumf, står her og ikke som Toppe.
  const runder = vi && trumf !== 'NT' ? stik.filter((t) => t.egetUdspil && t.farve === trumf) : [];
  let trumftraek = false;
  if (runder.length) {
    const efter = stik[runder.at(-1)!.nr];
    const rest = efter ? mod.flatMap((p) => iFarve(efter.foer[p], trumf)) : [];
    if (runder.length > 1 || !rest.length) {
      trumftraek = true;
      const faldt = unikke(vej('toppe').filter((t) => t.farve === trumf).flatMap((t) => hoejere(s.haender, mod, t.vinderkort))).filter((k) => rang(k) >= RANG.indexOf('J'))
        .flatMap((k) => stik.filter((t) => t.vundet && t.farve === trumf && t.x.kort.includes(k)).map((t) => ({ k, r: runde(t) })))
        .sort((x, y) => x.r - y.r).map((z) => P.falder(kort(z.k), z.r));
      const deres = unikke(stik.filter((t) => t.egetUdspil && !t.vundet && t.farve === trumf && t.vinderkort[0] === trumf).map((t) => t.vinderkort));
      tilfoej('trumftraek', runder[0].nr, P.trumftraek(runder.length) + (rest.length ? P.trumfTilbage(kortliste(rest)) : P.trumfVaek) + faldt.join('') + (deres.length ? P.trumfAfgivet(hver(deres)) : ''));
    }
  }

  // Trumfninger (udspillet står i sin egen linje).
  const ruf = vej('trumfning').filter((t) => t.nr > 1);
  if (ruf.length) {
    const dele = unikke(ruf.map((t) => t.x.vinder)).map((p) => {
      const l = ruf.filter((t) => t.x.vinder === p);
      return P.trumfes(opremsning(FARVER.filter((y) => l.some((t) => t.farve === y)).map((y) => SYMBOL[y])), af(p), numre(l.map((t) => t.nr)));
    });
    tilfoej('trumfning', ruf[0].nr, `${dele.join('; ')}.`);
  }

  // Knibninger; modspillernes hedder gennemspil.
  const knib = vej('knibning');
  for (const y of farverI(knib)) {
    const l = knib.filter((t) => t.farve === y);
    const [t] = l;
    const har = kortliste(knebne(t.x, t.foer, t.vinderkort));
    const modstander = T.plads[naeste(t.x.udspiller)];
    const loeb = t.x.vinder === t.x.udspiller;
    const tekst = vi
      ? (loeb ? P.knibLoeb : P.knib)(kort(t.vinderkort), t.x.vinder === s.spilfoerer, SYMBOL[y], modstander, har)
      : P.gennemspil(kort(t.x.kort[0]), T.plads[t.x.udspiller], modstander, har, kort(t.vinderkort), loeb);
    tilfoej(vi ? 'knibning' : 'gennemspil', t.nr, tekst + (l.length > 1 ? P.gentages(numre(l.slice(1).map((z) => z.nr))) : ''));
  }

  // Farver, der spilles gode.
  const etab = vej('etablering');
  for (const y of farverI(etab)) {
    if (trumftraek && y === trumf) continue;
    const l = etab.filter((t) => t.farve === y);
    const tabt = stik.filter((t) => t.egetUdspil && !t.vundet && t.farve === y && t.vinderkort[0] === y && t.nr < l.at(-1)!.nr);
    const deres = tabt.map((t) => t.vinderkort);
    const gode = l.map((t) => t.vinderkort);
    const honnoer = deres.some((k) => rang(k) >= RANG.indexOf('J'));
    tilfoej('etablering', tabt[0].nr, honnoer ? P.etablering(SYMBOL[y], ejer, hver(deres), hver(gode)) : P.etableringLav(SYMBOL[y], tabt.length, hver(gode)));
  }
  const trumfet = vej('trumfetGod');
  for (const y of farverI(trumfet)) {
    const l = trumfet.filter((t) => t.farve === y);
    const f1 = stik.find((t) => t.farve === y && t.vej === 'trumfning' && t.egetUdspil)!;
    tilfoej('etablering', f1.nr, P.trumfetGod(SYMBOL[y], hver(l.map((t) => t.vinderkort)), l.length));
  }
  for (const v of ['toppe', 'laengde'] as const) {
    for (const y of farverI(vej(v))) {
      if (trumftraek && y === trumf) continue;
      const l = vej(v).filter((t) => t.farve === y);
      const gode = l.map((t) => t.vinderkort);
      const over = l.flatMap((t) => hoejere(s.haender, mod, t.vinderkort));
      const ned = stik.filter((t) => t.farve === y && t.vundet && t.nr < l.at(-1)!.nr);
      if (v === 'laengde') {
        tilfoej('toppe', ned[0].nr, P.laengde(SYMBOL[y], runde(l[0]) - 1, ejer, hver(gode)));
        continue;
      }
      const falder = ned.map((t) => ({ t, k: t.x.kort.filter((k) => over.includes(k) && rang(k) >= RANG.indexOf('J')) })).filter((z) => z.k.length);
      tilfoej('toppe', falder[0].t.nr, P.toppe(falder.map((z) => [hver(z.k), runde(z.t)] as const), hver(gode)));
    }
  }

  // Funktionens mærker.
  const M = teknikMaerker(s);
  // Stikkene, der allerede er forklaret; et valg i samme stik nævnes ikke igen.
  const daekket = new Set<string>(knib.map((t) => `${t.nr}`));
  for (const z of M) {
    if (erDyk(z)) {
      if ((z.m.side === 'spilfoering') !== vi) continue;
      const { m } = z;
      daekket.add(`${m.stik}${m.haand}`);
      let tekst = P.dyk(kort(m.kort), paa(m.haand), m.stik) + (vi ? P.dykPris : P.dykPrisMod)(m.udenTeknik, m.medTeknik);
      const tages = stik.find((t) => t.nr > m.stik && t.farve === m.farve && t.x.vinder === m.haand && t.vinderkort[0] === m.farve);
      if (tages) {
        const efter = stik[tages.nr]?.foer;
        const tomme = efter ? mod.filter((p) => !iFarve(efter[p], m.farve).length) : [];
        tekst += P.tagesFoerst(kort(tages.vinderkort), tages.nr);
        if (tomme.length === 1 && iFarve(efter![makker(tomme[0])], m.farve).length) {
          const lang = makker(tomme[0]);
          // Uden et højt kort (eller en trumf) i de andre farver er den lange farve afskåret.
          const afskaaret = FARVER.every((y) => y === m.farve || !(iFarve(efter![lang], y).length && (y === trumf || iFarve(efter![lang], y).some((k) => !hoejere(efter!, vores, k).length))));
          tekst += P.ikkeFlere(T.plads[tomme[0]], SYMBOL[m.farve]) + (afskaaret ? P.afskaaret(T.plads[lang]) : '');
        }
        else tekst += '.';
      }
      tilfoej(z.navn, m.stik, tekst);
      continue;
    }
    if (erMoenster(z)) {
      // Spilførersidens mønstre står i "Sådan spilles den" og modspillets i "Sådan forsvares den".
      if (vi !== erModspilsMoenster(z)) tilfoej(z.navn, z.m.stik, z.navn === 'krydstrumfning' ? P.krydstrumfning(z.m.antal) : P.moenster[z.navn](z.m.stik));
      continue;
    }
    const { m } = z;
    const hvem = m.mod === 'begge' ? P.begge : m.mod === 'en af dem' ? P.enAfDem : T.plads[m.mod];
    const farver = opremsning((m.farver ?? []).map((y) => SYMBOL[y]));
    const nr = m.stik ?? 13;
    if (z.navn === 'skvis' && m.kort && farver) {
      daekket.add(`${nr}skvis`);
      tilfoej('skvis', nr, (hvem === P.begge || hvem === P.enAfDem ? P.skvisFlere : P.skvis)(kort(m.kort), nr, hvem, farver));
    } else if (z.navn === 'indspil' && m.kort) {
      daekket.add(`${nr}indspil`);
      tilfoej('indspil', nr, P.indspil(kort(m.kort), nr, T.plads[stik[nr - 1].x.vinder]));
    } else if (z.navn === 'eliminering' && farver) tilfoej('eliminering', nr - 0.5, P.eliminering(farver, hvem));
  }

  // De dyreste valg fra rådene (ét for spilfører, to for modspillerne), når de ikke allerede står i en linje. Et højt kort
  // frem for et lavt i samme farve er intet valg, og det samme valg to stik i træk nævnes én gang.
  const raad = (vi ? s.raad?.spilfoering : s.raad?.modspil) ?? [];
  const pris = (n: (typeof raad)[number]) => Math.max(0, ...n.alternativer.map((a) => Math.abs(a.dd - n.dd)));
  const sammeFarve = (n: (typeof raad)[number]) => n.alternativer.every((a) => a.kort[0][0] === n.kort[0]);
  const valg = raad
    .filter((n) => {
      const t = stik[n.stik - 1];
      if (!n.alternativer.length || daekket.has(`${n.stik}`) || daekket.has(`${n.stik}${n.haand}`) || (n.maerke && daekket.has(`${n.stik}${n.maerke}`))) return false;
      return !(sammeFarve(n) && !hoejere(t.foer, mod, n.kort).length && n.alternativer.every((a) => rang(a.kort[0]) < rang(n.kort)) && t.x.vinder === n.haand && (vi || t.x.udspiller === n.haand));
    })
    .filter((n, i, l) => i === 0 || !(l[i - 1].haand === n.haand && l[i - 1].kort[0] === n.kort[0] && l[i - 1].stik === n.stik - 1))
    .sort((a, b) => pris(b) - pris(a) || a.stik - b.stik)
    .slice(0, vi ? 1 : 2);
  for (const n of valg) {
    const t = stik[n.stik - 1];
    const spillerUd = t.x.udspiller === n.haand;
    const kendt = stik.some((z) => z.nr < n.stik && z.egetUdspil && z.farve === n.kort[0]);
    const tag: PlanTag = spillerUd ? (sammeFarve(n) ? 'kortvalg' : kendt ? 'fortsaet' : 'skift') : n.kort[0] === t.farve ? 'kortvalg' : n.kort[0] === trumf ? 'trumfvalg' : 'afkast';
    // De to dyreste; giver de det samme, står de sammen.
    const [a, b] = n.alternativer;
    const giver = (l: string[], dd: number) => (vi ? P.giver : P.giverModspil)(l.join(T.spil.eller), dd);
    const andre = !b ? [giver([kortGruppe(a.kort)], a.dd)] : a.dd === b.dd ? [giver([kortGruppe(a.kort), kortGruppe(b.kort)], a.dd)] : [a, b].map((z) => giver([kortGruppe(z.kort)], z.dd));
    const saetning = spillerUd ? P.valgUd(kort(n.kort), fra(n.haand), n.stik) : (n.kort[0] === t.farve ? P.valgLagt : n.kort[0] === trumf ? P.valgTrumf : P.valgKastet)(kort(n.kort), fra(n.haand), n.stik);
    tilfoej(tag, n.stik, `${saetning} ${andre.join(', ')}.`);
  }

  const rest = vej('sikre', 'billigt', 'god').filter((t) => t.nr > 1);
  if (rest.length) tilfoej('sikre', 13.5, (vi ? P.sikre : P.sikreModspil)(kortliste(rest.map((t) => t.vinderkort)), unikke(rest.map((t) => t.vinderkort)).length));
  return ud;
}

/** "3 trumfstik + 1 trumfning + 3 hjerter + 2 klør = 9 stik. Kontrakten går 1 ned." for spilførersiden. */
function regnskabet(s: Spil, trumf: string, side: readonly Plads[]): { tekst: string; stik: number } {
  const P = T.plan;
  const vundne = s.linje!.filter((x) => side.includes(x.vinder)).map((x) => ({ ud: x.kort[0][0], k: kortFra(x, x.vinder)[0] }));
  const trumfstik = vundne.filter((v) => v.k === trumf && v.ud === trumf).length;
  const trumfninger = vundne.filter((v) => v.k === trumf && v.ud !== trumf).length;
  const dele = [
    ...(trumfstik ? [P.trumfstik(trumfstik)] : []),
    ...(trumfninger ? [P.trumfninger(trumfninger)] : []),
    ...FARVER.filter((f) => f !== trumf).flatMap((f) => {
      const n = vundne.filter((v) => v.k === f).length;
      return n ? [`${n} ${T.meldesamtale.benaevnelse[f]}`] : [];
    }),
  ];
  const n = vundne.length;
  const forskel = n - (Number(s.kontrakt![0]) + 6);
  return { stik: n, tekst: `${dele.length ? `${dele.join(' + ')} = ` : ''}${T.spil.nStik(n)}. ${forskel < 0 ? P.ned(-forskel) : forskel ? P.overstik(forskel) : P.hjem}` };
}

/** Hvad udspillet kostede; et godt udspil nævnes kun for modspillerne. */
function udspilsdom(s: Spil, vi: boolean, dd: number): string | null {
  const P = T.plan;
  const u = s.raad?.udspil;
  const brugt = kort(s.linje![0].kort[0]);
  if (!u) return null;
  if (u.faktisk === null || u.pris === null) return (s.udspil ? T.raad.udspilForkert : T.raad.udspilMangler)(brugt);
  if (!u.pris) return vi ? null : P.udspilGodt(brugt);
  const flere = u.bedste.length - 4;
  const bedste = u.bedste.slice(0, 4).map(kortGruppe).join(', ') + (flere > 0 ? T.raad.ogAndre(flere) : '');
  return vi ? P.udspilKostedeDem(brugt, u.pris, bedste, dd - u.pris) : P.udspilKostedeJer(brugt, u.pris, bedste, dd - u.pris);
}

/** Planen for spillet, eller null, når spillet er passet ud, ikke spillet eller ikke har en hel linje. */
export function spilplan(s: Spil): Plan | null {
  const trumf = s.kontrakt && /^[1-7](NT|[CDHS])/.exec(s.kontrakt)?.[1];
  if (!s.spillet || !trumf || !s.spilfoerer || s.linje?.length !== 13) return null;
  const vi = viSpillede(s);
  const side: Plads[] = [s.spilfoerer, makker(s.spilfoerer)];
  const vores = vi ? side : PLADSER.filter((p) => !side.includes(p));
  const alle = linjerne(s, laesLinje(s, vores), vores, vi, trumf).sort((a, b) => a.stik - b.stik);
  for (const tag of VIGER) while (alle.length > FLEST_LINJER && alle.some((l) => l.tag === tag)) alle.splice(alle.findIndex((l) => l.tag === tag), 1);
  const r = regnskabet(s, trumf, side);
  return { modspil: !vi, stik: r.stik, linjer: alle.slice(0, FLEST_LINJER), regnskab: vi ? r.tekst : T.plan.spilfoererFaar(r.tekst), udspil: udspilsdom(s, vi, r.stik) };
}
