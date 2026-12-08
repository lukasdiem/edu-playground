# Adding a game

1. `pnpm new:game <id>` – copies `templates/game-vanilla` to `games/<id>/` (kebab-case, German or
   English name, unique).
2. Fill in `game.manifest.ts`: titles and summaries in DE and EN, subjects, purposes, age range,
   `privacy.stores`.
3. Put rules and task generation in `src/logic/` as pure TypeScript. Write the unit tests first.
4. Build the UI in `src/ui/` with the shared design tokens and `packages/ui` primitives. Pick another
   framework or engine only if the game needs it, and note why in the game's `README.md`.
5. All text in the i18next resources `src/i18n/de.json` (source of truth for keys) and
   `src/i18n/en.json`, loaded through `packages/i18n`.
6. Use `packages/storage` for anything that should survive a reload. Nothing else touches storage.
7. Link the site's Impressum and Datenschutz pages from the start screen with `sitePageHref()` from
   `@edu/game-sdk` (relative, so the Pages base path keeps working), in the current language.
8. Add the e2e tests from the template: smoke (phone and desktop), offline, privacy, a11y, language.
9. `pnpm verify` must pass locally. Open a pull request and fill in the template.

The portal picks the game up automatically from its manifest; you do not edit portal code. The
deploy picks it up too: build to `games/<id>/dist/` with relative asset URLs (Vite `base: './'`) and it
is published at `/edu-playground/games/<id>/`.

## Game design checklist

- The learning content **is** the mechanic. Solving the task is how you play.
- First success within 30 seconds, without reading instructions.
- Feedback for wrong answers is kind and helpful (a hint, a second try), never shaming.
- Difficulty adapts: easier after repeated mistakes, harder after a streak.
- A session has a natural end point; no pressure to keep playing.
- Works with one hand on a phone and with a keyboard on a desktop.
