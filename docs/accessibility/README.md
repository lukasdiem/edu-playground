# Accessibility statements

Schools may only use accessible tools, and some of our students have disabilities. Every game and
page targets **WCAG 2.2 AA** (see [`../COMPLIANCE.md`](../COMPLIANCE.md)). This folder holds one
statement per game or app, `<id>.md`, named like its folder in `games/` or `apps/`. The statements live
here and not next to the games, so the game folders stay about the game.

## What a statement contains

1. **Criteria** – every WCAG 2.2 A and AA success criterion (55 rows) with a status:
   - `met` – the reason is optional; say how, if it is not obvious.
   - `partial` / `not met` – a reason is **required**: why the concept does not allow it (for example
     "falling sentences are a time limit and the core mechanic") and what mitigates it.
   - `n/a` – a reason is **required** (for example "plays no sound").
2. **Accepted findings** – automated findings that are accepted on purpose. Each row names the rule
   (axe rule id, or one of ours: `keyboard`, `keyboard-trap`, `focus-visible`, `focus-contrast`,
   `focus-obscured`, `reflow`, `text-spacing`, `motion`), a CSS selector that limits it, the criterion
   (which must be `partial` or `not met`) and the reason.

Start from [`TEMPLATE.md`](TEMPLATE.md).

## How the tests use it

- `scripts/accessibility.test.mjs` (`pnpm test`) fails if a game or app has no statement, a criterion
  is missing, a non-`met` status has no reason, or its e2e tests never call `expectAccessibleScreen`.
- `expectAccessibleScreen(page)` from `@edu/test-utils/e2e` runs, on the current screen: axe with the
  WCAG 2.0–2.2 A/AA rules in light and dark mode, a Tab walk (every control reached, no trap, visible
  focus with ≥ 3:1 contrast, focus not covered), reflow at 320 CSS px, WCAG text spacing, and reduced
  motion. **Any finding fails the test unless a row in "Accepted findings" covers it.**
- `packages/test-utils/tests/a11y.spec.ts` proves each check catches a known problem.

Automated checks cover only part of WCAG (roughly a third). The criteria table is where the rest is
reasoned about; keep it honest and update it with every change that touches the UI.

## Open items (need a decision)

- **Error Invaders, 2.2.1 Timing Adjustable – partial.** The calm tempo is only 1.5× slower and the time
  limit cannot be turned off. Proposal: a tempo "Ohne Zeitdruck" where sentences stop above the ledge
  until answered.
- **All games – screen reader test.** Nobody has played the games with NVDA or VoiceOver yet. Do this
  before a game is marked `stable`.
