import { useState } from 'react';
import { dato, decimaler, kontrakt, medFortegn, tal } from '../format';
import { T } from '../tekster';
import type { Analyse, Maerke, Spil, VaelgSvar } from '../typer';
import { FAKTORER } from '../typer';
import { ALLE_MAERKER, MODSPILS_MOENSTRE, faktorSum, heldDele, holdNavn, maerke, modpartenGav, resultatArt, spilSum, tagetVedBordet, teknikMaerker, teknikTekst, udspilTekst } from '../udledt';
import { InfoKnap, PointInfo, useInfo } from '../ui/Info';
import { Farver, FORAELDRE, Side, Sidefod, TopBar } from '../ui/Ramme';
import type { Valg } from '../vaerd';
import { DelAftenen } from './Del';
import { GemAftenen } from './GemAftenen';
import { Udskrift } from './Udskrift';
import { VaerdKort } from './Vaerd';

/** Linjen for et spil i listen: "S 4♠ · udspil ♣B · 10 stik · +620". */
function spilLinje(s: Spil) {
  if (!s.spillet) return s.point !== null ? T.aften.justeret : T.aften.ikkeSpillet;
  if (s.kontrakt === 'Pas' || !s.spilfoerer) return `${T.aften.pasLinje} · ${medFortegn(s.score ?? 0)}`;
  const k = kontrakt(s.kontrakt!);
  const plads = T.pladsKort[s.spilfoerer];
  const udspil = udspilTekst(s);
  return udspil
    ? T.aften.linje(plads, k, udspil, s.stik!, medFortegn(s.score!))
    : T.aften.linjeUdenUdspil(plads, k, s.stik!, medFortegn(s.score!));
}

/** Skærm 3, aftenens oversigt (`#/aften`). */
export function Aften({ svar, vaelg }: { svar: Analyse; vaelg?: VaelgSvar }) {
  const [filter, setFilter] = useState<'alle' | 'tabte' | 'vaerd' | Maerke>('alle');
  // SPEC-postmortem-2a: valget under Udskriv ("Spil værd at se på" eller "Alle spil") styrer udskriften.
  const [udskrivValg, setUdskrivValg] = useState<Valg>('vaerd');
  const a = svar;
  const form = a.turnering.form;
  const antal = a.spil.length;
  const tabte = a.spil.filter((s) => (spilSum(s) ?? 0) < 0);
  // Vindue 1b: spillene med hvert mærke. Et svar fra før vindue 1b har ikke teknikker; så vises hverken kort eller filtre.
  const MAERKER: Maerke[] = ALLE_MAERKER;
  const med = (m: Maerke) => a.spil.filter((s) => teknikMaerker(s).some((x) => x.navn === m));
  // Filteret "Værd at se på" viser de 8 på listen i spillenes rækkefølge.
  const værd = a.spil.filter((s) => a.vaerdAtSePaa?.liste.includes(s.nummer));
  const vist = filter === 'alle' ? a.spil : filter === 'tabte' ? tabte : filter === 'vaerd' ? værd : med(filter);
  // SPEC-postmortem-7-overskuelighed.md: tre ens felter med tallet øverst; teknikkerne står på deres egen række.
  const FELTER: ['alle' | 'vaerd' | 'tabte', string, number][] = [
    ['alle', T.aften.alle, antal],
    ...(a.vaerdAtSePaa ? ([['vaerd', T.vaerd.filter, værd.length]] as ['vaerd', string, number][]) : []),
    ['tabte', T.aften.tabte, tabte.length],
  ];
  const taget = tagetVedBordet(a);
  const ingenTeknik = MAERKER.every((m) => med(m).length === 0);
  const iAlt = faktorSum(a.faktorer);
  const størst = Math.max(...FAKTORER.map((f) => Math.abs(a.faktorer[f])), 1);
  const enhed = T.aften.enhed[form];
  const retning = a.deltager.retning ? T.retning[a.deltager.retning] : '';
  const navn = holdNavn(a, vaelg);
  const held = heldDele(a);
  // Parpoint med én decimal som bridge.dk (SPEC-postmortem-1d-point.md); imp er heltal.
  const d = decimaler(form);
  const info = useInfo();

  return (
    <>
      <TopBar foraelder={FORAELDRE.start} side={T.krumme.aften} />
      <Side>
        <div className="hoved">
          <span className="eyebrow">
            {T.aften.form[form]} · {T.aften.skala[a.turnering.skala]} · {dato(a.turnering.dato)}
          </span>
          <h1 tabIndex={-1}>{a.turnering.navn}</h1>
          <p className="resultat">
            {form === 'par' ? (
              <>
                {T.aften.par(a.deltager.nummer ?? 0, antal)}
                <strong>{tal(a.resultat.procent ?? 0)} %</strong>
                {T.aften.parPoint(tal(a.resultat.point ?? 0, d), tal(a.resultat.top ?? 0, d))}
              </>
            ) : (
              <>
                {navn ? T.aften.hold(navn, a.deltager.bord ?? 0, retning, antal) : T.aften.holdUdenNavn(a.deltager.bord ?? 0, retning, antal)}
                <strong>{T.aften.imp(medFortegn(a.resultat.imp ?? 0))}</strong>
                {T.aften.modAndetBord}
              </>
            )}
          </p>
        </div>

        {a.vaerdAtSePaa && (
          <>
            <DelAftenen a={a} valg={udskrivValg} setValg={setUdskrivValg} />
            <VaerdKort a={a} />
          </>
        )}

        <GemAftenen a={a} />

        <section className="kort" aria-labelledby="h-faktorer">
          <div className="kort-hoved">
            <div className="titel-med-info">
              <h2 id="h-faktorer">{T.aften.faktorTitel}</h2>
              <InfoKnap info={info} label={T.pointInfo.label} />
            </div>
            <span className="hint">{T.aften.faktorEnhed[form]}</span>
          </div>
          <PointInfo info={info} form={form} />
          <ul className="faktorer">
            {FAKTORER.map((f) => {
              const v = a.faktorer[f];
              const bredde = `${(Math.abs(v) / størst) * 50}%`;
              const art = f === 'held' ? 'held' : v < 0 ? 'miss' : 'ok';
              return (
                <li key={f}>
                  <span className="navn">{T.faktor[f]}</span>{' '}
                  <span className="bjaelke" aria-hidden="true">
                    <span className={`fyld ${art} ${v < 0 ? 'venstre' : 'hoejre'}`} style={{ width: bredde }} />
                  </span>{' '}
                  <span className={`vaerdi ${art}`}>{medFortegn(v, d)}</span>
                </li>
              );
            })}
            <li className="held-del">
              <ul className="held-dele" aria-label={T.aften.heldTitel}>
                {(['spil', 'udspil', 'borde'] as const).map((k) => (
                  <li key={k}>
                    <strong>{medFortegn(held[k], d)}</strong> <span>{T.aften.held[k]}</span>
                  </li>
                ))}
              </ul>
              <p className="note">{T.aften.heldNote[form]}</p>
            </li>
            <li className="i-alt">
              <span className="navn">{T.aften.iAlt[form]}</span>{' '}
              <span className="vaerdi">{medFortegn(iAlt, d)}</span>
            </li>
          </ul>
          <div className="forbedring">
            <span className="eyebrow">{T.aften.stoersteTitel}</span>
            <p>
              {a.stoersteForbedring
                ? T.aften.stoerste[a.stoersteForbedring](tal(-a.faktorer[a.stoersteForbedring], d), enhed)
                : T.aften.stoerste.ingen}
            </p>
          </div>
          <p className="note">{T.aften.note}</p>
        </section>

        {a.teknikker && !ingenTeknik && (
          <section className="kort" aria-labelledby="h-teknikker">
            <div className="kort-hoved">
              <h2 id="h-teknikker">{T.teknik.kortTitel}</h2>
              <span className="hint">{T.teknik.kortHint}</span>
            </div>
            <ul className="teknik-tal-liste">
              {MAERKER.filter((m) => !MODSPILS_MOENSTRE.includes(m) || med(m).length > 0).map((m) => (
                <li key={m} className={MODSPILS_MOENSTRE.includes(m) ? 'modspil' : undefined}>
                  <span className="navn">{T.teknik.navn[m]}</span>{' '}
                  <span className={med(m).length ? 'antal' : 'antal nul'}>{med(m).length}</span>
                </li>
              ))}
              {taget.af > 0 && (
                <li className="taget">
                  <span className="navn">{T.teknik.taget}</span>{' '}
                  <span className="tal">{T.teknik.tagetTal(taget.taget, taget.af)}</span>
                </li>
              )}
            </ul>
            <p className="note">{T.teknik.note}</p>
          </section>
        )}

        <section className="spillene" aria-labelledby="h-spillene">
          <h2 id="h-spillene">{T.aften.spillene}</h2>
          <div className="filtre" role="group" aria-label={T.aften.filtre}>
            <div className="filter-felter">
              {FELTER.map(([navn, tekst, n]) => (
                <button key={navn} type="button" className="filter-felt" aria-pressed={filter === navn} disabled={n === 0} onClick={() => setFilter(navn)}>
                  <span className="filter-antal">{n}</span> <span>{tekst}</span>
                </button>
              ))}
            </div>
            {a.teknikker && !ingenTeknik && (
              <div className="filter-teknik">
                <span className="hint">{T.aften.teknik}</span>
                {MAERKER.filter((m) => med(m).length > 0).map((m) => (
                  <button key={m} type="button" className="filter" aria-pressed={filter === m} onClick={() => setFilter(m)}>
                    {T.teknik.filter[m](med(m).length)}
                  </button>
                ))}
              </div>
            )}
          </div>
          <ol className="spil-liste" aria-labelledby="h-spillene">
            {vist.map((s) => {
              const m = maerke(s);
              const gav = modpartenGav(s);
              const art = resultatArt(a, s);
              return (
                <li key={s.nummer}>
                  <a className="spil-raekke" href={`#/spil/${s.nummer}`}>
                    <span className="spil-nr">{s.nummer}</span>{' '}
                    <span className="spil-midte">
                      <span className="spil-linje">
                        <Farver>{spilLinje(s)}</Farver>
                      </span>{' '}
                      {s.spillet && (
                        <span className="maerker">
                          {teknikMaerker(s).map(({ navn }) => (
                            <span className="teknik-maerke" key={navn}>
                              {teknikTekst(s, navn)}
                            </span>
                          ))}
                          <span className={`maerke ${m.art}`}>
                            <Farver>{m.tekst}</Farver>
                          </span>
                          {gav !== null && <span className="modparten-maerke">{T.aften.modparten(medFortegn(gav, d))}</span>}
                        </span>
                      )}
                    </span>{' '}
                    <span className={`spil-resultat ${art}`}>
                      {form === 'par' && s.point !== null ? (
                        // Procenten og parpointene for spillet (SPEC-postmortem-1d-point.md); scoren står i linjen.
                        <>
                          <span className="spil-procent">{tal(s.procent ?? 0)} %</span>{' '}
                          <span className="spil-point">{T.aften.spilPoint(tal(s.point, d))}</span>
                        </>
                      ) : !s.spillet ? (
                        ''
                      ) : (
                        medFortegn(s.point ?? 0)
                      )}
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </section>
      </Side>
      <Sidefod />
      {a.vaerdAtSePaa && <Udskrift a={a} valg={udskrivValg} />}
    </>
  );
}
