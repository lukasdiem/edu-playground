# Testing

Nothing ships unless every test passes. CI runs the full suite on every pull request and before every
deploy to GitHub Pages.

## The test-change policy

Existing tests describe behaviour we promised. Therefore:

- **Do not modify, weaken, skip or delete an existing test** unless a new or changed feature requires it.
- If a feature requires a change, the pull request names each changed test and explains why in the
  "Changed tests" section of the template.
- Never use `.skip`, `.only`, `test.fixme`, retries or longer timeouts to get CI green.
- A bug fix comes with a new test that fails without the fix.

## What every game must have

| Test | Tool | Location | What it checks |
|---|---|---|---|
| Logic | Vitest | `tests/unit/` | Rules, scoring, task generation, edge cases. Aim for full coverage of `src/logic/`. |
| i18n completeness | Vitest (shared helper) | `tests/unit/` | Every key exists in `de` and `en`; no empty strings. |
| Manifest | Vitest (shared helper) | `tests/unit/` | Manifest is valid against the game-sdk schema. |
| Smoke | Playwright | `tests/e2e/` | Game loads and can be played to a first success on a **phone** and a **desktop** viewport. |
| Offline | Playwright (shared fixture) | `tests/e2e/` | After one load, the game reloads and works with the network off. |
| Privacy | Playwright (shared fixture) | `tests/e2e/` | No request leaves the site origin; no cookies; only declared `sessionStorage` keys exist. |
| Accessibility | `@axe-core/playwright` | `tests/e2e/` | No WCAG 2.2 A/AA violations on the start screen and one in-game screen; keyboard can start the game. |
| Language switch | Playwright | `tests/e2e/` | Game renders in German by default and in English via the locale switch. |

## What the portal must have

- Unit tests for catalog filtering and sorting (subject, purpose, age).
- E2E: landing page on phone and desktop, filters, navigation into a game and back, language switch,
  Impressum and Datenschutz reachable, offline reload, privacy and axe checks.

## Shared helpers

`packages/test-utils` provides fixtures so every game gets the same checks with one line each:
`viewports` (phone, tablet, desktop), `goOffline()`, `expectNoThirdPartyRequests()`, `expectNoA11yViolations()`,
`expectTranslationsComplete(de, en)`, `expectValidManifest(manifest)`.

## Commands

```
pnpm test           # unit tests for all workspaces
pnpm test:e2e       # Playwright, all browsers and viewports
pnpm test:game <id> # everything for one game
pnpm verify         # lint + type check + unit + build + e2e, the same as CI
```
