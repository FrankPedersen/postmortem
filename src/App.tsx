import { useEffect, useMemo, useRef, useState } from 'react';
import type { Resultat } from './api';
import { medKortForKort, type KortGemt } from './kortfaktorer';
import { gem, hent, type Tilstand } from './lager';
import { Aften } from './skaerme/Aften';
import { Aftener } from './skaerme/Aftener';
import { Holdvalg } from './skaerme/Holdvalg';
import { KortForKort } from './skaerme/KortForKort';
import { Laering } from './skaerme/Laering';
import { Mail } from './skaerme/Mail';
import { SpilVindue } from './skaerme/SpilVindue';
import { Udvikling } from './skaerme/Udvikling';
import { Start } from './skaerme/Start';

type Rute = { side: 'start' } | { side: 'hold' } | { side: 'aften' } | { side: 'mail' } | { side: 'laering' } | { side: 'aftener' } | { side: 'udvikling' } | { side: 'spil'; nummer: number } | { side: 'kort'; nummer: number };

/**
 * Adresserne: `#/` start, `#/hold` valg af hold, `#/aften` oversigten, `#/mail` vinduet til mailen, `#/laering` aftenens læring og `#/aftener` mine aftener
 * (SPEC-postmortem-2a-vaerd-at-se-paa.md, skærm 3), `#/spil/<nr>` analysevinduet og `#/kort/<nr>` Tast kortene (SPEC-postmortem-2c-kort-for-kort.md).
 */
export function læsRute(hash: string): Rute {
  const h = hash.replace(/^#/, '');
  if (h === '/hold') return { side: 'hold' };
  if (h === '/aften') return { side: 'aften' };
  if (h === '/mail') return { side: 'mail' };
  if (h === '/laering') return { side: 'laering' };
  if (h === '/aftener') return { side: 'aftener' };
  if (h === '/udvikling') return { side: 'udvikling' };
  const m = /^\/spil\/(\d+)$/.exec(h);
  if (m) return { side: 'spil', nummer: Number(m[1]) };
  const k = /^\/kort\/(\d+)$/.exec(h);
  if (k) return { side: 'kort', nummer: Number(k[1]) };
  return { side: 'start' };
}

function gåTil(hash: string, erstat = false) {
  if (erstat) {
    history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else window.location.hash = hash;
}

export function App() {
  const [tilstand, setTilstand] = useState<Tilstand | null>(() => hent());
  const [rute, setRute] = useState<Rute>(() => læsRute(window.location.hash));

  useEffect(() => {
    const skift = () => setRute(læsRute(window.location.hash));
    window.addEventListener('hashchange', skift);
    return () => window.removeEventListener('hashchange', skift);
  }, []);

  // En skærm uden det, den viser, går tilbage: aftenen og spillene kræver et svar, valget af hold en holdliste.
  const original = tilstand?.svar;
  // Med et tastet forløb (kort for kort) har spillet de nye faktorer; summen og aftenens point er de samme.
  const svar = useMemo(() => (original ? medKortForKort(original, tilstand?.kort) : undefined), [original, tilstand?.kort]);
  const kanKort = (nr: number) => !!original?.spil.some((s) => s.nummer === nr && s.spillet && s.kontrakt !== 'Pas' && s.spilfoerer && s.stik !== null);
  const mangler =
    (rute.side === 'hold' && !tilstand?.vaelg) ||
    ((rute.side === 'aften' || rute.side === 'mail' || rute.side === 'laering' || rute.side === 'spil' || rute.side === 'kort') && !svar) ||
    (rute.side === 'spil' && svar && !svar.spil.some((s) => s.nummer === rute.nummer)) ||
    (rute.side === 'kort' && svar && !kanKort(rute.nummer));
  const vis: Rute = mangler ? ((rute.side === 'spil' || rute.side === 'kort') && svar ? { side: 'aften' } : { side: 'start' }) : rute;

  useEffect(() => {
    if (mangler) gåTil(vis.side === 'aften' ? '#/aften' : '#/', true);
  }, [mangler, vis.side]);

  // Ved et skift af skærm står man øverst, og fokus flyttes til overskriften, så skærmlæseren læser den nye skærm.
  const nøgle = vis.side === 'spil' || vis.side === 'kort' ? `${vis.side}-${vis.nummer}` : vis.side;
  const sidste = useRef(nøgle);
  useEffect(() => {
    if (sidste.current === nøgle) return;
    sidste.current = nøgle;
    document.documentElement.scrollTop = 0;
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
  }, [nøgle]);

  function påSvar(url: string, r: Resultat) {
    if (r.type === 'vaelg') {
      const ny = { url, vaelg: r.svar };
      setTilstand(ny);
      gem(ny);
      gåTil('#/hold');
    } else if (r.type === 'analyse') {
      const ny = { url, vaelg: tilstand?.url === url ? tilstand.vaelg : undefined, svar: r.svar };
      setTilstand(ny);
      gem(ny);
      gåTil('#/aften');
    }
  }

  function gemKort(nr: number, g: KortGemt | null) {
    if (!tilstand) return;
    const kort = { ...tilstand.kort };
    if (g) kort[nr] = g;
    else delete kort[nr];
    const ny = { ...tilstand, kort };
    setTilstand(ny);
    gem(ny);
  }

  switch (vis.side) {
    case 'hold':
      return <Holdvalg key={tilstand!.url} url={tilstand!.url} vaelg={tilstand!.vaelg!} onSvar={påSvar} />;
    case 'aften':
      return <Aften svar={svar!} vaelg={tilstand?.vaelg} />;
    case 'mail':
      return <Mail svar={svar!} />;
    case 'laering':
      return <Laering svar={svar!} />;
    case 'udvikling':
      return <Udvikling tilbage={svar ? '#/aften' : '#/'} />;
    case 'aftener':
      return <Aftener tilbage={svar ? '#/aften' : '#/'} />;
    case 'spil':
      return <SpilVindue svar={svar!} nummer={vis.nummer} />;
    case 'kort':
      return <KortForKort key={vis.nummer} svar={svar!} original={original!} nummer={vis.nummer} gemt={tilstand?.kort?.[vis.nummer]} onGem={gemKort} />;
    default:
      return <Start url={tilstand?.url ?? ''} onSvar={påSvar} />;
  }
}
