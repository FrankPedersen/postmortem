import { useEffect, useRef, useState } from 'react';
import { kortDom } from '../api';
import { decimaler, kort as visKort, opremsning, tal } from '../format';
import { afspil, opsaetning, spilfoerersSide, type Stand } from '../kort';
import { DOMME, domTal, regnDomme, type Domme, type KortDomLinje } from '../kortdom';
import type { KortGemt } from '../kortfaktorer';
import { T } from '../tekster';
import type { Analyse, Plads, Spil } from '../typer';
import { forloebTil, kravFor, udenKrav, type ForloebId, type Krav, type Spillet } from '../udspil';
import { Farver } from '../ui/Ramme';
import { Haand as BordHaand } from './KortForKort';
import { gyldig, Haand as KravHaand } from './Udspil';

const RUNDT: readonly Plads[] = ['N', 'E', 'S', 'W'];
const naeste = (p: Plads, n: number) => RUNDT[(RUNDT.indexOf(p) + n) % 4];
type Forloeb = ForloebId | 'ingen';

const pct = (v: number) => `${tal(v * 100, 0)} %`;

/** Stillingen før kortet og de mulige kort med snit ("klik til stillingen"). */
function Stilling({ s, g, l }: { s: Spil; g: KortGemt; l: KortDomLinje }) {
  const o = opsaetning(s)!;
  const st = afspil(o, g.forloeb.slice(0, l.nr - 1)) as Stand;
  const spilf = spilfoerersSide(o.spilfoerer).includes(l.plads);
  return (
    <div className="kd-stilling">
      <p className="hint">
        <Farver>
          {`${T.kortdom.stilling}. ${st.igang.length ? T.kortdom.igang(st.igang.map(visKort).join(' ')) : T.kortdom.tomtStik}`}
        </Farver>
      </p>
      <div className="kfk-bord">
        {(['N', 'W', 'E', 'S'] as Plads[]).map((p) => (
          <BordHaand key={p} plads={p} kort={st.haender[p]} spilfoerer={p === o.spilfoerer} iTur={false} lovligeKort={[]} onTryk={() => {}} />
        ))}
      </div>
      <table className="udspil-tabel">
        <thead>
          <tr>
            <th scope="col">{T.kortdom.kolKort}</th>
            <th scope="col">{spilf ? T.kortdom.kolVinder : T.kortdom.kolBeder}</th>
            <th scope="col">{T.kortdom.kolStik}</th>
          </tr>
        </thead>
        <tbody>
          {l.valg.map((v) => (
            <tr key={v.kort.join()} className={v.spillet ? 'valgt' : undefined}>
              <th scope="row">
                <Farver>{v.kort.map(visKort).join(' ')}</Farver>
                {v.spillet && <span className="dit"> {T.kortdom.spillet}</span>}
              </th>
              <td>{pct(v.andel)}</td>
              <td>{tal(v.stik, 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">
        {T.kortdom.antalGiv(l.giv)}
        {!l.klar && ` ${T.kortdom.usikker}`}
      </p>
    </div>
  );
}

/** Kortet "Fejl eller uheld?" under resultatet af Kort for kort. */
export function KortDomKort({ a, s, g, onDomme }: { a: Analyse; s: Spil; g: KortGemt; onDomme: (d: Domme | undefined) => void }) {
  const o = opsaetning(s)!;
  const k = /^([1-7])/.exec(s.kontrakt!)!;
  const spil: Spillet = {
    niveau: Number(k[1]),
    trumf: o.trumf as Spillet['trumf'],
    spilfoerer: o.spilfoerer,
    udspiller: naeste(o.spilfoerer, 1),
    bordet: naeste(o.spilfoerer, 2),
    makker: naeste(o.spilfoerer, 3),
    haand: '',
    udspil: '',
    kostede: 0,
  };
  const valg: Forloeb[] = ['ingen', ...forloebTil(spil)];
  const tomme = (): Krav => Object.fromEntries(RUNDT.map((p) => [p, udenKrav()]));
  const [forloeb, saetForloeb] = useState<Forloeb>('ingen');
  const [aabner, saetAabner] = useState<'spilfoerer' | 'bordet'>('spilfoerer');
  const [krav, saetKrav] = useState<Krav>(tomme);
  const [regner, saetRegner] = useState(false);
  const [fejl, saetFejl] = useState<string | null>(null);
  const [aaben, saetAaben] = useState<number | null>(null);
  const afbryd = useRef<AbortController | null>(null);
  useEffect(() => () => afbryd.current?.abort(), []);

  const vaelg = (f: Forloeb, å: 'spilfoerer' | 'bordet') => {
    saetForloeb(f);
    saetAabner(å);
    saetKrav({ ...tomme(), ...(f === 'ingen' ? {} : kravFor(f, spil, å)) });
  };

  const start = async () => {
    if (!gyldig(krav)) return saetFejl(T.udspil.fejl.krav);
    const c = new AbortController();
    afbryd.current = c;
    saetFejl(null);
    saetRegner(true);
    // Kun de krav, der siger noget, sendes.
    const alt = udenKrav();
    const sendes: Krav = {};
    for (const p of RUNDT) {
      const x = krav[p]!;
      if ((Object.keys(alt) as (keyof typeof alt)[]).some((f) => x[f][0] !== alt[f][0] || x[f][1] !== alt[f][1])) sendes[p] = x;
    }
    const side = s.retning === 'NS' ? 'NS' : 'EW';
    const r = await kortDom({ haender: o.haender, trumf: o.trumf, spilfoerer: o.spilfoerer, forloeb: g.forloeb, side, krav: sendes }, c.signal);
    if (c.signal.aborted) return;
    saetRegner(false);
    if (r.type === 'fejl') return saetFejl(r.tekst);
    const linjer = regnDomme(a, s, g, r.svar);
    if (!linjer) return saetFejl(T.kortdom.fejl.net);
    onDomme({ krav: sendes, linjer });
  };

  const titel = <h2 id="h-kortdom">{T.kortdom.titel}</h2>;
  if (g.domme) {
    const linjer = g.domme.linjer;
    const tael = domTal(linjer);
    const par = a.turnering.form === 'par';
    const enhed = T.kortdom.enhed[a.turnering.form];
    const d = decimaler(a.turnering.form);
    const vis = linjer.filter((l) => l.dom !== 'godt');
    return (
      <section className="kort udspil-kort" aria-labelledby="h-kortdom">
        {titel}
        <table className="kfk-sum" aria-label={T.kortdom.opgoerelse}>
          <tbody>
            {DOMME.map((dom) => (
              <tr key={dom}>
                <th scope="row">{T.kortdom.dom[dom]}</th>
                <td>
                  {T.kortdom.antal(tael[dom].antal)}
                  {(dom === 'fejl' || dom === 'uheld') && tael[dom].antal > 0 && `, ${T.kortdom.point(tal(tael[dom].point, par ? d : 0), enhed)}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {vis.length === 0 ? (
          <p>{T.kortdom.ingen_}</p>
        ) : (
          <ul className="kd-liste">
            {vis.map((l) => (
              <li key={l.nr}>
                <button type="button" className="kd-linje" aria-expanded={aaben === l.nr} onClick={() => saetAaben(aaben === l.nr ? null : l.nr)}>
                  <span className={`udspil-dom ${l.dom}`}>{T.kortdom.dom[l.dom]}</span>
                  <span>
                    <Farver>{T.kortdom.linje(Math.ceil(l.nr / 4), T.plads[l.plads], visKort(l.kort))}</Farver>
                    {l.kostede > 0 && `, ${T.kortdom.stik(l.kostede)}`}
                  </span>
                </button>
                <p className="hint">
                  <Farver>{`${T.kortdom.forklaring[l.dom]}${l.dom === 'fejl' || l.dom === 'held' ? ` (${opremsning(l.valg[0].kort.map(visKort))})` : ''}`}</Farver>
                </p>
                {aaben === l.nr && <Stilling s={s} g={g} l={l} />}
              </li>
            ))}
          </ul>
        )}
        <p className="hint">{T.kortdom.forbehold}</p>
        <button type="button" className="sekundaer" onClick={() => onDomme(undefined)}>{T.kortdom.igen}</button>
      </section>
    );
  }

  const roller: [Plads, keyof typeof T.udspil.rolle][] = [
    [spil.spilfoerer, 'spilfoerer'],
    [spil.bordet, 'bordet'],
    [spil.udspiller, 'udspiller'],
    [spil.makker, 'makker'],
  ];
  return (
    <section className="kort udspil-kort" aria-labelledby="h-kortdom">
      {titel}
      {regner ? (
        <>
          <p role="status">{T.kortdom.regner}</p>
          <button
            type="button"
            className="sekundaer"
            onClick={() => {
              afbryd.current?.abort();
              saetRegner(false);
            }}
          >
            {T.kortdom.stop}
          </button>
        </>
      ) : (
        <>
          <p>{T.kortdom.intro}</p>
          <div className="chips" role="group" aria-label={T.kortdom.forloebLabel}>
            {valg.map((f) => (
              <button key={f} type="button" aria-pressed={forloeb === f} onClick={() => vaelg(f, aabner)}>
                <Farver>{f === 'ingen' ? T.kortdom.ingen : T.udspil.forloeb[f]}</Farver>
              </button>
            ))}
          </div>
          {forloeb !== 'ingen' && forloeb !== 'egne' && (
            <div className="udspil-aabner">
              <span>{T.udspil.aabnerLabel}</span>
              <div className="chips" role="group" aria-label={T.udspil.aabnerLabel}>
                {(['spilfoerer', 'bordet'] as const).map((å) => (
                  <button key={å} type="button" aria-pressed={aabner === å} onClick={() => vaelg(forloeb, å)}>{T.udspil.aabner[å]}</button>
                ))}
              </div>
            </div>
          )}
          {forloeb !== 'ingen' &&
            roller.map(([p, rolle]) => (
              <KravHaand key={p} plads={p} rolle={T.udspil.rolle[rolle]} krav={krav[p]!} saet={(ny) => saetKrav({ ...krav, [p]: ny })} />
            ))}
          {fejl && <p role="alert">{fejl}</p>}
          <button type="button" className="primaer" onClick={start}>{T.kortdom.start}</button>
          <p className="hint">{T.kortdom.privat}</p>
        </>
      )}
    </section>
  );
}
