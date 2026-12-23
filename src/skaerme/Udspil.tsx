import { useEffect, useRef, useState } from 'react';
import { udspilPakke } from '../api';
import { kontrakt, kort as visKort, tal } from '../format';
import { T } from '../tekster';
import type { Analyse, Plads, Spil } from '../typer';
import {
  faerdig, forespoergsel, forloebTil, GRAENSE, KULOERER, kravFor, laegSammen, MAKS_PAKKER, regnResultat, udspilsSpil,
  type ForloebId, type HaandKrav, type Interval, type Krav, type Pakke, type Raekke, type Spillet,
} from '../udspil';
import { Farver } from '../ui/Ramme';

const SYMBOL = { S: '♠', H: '♥', D: '♦', C: '♣' } as const;
const FELTER = ['hp', ...KULOERER] as const;
const maks = (f: keyof HaandKrav) => (f === 'hp' ? 37 : 13);
export const gyldig = (krav: Krav) =>
  Object.values(krav).every((k) => FELTER.every((f) => Number.isInteger(k![f][0]) && Number.isInteger(k![f][1]) && 0 <= k![f][0] && k![f][0] <= k![f][1] && k![f][1] <= maks(f)));

/** "14–18 hp, ♥ 5+" til den lukkede hånd. */
function kravTekst(k: HaandKrav): string {
  const jaevn = KULOERER.every((f) => k[f][0] === 2 && k[f][1] === 5);
  const dele = FELTER.filter((f) => !jaevn || f === 'hp').flatMap((f) => {
    const [a, b] = k[f];
    if (a === 0 && b === maks(f)) return [];
    const tekst = a === b ? `${a}` : b === maks(f) ? `${a}+` : `${a}–${b}`;
    return [f === 'hp' ? `${tekst} ${T.udspil.hp}` : `${SYMBOL[f]} ${tekst}`];
  });
  return [...dele, ...(jaevn ? [T.udspil.jaevn] : [])].join(', ') || T.udspil.ingenKrav;
}

/** Lige gode kort i samme farve som "♦ 7 6 4 2". */
const raekkeTekst = (r: Raekke) =>
  `${SYMBOL[r.kort[0][0] as keyof typeof SYMBOL]} ${r.kort.map((k) => visKort(k).slice(1)).join(' ')}`;

const pct = (v: number) => `${tal(v * 100, 0)} %`;

export function Haand({ plads, rolle, krav, saet }: { plads: Plads; rolle: string; krav: HaandKrav; saet: (k: HaandKrav) => void }) {
  return (
    <details className="udspil-haand">
      <summary>
        <span className="navn">{T.udspil.haandTitel(T.plads[plads], rolle)}</span>{' '}
        <span className="krav"><Farver>{kravTekst(krav)}</Farver></span>
      </summary>
      <div className="udspil-felter">
        <span />
        <span className="hint">{T.udspil.mindst}</span>
        <span className="hint">{T.udspil.hoejst}</span>
        {FELTER.map((f) => (
          <div className="raekke" key={f}>
            <span><Farver>{f === 'hp' ? T.udspil.hp : SYMBOL[f]}</Farver></span>
            {[0, 1].map((i) => (
              <input
                key={i}
                type="number"
                inputMode="numeric"
                min={0}
                max={maks(f)}
                aria-label={T.udspil.felt(f === 'hp' ? T.udspil.hp : T.farveNavn[f], i ? T.udspil.hoejst : T.udspil.mindst, T.plads[plads])}
                value={Number.isNaN(krav[f][i]) ? '' : krav[f][i]}
                onChange={(e) => {
                  const ny: Interval = [...krav[f]];
                  ny[i] = e.target.value === '' ? NaN : Number(e.target.value);
                  saet({ ...krav, [f]: ny });
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </details>
  );
}

function UdspilForloeb({ a, s, spil }: { a: Analyse; s: Spil; spil: Spillet }) {
  const valg = forloebTil(spil);
  const [forloeb, saetForloeb] = useState<ForloebId>(valg[0]);
  const [aabner, saetAabner] = useState<'spilfoerer' | 'bordet'>('spilfoerer');
  const [krav, saetKrav] = useState<Krav>(() => kravFor(valg[0], spil, 'spilfoerer'));
  const [regner, saetRegner] = useState(false);
  const [data, saetData] = useState<{ pakke: Pakke; antal: number } | null>(null);
  const [fejl, saetFejl] = useState<string | null>(null);
  const afbryd = useRef<AbortController | null>(null);
  useEffect(() => () => afbryd.current?.abort(), []);

  const vaelg = (f: ForloebId, å: 'spilfoerer' | 'bordet') => {
    saetForloeb(f);
    saetAabner(å);
    saetKrav(kravFor(f, spil, å));
  };

  const start = async () => {
    if (!gyldig(krav)) return saetFejl(T.udspil.fejl.krav);
    const c = new AbortController();
    afbryd.current = c;
    saetFejl(null);
    saetData(null);
    saetRegner(true);
    let samlet: Pakke | null = null;
    for (let i = 0; i < MAKS_PAKKER; i++) {
      const r = await udspilPakke(forespoergsel(spil, krav, i), c.signal);
      if (c.signal.aborted) return;
      if (r.type === 'fejl') {
        saetFejl(r.tekst);
        break;
      }
      samlet = laegSammen(samlet, r.pakke);
      saetData({ pakke: samlet, antal: i + 1 });
      if (faerdig(i + 1, regnResultat(spil, samlet, a.turnering.form))) break;
    }
    saetRegner(false);
  };
  const stop = () => {
    afbryd.current?.abort();
    saetRegner(false);
  };

  if (regner) {
    return (
      <>
        <p role="status">{T.udspil.regner(data?.pakke.giv ?? 0)}</p>
        <p className="hjaelp">{T.udspil.ventTekst}</p>
        <button type="button" className="sekundaer" onClick={stop}>{T.udspil.stop}</button>
      </>
    );
  }
  if (data) {
    const r = regnResultat(spil, data.pakke, a.turnering.form);
    const par = a.turnering.form === 'par';
    const mit = visKort(spil.udspil);
    const k = kontrakt(s.kontrakt!);
    return (
      <>
        <span className={`udspil-dom ${r.dom}`}>{T.udspil.dom[r.dom]}</span>
        <p>{T.udspil.domForklaring[r.dom]}</p>
        <p>
          <Farver>
            {`${r.jeres === r.bedste ? T.udspil.erBedst(mit, tal(r.jeres.stik, 2)) : T.udspil.snit(mit, tal(r.jeres.stik, 2), raekkeTekst(r.bedste), tal(r.bedste.stik, 2))} ${
              r.jeres === r.bedste ? T.udspil.bedesEns(k, pct(r.jeres.bedet)) : T.udspil.bedes(k, pct(r.jeres.bedet), pct(r.bedste.bedet))
            }`}
          </Farver>
        </p>
        <table className="udspil-tabel">
          <thead>
            <tr>
              <th scope="col">{T.udspil.kolUdspil}</th>
              <th scope="col">{T.udspil.kolBedes}</th>
              <th scope="col">{T.udspil.kolStik}</th>
            </tr>
          </thead>
          <tbody>
            {r.raekker.map((x) => (
              <tr key={x.kort.join()} className={x.jeres ? 'valgt' : undefined}>
                <th scope="row">
                  <Farver>{raekkeTekst(x)}</Farver>
                  {x.jeres && <span className="dit"> {T.udspil.jeres}</span>}
                </th>
                <td>{pct(x.bedet)}</td>
                <td>{tal(x.stik, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hjaelp">
          {T.udspil.antal(r.giv)}{' '}
          {par ? T.udspil.forskelPar(tal(r.forskel, 2), tal(GRAENSE.par, 2)) : T.udspil.forskelHold(tal(r.forskel * 100, 1), tal(GRAENSE.hold * 100, 0))}
          {!r.klar && ` ${T.udspil.usikker}`}
        </p>
        <p className="hjaelp">{T.udspil.forbehold}</p>
        {fejl && <p role="alert">{fejl}</p>}
        <button type="button" className="sekundaer" onClick={() => saetData(null)}>{T.udspil.ret}</button>
      </>
    );
  }
  const roller: [Plads, keyof typeof T.udspil.rolle][] = [[spil.bordet, 'bordet'], [spil.spilfoerer, 'spilfoerer'], [spil.makker, 'makker']];
  return (
    <>
      <p>{T.udspil.intro}</p>
      <div className="chips" role="group" aria-label={T.udspil.forloebLabel}>
        {valg.map((f) => (
          <button key={f} type="button" aria-pressed={forloeb === f} onClick={() => vaelg(f, aabner)}>
            <Farver>{T.udspil.forloeb[f]}</Farver>
          </button>
        ))}
      </div>
      {forloeb !== 'egne' && (
        <div className="udspil-aabner">
          <span>{T.udspil.aabnerLabel}</span>
          <div className="chips" role="group" aria-label={T.udspil.aabnerLabel}>
            {(['spilfoerer', 'bordet'] as const).map((å) => (
              <button key={å} type="button" aria-pressed={aabner === å} onClick={() => vaelg(forloeb, å)}>{T.udspil.aabner[å]}</button>
            ))}
          </div>
        </div>
      )}
      {roller.map(([p, rolle]) => (
        <Haand key={p} plads={p} rolle={T.udspil.rolle[rolle]} krav={krav[p]!} saet={(ny) => saetKrav({ ...krav, [p]: ny })} />
      ))}
      {fejl && <p role="alert">{fejl}</p>}
      <button type="button" className="primaer" onClick={start}>{T.udspil.start}</button>
      <p className="hjaelp">{T.udspil.privat}</p>
    </>
  );
}

/** Kortet "Var udspillet godt?": kun for spil, hvor parret spillede ud, og udspillet er kendt. */
export function UdspilKort({ a, s }: { a: Analyse; s: Spil }) {
  const spil = udspilsSpil(s);
  if (!spil) return null;
  return (
    <section className="kort udspil-kort" aria-labelledby="h-udspil">
      <h2 id="h-udspil">{T.udspil.titel}</h2>
      <UdspilForloeb a={a} s={s} spil={spil} />
    </section>
  );
}
