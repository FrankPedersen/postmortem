import { useEffect, useState } from 'react';
import type { Fremdrift as Tal } from '../api';
import { T } from '../tekster';

/** Andelen i procent, eller null, når funktionen ikke har sagt noget endnu: der gættes ikke. */
export function andel(f: Tal | null): number | null {
  if (!f) return null;
  if (f.trin === 'hent') return 5;
  if (f.trin === 'dd') return 10;
  return f.spil && f.af ? Math.round(15 + (85 * (f.spil - 1)) / f.af) : null;
}

function tekst(f: Tal | null): string {
  if (f?.trin === 'hent') return T.fremdrift.hent;
  if (f?.trin === 'dd') return T.fremdrift.dd;
  if (f?.trin === 'spil' && f.spil && f.af) return T.fremdrift.spil(f.spil, f.af);
  return T.start.regner;
}

/** Bjælken, mens aftenen analyseres (SPEC-postmortem-4-fremdrift.md). Status-linjen står der altid, så den læses op. */
export function Fremdrift({ aktiv, tal }: { aktiv: boolean; tal: Tal | null }) {
  const [sek, setSek] = useState(0);
  useEffect(() => {
    if (!aktiv) return;
    setSek(0);
    const start = Date.now();
    const ur = setInterval(() => setSek(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(ur);
  }, [aktiv]);
  const pct = andel(tal);
  return (
    <div className="fremdrift">
      <p className="status" role="status">
        {aktiv ? tekst(tal) : ''}
      </p>
      {aktiv && (
        <>
          <div
            className={pct === null ? 'fremdrift-bane ukendt' : 'fremdrift-bane'}
            role="progressbar"
            aria-label={T.fremdrift.navn}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct ?? undefined}
          >
            <span style={pct === null ? undefined : { width: `${pct}%` }} />
          </div>
          <p className="fremdrift-tid" aria-hidden="true">
            {T.fremdrift.sekunder(sek)}
          </p>
        </>
      )}
    </div>
  );
}
