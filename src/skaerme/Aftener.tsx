import { useState } from 'react';
import { dato, medFortegn, tal } from '../format';
import { aftalerSomTekst, aftener, eksporter, importer, sletAften, sletAlt } from '../lager-aftener';
import { tomt } from '../notat';
import { T } from '../tekster';
import { FORAELDRE, Side, Sidefod, TopBar } from '../ui/Ramme';
import { kopier } from './Del';
import { filNavn, hentFil } from './GemAftenen';

/**
 * "Mine aftener" (`#/aftener`, SPEC-postmortem-2b-spilnotater.md, afsnit 2): de gemte aftener med eksport, import,
 * sletning og "Slet alt", og listen "Alle aftaler" på tværs af aftener.
 */
export function Aftener({ tilbage }: { tilbage: string }) {
  const A = T.aftener;
  const [liste, setListe] = useState(() => aftener());
  const [status, setStatus] = useState('');
  const [spoerg, setSpoerg] = useState(false);
  const [fil, setFil] = useState<string | null>(null);
  const [findes, setFindes] = useState(0);
  const aftaler = aftalerSomTekst();
  const opdater = () => setListe(aftener());

  async function laes(f: File | undefined) {
    if (!f) return;
    const tekst = await f.text();
    const r = importer(tekst, false);
    if (!r.ok) {
      setFil(null);
      setStatus(A.importAfvist);
      return;
    }
    opdater();
    if (r.findes.length > 0) {
      setFil(tekst);
      setFindes(r.findes.length);
      setStatus(`${A.importOk(r.nye)} ${A.importFindes(r.findes.length)}`);
    } else {
      setFil(null);
      setStatus(A.importOk(r.nye));
    }
  }

  return (
    <>
      <TopBar foraelder={tilbage === FORAELDRE.aften.href ? FORAELDRE.aften : FORAELDRE.start} side={A.titel} />
      <Side>
        <div className="hoved">
          <h1 tabIndex={-1}>{A.titel}</h1>
          <p className="hint">{A.forklaring}</p>
        </div>

        <section className="kort" aria-labelledby="h-liste">
          <h2 id="h-liste">{A.titel}</h2>
          {liste.length === 0 ? (
            <p>{A.ingen}</p>
          ) : (
            <ul className="aftener-liste">
              {liste.map((x) => {
                const noter = Object.values(x.noter).filter((n) => !tomt(n)).length;
                return (
                  <li key={x.noegle}>
                    <span className="navn">{dato(x.dato)}</span>{' '}
                    <span>{x.form === 'par' ? A.procent(tal(x.procent ?? 0)) : A.imp(medFortegn(x.imp ?? 0))}</span>{' '}
                    <span className="hint">{A.antalNotater(noter)}</span>{' '}
                    <button type="button" className="sekundaer" onClick={() => { sletAften(x.noegle); opdater(); }}>
                      {A.slet} {dato(x.dato)}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <a className="del-knap" href="#/udvikling">
          {A.udvikling}
        </a>

        <section className="kort" aria-labelledby="h-kopi">
          <h2 id="h-kopi">{A.kopiTitel}</h2>
          <div className="del-knapper">
            <button type="button" className="del-knap" onClick={() => { hentFil(filNavn(), eksporter()); setStatus(A.kopiGemt); }}>
              {A.eksport}
            </button>
            <label className="del-knap">
              {A.importFil}
              <input type="file" accept="application/json,.json" onChange={(e) => laes(e.target.files?.[0])} />
            </label>
            {fil && (
              <button
                type="button"
                className="del-knap"
                onClick={() => {
                  importer(fil, true);
                  setFil(null);
                  opdater();
                  setStatus(A.importOverskrevet);
                }}
              >
                {A.importOverskriv} ({findes})
              </button>
            )}
          </div>
          {!spoerg ? (
            <button type="button" className="sekundaer" disabled={liste.length === 0 && !aftaler} onClick={() => setSpoerg(true)}>
              {A.sletAlt}
            </button>
          ) : (
            <div role="alert" className="aftener-slet">
              <p>{A.sletAltSpoerg}</p>
              <button
                type="button"
                className="primaer"
                onClick={() => {
                  sletAlt();
                  setSpoerg(false);
                  opdater();
                  setStatus(A.slettet);
                }}
              >
                {A.jaSlet}
              </button>{' '}
              <button type="button" className="sekundaer" onClick={() => setSpoerg(false)}>
                {A.fortryd}
              </button>
            </div>
          )}
          <p className="status" aria-live="polite">
            {status}
          </p>
        </section>

        <section className="kort" aria-labelledby="h-aftaler">
          <h2 id="h-aftaler">{A.alleAftaler}</h2>
          {aftaler ? (
            <>
              <pre className="mail-tekst" data-maal-ren-tekst="">{aftaler}</pre>
              <button type="button" className="del-knap" onClick={async () => setStatus(await kopier(aftaler))}>
                {A.kopierAftaler}
              </button>
            </>
          ) : (
            <p>{A.alleAftalerIngen}</p>
          )}
        </section>
      </Side>
      <Sidefod />
    </>
  );
}
