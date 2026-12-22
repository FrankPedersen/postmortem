/**
 * DBf-nummeret huskes kun, hvis brugeren selv sætter flueben ("Nummeret huskes i denne browser"), og kun i browserens
 * `localStorage` (SPEC-dbf-opslag.md, valg 3). Fjernes flueben, slettes nummeret. Intet sendes til serveren ved at huske.
 */
export const DBF_NOEGLE = 'postmortem-dbfnr';

export function hentDbfNummer(): string {
  try {
    const n = localStorage.getItem(DBF_NOEGLE) ?? '';
    return /^[0-9]{1,7}$/.test(n) ? n : '';
  } catch {
    return '';
  }
}

export function gemDbfNummer(n: string | null): void {
  try {
    if (n) localStorage.setItem(DBF_NOEGLE, n);
    else localStorage.removeItem(DBF_NOEGLE);
  } catch {
    // Privat vindue eller fuldt lager: nummeret huskes bare ikke.
  }
}
