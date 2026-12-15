import { Fragment, useEffect, useRef, useState, type FocusEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { T } from '../tekster';
import DATA from '../topbjaelke.json';
import '../topbjaelke.css';

type Gruppe = 'traenere' | 'opslag';
type Punkt = { id: string; navn: { da: string }; href: string };

const SEKTION = DATA.sektioner.postmortem;

/** Forælderen i brødkrummen: et link til en anden skærm i appen. */
export type Foraelder = { href: string; navn: string };
/** Post Mortems forside og aftenens oversigt, de to forældre, skærmene har (spillet er forælder til Tast kortene). */
export const FORAELDRE = {
  start: { href: '#/', navn: SEKTION.navn.da },
  aften: { href: '#/aften', navn: T.krumme.aften },
} as const;

function Brand() {
  return (
    <a className="tb-brand" href="/" aria-label="7NT Kontraktbridge">
      <span className="tb-logo" aria-hidden="true">
        7NT
      </span>{' '}
      <span className="tb-navn">{T.brand}</span>
    </a>
  );
}

function Link({ p, klasse, valg }: { p: Punkt; klasse?: string; valg?: () => void }) {
  return (
    <a className={klasse} href={p.href} onClick={valg} aria-current={p.id === SEKTION.punkt ? 'page' : undefined}>
      {p.navn.da}
    </a>
  );
}

/**
 * Den fælles topbjælke på www.kontraktbridge.dk (../SPEC-navigation-og-layout.md, del 2d): samme markup, klasser og
 * opførsel som Forsides assets/topbjaelke.js, uden sprogknap, fordi Post Mortem kun findes på dansk. Stilen og listerne
 * er kopier af Forsides (src/topbjaelke.css og src/topbjaelke.json). Brødkrummen viser logoet, nærmeste forælder som
 * link og den aktuelle side; på Post Mortems forside er den aktuelle side Post Mortem selv.
 */
export function TopBar({ foraelder, side }: { foraelder?: Foraelder; side?: string }) {
  const [panel, setPanel] = useState<Gruppe | null>(null);
  const [menu, setMenu] = useState(false);
  const rod = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const knap = (g: Gruppe) => rod.current?.querySelector<HTMLButtonElement>(`[aria-controls="tb-panel-${g}"]`);

  const lukPanel = (fokus: boolean) => {
    if (fokus && panel) knap(panel)?.focus();
    setPanel(null);
  };
  const lukMenu = () => {
    setMenu(false);
    burger.current?.focus();
  };

  // Et klik uden for lukker panelet; rammer klikket intet, der selv kan få fokus, går fokus tilbage til knappen.
  useEffect(() => {
    if (!panel) return;
    const klik = (e: globalThis.MouseEvent) => {
      const mål = e.target as Element;
      if (knap(panel)?.contains(mål) || document.getElementById(`tb-panel-${panel}`)?.contains(mål)) return;
      lukPanel(!mål.closest?.('a, button, input, select, textarea, summary, [tabindex]'));
    };
    const tast = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      lukPanel(true);
    };
    document.addEventListener('click', klik);
    document.addEventListener('keydown', tast);
    return () => {
      document.removeEventListener('click', klik);
      document.removeEventListener('keydown', tast);
    };
  });

  // Menu-dialogen: fokus flytter til ✕ og bliver i dialogen, Esc lukker, og siden bagved ruller ikke.
  useEffect(() => {
    if (!menu) return;
    document.documentElement.style.overflow = 'hidden';
    dialog.current?.querySelector<HTMLElement>('.tb-luk')?.focus();
    const tast = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        lukMenu();
        return;
      }
      if (e.key !== 'Tab' || !dialog.current) return;
      const alle = [...dialog.current.querySelectorAll<HTMLElement>('a, button')];
      const først = alle[0];
      const sidst = alle[alle.length - 1];
      if (!dialog.current.contains(document.activeElement)) {
        e.preventDefault();
        først.focus();
      } else if (e.shiftKey && document.activeElement === først) {
        e.preventDefault();
        sidst.focus();
      } else if (!e.shiftKey && document.activeElement === sidst) {
        e.preventDefault();
        først.focus();
      }
    };
    // Et tryk uden for dialogen (på det mørklagte lag) lukker den.
    const klik = (e: globalThis.MouseEvent) => {
      if ((e.target as Element).classList.contains('tb-bag')) lukMenu();
    };
    document.addEventListener('keydown', tast);
    document.addEventListener('click', klik);
    return () => {
      document.documentElement.style.overflow = '';
      document.removeEventListener('click', klik);
      document.removeEventListener('keydown', tast);
    };
  }, [menu]);

  // Bliver vinduet bredt, er der ingen menu-dialog, og bliver det smalt, intet panel.
  useEffect(() => {
    const bred = window.matchMedia?.('(min-width: 1000px)');
    if (!bred) return;
    const skift = (m: MediaQueryListEvent) => (m.matches ? setMenu(false) : setPanel(null));
    bred.addEventListener('change', skift);
    return () => bred.removeEventListener('change', skift);
  }, []);

  // Et valg i panelet lukker det, og et valg i menu-dialogen til en adresse med # lukker den.
  const valgIPanel = () => lukPanel(true);
  const valgIMenu = (p: Punkt) => (p.href.includes('#') ? lukMenu : undefined);

  const gruppe = (id: Gruppe, indhold: ReactNode) => (
    <div
      className="tb-gruppe"
      onBlur={(e: FocusEvent) => {
        if (panel === id && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setPanel(null);
      }}
    >
      <button
        className="tb-knap"
        type="button"
        aria-expanded={panel === id}
        aria-controls={`tb-panel-${id}`}
        aria-current={SEKTION.gruppe === id ? 'true' : undefined}
        onClick={() => setPanel(panel === id ? null : id)}
      >
        {DATA.grupper[id].da}
        <span className="tb-pil" aria-hidden="true">
          ▾
        </span>
      </button>
      <div className={`tb-panel tb-panel-${id}`} id={`tb-panel-${id}`} hidden={panel !== id}>
        {indhold}
      </div>
    </div>
  );
  const liste = (punkter: Punkt[], klasse: string) => (
    <ul className={klasse}>
      {punkter.map((p) => (
        <li key={p.id}>
          <Link p={p} valg={valgIPanel} />
        </li>
      ))}
    </ul>
  );

  return (
    <div id="topbjaelke" data-sektion="postmortem" data-under={foraelder ? '' : undefined} ref={rod}>
      <nav className="tb-bar" aria-label={DATA.tekster.hovedmenu.da}>
        <nav className="tb-venstre" aria-label={DATA.tekster.braedkrumme.da}>
          <ol className="tb-krumme">
            <li className="tb-led">
              <Brand />
            </li>
            {foraelder && (
              <li className="tb-led tb-led-foraelder">
                <span className="tb-skille" aria-hidden="true">
                  /
                </span>
                <a className="tb-sektion" href={foraelder.href}>
                  {foraelder.navn}
                </a>
              </li>
            )}
            <li className="tb-led tb-led-nu">
              <span className="tb-skille" aria-hidden="true">
                /
              </span>
              <span className="tb-sektion" aria-current="page">
                {side ?? SEKTION.navn.da}
              </span>
            </li>
          </ol>
        </nav>
        <div className="tb-hoejre">
          {gruppe(
            'traenere',
            <>
              {DATA.omraader.map((o) => (
                <Fragment key={o.id}>
                  <div className="tb-omraade" id={`tb-omraade-${o.id}`}>
                    {o.navn.da}
                  </div>
                  <ul className="tb-liste" aria-labelledby={`tb-omraade-${o.id}`}>
                    {DATA.traenere
                      .filter((p) => p.omraade === o.id)
                      .map((p) => (
                        <li key={p.id}>
                          <Link p={p} valg={valgIPanel} />
                        </li>
                      ))}
                  </ul>
                </Fragment>
              ))}
              <div className="tb-panel-fod">
                <Link p={DATA.oversigt} klasse="tb-oversigt" valg={valgIPanel} />
              </div>
            </>,
          )}
          {gruppe('opslag', liste(DATA.opslag, 'tb-liste tb-lille'))}
          <Link p={DATA.omMig} klasse="tb-om" />
          <button
            className="tb-burger"
            type="button"
            ref={burger}
            aria-label={DATA.tekster.aabnMenu.da}
            aria-expanded={menu}
            aria-controls="tb-menu"
            onClick={() => {
              setPanel(null);
              setMenu(true);
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f2f3f4" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </nav>
      {createPortal(
        <>
          <div className="tb-bag" hidden={!menu} />
          <div className="tb-menu" id="tb-menu" ref={dialog} hidden={!menu} role="dialog" aria-modal="true" aria-label={DATA.tekster.menu.da}>
            <div className="tb-menu-top">
              <Brand />
              <div className="tb-menu-knapper">
                <button className="tb-luk" id="tb-luk" type="button" aria-label={DATA.tekster.lukMenu.da} onClick={lukMenu}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
            </div>
            <nav className="tb-menu-gruppe" aria-labelledby="tb-menu-traenere">
              <div className="tb-menu-titel" id="tb-menu-traenere">
                {DATA.grupper.traenere.da}
              </div>
              {DATA.omraader.map((o) => (
                <Fragment key={o.id}>
                  <div className="tb-omraade">{o.navn.da}</div>
                  {DATA.traenere
                    .filter((p) => p.omraade === o.id)
                    .map((p) => (
                      <Link key={p.id} p={p} valg={valgIMenu(p)} />
                    ))}
                </Fragment>
              ))}
              <Link p={DATA.oversigt} klasse="tb-oversigt" valg={valgIMenu(DATA.oversigt)} />
            </nav>
            <nav className="tb-menu-gruppe tb-lille" aria-labelledby="tb-menu-opslag">
              <div className="tb-menu-titel" id="tb-menu-opslag">
                {DATA.grupper.opslag.da}
              </div>
              {DATA.opslag.map((p) => (
                <Link key={p.id} p={p} valg={valgIMenu(p)} />
              ))}
            </nav>
            <div className="tb-menu-bund">
              <Link p={DATA.omMig} klasse="tb-menu-om" />
            </div>
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}

/**
 * Sidefoden som i Fordelingstræneren (src/ui/Footer.tsx) og på forsiden, med de samme lister som topbjælken. Alle
 * links er absolutte stier på www.kontraktbridge.dk.
 */
export function Sidefod() {
  const kolonne = (id: string, overskrift: string, links: { href: string; titel: string }[]) => (
    <nav className="site-footer-col" aria-labelledby={id}>
      <h2 id={id}>{overskrift}</h2>
      <ul>
        {links.map((l) => (
          <li key={l.href}>
            <a href={l.href}>{l.titel}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
  return (
    <footer className="site-footer">
      <div className="site-footer-top">
        {/* "Om mig og kontakt" brydes ikke: på en smal telefon står knappen på sin egen linje. */}
        <div className="site-footer-about" style={{ flexWrap: 'wrap' }}>
          <a className="site-footer-name" href="https://www.kontraktbridge.dk/">
            <span className="kb-logo" aria-hidden="true">
              7NT
            </span>
            {T.brand}
          </a>
          <p>{T.sidefod.om}</p>
          <a className="site-footer-cta" href="/om-mig/" style={{ whiteSpace: 'nowrap' }}>
            {T.sidefod.kontakt} <span className="site-footer-arrow" aria-hidden="true">→</span>
          </a>
        </div>
        <div className="site-footer-cols">
          {kolonne('sidefod-traenere', T.sidefod.traenere, T.sidefod.traenerLinks)}
          {kolonne('sidefod-opslag', T.sidefod.opslag, T.sidefod.opslagLinks)}
        </div>
      </div>
      <p className="site-footer-legal">
        {T.sidefod.legal}
        <span className="site-footer-legal-extra">{T.sidefod.legalEkstra}</span>
      </p>
    </footer>
  );
}

/** Farvesymbolerne i en tekst med rød farve til ♥ og ♦. */
export function Farver({ children }: { children: string }) {
  const dele = children.split(/([♠♥♦♣])/);
  return (
    <>
      {dele.map((d, i) =>
        d === '♥' || d === '♦' ? (
          <span key={i} className="roed">
            {d}
          </span>
        ) : d === '♠' || d === '♣' ? (
          <span key={i} className="sort">
            {d}
          </span>
        ) : (
          d
        ),
      )}
    </>
  );
}

/** En tekst med **fed** og `kode` fra tekster.ts. */
export function Markeret({ children }: { children: string }) {
  const dele = children.split(/(\*\*[^*]+\*\*|`[^`]+`)/);
  return (
    <>
      {dele.map((d, i) =>
        d.startsWith('**') ? <strong key={i}>{d.slice(2, -2)}</strong> : d.startsWith('`') ? <code key={i}>{d.slice(1, -1)}</code> : d,
      )}
    </>
  );
}

export function Side({ children, bred = false }: { children: ReactNode; bred?: boolean }) {
  return <main className={bred ? 'side bred' : 'side'}>{children}</main>;
}
