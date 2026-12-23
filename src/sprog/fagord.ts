/**
 * Husets fagord i dansk tekst (../CLAUDE.md, Husets ord). Listen er Fordelingstrænerens (src/sprog/fagord.ts); testen er
 * `src/test/sprog.test.tsx`. "i snit" (gennemsnit) er tilladt.
 */

export const IKKE_ORD: readonly { mønster: RegExp; husets: string }[] = [
  { mønster: /\bdobbelt(?:knib|kipn)[a-zæøå]*/gi, husets: 'dobbelt knibning' },
  // Knibning, ikke kipning (Franks valg 23. december 2026)
  { mønster: /(?<![#a-zæøå])(?!dobbeltk)[a-zæøå]*kipning[a-zæøå]*/gi, husets: 'knibning' },
  { mønster: /\b(?:kip(?:pe|per|pes|pet)?|knib(?:e|er|es)?)\b/gi, husets: 'knibning (som navneord)' },
  { mønster: /\bfald\s+eller\b|\bpå\s+fald\b|\bfald\s*=/gi, husets: 'toppe farven' },
  { mønster: /\bsnit(?:tet|ter|tene)?\b/gi, husets: 'knibning' },
  { mønster: /\bblindemand[a-zæøå]*/gi, husets: 'bordet' },
  { mønster: /\bden blinde\b/gi, husets: 'bordet' },
  { mønster: /\bbroer(?:ne)?\b/gi, husets: 'forbindelser, indgang' },
  { mønster: /\bHCP\b/g, husets: 'hp' },
  { mønster: /\bdobbeltton[a-zæøå]*/gi, husets: 'doubleton' },
  { mønster: /\bfittens?\b/gi, husets: 'fittet' },
  { mønster: /\ben\s+(?:\S+\s+)?(?:[0-9a-zæøå+]+-)*fit\b/gi, husets: 'et fit' },
  // "Indspil" står ikke på listen: fra vindue 1b bruger appen ordet om den særlige form for slutspil, hvor en modspiller
  // sættes ind (mærket Indspil muligt, Franks afgørelse 14. november 2026). Overbegrebet hedder stadig slutspil.
];

/** Alle "Ikke"-ord i en dansk tekst som "ordet (husets ord)". */
export function fund(tekst: string): string[] {
  const ud: string[] = [];
  for (const { mønster, husets } of IKKE_ORD) {
    for (const m of tekst.matchAll(mønster)) {
      if (m[0].toLowerCase() === 'snit' && /\bi\s+$/i.test(tekst.slice(Math.max(0, m.index - 3), m.index))) continue;
      ud.push(`${m[0]} (${husets})`);
    }
  }
  return ud;
}
