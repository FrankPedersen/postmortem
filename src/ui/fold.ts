import { useLayoutEffect, useRef } from 'react';

/**
 * Sidefodens grupper: foldet sammen under 1000 px og åbne som kolonner fra 1000 px. HTML'en har dem åbne, så alle links
 * kan nås uden `matchMedia` (testene). Samme opførsel som assets/footer.js i Forside.
 */
export function useFold<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const bred = window.matchMedia?.('(min-width: 1000px)');
    if (!bred) return;
    const saet = () =>
      ref.current?.querySelectorAll('details').forEach((d) => {
        d.open = bred.matches;
        const titel = d.querySelector('summary');
        if (titel) titel.tabIndex = bred.matches ? -1 : 0;
      });
    saet();
    bred.addEventListener('change', saet);
    return () => bred.removeEventListener('change', saet);
  }, []);
  return ref;
}
