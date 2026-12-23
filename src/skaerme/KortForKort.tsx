import { useState } from 'react';
import { kortForKort } from '../api';
import { decimaler, kontrakt as kontraktTekst, kort as kortTekst, kortene, medFortegn, opremsning } from '../format';
import { afspil, FARVER, forudfyldt, lovlige, naeste, opsaetning, restTilSpilfoerer, spilfoerersSide, type Stand } from '../kort';
import type { Domme } from '../kortdom';
import type { KortGemt } from '../kortfaktorer';
import { T } from '../tekster';
import type { Analyse, Faktor, Plads, Spil } from '../typer';
import { Farver, Side, Sidefod, TopBar } from '../ui/Ramme';
import { KortDomKort } from './KortDom';

const SYMBOL = { S: '♠', H: '♥', D: '♦', C: '♣' } as const;
const roed = (f: string) => (f === 'H' || f === 'D' ? 'roed' : 'sort');

/** Ét kort som tekst til skærmlæseren: "spar knægt". */
const oplast = (k: string) => `${T.farveNavn[k[0] as keyof typeof T.farveNavn]} ${kortene(k.slice(1))}`;

export function Haand({ plads, kort: kortene_, spilfoerer, iTur, lovligeKort, onTryk }: {
  plads: Plads;
  kort: string[];
  spilfoerer: boolean;
  iTur: boolean;
  lovligeKort: string[];
  onTryk: (k: string) => void;
}) {
  return (
    <div className={`kfk-haand${iTur ? ' i-tur' : ''}`} data-plads={plads}>
      <strong className="eyebrow">
        {T.pladsKort[plads]} {T.plads[plads]}
        {spilfoerer ? ` (${T.spil.spilfoerer})` : ''}
        {iTur ? ` · ${T.kort.iTurSkilt}` : ''}
      </strong>
      {FARVER.map((f) => {
        const i = kortene_.filter((k) => k[0] === f);
        return (
          <div className="kfk-farve" key={f}>
            <span className={roed(f)} aria-hidden="true">{SYMBOL[f]}</span>
            {i.length === 0 && <span className="kfk-tom" aria-label={T.renonce}>–</span>}
            {i.map((k) =>
              iTur ? (
                lovligeKort.includes(k) ? (
                  <button type="button" className="kfk-kort" data-kort={k} key={k} aria-label={T.kort.spiller(T.plads[plads], oplast(k))} onClick={() => onTryk(k)}>
                    {kortene(k.slice(1))}
                  </button>
                ) : (
                  <span className="kfk-kort daempet" key={k} aria-disabled="true">
                    {kortene(k.slice(1))}
                  </span>
                )
              ) : (
                <span className="kfk-lille" key={k}>{kortene(k.slice(1))}</span>
              ),
            )}
          </div>
        );
      })}
    </div>
  );
}


/** Resultatet (mock-up 10). */
function Resultat({ a, s, g, onDomme }: { a: Analyse; s: Spil; g: KortGemt; onDomme: (d: Domme | undefined) => void }) {
  const d = decimaler(a.turnering.form);
  const o = opsaetning(s)!;
  const svar = g.svar;
  const vores: Plads[] = s.retning === 'NS' ? ['N', 'S'] : ['E', 'W'];
  const side = spilfoerersSide(o.spilfoerer);
  const spilf = svar.kort.slice(1).filter((k) => side.includes(k.plads)).reduce((t, k) => t + k.delta, 0);
  const mod = svar.kort.slice(1).filter((k) => !side.includes(k.plads)).reduce((t, k) => t + k.delta, 0);
  const kostede = svar.kort.filter((k) => k.nr > 1 && k.kostede > 0);
  const noegle = svar.kort.filter((k) => k.nr > 1 && k.kostede === 0 && k.holdt && vores.includes(k.plads));
  const v1 = s.kortForKort?.v1 ?? s.faktorer!;
  const ny = s.faktorer!;
  const raekke = (navn: string, v: number, gammel: number, fed = false) => (
    <tr key={navn} className={fed ? 'fed' : undefined}>
      <th scope="row">{navn}</th>
      <td>{medFortegn(v, d)}</td>
      <td>{medFortegn(gammel, d)}</td>
    </tr>
  );
  const pladser = (ps: Plads[]) => ps.map((p) => T.plads[p]).join('/');
  const sumRaekker: [string, string][] = [
    [T.kort.foerUdspil, String(svar.ddFoer)],
    [T.kort.udspillet(kortTekst(svar.kort[0].kort)), medFortegn(svar.sum.udspil, 0)],
    [T.kort.spilfoeringKort(2, svar.kort.length, pladser(side)), medFortegn(spilf, 0)],
    [T.kort.modspilKort(2, svar.kort.length, pladser(['N', 'E', 'S', 'W'].filter((p) => !side.includes(p as Plads)) as Plads[])), medFortegn(mod, 0)],
  ];
  if (svar.claim) sumRaekker.push([T.kort.rest(svar.claim.efterStik), medFortegn(svar.sum.differens, 0)]);
  const faktorer: Faktor[] = ['spilfoering', 'modspil', 'held'];
  return (
    <>
      <section className="kort" aria-labelledby="h-kfk-stik">
        <h2 id="h-kfk-stik">{T.kort.stikkene}</h2>
        <p>{T.kort.resume(-spilf, mod, svar.sum.udspil)}</p>
        <table className="kfk-sum" aria-label={T.kort.sumTitel}>
          <caption>{T.kort.sumTitel}</caption>
          <tbody>
            {sumRaekker.map(([navn, v]) => (
              <tr key={navn}>
                <th scope="row"><Farver>{navn}</Farver></th>
                <td>{v}</td>
              </tr>
            ))}
            <tr className="fed">
              <th scope="row">{T.kort.iAlt}</th>
              <td>{svar.slut}</td>
            </tr>
          </tbody>
        </table>
        <h3>{T.kort.kostedeOverskrift}</h3>
        {kostede.length === 0 ? (
          <p>{T.kort.ingenKostede}</p>
        ) : (
          <ul className="kfk-kostede">
            {kostede.map((k) => (
              <li key={k.nr}>
                <span>
                  <Farver>{T.kort.kostede(k.stik, k.kostede, T.plads[k.plads], kortTekst(k.kort))}</Farver>
                </span>
                {k.holdt && (
                  <span className="hint">
                    <Farver>{T.kort.holdt(opremsning(k.holdt.map(kortTekst)))}</Farver>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        {noegle.length > 0 && (
          <>
            <h3>{T.kort.noegle}</h3>
            <ul className="kfk-kostede">
              {noegle.map((k) => (
                <li key={k.nr}>
                  <span>
                    <Farver>{T.kort.noegleLinje(k.stik, T.plads[k.plads], kortTekst(k.kort))}</Farver>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <KortDomKort a={a} s={s} g={g} onDomme={onDomme} />
      <section className="kort" aria-labelledby="h-kfk-faktorer">
        <h2 id="h-kfk-faktorer">{T.kort.faktorTitel}</h2>
        <p className="hint">{T.kort.faktorTekst}</p>
        <table className="kfk-faktorer">
          <thead>
            <tr>
              <td />
              <th scope="col">{T.kort.kolKort}</th>
              <th scope="col">{T.kort.kolV1}</th>
            </tr>
          </thead>
          <tbody>
            {faktorer.map((f) => raekke(T.faktor[f], ny[f], v1[f]))}
            {raekke(T.kort.sum, ny.spilfoering + ny.modspil + ny.held, v1.spilfoering + v1.modspil + v1.held, true)}
          </tbody>
        </table>
        <p className="hint">{T.kort.v1Linje(medFortegn(v1.spilfoering, d), medFortegn(v1.modspil, d))}</p>
      </section>
    </>
  );
}

/**
 * Skærm 9 og 10 (`#/kort/<nr>`, SPEC-postmortem-2c-kort-for-kort.md): brugeren taster kortene fra udspillet og frem, og ét kald
 * til funktionen giver dobbeltdummy efter hvert kort. Forløbet og svaret ligger kun i fanen (sessionStorage) og gemmes først
 * i notatet ved Gem aftenen. `original` er svaret fra funktionen, `svar` det med de nye faktorer lagt ovenpå.
 */
export function KortForKort({ svar, original, nummer, gemt, onGem }: {
  svar: Analyse;
  original: Analyse;
  nummer: number;
  gemt?: KortGemt;
  onGem: (nr: number, g: KortGemt | null) => void;
}) {
  const s = original.spil.find((x) => x.nummer === nummer)!;
  const visning = svar.spil.find((x) => x.nummer === nummer)!;
  const o = opsaetning(s);
  const [forloeb, setForloeb] = useState<string[]>(() => gemt?.forloeb ?? (o ? forudfyldt(s, o) : []));
  // Antallet af stik, der allerede lå på bordet; kun senere stik samles synligt.
  const [stikFoer, setStikFoer] = useState(() => Math.floor(forloeb.length / 4));
  const [fase, setFase] = useState<'tast' | 'regner' | 'fejl'>('tast');
  const [fejlTekst, setFejlTekst] = useState('');
  const [resultatVist, setResultatVist] = useState(() => !!gemt);
  const tilbage = `#/spil/${nummer}`;
  const ramme = (indhold: React.ReactNode) => (
    <>
      <TopBar foraelder={{ href: tilbage, navn: T.spil.titel(nummer) }} side={T.kort.titel} />
      <Side bred>{indhold}</Side>
      <Sidefod />
    </>
  );
  if (!o || s.stik === null) return ramme(<p>{T.spil.ikkeSpillet}</p>);

  const laast = forudfyldt(s, o).length;
  const under = (
    <span className="eyebrow">
      <Farver>{T.kort.under(nummer, kontraktTekst(s.kontrakt!), T.plads[o.spilfoerer], s.stik)}</Farver>
    </span>
  );

  async function regn() {
    setFase('regner');
    const r = await kortForKort({ haender: o!.haender, trumf: o!.trumf, spilfoerer: o!.spilfoerer, forloeb, stik: s.stik! });
    if (r.type === 'fejl') {
      setFejlTekst(r.tekst);
      setFase('fejl');
      return;
    }
    onGem(nummer, { forloeb, svar: r.svar });
    setFase('tast');
    setResultatVist(true);
  }

  if (fase === 'regner')
    return ramme(
      <>
        <div>
          {under}
          <h1 tabIndex={-1}>{T.kort.regner}</h1>
        </div>
        <div className="kort" role="status">
          <p>{T.kort.regnerTekst}</p>
        </div>
      </>,
    );

  if (resultatVist && gemt && visning.kortForKort)
    return ramme(
      <>
        <div>
          {under}
          <h1 tabIndex={-1}>{T.kort.resultatTitel}</h1>
        </div>
        <Resultat a={svar} s={visning} g={gemt} onDomme={(domme) => onGem(nummer, { ...gemt, domme })} />
        <div className="kfk-knapper">
          <a className="sekundaer knap-link" href={tilbage}>
            {T.kort.tilbage}
          </a>
          <button
            type="button"
            className="sekundaer"
            onClick={() => {
              onGem(nummer, null);
              setForloeb(forudfyldt(s, o));
              setResultatVist(false);
            }}
          >
            {T.kort.knapSet}
          </button>
        </div>
      </>,
    );

  const st = afspil(o, forloeb) as Stand;
  const vores: Plads[] = s.retning === 'NS' ? ['N', 'S'] : ['E', 'W'];
  const jerErSpilfoerer = spilfoerersSide(o.spilfoerer).some((p) => vores.includes(p));
  const jerTaget = jerErSpilfoerer ? st.tagetSpilfoerer : st.tagetModparten;
  const demTaget = jerErSpilfoerer ? st.tagetModparten : st.tagetSpilfoerer;
  const lov = lovlige(st);
  const rest = restTilSpilfoerer(st, s.stik);
  const faerdig = st.stik.length === 13;
  const bekende = st.igang.length > 0 && lov.length < st.haender[st.iTur].length;
  const kortI = (p: Plads) => {
    let pos = st.udspiller;
    let ud: string | undefined;
    for (const k of st.igang) {
      if (pos === p) ud = k;
      pos = naeste(pos);
    }
    return ud;
  };

  return ramme(
    <>
      <div>
        {under}
        <h1 tabIndex={-1}>{T.kort.titel}</h1>
      </div>
      <p className="hint">{T.kort.hjaelp}</p>
      {fase === 'fejl' && (
        <div className="kort kfk-fejl" role="alert">
          <strong>{T.kort.fejl.overskrift}</strong>
          <p>{fejlTekst}</p>
          <button type="button" className="sekundaer" onClick={regn}>
            {T.kort.proevIgen}
          </button>
        </div>
      )}
      <div className="kfk-linje">
        <span>{T.kort.taget(jerTaget, demTaget)}</span>
        <button type="button" className="sekundaer" disabled={forloeb.length <= laast} onClick={() => { setStikFoer(Math.floor((forloeb.length - 1) / 4)); setForloeb(forloeb.slice(0, -1)); }}>
          {T.kort.fortryd}
        </button>
      </div>
      <div className="kfk-midte" role="group" aria-label={T.kort.stikIgang(st.stik.length + 1)}>
        {(['N', 'W', 'E', 'S'] as Plads[]).map((p) => {
          const k = kortI(p);
          return (
            <div className={`kfk-plads kfk-${p}`} key={p}>
              {k ? (
                <span key={k} className="kb-kort">
                  <Farver>{kortTekst(k)}</Farver>
                </span>
              ) : (
                <span aria-hidden="true">·</span>
              )}
            </div>
          );
        })}
        {st.stik.length > stikFoer && (
          <div key={st.stik.length} className={`kb-stik kb-til-${st.stik[st.stik.length - 1].vinder}`} aria-hidden="true">
            {st.stik[st.stik.length - 1].kort.map((kort, i) => {
              const fra = (['N', 'E', 'S', 'W'] as Plads[]);
              const p = fra[(fra.indexOf(st.stik[st.stik.length - 1].udspiller) + i) % 4];
              return (
                <span key={p} className={`kb-stik-${p}`}>
                  <Farver>{kortTekst(kort)}</Farver>
                </span>
              );
            })}
          </div>
        )}
        <span className="kfk-stiknr">{T.kort.stikLabel(Math.min(13, st.stik.length + 1))}</span>
      </div>
      <p aria-live="polite">
        <strong>{faerdig ? T.kort.regnHjaelp : st.igang.length === 0 ? T.kort.spillerUd(T.plads[st.iTur]) : T.kort.iTur(T.plads[st.iTur])}</strong>
        {bekende && ` ${T.kort.skalBekende(T.plads[st.iTur], T.farveNavn[st.igang[0][0] as keyof typeof T.farveNavn])}`}
      </p>
      {faerdig ? (
        <button type="button" className="primaer" onClick={regn}>
          {T.kort.regn}
        </button>
      ) : rest !== null ? (
        <>
          <button type="button" className="primaer" onClick={regn}>
            {T.kort.resten(rest)}
          </button>
          <p className="hint">{T.kort.restenHjaelp(s.stik, st.tagetSpilfoerer, rest)}</p>
        </>
      ) : st.igang.length === 0 && st.stik.length > 0 ? (
        <p className="hint" role="alert">
          {T.kort.kanIkkeNaas(s.stik, st.tagetSpilfoerer)}
        </p>
      ) : null}
      <div className="kfk-bord">
        {(['N', 'W', 'E', 'S'] as Plads[]).map((p) => (
          <Haand
            key={p}
            plads={p}
            kort={st.haender[p]}
            spilfoerer={p === o.spilfoerer}
            iTur={!faerdig && st.iTur === p}
            lovligeKort={lov}
            onTryk={(k) => setForloeb([...forloeb, k])}
          />
        ))}
      </div>
      {st.stik.length > 0 && (
        <p className="hint">
          <Farver>{T.kort.afsluttede(st.stik.map((x) => `${T.pladsKort[x.udspiller]}: ${x.kort.map(kortTekst).join(' ')}`).join(' · '))}</Farver>
        </p>
      )}
    </>,
  );
}
