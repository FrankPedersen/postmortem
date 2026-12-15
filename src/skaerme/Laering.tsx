import { dato } from '../format';
import { noter } from '../lager-aftener';
import { aftaleTal, beslutningTal, fejlGrupper, GRUPPER, naesteGangListe, nyeAftaler, tomt } from '../notat';
import { T } from '../tekster';
import type { Analyse } from '../typer';
import { FORAELDRE, Side, Sidefod, TopBar } from '../ui/Ramme';

/**
 * "Aftenens læring" (`#/laering`, SPEC-postmortem-2b-spilnotater.md, afsnit 2; mock-up 6): næste gang gør vi …, hvor
 * fejlene lå, beslutning og resultat som 2×2 og aftenens nye aftaler. Regnet af aftenens notater.
 */
export function Laering({ svar }: { svar: Analyse }) {
  const L = T.laering;
  const n = noter(svar);
  const med = Object.values(n).filter((x) => !tomt(x)).length;
  const liste = naesteGangListe(n);
  const grupper = fejlGrupper(n);
  const aftaler = aftaleTal(n);
  const bt = beslutningTal(n);
  const aftalerNy = nyeAftaler(n);
  const vigtigste = liste.slice(0, 3);
  const oevrige = liste.slice(3);
  return (
    <>
      <TopBar foraelder={FORAELDRE.aften} side={L.titel} />
      <Side>
        <div className="hoved">
          <h1 tabIndex={-1}>{L.titel}</h1>
          <p className="hint">{L.undertitel(dato(svar.turnering.dato), med)}</p>
        </div>

        {med === 0 ? (
          <p className="kort">{L.ingenNotater}</p>
        ) : (
          <>
            <section className="kort" aria-labelledby="h-naeste">
              <h2 id="h-naeste">{L.naesteGang}</h2>
              {liste.length === 0 ? (
                <p>{L.ingenNaeste}</p>
              ) : (
                <>
                  <h3>{L.de3}</h3>
                  <ol className="laering-liste">
                    {vigtigste.map((p) => (
                      <li key={p.spil}>
                        {p.stjerne && <span aria-label={T.notat.stjerne}>★ </span>}
                        {p.tekst} <span className="hint">{L.spil(p.spil)}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="hint">{L.forklaring3}</p>
                  {oevrige.length > 0 && (
                    <>
                      <h3>{L.oevrige}</h3>
                      <ul className="laering-liste">
                        {oevrige.map((p) => (
                          <li key={p.spil}>
                            {p.tekst} <span className="hint">{L.spil(p.spil)}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </>
              )}
            </section>

            <section className="kort" aria-labelledby="h-fejl">
              <h2 id="h-fejl">{L.fejlTitel}</h2>
              <ul className="laering-grupper">
                {GRUPPER.map((g) => (
                  <li key={g}>
                    <span className="navn">{L.grupper[g]}</span>{' '}
                    {L.gruppeForklaring[g] && <span className="hint">({L.gruppeForklaring[g]})</span>}{' '}
                    <strong className="laering-tal">{grupper[g]}</strong>
                  </li>
                ))}
              </ul>
              <h3>{L.aftaleTitel}</h3>
              <ul className="laering-grupper">
                {(['klar', 'uklar', 'ingen'] as const).map((x) => (
                  <li key={x}>
                    <span className="navn">{T.notat.aftaler[x]}</span> <strong className="laering-tal">{aftaler[x]}</strong>
                  </li>
                ))}
              </ul>
            </section>

            <section className="kort" aria-labelledby="h-2x2">
              <h2 id="h-2x2">{L.beslutningTitel}</h2>
              <table className="laering-2x2">
                <thead>
                  <tr>
                    <td />
                    <th scope="col">{L.godt}</th>
                    <th scope="col">{L.dårligt}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">{L.rigtig}</th>
                    <td>{bt.rigtigGodt}</td>
                    <td>{bt.rigtigDaarligt}</td>
                  </tr>
                  <tr>
                    <th scope="row">{L.forkert}</th>
                    <td>{bt.forkertGodt}</td>
                    <td>{bt.forkertDaarligt}</td>
                  </tr>
                </tbody>
              </table>
              <p className="hint">{L.beslutningNote(bt.forkertDaarligt, bt.rigtigDaarligt)}</p>
            </section>

            <section className="kort" aria-labelledby="h-aftaler">
              <h2 id="h-aftaler">{L.nyeAftaler}</h2>
              {aftalerNy.length === 0 ? (
                <p>{L.ingenAftaler}</p>
              ) : (
                <ul className="laering-liste">
                  {aftalerNy.map((p) => (
                    <li key={p.spil}>
                      {p.tekst} <span className="hint">{L.spil(p.spil)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        <div className="del-knapper">
          <a className="del-knap" href="#/aftener">
            {L.alleAftaler}
          </a>
          <a className="del-knap" href="#/mail">
            {L.sendTilMakker}
          </a>
        </div>
      </Side>
      <Sidefod />
    </>
  );
}
