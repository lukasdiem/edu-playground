# Adding a game

1. `pnpm new:game <id>` – copies `templates/game-vanilla` to `games/<id>/` (kebab-case, German or
   English name, unique).
2. Fill in `game.manifest.ts`: titles, summaries and a short `tagline` (at most 40 characters) in DE
   and EN, subjects, purposes, age range, `privacy.stores`.
3. Put rules and task generation in `src/logic/` as pure TypeScript. Write the unit tests first.
4. Build the UI in `src/ui/` with the shared design tokens and `packages/ui` primitives. Pick another
   framework or engine only if the game needs it, and note why in the game's `README.md`.
5. All text in the i18next resources `src/i18n/de.json` (source of truth for keys) and
   `src/i18n/en.json`, loaded through `packages/i18n`.
6. Use `packages/storage` for anything that should survive a reload. Nothing else touches storage.
7. If the game has progress (levels, stars, records), add a progress code on the start and result
   screens, following "Progress codes" in `docs/COMPLIANCE.md`.
8. Add the e2e tests from the template: smoke (phone and desktop), offline, privacy, language, and
   `tests/e2e/wcag.spec.ts` with `expectAccessibleScreen(page)` for **every state** of the game (start,
   dialogs, in game, feedback, results, editor). Test the game mechanic with the keyboard too.
9. Accessibility statement: copy `docs/accessibility/TEMPLATE.md` to `docs/accessibility/<id>.md` and
   mark each WCAG 2.2 A/AA criterion. If the concept cannot meet one (e.g. a time limit is the game),
   say why and what mitigates it (pause, calm tempo, no penalty). Fix findings first; accept a finding
   only in the statement's "Accepted findings" with a reason. See `docs/accessibility/README.md`.
10. Link preview: add `eduShareMeta(manifestShareMeta(manifest))` from `@edu/share` to the Vite
   plugins, put a picture of the game as `share-art.png` next to the manifest (optional, about
   440×480, transparent corners) and run `node scripts/share-cards.mjs`. It writes
   `public/share-card.png`; commit it. Without a picture the card shows the logo.
11. Color mode: add `eduTheme()` from `@edu/theme/vite` to the Vite plugins, import
    `@edu/theme/switch.css`, and put `createThemeSwitch(…).el` from `@edu/theme/switch` into the top bar
    (texts from the game's i18n resources). Add `expectColorModeSwitch(page)` to the e2e tests. Only a
    game that draws everything itself in fixed colors may leave the switch out; say why in its README.
12. Link the site's Impressum and Datenschutz pages from the start screen with `sitePageHref()` from
    `@edu/game-sdk` (relative, so the Pages base path keeps working), in the current language.
13. `pnpm verify` must pass locally. Open a pull request and fill in the template.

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
- Time pressure is optional: if the mechanic uses a time limit, offer pause and a calm tempo, and
  never punish running out of time (WCAG 2.2.1).
- No single-letter shortcuts that work outside the game area (WCAG 2.1.4); no hover-only content.
