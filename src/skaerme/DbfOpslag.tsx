import { useId, useState, type FormEvent } from 'react';
import { analysér, DBF_ANALYSE_KLAR, dbfListe, dbfRegnskab, erDbfNummer, type Fremdrift as Tal, type Raekke, type Resultat, type Underklub } from '../api';
import { gemDbfNummer, hentDbfNummer } from '../lager-dbf';
import { T } from '../tekster';
import { Fremdrift } from '../ui/Fremdrift';
import type { DbfListe } from '../typer';

const turneringsside = (id: string) => `https://medlemmer.bridge.dk/LookUpTURN.php?TurnID=${id}`;

const UNDERKLUB = (hovedklub: string) => `postmortem-underklub-${hovedklub}`;
const hentUnderklub = (hovedklub: string): string | null => {
  try {
    return sessionStorage.getItem(UNDERKLUB(hovedklub));
  } catch {
    return null;
  }
};
const gemUnderklub = (hovedklub: string, clubno: string) => {
  try {
    sessionStorage.setItem(UNDERKLUB(hovedklub), clubno);
  } catch {
    // Privat vindue: klubben spørges bare igen.
  }
};

/** Hvilken række der arbejdes på, og hvad den venter på: en fejl, eller at brugeren vælger underklub. */
interface Række {
  turnid: string;
  fejl?: string;
  vaelg?: { hovedklub: string; underklubber: Underklub[] };
  raekker?: Raekke[];
}

/** "Find aftenen med DBf-nummer" på startskærmen (SPEC-dbf-opslag.md): nummer ind, de ti seneste turneringer ud. */
export function DbfOpslag({ onSvar, klar = DBF_ANALYSE_KLAR }: { onSvar?: (url: string, r: Resultat) => void; klar?: boolean }) {
  const huskedeNr = hentDbfNummer();
  const [nr, setNr] = useState(huskedeNr);
  const [husk, setHusk] = useState(huskedeNr !== '');
  const [henter, setHenter] = useState(false);
  const [fejl, setFejl] = useState<string | null>(null);
  const [liste, setListe] = useState<DbfListe | null>(null);
  const [listeNr, setListeNr] = useState('');
  const [række, setRække] = useState<Række | null>(null);
  const [arbejder, setArbejder] = useState<string | null>(null);
  const [valgtKlub, setValgtKlub] = useState('');
  const [regner, setRegner] = useState(false);
  const [tal, setTal] = useState<Tal | null>(null);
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
    setListeNr(nr.trim());
    setRække(null);
  }

  /** Fra en række til analysen: finder linket til regnskabet og kører den almindelige analyse (højst én ad gangen). */
  async function analysér_(turnid: string, clubno?: string) {
    if (arbejder || !onSvar) return;
    const hovedklubSet = række?.vaelg?.hovedklub;
    setArbejder(turnid);
    setRække({ turnid });
    const r = await dbfRegnskab(listeNr, turnid, clubno ?? (hovedklubSet ? hentUnderklub(hovedklubSet) ?? undefined : undefined));
    if (r.type === 'vaelg') {
      const gemt = hentUnderklub(r.hovedklub);
      if (gemt && !clubno && r.underklubber.some((u) => u.clubno === gemt)) {
        setArbejder(null);
        return analysér_(turnid, gemt);
      }
      setValgtKlub('');
      setRække({ turnid, vaelg: { hovedklub: r.hovedklub, underklubber: r.underklubber } });
    } else if (r.type === 'raekker') {
      if (clubno && række?.vaelg) gemUnderklub(række.vaelg.hovedklub, clubno);
      setValgtKlub('');
      setRække({ turnid, raekker: r.raekker });
    } else if (r.type === 'fejl') {
      setRække({ turnid, fejl: r.tekst });
    } else {
      if (clubno && række?.vaelg) gemUnderklub(række.vaelg.hovedklub, clubno);
      await aabn(turnid, r.url);
    }
    setArbejder(null);
  }

  /** Kører den almindelige analyse af linket og giver svaret videre; en holdkamp giver valget af hold. */
  async function aabn(turnid: string, url: string) {
    setTal(null);
    setRegner(true);
    const a: Resultat = await analysér(url, undefined, setTal);
    setRegner(false);
    if (a.type === 'fejl') setRække({ turnid, fejl: a.tekst });
    else onSvar?.(url, a);
  }

  async function vaelgRaekke(turnid: string, url: string) {
    if (arbejder) return;
    setArbejder(turnid);
    setRække({ turnid });
    await aabn(turnid, url);
    setArbejder(null);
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
                      {klar && onSvar && !t.realbridge && /^\d+$/.test(t.turnid) && (
                        <button
                          type="button"
                          className="primaer lille"
                          disabled={arbejder !== null}
                          aria-label={T.dbf.analyserTil(t.turnering, t.dato)}
                          onClick={() => analysér_(t.turnid)}
                        >
                          {T.dbf.analyser}
                        </button>
                      )}
                      {arbejder === t.turnid && regner && <Fremdrift aktiv tal={tal} />}
                      {arbejder === t.turnid && !regner && (
                        <p className="status" role="status">
                          {T.dbf.finder}
                        </p>
                      )}
                      {række?.turnid === t.turnid && række.fejl && (
                        <p className="fejl" role="alert">
                          {række.fejl}
                        </p>
                      )}
                      {række?.turnid === t.turnid && række.vaelg && (
                        <div className="klubvalg">
                          <label className="eyebrow" htmlFor={`klub-${t.turnid}`}>
                            {T.dbf.klubSpm}
                          </label>
                          <select id={`klub-${t.turnid}`} value={valgtKlub} onChange={(e) => setValgtKlub(e.target.value)}>
                            <option value="" />
                            {række.vaelg.underklubber.map((u) => (
                              <option key={u.clubno} value={u.clubno}>
                                {u.navn}
                              </option>
                            ))}
                          </select>
                          <p className="hjaelp">{T.dbf.klubHjaelp}</p>
                          <button type="button" className="primaer lille" disabled={!valgtKlub || arbejder !== null} onClick={() => analysér_(t.turnid, valgtKlub)}>
                            {T.dbf.klubKnap}
                          </button>
                        </div>
                      )}
                      {række?.turnid === t.turnid && række.raekker && (
                        <div className="klubvalg">
                          <label className="eyebrow" htmlFor={`raekke-${t.turnid}`}>
                            {T.dbf.raekkeSpm}
                          </label>
                          <select id={`raekke-${t.turnid}`} value={valgtKlub} onChange={(e) => setValgtKlub(e.target.value)}>
                            <option value="" />
                            {række.raekker.map((r) => (
                              <option key={r.url} value={r.url}>
                                {r.navn}
                              </option>
                            ))}
                          </select>
                          <p className="hjaelp">{T.dbf.raekkeHjaelp}</p>
                          <button type="button" className="primaer lille" disabled={!valgtKlub || arbejder !== null} onClick={() => vaelgRaekke(t.turnid, valgtKlub)}>
                            {T.dbf.klubKnap}
                          </button>
                        </div>
                      )}
                      {/^\d+$/.test(t.turnid) && (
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
