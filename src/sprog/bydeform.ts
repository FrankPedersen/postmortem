/**
 * Beskrivende form (husets regel i ../CLAUDE.md, Franks valg 30. oktober 2026): instruktioner og forklaringer skrives i
 * beskrivende form, ikke i bydeform. Knapper og links er undtaget. Ordlisten er Fordelingstrænerens
 * (src/sprog/bydeform.ts) plus forsidens og konventionstrænerens ord; testen er `src/test/sprog.test.tsx`.
 */

/** Udsagnsord i bydeform, der kan stå først i en dansk instruktion. "Pas" mangler med vilje: det er meldingen. */
export const BYDEFORMER: ReadonlySet<string> = new Set(
  `afbryd angiv annullér behold bemærk brug byg eksportér erstat find fjern flyt fold følg fortsæt gem gentag giv gruppér
  gå gæt hent hold husk importér indsæt kig kip klik kom kopiér kryds lad luk lås læg læs markér navngiv noter notér
  nulstil opdatér overskriv prøv regn ret ryd sammenlign se send sikr skift skriv slet slå spil spring start stop svar sæt
  tag tast tjek træk træn tryk tæl tænk udfyld udled undgå vent vis vælg vurdér øv åbn
  søg filtrér skjul lær spørg indtast bekræft tilføj vend afslut overvej meld byd dobl doble genmeld genåbn kæmp ofr
  kontrollér vær bliv gør glem sørg gennemgå lån sælg udskriv analysér kopier`.split(/\s+/),
);

/** Knapper og links, der bliver i bydeform. */
export const UNDTAGELSER: readonly (string | RegExp)[] = [
  'Analysér',
  // SPEC-dbf-opslag.md: knappen og linkene i DBf-opslaget.
  'Find turneringer',
  'Fortsæt',
  /^Analysér .+, \d{2}-\d{2}-\d{4}$/,
  'Find turnering med DBf-nummer',
  'Se turnering på bridge.dk',
  /^Se turnering på bridge\.dk: /,
  // Funktionens svar ved 429 og appens besked ved en netfejl, som "Prøv igen senere" i de andre repoer.
  'Prøv igen om lidt.',
  // SPEC-postmortem-2a-vaerd-at-se-paa.md: knapperne og linket til at dele aftenen og "Spørg hinanden", afsnittets navn
  // i specen (som navnene på opgaver og øvelser, fx "Spil den selv").
  // SPEC-postmortem-5-udspilsanalyse.md: knapperne på udspilsanalysen.
  'Stop',
  'Ret kravene',
  'Undersøg udspillet',
  // SPEC-postmortem-6-kortdom.md: knappen.
  'Vurdér kortene',
  'Udskriv',
  'Udskriv nu',
  'Kopiér',
  'Kopiér gennemgangen',
  'Åbn mail, og sæt ind',
  /^Vis alle \(\d+\)$/,
  'Vis færre',
  'Spørg hinanden',
  'Spørg hinanden:',
  // SPEC-postmortem-2b-spilnotater.md: knapperne til notater, lager, eksport og import.
  'Gem turneringen',
  'Gem en kopi',
  'Gem og næste spil',
  'Næste punkt',
  'Slet alt',
  'Ja, slet alt',
  'Fortryd',
  // SPEC-postmortem-2c-kort-for-kort.md: knapperne på Tast kortene.
  'Tast kortene',
  'Tast forløbet igen',
  'Regn kort for kort',
  'Prøv igen',
  'Kopiér aftalerne',
  /^Overskriv dem\b/,
  /^Slet turneringen\b/,
  'Send til makker',
  // SPEC-postmortem-2b, del 3: knapperne til træningsmærker.
  'Tilføj træningsmærke',
  'Gem mærket',
  /^Fjern\b/,
  // Den fælles topbjælkes knapper (../SPEC-navigation-og-layout.md, del 2), som på forsidens liste.
  'Åbn menuen',
  'Luk menuen',
];

/**
 * Tekster, der begynder med et af ordene, men ikke er bydeform: "Spil 7" er spillets navn, "Brug Bordresultater …" er
 * funktionens fejltekst (api/SVAR.md), og "Hold 1" er et holdnavn. "Spil værd at se på" er listens navn, og "spil 15, 20
 * …" og "spil" foran numrene i linjen med de uheldige er navneord (SPEC-postmortem-2a).
 */
export const FALSKE_TRÆF: readonly RegExp[] = [
  /^spil(?: \d+\b|$)/i,
  /^Spil værd at se på(?: \(\d+\))?$/i,
  /^Brug Bordresultater eller Personligt regnskab$/,
  /^Hold \d+\b/,
  /^Hold · imp$/,
  // Hold-up er et mærke og en teknik (vindue 3), ikke bydeform.
  /^Hold-up\b/i,
];

const PREFIX = /^[\s"'“„«(\[▶→←↓↑✓✗·•–—#*>-]*/;

const undtaget = (tekst: string) => {
  const t = tekst.trim();
  return UNDTAGELSER.some((u) => (typeof u === 'string' ? u === t : u.test(t)));
};

/** Sætningerne i en dansk tekst, der begynder med et udsagnsord i bydeform, også efter kolon og semikolon. */
export function bydeform(tekst: string): string[] {
  if (undtaget(tekst) || /^[a-zæøå-]+$/.test(tekst.trim())) return [];
  const ud: string[] = [];
  for (const led of tekst.split(/(?<=[.!?])(?<!\b(?:[Pp]r|[Cc]a|[Ff]x|[Kk]l|[Nn]r)\.)\s+|[:;]\**\s+|\n+/)) {
    const s = led.replace(PREFIX, '').trim();
    const første = s.match(/^[A-Za-zÆØÅæøåÉé]+/)?.[0];
    if (!første || !BYDEFORMER.has(første.toLowerCase())) continue;
    if (undtaget(s) || FALSKE_TRÆF.some((r) => r.test(led.trim()) || r.test(s))) continue;
    ud.push(s);
  }
  return ud;
}
