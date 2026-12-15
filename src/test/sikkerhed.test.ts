/**
 * Sikkerhedstest (SPEC-sikkerhed.md): appens egen kode må ikke indeholde mønstre, der åbner for XSS.
 * Reacts tekst-rendering escaper alt; derfor skal disse mønstre slet ikke bruges i src/.
 * Skal et af dem bruges, tilføjes filen og begrundelsen til UNDTAGELSER nedenfor, så ændringen ses i review.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROD = join(__dirname, '..', '..');
const KILDE = join(ROD, 'src');
const MOENSTRE: [string, RegExp][] = [
  ['eval()', /\beval\s*\(/],
  ['new Function()', /\bnew\s+Function\s*\(/],
  ['document.write', /\bdocument\.write(ln)?\s*\(/],
  ['innerHTML/outerHTML', /\.(inner|outer)HTML\b/],
  ['insertAdjacentHTML', /\binsertAdjacentHTML\b/],
  ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
  ['javascript:-adresse', /javascript\s*:/i],
  ['setTimeout/setInterval med tekst', /\bset(Timeout|Interval)\s*\(\s*['"`]/],
];
/** Filer (relativt til repoets rod) med en begrundet undtagelse. Tom, så længe ingen er nødvendig. */
const UNDTAGELSER: Record<string, string> = {};

function filer(mappe: string): string[] {
  return readdirSync(mappe).flatMap((n) => {
    const sti = join(mappe, n);
    if (statSync(sti).isDirectory()) return n === 'test' ? [] : filer(sti);
    return /\.(ts|tsx|js|jsx)$/.test(n) && !/\.test\./.test(n) ? [sti] : [];
  });
}

describe('sikkerhed: farlige mønstre i src/', () => {
  const alle = filer(KILDE);
  it('finder kildefiler', () => expect(alle.length).toBeGreaterThan(10));
  for (const [navn, moenster] of MOENSTRE) {
    it(`ingen ${navn}`, () => {
      const fund = alle
        .filter((f) => !(relative(ROD, f) in UNDTAGELSER))
        .filter((f) => moenster.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')))
        .map((f) => relative(ROD, f));
      expect(fund).toEqual([]);
    });
  }
});
