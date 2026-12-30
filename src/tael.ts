/**
 * Besøgstal (SPEC-besoegstal.md): ét kort signal pr. skærm til sitets egen tæller i Azure, uden cookies. Kun stien,
 * første del af # og henviserens værtsnavn sendes; resten af adressen kommer aldrig med (heller ikke Post Mortems
 * link). Automatiske tjek, andre værter og en browser med fravalget fra /admin/ tælles ikke.
 * Samme regel som i Forsides assets/topbjaelke.js.
 */
export const TAELLER = 'https://kontraktbridge-tal.azurewebsites.net/hit';

export interface Signal { s: string; r: string; h?: string }

export function signal(sted: { pathname: string; hash: string }, henviser: string, medSkaerm: boolean): Signal {
  const s: Signal = { s: sted.pathname, r: henviser };
  const h = medSkaerm ? sted.hash.replace(/^#/, '').split(/[/?&=]/)[0] : '';
  if (h) s.h = h;
  return s;
}

/** `medSkaerm`: appens skærme ligger efter #, så hvert skift til en ny skærm tælles. */
export function tael(medSkaerm: boolean): void {
  if (location.hostname !== 'www.kontraktbridge.dk' || navigator.webdriver || !navigator.sendBeacon) return;
  try {
    if (localStorage.getItem('tael:nej')) return;
  } catch {
    // Ingen lagring: besøget tælles.
  }
  let henviser = '';
  try {
    if (document.referrer) henviser = new URL(document.referrer).hostname;
  } catch {
    // Ugyldig henviser.
  }
  let sidst: string | undefined;
  const send = () => {
    const nu = signal(location, henviser, medSkaerm);
    const skaerm = nu.h ?? '';
    if (skaerm === sidst) return;
    sidst = skaerm;
    navigator.sendBeacon(TAELLER, JSON.stringify(nu));
    henviser = location.hostname; // Kun den første skærm kom udefra.
  };
  send();
  if (medSkaerm) addEventListener('hashchange', send);
}
