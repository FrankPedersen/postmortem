import { kontrakt, kort } from '../format';
import { spilplan } from '../spilplan';
import { T } from '../tekster';
import type { Spil } from '../typer';
import { Farver } from '../ui/Ramme';
import { Raad } from './Raad';

/**
 * Kortet "Sådan spilles den" eller, når parret var i modspil, "Sådan forsvares den" (SPEC-postmortem-7-overskuelighed.md):
 * den bedste linje med åbne kort som få linjer med et teknikmærke, stikregnskabet og udspillets pris. De tidligere
 * rådskort ligger i folden "Stik for stik". Uden en hel linje vises rådene alene (de siger selv, hvis de ikke kunne regnes).
 */
export function SpilPlan({ s }: { s: Spil }) {
  const plan = spilplan(s);
  if (!plan) return <Raad spil={s} />;
  const P = T.plan;
  return (
    <section className="kort plan" aria-labelledby="h-plan">
      <div>
        <h2 id="h-plan">{plan.modspil ? P.titelModspil : P.titel}</h2>
        <p className="hint">
          <Farver>{P.under(kontrakt(s.kontrakt!), T.plads[s.spilfoerer!], kort(s.linje![0].kort[0]), plan.stik)}</Farver>
        </p>
      </div>
      <ol className="plan-linjer">
        {plan.linjer.map((l) => (
          <li key={l.tekst}>
            <span className="plan-tag">{P.tag[l.tag]}</span>{' '}
            <span>
              <Farver>{l.tekst}</Farver>
            </span>
          </li>
        ))}
      </ol>
      <p className="plan-regnskab">{plan.regnskab}</p>
      {plan.udspil && (
        <p className="plan-udspil">
          <Farver>{plan.udspil}</Farver>
        </p>
      )}
      <p className="note">{P.forbehold}</p>
      <details className="melde-fold plan-fold">
        <summary>{P.fold}</summary>
        <Raad spil={s} />
      </details>
    </section>
  );
}
