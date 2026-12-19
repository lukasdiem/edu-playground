# Project instructions – Edu Playground

These are the standing rules for everyone working in this repository, human or AI agent.
Read this file before you change anything. Details live in the linked documents:

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) – folder structure, technology choices, decision log
- [`docs/COMPLIANCE.md`](docs/COMPLIANCE.md) – Austrian law, DSGVO, privacy and accessibility rules
- [`docs/TESTING.md`](docs/TESTING.md) – what every game and page must test, and the test-change policy
- [`docs/ADDING_A_GAME.md`](docs/ADDING_A_GAME.md) – checklist for a new game or app
- [`STYLE_GUIDE.md`](STYLE_GUIDE.md) – the "Kreide" design language: color, type, spacing, motion

If a rule here conflicts with a request, raise it before acting. If a rule is wrong, change it in a
separate pull request that explains why.

## 1. Purpose

Edu Playground is a collection of small educational games and apps for school students. The goal is
that students **want** to keep playing: the learning content is the game mechanic, not a quiz glued
onto a game. Fun, fairness and a sense of progress come first; there are no dark patterns.

## 2. Non‑negotiable rules

### Languages
- Every user-facing string exists in **German (`de`, default)** and **English (`en`)** unless a game's
  manifest explicitly states otherwise (e.g. a game that teaches one specific language).
- No hard-coded user-facing strings in components. All text goes through i18next via the shared
  `packages/i18n` wrapper; resources are bundled, never fetched.
- German is Austrian German where it matters (e.g. "Jänner", "Matura", "Volksschule").
- A missing translation key is a build/test failure, not a runtime fallback.

### Runs in the browser, on every screen
- Everything runs in a current evergreen browser. No installs, no plugins, no native wrappers.
- Layouts adapt seamlessly from a phone in portrait to a desktop in fullscreen. Use the window size
  classes in the style guide; test at least a phone and a desktop viewport.
- Games offer a fullscreen toggle (Fullscreen API) where it makes sense, and respect safe-area insets
  and `dvh` units on mobile.
- Touch, mouse and keyboard all work. Nothing depends on hover.

### Privacy first (DSGVO / Austrian law)
- **Collect nothing that the app does not need to work.** No analytics, no tracking, no fingerprinting,
  no third-party requests (fonts, CDNs, embeds) at runtime. All assets are self-hosted.
- **No student accounts, no sign-ups, no names, no e-mail addresses.** Ever.
- Game state is stored **only in the browser session** (`sessionStorage`) through the shared storage
  package. It is gone when the tab closes. Using `localStorage`, IndexedDB or cookies for anything
  beyond pure UI preferences needs an explicit decision recorded in `docs/ARCHITECTURE.md`.
- **Progress codes are the standard way to keep progress.** Every game with levels, stars or records
  shows a short progress code (e.g. `3Y80-0000-1G08`) on its start and result screens and lets students
  type it in again. The code carries only game progress, never anything about the person; students
  write it down or take a photo. See "Progress codes" in `docs/COMPLIANCE.md` for the rules.
- **Progress on the device only by opt-in.** A game may also keep its progress in `localStorage`, but only
  after the student turns on a switch "Fortschritt auf diesem Gerät merken" (off by default; turning it
  off deletes the data). Only game progress, never anything about the person; declared as
  `progress:device-opt-in`. No cookie banner is needed for this (decision 15).
- The service worker may cache **application assets only**, never personal or game-result data.
- No leaderboards for now. A future anonymous teacher dashboard is planned; see `docs/COMPLIANCE.md`
  for the constraints it must meet before any data leaves the browser.
- Every game declares the data it stores in its manifest (`privacy.stores`). An empty list is the goal.

### Offline friendly
- After the first visit, the portal and every game must run without an internet connection
  (PWA, precached assets). A game that cannot work offline must say so in its manifest and UI.
- No runtime fetches to other origins. Data a game needs ships with the build.

### Clean, extensible architecture
- The repository is a monorepo: one **portal** (landing page), many independent **games**, and shared
  **packages**. See `docs/ARCHITECTURE.md`.
- **Games are isolated.** A game never imports from another game. Shared code moves into `packages/`.
- **Each game may choose its own technology** (plain TS, a UI framework, a canvas/game engine) as long
  as it builds to static files, uses the shared i18n, storage and design tokens, and meets the tests.
- Game rules and learning logic live in pure, framework-free TypeScript (`src/logic/`) so they can be
  unit-tested without a browser and reused if the rendering changes.
- Adding a game must not require editing the portal's code: the portal discovers games through their
  manifest at build time.
- TypeScript in strict mode everywhere. No `any` without a comment explaining why.
- Prefer small modules with one job, explicit interfaces between packages, and composition over
  inheritance. Do not add a dependency for something a few lines of code can do.

### Tests gate every release
- Every game and every page has tests (see `docs/TESTING.md`). **All tests must pass before anything
  is merged to `main` or deployed.** CI enforces this; never bypass it.
- **Existing tests are a contract.** Do not change, weaken, skip or delete an existing test unless a new
  or changed feature requires it. When you must, say which test changed and why in the pull request.
- Never mark a test as skipped, flaky or `only` to get CI green.

### Design
- Follow `STYLE_GUIDE.md`. Use design tokens, never raw hex values or magic pixel numbers in components.
- The look must feel intentional and crafted, not like a generic template. The style guide lists the
  patterns to avoid.
- Accessibility target is **WCAG 2.2 AA**. Color is never the only carrier of meaning.
- Every game and app has a statement in `docs/accessibility/<id>.md` covering every WCAG 2.2 A/AA
  criterion; anything not met needs a written reason. Automated checks run on every screen and fail on
  any finding the statement does not accept (see `docs/TESTING.md`).

### Deployment
- The site is deployed as static files to **GitHub Pages** from `main` by a GitHub Actions workflow,
  only after lint, type check, unit, end-to-end and accessibility tests pass.
- All paths respect the Pages base path (`/edu-playground/`). Never hard-code absolute URLs.
- **Every pull request gets a preview** at `https://lukasdiem.github.io/edu-playground/pr-preview/pr-<n>/`,
  published by CI once all tests pass and deleted when the PR is closed (decision 17). Builds must work
  under any base path, so they keep working there. Pull requests from forks get no preview.

## 3. Catalog: ordering games

Every game has a manifest that the portal reads. The portal lets students and teachers filter by:

- **Subject** (`math`, `language`, `science`, `society`, `arts`, `logic`, …) – see the style guide for
  each subject's color.
- **Purpose** (`practice`, `discover`, `challenge`, `create`) – what kind of learning happens.
- **Age / school level** – an age range (e.g. 8–10) plus the Austrian school level it maps to:
  Volksschule (6–10), Sekundarstufe I (10–14, MS/AHS-Unterstufe), Sekundarstufe II (14–19).

## 4. How to work in this repo

- Branch from `main`, open a pull request, keep changes focused. One game or one concern per PR.
- Use Conventional Commits (`feat(game-fractions): …`, `fix(portal): …`, `docs: …`).
- Fill in the pull request template, including the privacy and test checklist.
- Put the preview link (`https://lukasdiem.github.io/edu-playground/pr-preview/pr-<n>/`) in the pull
  request description and say what to try there. CI also posts it as a comment once the preview is up.
  Check the change in the preview before asking for a merge.
- Record any decision that changes these rules or the architecture in the decision log in
  `docs/ARCHITECTURE.md`.
- Keep this file short and current. If you find yourself explaining the same thing twice, add it here
  or to the linked docs.
