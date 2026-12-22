import { useId, useState, type FormEvent } from 'react';
import { dbfListe, erDbfNummer } from '../api';
import { gemDbfNummer, hentDbfNummer } from '../lager-dbf';
import { T } from '../tekster';
import type { DbfListe } from '../typer';

const turneringsside = (id: string) => `https://medlemmer.bridge.dk/LookUpTURN.php?TurnID=${id}`;

/** "Find aftenen med DBf-nummer" på startskærmen (SPEC-dbf-opslag.md): nummer ind, de ti seneste turneringer ud. */
export function DbfOpslag() {
  const huskedeNr = hentDbfNummer();
  const [nr, setNr] = useState(huskedeNr);
  const [husk, setHusk] = useState(huskedeNr !== '');
  const [henter, setHenter] = useState(false);
  const [fejl, setFejl] = useState<string | null>(null);
  const [liste, setListe] = useState<DbfListe | null>(null);
  const felt = useId();
  const hjaelp = useId();
  const k = T.dbf.kolonner;

  async function send(e: FormEvent) {
    e.preventDefault();
    if (henter) return;
    setFejl(null);
    if (!erDbfNummer(nr)) {
      setFejl(T.dbf.fejl.ugyldigt);
      return;
    }
    setHenter(true);
    const r = await dbfListe(nr);
    setHenter(false);
    if (r.type === 'fejl') {
      setFejl(r.tekst);
      return;
    }
    gemDbfNummer(husk ? nr.trim() : null);
    setListe(r.liste);
  }

  function skiftHusk(til: boolean) {
    setHusk(til);
    // Fjernes fluebenet, slettes det huskede nummer med det samme.
    if (!til) gemDbfNummer(null);
  }

  return (
    <>
      <form className="kort formular dbf" onSubmit={send} noValidate aria-labelledby="h-dbf">
        <div className="kort-hoved">
          <h2 id="h-dbf">{T.dbf.titel}</h2>
          <span className="pille">{T.dbf.maerke}</span>
        </div>
        <p className="hjaelp">{T.dbf.intro}</p>
        <label className="eyebrow" htmlFor={felt}>
          {T.dbf.label}
        </label>
        <input
          id={felt}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={7}
          autoComplete="off"
          spellCheck={false}
          placeholder={T.dbf.pladsholder}
          value={nr}
          onChange={(e) => setNr(e.target.value)}
          aria-describedby={hjaelp}
          aria-invalid={fejl ? true : undefined}
        />
        <label className="afkryds">
          <input type="checkbox" checked={husk} onChange={(e) => skiftHusk(e.target.checked)} />
          <span>{T.dbf.husk}</span>
        </label>
        <p className="hjaelp" id={hjaelp}>
          {T.dbf.huskHjaelp}
        </p>
        {fejl && (
          <p className="fejl" role="alert">
            {fejl}
          </p>
        )}
        <button className="primaer" type="submit" disabled={henter}>
          {T.dbf.knap}
        </button>
        {henter && (
          <p className="status" role="status">
            {T.dbf.henter}
          </p>
        )}
      </form>

      {liste && (
        <section className="kort dbf-liste" aria-labelledby="h-dbf-liste">
          <div className="kort-hoved">
            <h2 id="h-dbf-liste">{T.dbf.listeTitel}</h2>
            <span className="pille">{T.dbf.handicap(liste.handicap)}</span>
          </div>
          <div className="tabelrul">
            <table className="dbf-tabel">
              <thead>
                <tr>
                  <th>{k.dato}</th>
                  <th>{k.turnering}</th>
                  <th>{k.klub}</th>
                  <th className="tal">{k.aendring}</th>
                  <th className="tal">{k.handicap}</th>
                  <th>{k.handling}</th>
                </tr>
              </thead>
              <tbody>
                {liste.turneringer.map((t) => (
                  <tr key={t.turnid}>
                    <td data-l={k.dato}>{t.dato}</td>
                    <td data-l={k.turnering}>{t.turnering}</td>
                    <td data-l={k.klub}>{t.klub}</td>
                    <td className="tal" data-l={k.aendring}>
                      {t.aendring}
                    </td>
                    <td className="tal" data-l={k.handicap}>
                      {t.handicap}
                    </td>
                    <td className="hand">
                      {/\d+/.test(t.turnid) && (
                        <a
                          className="sekundaer lille"
                          href={turneringsside(t.turnid)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={T.dbf.seTurneringTil(t.turnering, t.dato)}
                        >
                          {T.dbf.seTurnering}
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hjaelp">{T.dbf.note}</p>
        </section>
      )}
    </>
  );
}
