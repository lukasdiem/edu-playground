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
| Accessibility | `@axe-core/playwright` + shared checks | `tests/e2e/wcag.spec.ts` | `expectAccessibleScreen` on **every screen state**: menus, dialogs, in game, results, teacher editor, QR dialog. See below. |
| Accessibility statement | Node test | `docs/accessibility/<id>.md` | All 55 WCAG 2.2 A/AA criteria with a status; every `partial`, `not met` or `n/a` has a reason. |
| Language switch | Playwright | `tests/e2e/` | Game renders in German by default and in English via the locale switch. |

## Accessibility (WCAG 2.2 AA)

Students with disabilities use these games, and schools may only use accessible tools. Therefore:

- Every game and app has a statement in [`docs/accessibility/<id>.md`](accessibility/README.md) that lists
  each WCAG 2.2 A and AA criterion as `met`, `partial`, `not met` or `n/a`, with a reason for anything
  but `met` (for example "falling sentences are a time limit and the core mechanic; mitigated by …").
  `pnpm test` fails if it is missing or incomplete.
- `tests/e2e/wcag.spec.ts` calls `expectAccessibleScreen(page)` once for each state of the game. It runs
  axe (light, dark and high-contrast mode), a Tab walk (every control reached, no keyboard trap, visible focus with
  ≥ 3:1 contrast, focus not covered), reflow at 320 CSS px, WCAG text spacing and reduced motion.
- **A finding fails the test unless the statement accepts it** in "Accepted findings", with a selector,
  a criterion marked `partial` or `not met`, and a reason. Fix first; accept only what the concept
  cannot avoid.
- Automated checks catch only part of WCAG. Keyboard play of the game mechanic (arrows, shortcuts) gets
  its own test, and a screen reader check by hand is due before a game becomes `stable`.

## What the portal must have

- Unit tests for catalog filtering and sorting (subject, purpose, age).
- E2E: landing page on phone and desktop, filters, navigation into a game and back, language switch,
  Impressum and Datenschutz reachable, offline reload, privacy checks, and `expectAccessibleScreen` on
  every page and dialog.

## Shared helpers

`packages/test-utils` provides fixtures so every game gets the same checks with one line each:
`viewports` (phone, tablet, desktop), `goOffline()`, `expectNoThirdPartyRequests()`, `expectNoA11yViolations()`,
`expectAccessibleScreen()` (and its parts `expectKeyboardOperable()`, `expectReflow()`, `expectCalmMotion()`),
`expectTranslationsComplete(de, en)`, `expectValidManifest(manifest)`. The accessibility checks test
themselves against pages with known problems in `packages/test-utils/tests/`.

## Pull request previews

Every pull request from a branch of this repository is published at
`https://lukasdiem.github.io/edu-playground/pr-preview/pr-<n>/` (decision 17), so it can be tried on a
real phone or projector before it is merged:

- The `preview` job in `ci.yml` builds the site again with `EDU_BASE=/edu-playground/pr-preview/pr-<n>/`
  **after** every check passed, pushes it to the `gh-pages` branch and posts the link as a PR comment
  (updated on every push). A failing PR keeps its last good preview. Pages needs about a minute.
- `preview-cleanup.yml` deletes the preview when the PR is merged or closed.
- Pull requests from forks get no preview, so code nobody reviewed is never published on our origin.
- The PR description names the preview link and what to try there.
- Previews share the origin `lukasdiem.github.io` with the live site, so `sessionStorage` and an opted-in
  `localStorage` progress are shared too. Test progress and storage changes in a private window.
- A preview is a test copy: link previews (Open Graph) still point at the live site.

## Commands

```
pnpm test           # unit tests for all workspaces
pnpm test:e2e       # Playwright, all browsers and viewports
pnpm test:game <id> # everything for one game
pnpm verify         # lint + type check + unit + build + e2e, the same as CI
```
