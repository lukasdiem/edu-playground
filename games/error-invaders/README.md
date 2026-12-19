# Error Invaders

Spanish sentences fall towards the chalk ledge. Each one hides one typical beginner mistake. Hit the
wrong word before the sentence lands and it splits into the correction plus a one-line rule. Streaks
make the sentences fall faster (and from a streak of 4, two at once); two misses in a row calm the pace
again. There are no lives: a sentence that lands shows its fix and comes back once at the end.

- **Levels:** ser/estar, gender and agreement, gustar, por/para, false friends (incl. German ones such as
  *mantel* or *gimnasio*), accents, and a mixed level with correct sentences to let through ("Passt").
- **Input:** tap or click a word; keyboard: arrows to aim, Space/Enter to hit, P or Esc to pause.
- **Tempo:** without time limit (sentences wait above the ledge until answered), calm, normal or quick,
  chosen on the start screen (WCAG 2.2.1: the time limit can be turned off; pause in every tempo).

## Teacher sets

"Sätze erstellen" opens an editor: type a sentence, tap the wrong word, give the correct form and a
one-line explanation, or paste many lines in the text format:

```
Yo [soy|estoy] cansado. :: Zustände → estar.
El agua está fría. :: Richtig! (no brackets = correct sentence)
[Yo|A mí] me gusta bailar. :: The brackets may hold several words.
```

Sets are shared as a `.error-invaders.json` file (students open it with "Datei öffnen") or as a link that
carries the set in the URL fragment (`#set=…`, compressed). The fragment is never sent to a server.
Sets live in `sessionStorage` only; the file and the link are how a teacher keeps them.

## Code

- `src/logic/` – pure TypeScript: sentence syntax, set files and links, the game engine, starter levels.
- `src/ui/` – plain DOM rendering, no framework: the board is a handful of cards moved with transforms,
  so text stays crisp and accessible.
- `tests/unit/` – Vitest; `tests/e2e/` – Playwright on a phone and a desktop viewport (smoke, full level,
  keyboard, teacher flow, axe, offline, privacy).

```sh
pnpm --filter error-invaders dev        # http://localhost:5173/
pnpm --filter error-invaders test       # unit tests
pnpm --filter error-invaders test:e2e   # builds, serves on :4330 and runs Playwright
```
