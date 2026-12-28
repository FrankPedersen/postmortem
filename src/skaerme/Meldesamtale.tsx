import { T } from '../tekster';
import type { Analyse, Spil } from '../typer';
import { Farver } from '../ui/Ramme';
import { ejerTekst, folder, overstikTekst, statusFelter } from '../vaerd';

/**
 * Kortet Meldesamtalen under bordet i analysevinduet (SPEC-postmortem-2a-vaerd-at-se-paa.md, afsnit 2, og
 * SPEC-postmortem-7-overskuelighed.md): FIT, UDGANG og SLEM som én række mærker og én lukket fold med facit, "Spørg
 * hinanden" (ved måske, fit "Nej", meldt uden dækning og fit "Ja" med en kontrakt uden for fittets farve og sans),
 * overstikket og hvem der ejede spillet. Uden meldesamtale (et svar fra før v2a) vises intet.
 */
export function MeldesamtaleKort({ a, s }: { a: Analyse; s: Spil }) {
  const m = s.spillet ? s.meldesamtale : null;
  if (!m) return null;
  const M = T.meldesamtale;
  const form = a.turnering.form;
  const ejer = ejerTekst(m);
  const punkter = folder(m, form, s);
  const antal = punkter.reduce((n, f) => n + f.spoerg.length, 0);
  return (
    <section className="kort meldesamtale" aria-labelledby="h-melde">
      <h2 id="h-melde">{M.titel}</h2>
      <ul className="melde-status">
        {statusFelter(m, form).map((f) => (
          <li key={f.felt} className={f.svar ?? 'ingen'}>
            {f.symbol && (
              <>
                <span className="melde-symbol" role="img" aria-label={f.ord}>
                  {f.symbol}
                </span>{' '}
              </>
            )}
            {M.maerke(f.navn, f.svar ? f.grund : f.ord)}
          </li>
        ))}
      </ul>
      <details className="melde-fold">
        <summary>{antal ? M.foldSpoerg(antal) : M.foldFacit}</summary>
        {punkter.map((f) => (
          <div key={f.felt} className="melde-punkt" data-felt={f.felt}>
            <h3>{f.titel}</h3>
            <p>{f.tekst}</p>
            {f.spoerg.length > 0 && (
              <ul className="spoerg">
                {f.spoerg.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
        <dl className="melde-linjer">
          <div>
            <dt>{M.overstik}</dt>
            <dd>{overstikTekst(m)}</dd>
          </div>
          <div className={ejer.detalje ? 'bred' : undefined}>
            <dt>{M.ejer}</dt>
            <dd>
              <strong>{ejer.hoved}</strong>
              {ejer.detalje && (
                <>
                  {' '}
                  <span className="ejer-detalje">
                    <Farver>{ejer.detalje}</Farver>
                  </span>
                </>
              )}
            </dd>
          </div>
        </dl>
      </details>
    </section>
  );
}
