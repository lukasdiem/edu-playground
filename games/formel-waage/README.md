# Formel-Waage

An equation is a balance: whatever you do on one side, you do on the other. Students rearrange
equations and formulas by choosing the moves themselves (+ − · : with a number or term from the
equation, or "Klammer auflösen", "Zusammenfassen", "Herausheben", "Wurzel ziehen", "Seiten tauschen").
The game applies each move to both sides, writes the line underneath in Austrian notation
(`2x + 3 = 11 | −3`) and checks it. Waagi, a small balance with a face, comments on every step.

- **Any valid order counts.** The task is solved as soon as the variable stands alone. A
  breadth-first search over sensible moves knows the shortest way, so every step is rated: closer to
  the goal, allowed but no progress, or a detour (with undo).
- **Not allowed, with the reason:** ·0, ÷0, and ·x or ÷x in an equation where x may be 0
  (a solution can get lost or a wrong one added). In formulas all quantities are positive, so dividing
  by a variable and taking roots is allowed; the game says so.
- **Hints in two steps:** first what is in the way ("Vor x steht noch ein Faktor"), then the move itself.
- **Stars:** 3 for the shortest way without hints or mistakes, 2 for up to two extra steps or helps,
  1 otherwise. The goal ("Ziel: 2 Schritte") is shown with every task.
- **Real fractions, typeset by KaTeX:** numerator over a fraction bar over denominator, root signs,
  raised exponents, italic variables, indices (s₀), Greek letters. `math.ts` builds LaTeX from the
  term model and KaTeX (self-hosted, woff2 fonts precached) typesets it; each side and "=" are set
  separately so lines align at "=", and the main fraction bar sits at the height of "=". Each line
  also has a spoken version for screen readers.
- **In-between lines (`src/logic/display.ts`):** after "| : 2" the sheet first shows the whole fraction,
  then (for a sum) every term divided ("jedes Glied dividieren"), then the cancelled line. A double
  fraction gets its own line before it is resolved. These lines are written by the game and are no steps.
  The switch "Einfache Zwischenschritte zeigen" hides the simple ones (whole fraction, every term,
  cancel); double-fraction lines always stay. The choice is kept in `sessionStorage` (`settings`).
- **No double fraction at the end (`src/logic/finish.ts`):** if a solved line still has a fraction in a
  fraction, such as K/(1 + p/100) = K0, the game expands it with the common denominator, multiplies
  out, cancels and writes the clean result 100K/(100 + p) = K0 as the last line (no step).

- **Controls in two fixed panels:** "Auf beiden Seiten rechnen" (+ − · : and the operand) and
  "Umformungen" (Zusammenfassen, Klammer auflösen, Herausheben, Wurzel ziehen, Quadrieren, Seiten
  tauschen). The moves are always shown in the same place, also where they do not fit: then Waagi
  explains why (e.g. "x müsste auf einer Seite in mindestens zwei Gliedern stehen"). Such a try costs
  no star. Students have to decide themselves when Herausheben is the right move.
- **Zurücksetzen** brings back the original equation (steps start at 0; mistakes and hints stay
  counted). "Rückgängig" right after it brings the old way back.
- **Progress code (`src/logic/progress-code.ts`):** progress lives in `sessionStorage` only, so the
  start screen and every result screen show a code like `3Y80-0000-1G08` with the best stars of every
  level and the endless record. Typed in next time (also on another device), it merges with the tab's
  progress. 12 symbols in Crockford base 32 with a check symbol; the level order is fixed and versioned
  so old codes keep working. See decision 14 in `docs/ARCHITECTURE.md`.

## Levels and the AHS curriculum

| Level | Content | AHS |
|---|---|---|
| 1–2 | x + a = b, a·x = b, x/a = b | Wiederholung 3. Klasse |
| 3–4 | two steps; Klammer vor Punkt vor Strich (3 + 2(x − 1) = 15, 7 − (x + 2) = 1) | 4. Klasse: lineare Gleichungen |
| 5–8 | x on both sides, brackets, Klammerausdrücke (minus before a bracket, products of brackets), fractions | 4. Klasse: Äquivalenzumformungen, Terme mit Klammern |
| 9–11 | formulas from geometry and physics, also with brackets (U = 2(a + b), °C/°F) | 4. Klasse: Formeln umformen |
| 12–14 | several steps, squares and roots, herausheben | 5. Klasse: Formeln und Gleichungen umformen, Potenzen und Wurzeln |

## Fehler finden (spot the mistake)

Three extra levels (`src/logic/mistakes.ts`) show a finished worked solution with exactly one typical
mistake: wrong inverse, dividing only one term, forgetting a side, sign when dividing by a negative
number, Klammer vor Punkt vor Strich, minus before a bracket, expanding only one term, cancelling out
of a sum, multiplying instead of dividing, the missing fraction bracket, √(a² + b²) = a + b. Students
tap the first wrong line (tapping a correct line says whether the mistake is above or below), then pick
the correct line out of three. Waagi explains the mistake. Misses cost stars. Unit tests check every
worked line numerically: lines before the mistake hold, the mistake and the distractor do not, the fix does.

The mapping follows the Lehrplan for AHS Unterstufe (Mathematik, 3./4. Klasse) and the first year of
the Oberstufe; teachers can adjust content with their own sets.

## Endless mode and teacher sets

- **Endless:** eight tiers, from x ± a = b to formulas with roots. Two good tasks in a row (2+ stars)
  move up a tier, two weak ones move down. Equations are built backwards from whole-number solutions.
- **Teacher sets:** "Aufgaben erstellen" takes typed equations (`2(x + 3) = 14`, `A = a*h/2`,
  `E = m*c^2`, `s = v*t + s0`, `sqrt(…)`), lets the teacher pick the variable, renders and checks
  each task (it must be solvable with the game's moves) and shows the shortest way. Sets are shared as a
  link that carries the set in the URL fragment (`#set=…`, via `@edu/share`); it is never sent to a
  server. Sets live in `sessionStorage` only.

## Code

- `src/logic/` – pure TypeScript: fractions (`rational.ts`), the term model and simplification
  (`expr.ts`), the parser, the moves and their rules (`ops.ts`), the solver, task sessions and stars,
  levels, the endless generator, teacher sets, in-between lines (`display.ts`), Fehler-finden levels
  (`mistakes.ts`).
- `src/ui/` – plain DOM, no framework; `math.ts` turns equations into LaTeX and typesets them with KaTeX.
- `tests/unit/` – Vitest: algebra, rules, numeric equivalence checks, every level solvable in its
  par, generator, sets. `tests/e2e/` – Playwright on phone and desktop: full level, any order,
  refused moves, hints and undo, fractions, keyboard, teacher link, axe, offline, privacy.

```sh
pnpm --filter formel-waage dev        # http://localhost:5173/
pnpm --filter formel-waage test       # unit tests
pnpm --filter formel-waage test:e2e   # builds, serves on :4331 and runs Playwright
```
