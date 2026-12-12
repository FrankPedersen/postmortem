import { useState } from 'react';
import { eksporter, erGemt, gemAftenen, makkerVedAften } from '../lager-aftener';
import { T } from '../tekster';
import type { Analyse } from '../typer';

/** Henter en fil med teksten i browseren (til "Gem en kopi"). */
export function hentFil(navn: string, tekst: string): void {
  const url = URL.createObjectURL(new Blob([tekst], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = navn;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const filNavn = () => `postmortem-aftener-${new Date().toISOString().slice(0, 10)}.json`;

/**
 * "Gem aftenen" og "Gem en kopi" på aftenens oversigt (SPEC-postmortem-2b-spilnotater.md, afsnit 2), med links til
 * "Aftenens læring" og "Mine aftener". Appen gemmer kun det, brugeren trykker på.
 */
export function GemAftenen({ a }: { a: Analyse }) {
  const A = T.aftener;
  const [status, setStatus] = useState('');
  const [gemt, setGemt] = useState(() => erGemt(a));
  const [makker, setMakker] = useState(() => makkerVedAften(a));
  return (
    <section className="kort gem-aftenen" aria-labelledby="h-gem">
      <p className="eyebrow" id="h-gem">{A.titelGem}</p>
      <label className="notat-felt">
        <span>{A.makker}</span>
        <input type="text" value={makker} maxLength={40} autoComplete="off" onChange={(e) => setMakker(e.target.value)} />
      </label>
      <p className="hint">{A.makkerHjaelp}</p>
      <div className="del-knapper" role="group" aria-label={A.titelGem}>
        <button
          type="button"
          className="del-knap"
          onClick={() => {
            const ok = gemAftenen(a, makker);
            setGemt(ok);
            setStatus(ok ? A.gemtBesked : A.ikkeGemtBesked);
          }}
        >
          {A.gem}
        </button>
        <button
          type="button"
          className="del-knap"
          onClick={() => {
            hentFil(filNavn(), eksporter());
            setStatus(A.kopiGemt);
          }}
        >
          {A.gemKopi}
        </button>
        <a className="del-knap" href="#/laering">
          {A.laering}
        </a>
        <a className="del-knap" href="#/aftener">
          {A.mine}
        </a>
        <a className="del-knap" href="#/udvikling">
          {A.udvikling}
        </a>
      </div>
      <p className="note">{gemt ? A.allerede : A.forklaring}</p>
      <p className="status" aria-live="polite">
        {status}
      </p>
    </section>
  );
}
