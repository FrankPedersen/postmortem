import { useState } from 'react';
import { erGemt, gemNotat, noter } from '../lager-aftener';
import {
  AARSAGER,
  foreslaaAarsager,
  foreslaaBeslutning,
  naesteGang,
  type Aarsag,
  type Aftale,
  type Beslutning,
  type Notat,
} from '../notat';
import { T } from '../tekster';
import type { Analyse, Spil } from '../typer';
import { viSpillede, viVarIModspil } from '../udledt';
import { kortLinje, resultatTekst } from '../vaerd';
import { Farver } from '../ui/Ramme';

const BESLUTNINGER: Beslutning[] = ['rigtigGodt', 'rigtigDaarligt', 'forkertGodt', 'forkertDaarligt'];
const AFTALER: Aftale[] = ['klar', 'uklar', 'ingen'];
const ANTAL_PUNKTER = 5;

/** Det første punkt uden indhold; er alt udfyldt, det sidste. */
function førsteÅbne(n: Notat): number {
  if (!n.beslutning) return 1;
  if (!n.aftale) return 2;
  if (!n.aarsag) return 3;
  return 4;
}

/**
 * Spilnotatet i analysevinduet (SPEC-postmortem-2b-spilnotater.md, afsnit 1; mock-up 5): fem punkter, ét åbent ad
 * gangen, og udfyldte punkter foldes sammen til én linje. Alt skrives med det samme til browserens lager (eller til
 * kladden, når aftenen ikke er gemt). Intet sendes til serveren.
 */
export function NotatKort({ a, s, dyb, setDyb }: { a: Analyse; s: Spil; dyb: boolean; setDyb: (d: boolean) => void }) {
  const N = T.notat;
  const [notat, setNotat] = useState<Notat>(() => noter(a)[s.nummer] ?? {});
  const [aktiv, setAktiv] = useState(() => førsteÅbne(noter(a)[s.nummer] ?? {}));
  const gemt = erGemt(a);
  const hold = a.turnering.form === 'hold';
  const i = a.spil.findIndex((x) => x.nummer === s.nummer);
  const næste = a.spil[i + 1];

  if (!s.spillet) return null;

  function ret(patch: Partial<Notat>) {
    const ny = { ...notat, ...patch };
    setNotat(ny);
    gemNotat(a, s.nummer, ny);
  }

  const forslagBeslutning = foreslaaBeslutning(a, s);
  const forslagAarsager = foreslaaAarsager(s);
  const aarsager = AARSAGER.filter((x) => !(hold && x === 'matchpoint'));
  const aftaleÅben = notat.aftale === 'uklar' || notat.aftale === 'ingen';

  // Kun den tjekliste, der passer til spillet; et spil, der er meldt pas, har ingen.
  const tjek = viSpillede(s) ? N.tjekSpilleplan : viVarIModspil(s) ? N.tjekModspil : null;

  const resume: (string | null)[] = [
    `${kortLinje(s)} · ${resultatTekst(a, s)}`,
    notat.beslutning ? N.beslutningerKort[notat.beslutning] : null,
    notat.aftale ? N.aftaler[notat.aftale] : null,
    notat.aarsag ? N.aarsager[notat.aarsag] : null,
    naesteGang(notat) || null,
  ];

  const punkt = (n: number, indhold: React.ReactNode) => {
    const åben = aktiv === n;
    return (
      <li key={n} className={`notat-punkt${åben ? ' aaben' : ''}`}>
        <button type="button" className="notat-hoved" aria-expanded={åben} aria-controls={`notat-${n}`} onClick={() => setAktiv(n)}>
          <span className="notat-nr">{n + 1}</span>{' '}
          <span className="notat-navn">{N.punkter[n]}</span>{' '}
          <span className="notat-resume">
            {!åben && resume[n] ? <Farver>{resume[n]}</Farver> : åben ? N.punkt(n + 1, ANTAL_PUNKTER) : ''}
          </span>
        </button>
        {åben && (
          <div id={`notat-${n}`} className="notat-indhold">
            {indhold}
            {n < ANTAL_PUNKTER - 1 && (
              <button type="button" className="sekundaer notat-naeste" onClick={() => setAktiv(n + 1)}>
                {N.naeste}
              </button>
            )}
          </div>
        )}
      </li>
    );
  };

  const tekstfelt = (felt: 'melderMente' | 'makkerTroede' | 'nyAftale', label: string) => (
    <label className="notat-felt" key={felt}>
      <span>{label}</span>
      <textarea rows={2} value={notat[felt] ?? ''} onChange={(e) => ret({ [felt]: e.target.value })} />
    </label>
  );

  return (
    <section className="kort notat" aria-labelledby={`h-notat-${s.nummer}`}>
      <div className="kort-hoved">
        <h2 id={`h-notat-${s.nummer}`}>{N.titel}</h2>
        <div className="notat-valg" role="group" aria-label={N.titel}>
          <button type="button" aria-pressed={!dyb} onClick={() => setDyb(false)}>
            {N.hurtig}
          </button>
          <button type="button" aria-pressed={dyb} onClick={() => setDyb(true)}>
            {N.dyb}
          </button>
        </div>
      </div>
      <p className="hint">{dyb ? N.dybForklaring : N.hurtigForklaring}</p>
      <p className="note">{N.hjaelp}</p>
      {!gemt && <p className="note notat-kladde">{N.kladde}</p>}

      <ol className="notat-liste">
        {punkt(
          0,
          <p>
            <Farver>{`${kortLinje(s)} · ${resultatTekst(a, s)}`}</Farver> {N.udfyldtAfAppen}
          </p>,
        )}
        {punkt(
          1,
          <>
            <fieldset className="notat-radioer notat-firkant">
              <legend>{N.punkter[1]}</legend>
              {BESLUTNINGER.map((b) => (
                <label key={b}>
                  <input type="radio" name={`beslutning-${s.nummer}`} checked={notat.beslutning === b} onChange={() => ret({ beslutning: b })} />
                  <span>{N.beslutninger[b]}</span>
                </label>
              ))}
            </fieldset>
            <p className="hint">{forslagBeslutning ? N.forslag(N.beslutninger[forslagBeslutning].toLocaleLowerCase('da')) : N.ingenForslag}</p>
          </>,
        )}
        {punkt(
          2,
          <>
            <fieldset className="notat-radioer">
              <legend>{N.punkter[2]}</legend>
              {AFTALER.map((x) => (
                <label key={x}>
                  <input type="radio" name={`aftale-${s.nummer}`} checked={notat.aftale === x} onChange={() => ret({ aftale: x })} />
                  <span>{N.aftaler[x]}</span>
                </label>
              ))}
            </fieldset>
            <p className="hint">{N.aftaleForklaring}</p>
            {aftaleÅben && (
              <fieldset className="notat-aftalefelter">
                <legend>{N.aftalefelter.titel(N.aftaler[notat.aftale!].toLocaleLowerCase('da'))}</legend>
                {tekstfelt('melderMente', N.aftalefelter.melderMente)}
                {tekstfelt('makkerTroede', N.aftalefelter.makkerTroede)}
                {tekstfelt('nyAftale', N.aftalefelter.nyAftale)}
              </fieldset>
            )}
          </>,
        )}
        {punkt(
          3,
          <>
            <fieldset className="notat-radioer notat-aarsager">
              <legend>{N.punkter[3]}</legend>
              {aarsager.map((x: Aarsag) => (
                <label key={x}>
                  <input type="radio" name={`aarsag-${s.nummer}`} checked={notat.aarsag === x} onChange={() => ret({ aarsag: x })} />
                  <span>{N.aarsager[x]}</span>
                  {forslagAarsager.includes(x) && <span className="notat-forslag"> · {N.forslagMaerke}</span>}
                </label>
              ))}
            </fieldset>
            <p className="hint">{N.aarsagForklaring}</p>
          </>,
        )}
        {punkt(
          4,
          <>
            {dyb && tjek && (
              <div className="notat-tjek">
                <h3>{tjek.titel}</h3>
                <ul>
                  {tjek.punkter.map(([navn, spm]) => (
                    <li key={navn}>
                      <strong>{navn}:</strong> {spm}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <label className="notat-felt">
              <span>{N.naesteGangFelt}</span>
              <textarea rows={3} value={notat.naesteGang ?? ''} onChange={(e) => ret({ naesteGang: e.target.value })} />
            </label>
            <p className="hint">{N.naesteGangHjaelp}</p>
            <label className="notat-afkryds">
              <input type="checkbox" checked={!!notat.erAftale} onChange={(e) => ret({ erAftale: e.target.checked })} />
              <span>{N.erAftale}</span>
            </label>
            <label className="notat-afkryds">
              <input type="checkbox" checked={!!notat.stjerne} onChange={(e) => ret({ stjerne: e.target.checked })} />
              <span>{N.stjerne}</span>
            </label>
          </>,
        )}
      </ol>

      <div className="notat-bund">
        {næste && (
          <a className="primaer" href={`#/spil/${næste.nummer}`}>
            {N.gemOgNaeste}
          </a>
        )}
      </div>
    </section>
  );
}
