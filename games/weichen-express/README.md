# Weichen-Express

A Spanish grammar game on rails. Every train carries a task (`nosotros · comer`, `Sevilla ___ en
Andalucía.`, `___ problema`), every station carries a Spanish form. Students set the switches so the
train arrives at the station with the right form. The grammar decision *is* the route decision.

- **Topics:** present tense (regular, stem-changing, irregular), ser / estar / hay, definite articles.
- **Adaptive, on two dials:** *language* (levels 1–5: more stations, fewer hints, harder items) and
  *track* (speed, wait at the signal, trains on the line). Three right in a row moves up, three quick ones
  jump two levels ("Expresszug"), two wrong out of four go one stop back. A train that was too fast for
  the student slows the track, not the language level.
- **Timetables:** a round is about ten trains. A wrong train comes back once at once (second try); a form
  that went wrong twice comes back at the end. The results screen lists what to look at again, with the rule.
- **Calm mode:** trains wait at the signal until "Abfahrt" (WCAG 2.2.1: time limit off).
- **Level design:** eight hand-made networks (`src/logic/layouts.ts`), two for each number of stations
  (2 to 5), each in landscape and, transposed, in portrait for phones. Scenery is placed by a seeded
  generator that keeps every object clear of the tracks (tested in `scenery.test.ts`). Regions follow the
  level: Andalucía, Castilla, Galicia.

## Code

- `src/logic/` – pure TypeScript: geometry, track network, train engine, content per topic, timetable,
  adaptive rules, scenery placement, session.
- `src/render/` – pixel art on canvas: the still world (drawn once per timetable) and the moving layer
  (trains, smoke, switch blades, lever signs, signal). See decision 17 in `docs/ARCHITECTURE.md`.
- `src/ui/` – plain DOM: station signs, switch buttons, cargo bubbles and the console laid over the canvas.
- `tests/unit/` – Vitest; `tests/e2e/` – Playwright on a phone and a desktop viewport.

```sh
pnpm --filter weichen-express dev        # http://localhost:5173/
pnpm --filter weichen-express test       # unit tests
pnpm --filter weichen-express test:e2e   # builds, serves on :4332 and runs Playwright
```

## Not in this version

Progress code (COMPLIANCE, decision 14), seasons by the real calendar, coupling wagons, crossing trains,
endless mode, Latin American regions.
