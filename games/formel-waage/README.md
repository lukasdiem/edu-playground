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
- **Real fractions:** numerator over a fraction bar over denominator, root signs with a bar, raised
  exponents, italic variables, indices (s₀). Each line also has a spoken version for screen readers.

## Levels and the AHS curriculum

| Level | Content | AHS |
|---|---|---|
| 1–2 | x + a = b, a·x = b, x/a = b | Wiederholung 3. Klasse |
| 3–6 | two steps, x on both sides, brackets, fractions (no x in the denominator) | 4. Klasse: lineare Gleichungen, Äquivalenzumformungen |
| 7–8 | formulas from geometry and physics, one to three steps | 4. Klasse: Formeln umformen |
| 9–11 | several steps, squares and roots, herausheben | 5. Klasse: Formeln und Gleichungen umformen, Potenzen und Wurzeln |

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
  levels, the endless generator, teacher sets.
- `src/ui/` – plain DOM, no framework; `math.ts` typesets equations with HTML and CSS.
- `tests/unit/` – Vitest: algebra, rules, numeric equivalence checks, every level solvable in its
  par, generator, sets. `tests/e2e/` – Playwright on phone and desktop: full level, any order,
  refused moves, hints and undo, fractions, keyboard, teacher link, axe, offline, privacy.

```sh
pnpm --filter formel-waage dev        # http://localhost:5173/
pnpm --filter formel-waage test       # unit tests
pnpm --filter formel-waage test:e2e   # builds, serves on :4331 and runs Playwright
```
