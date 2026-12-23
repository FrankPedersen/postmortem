import { useState } from 'react';
import { dato, tal } from '../format';
import { domTal } from '../kortdom';
import { aftener as hentAftener, fjernTraening, tilfoejTraening, traeningsmaerker, type GemtAften } from '../lager-aftener';
import { fejlGrupper, GRUPPER, type Gruppe } from '../notat';
import { T } from '../tekster';
import type { Faktor } from '../typer';
import { FORAELDRE, Side, Sidefod, TopBar } from '../ui/Ramme';
import { foerEfter, glidende, makkere, MINDST, udvalg, type Form } from '../udvikling';

const FAKTORER: Faktor[] = ['meldinger', 'spilfoering', 'modspil', 'held'];
const NAVN: Record<Faktor, string> = { meldinger: 'Meldinger', spilfoering: 'Spilføring', modspil: 'Modspil', held: 'Held og uheld' };
const FARVE: Record<Gruppe, { bg: string; fg: string }> = {
  system: { bg: '#1a1a1a', fg: '#ffffff' },
  melding: { bg: '#4a4a4a', fg: '#ffffff' },
  spilleplan: { bg: '#8a8f98', fg: '#000000' },
  modspil: { bg: '#c8ccd2', fg: '#000000' },
  andet: { bg: '#e6e8eb', fg: '#000000' },
  ingenFejl: { bg: '#ffffff', fg: '#000000' },
};

/** Tal med fortegn og komma: −1,5 og +0,3. */
const fortegn = (v: number, d = 1) => {
  const r = Math.round(v * 10 ** d) / 10 ** d;
  return `${r < 0 ? '−' : r > 0 ? '+' : ''}${Math.abs(r).toFixed(d).replace('.', ',')}`;
};
const kortDato = (iso: string) => dato(iso).replace(/ \d{4}$/, '');

const W = 300;
const H = 84;

/** Én faktor som kurve: hver aften som tynd linje med punkter og gennemsnittet over 3 aftener som tyk linje. */
function Kurve({ faktor, rækker }: { faktor: Faktor; rækker: GemtAften[] }) {
  const U = T.udvikling;
  const v = rækker.map((x) => x.faktorer[faktor]);
  const m = glidende(v);
  const lo = Math.min(-1, ...v) - 0.5;
  const hi = Math.max(1, ...v) + 0.5;
  const X = (i: number) => 14 + (i * (W - 28)) / Math.max(v.length - 1, 1);
  const Y = (y: number) => 6 + ((hi - y) * (H - 12)) / (hi - lo);
  const først = m.find((x) => x !== null) as number;
  const nu = m[m.length - 1] as number;
  const held = faktor === 'held';
  const retning = nu > først ? U.bedre : U.daarligere;
  const raa = v.map((y, i) => `${X(i).toFixed(1)},${Y(y).toFixed(1)}`).join(' ');
  const snit = m.flatMap((y, i) => (y === null ? [] : [`${X(i).toFixed(1)},${Y(y).toFixed(1)}`])).join(' ');
  const d = 1;
  return (
    <div className="kurve">
      <div className="kurve-hoved">
        <strong>{NAVN[faktor]}</strong>
        <span>
          {U.nu} <strong>{fortegn(nu, d)}</strong>{' '}
          <span className="hint">({held ? U.heldNote : U.foerste(fortegn(først, d), retning)})</span>
        </span>
      </div>
      <svg role="img" aria-label={U.kurveLabel(NAVN[faktor], fortegn(først, d), fortegn(nu, d), held ? U.heldNote : retning)} width="100%" viewBox={`0 0 ${W} ${H + 16}`}>
        <line x1="8" x2={W - 8} y1={Y(0)} y2={Y(0)} stroke="#9aa0a8" strokeDasharray="3 3" />
        <text x={W - 8} y={Y(0) - 3} fontSize="8" textAnchor="end" fill="#4a4a4a">
          {U.nulLinje}
        </text>
        <polyline points={raa} fill="none" stroke="#6b7078" strokeWidth="1.5" />
        {v.map((y, i) => (
          <circle key={i} cx={X(i)} cy={Y(y)} r="3" fill="#6b7078" />
        ))}
        <polyline points={snit} fill="none" stroke="#1a1a1a" strokeWidth="3" />
        {rækker.map((x, i) => (
          <text key={x.noegle} x={X(i)} y={H + 12} fontSize="9" textAnchor="middle" fill="#4a4a4a">
            {kortDato(x.dato)}
          </text>
        ))}
      </svg>
      <table className="kun-skaermlaeser">
        <caption>{NAVN[faktor]}</caption>
        <tbody>
          {rækker.map((x, i) => (
            <tr key={x.noegle}>
              <th scope="row">{kortDato(x.dato)}</th>
              <td>{fortegn(x.faktorer[faktor], d)}</td>
              <td>{m[i] === null ? '' : fortegn(m[i] as number, d)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Soejler({ rækker }: { rækker: GemtAften[] }) {
  const U = T.udvikling;
  const tal_ = rækker.map((x) => fejlGrupper(x.noter));
  if (tal_.every((g) => GRUPPER.every((k) => g[k] === 0))) return <p>{U.ingenNotater}</p>;
  return (
    <>
      <p className="hint">{U.aarsagForklaring}</p>
      <ul className="soejler">
        {rækker.map((x, i) => (
          <li key={x.noegle}>
            <span className="soejle-dato">{kortDato(x.dato)}</span>
            <span className="soejle">
              {GRUPPER.filter((g) => tal_[i][g] > 0).map((g) => (
                <span key={g} title={`${T.laering.grupper[g]} ${tal_[i][g]}`} style={{ flex: tal_[i][g], background: FARVE[g].bg, color: FARVE[g].fg }}>
                  {tal_[i][g]}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <div className="soejle-forklaring">
        {GRUPPER.map((g) => (
          <span key={g}>
            <span className="soejle-prik" style={{ background: FARVE[g].bg }} aria-hidden="true" />
            {T.laering.grupper[g]}
          </span>
        ))}
      </div>
    </>
  );
}

/** Point tabt på fejl og på uheld pr. aften (SPEC-postmortem-6-kortdom.md), for spil med vurderede kort. */
function DommeOverAftener({ rækker }: { rækker: GemtAften[] }) {
  const K = T.kortdom;
  const linjer = rækker.flatMap((x) => {
    const spil = Object.values(x.noter).filter((n) => Array.isArray(n.domme));
    if (!spil.length) return [];
    const tael = domTal(spil.flatMap((n) => n.domme!));
    return [{ x, fejl: tael.fejl.point, uheld: tael.uheld.point, spil: spil.length }];
  });
  if (!rækker.length) return null;
  return (
    <section className="kort" aria-labelledby="h-domme">
      <h2 id="h-domme">{K.udvikling}</h2>
      {linjer.length === 0 ? (
        <p>{K.udviklingIngen}</p>
      ) : (
        <>
          <p className="hint">{K.udviklingTekst}</p>
          <ul className="kfk-kostede">
            {linjer.map(({ x, fejl, uheld, spil }) => (
              <li key={x.noegle}>
                <span>
                  <strong>{kortDato(x.dato)}</strong>: {K.udviklingLinje(tal(fejl, 1), tal(uheld, 1), spil)} {T.udvikling.enhed[x.form]}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/**
 * Udvikling (`#/udvikling`, SPEC-postmortem-2b-spilnotater.md, del 3; mock-up 7): kurve pr. faktor, årsagsgrupper pr. aften
 * og træningsmærker med gennemsnittet før og efter. Regnet af de gemte aftener; intet sendes til serveren.
 */
export function Udvikling({ tilbage }: { tilbage: string }) {
  const U = T.udvikling;
  const [alle] = useState(() => hentAftener());
  const [mærker, setMærker] = useState(() => traeningsmaerker());
  const antalPar = alle.filter((x) => x.form === 'par').length;
  const [form, setForm] = useState<Form>(antalPar >= alle.length - antalPar ? 'par' : 'hold');
  const [makker, setMakker] = useState<string | null>(null);
  const [åben, setÅben] = useState(false);
  const [datoFelt, setDatoFelt] = useState(() => new Date().toISOString().slice(0, 10));
  const [valg, setValg] = useState(U.traenere[0]);
  const [egen, setEgen] = useState('');
  const [status, setStatus] = useState('');

  const navne = makkere(alle, form);
  const rækker = udvalg(alle, form, makker && navne.includes(makker) ? makker : null);
  const enhed = U.enhed[form];

  function gem() {
    const ok = tilfoejTraening({ dato: datoFelt, navn: valg === U.andet ? egen : valg });
    setStatus(ok ? U.gemtBesked : U.ikkeGemt);
    if (ok) {
      setMærker(traeningsmaerker());
      setÅben(false);
      setEgen('');
    }
  }

  return (
    <>
      <TopBar foraelder={tilbage === FORAELDRE.aften.href ? FORAELDRE.aften : FORAELDRE.start} side={U.titel} />
      <Side>
        <div className="hoved">
          <h1 tabIndex={-1}>{U.titel}</h1>
          {alle.length > 0 && <p className="hint">{U.undertitel(rækker.length, U.form[form])}</p>}
        </div>

        {alle.length === 0 ? (
          <p className="kort">{U.ingenAftener}</p>
        ) : (
          <>
            <div className="udv-filtre">
              <div role="group" aria-label={U.vaelgForm} className="chips">
                {(['par', 'hold'] as const).map((f) => (
                  <button key={f} type="button" aria-pressed={form === f} onClick={() => { setForm(f); setMakker(null); }}>
                    {U.form[f]}
                  </button>
                ))}
              </div>
              {navne.length > 0 && (
                <div role="group" aria-label={U.makkerGruppe} className="chips">
                  <button type="button" aria-pressed={makker === null} onClick={() => setMakker(null)}>
                    {U.alle}
                  </button>
                  {navne.map((n) => (
                    <button key={n} type="button" aria-pressed={makker === n} onClick={() => setMakker(n)}>
                      {n}
                    </button>
                  ))}
                </div>
              )}
              <p className="note">{U.makkerHjaelp}</p>
            </div>

            <section className="kort" aria-labelledby="h-kurver">
              <h2 id="h-kurver">{U.faktorTitel}</h2>
              {rækker.length < MINDST ? (
                <p>{U.faerreEnd(MINDST, rækker.length)}</p>
              ) : (
                <>
                  <p className="hint">{U.faktorForklaring[form]}</p>
                  {FAKTORER.map((f) => (
                    <Kurve key={f} faktor={f} rækker={rækker} />
                  ))}
                  <p className="note">{U.stoej}</p>
                </>
              )}
            </section>

            <section className="kort" aria-labelledby="h-aarsager">
              <h2 id="h-aarsager">{U.aarsagTitel}</h2>
              <Soejler rækker={rækker} />
            </section>
          </>
        )}

        <DommeOverAftener rækker={rækker} />

        <section className="kort" aria-labelledby="h-traening">
          <h2 id="h-traening">{U.traeningTitel}</h2>
          {mærker.length === 0 && <p>{U.traeningIngen}</p>}
          <ul className="traening-liste">
            {mærker.map((m) => (
              <li key={`${m.dato}-${m.navn}`}>
                <span>
                  <strong>{kortDato(m.dato)}</strong> · {U.maerkeTekst(m.navn)}
                </span>
                <button type="button" className="sekundaer" aria-label={U.fjernLabel(m.navn, kortDato(m.dato))} onClick={() => { fjernTraening(m); setMærker(traeningsmaerker()); }}>
                  {U.fjern}
                </button>
              </li>
            ))}
          </ul>

          {!åben ? (
            <button type="button" className="sekundaer" onClick={() => setÅben(true)}>
              {U.tilfoej}
            </button>
          ) : (
            <div role="group" aria-label={U.tilfoejTitel} className="traening-form">
              <label className="notat-felt">
                <span>{U.dato}</span>
                <input type="date" value={datoFelt} onChange={(e) => setDatoFelt(e.target.value)} />
              </label>
              <label className="notat-felt">
                <span>{U.hvad}</span>
                <select value={valg} onChange={(e) => setValg(e.target.value)}>
                  {[...U.traenere, U.andet].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              {valg === U.andet && (
                <label className="notat-felt">
                  <span>{U.andetFelt}</span>
                  <input type="text" value={egen} onChange={(e) => setEgen(e.target.value)} />
                </label>
              )}
              <div className="traening-knapper">
                <button type="button" className="sekundaer" onClick={() => setÅben(false)}>
                  {U.fortryd}
                </button>
                <button type="button" className="primaer" onClick={gem}>
                  {U.gemMaerke}
                </button>
              </div>
            </div>
          )}

          {mærker.map((m) => {
            const r = (['meldinger', 'spilfoering', 'modspil'] as Faktor[]).map((f) => [f, foerEfter(rækker, m, f)] as const);
            const ok = r.every(([, x]) => x);
            return (
              <div key={`fe-${m.dato}-${m.navn}`} className="foer-efter" role="group" aria-label={U.foerEfterTitel(kortDato(m.dato))}>
                <strong>{U.foerEfterTitel(kortDato(m.dato))}</strong>
                {!ok ? (
                  <p className="hint">{U.foerEfterForst(MINDST)}</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <td />
                        <th scope="col">{U.foer(r[0][1]!.antalFoer)}</th>
                        <th scope="col">{U.efter(r[0][1]!.antalEfter)}</th>
                        <th scope="col">{U.forskel}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.map(([f, x]) => (
                        <tr key={f}>
                          <th scope="row">{NAVN[f]}</th>
                          <td>{fortegn(x!.foer)}</td>
                          <td>{fortegn(x!.efter)}</td>
                          <td>
                            <strong>{fortegn(x!.forskel)}</strong> {enhed}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <span className="hint">{U.retningNote}</span>
              </div>
            );
          })}
          <p className="status" aria-live="polite">
            {status}
          </p>
        </section>

        <div className="del-knapper udv-links">
          <a className="del-knap" href="#/aftener">
            {U.mineAftener}
          </a>
          <a className="del-knap" href="#/laering">
            {U.laering}
          </a>
        </div>
      </Side>
      <Sidefod />
    </>
  );
}
