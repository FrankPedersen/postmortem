# SPEC-sikkerhed: hærdning af workflows og kode

Afgrænsning (Frank godkendt 15. dec 2026): mindst mulige rettigheder i GitHub Actions, en automatisk sikkerhedstest og Dependabot. CSP i `<head>` bygges senere, efter SEO- og finish-trådene, som en særskilt ændring.

- `pages.yml`: `permissions: contents: read` på hele workflowet; `pages: write` og `id-token: write` kun på deploy-jobbet.
- `api.yml` (Post Mortem): `permissions: contents: read`.
- `sikkerhed.yml`: `npm audit --audit-level=high` (alle afhængigheder) ved pull request, på main og hver mandag. Står i sit eget workflow, så en ny sårbarhed i en afhængighed ikke blokerer udgivelsen.
- `src/sikkerhed.test.ts` (kører i `npm test`): fejler på eval, new Function, document.write, innerHTML/outerHTML, insertAdjacentHTML, dangerouslySetInnerHTML og javascript:-adresser i `src/`. Undtagelser skal stå med begrundelse i testen.
- `.github/dependabot.yml`: ugentlig opdatering af Actions og npm.
- Ikke gjort: pinning af Actions til commit-SHA (kunne ikke slå SHA'erne op herfra); Dependabot foreslår versionsopdateringer.

Accepttest: `npm test` grøn; testen fejler, når en `innerHTML` tilføjes i `src/`.
