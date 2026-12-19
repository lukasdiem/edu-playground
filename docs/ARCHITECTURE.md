# Architecture

Status: **accepted** for the core stack (see decision log). Items marked _proposed_ are reasonable
defaults that can still change without a formal decision. Record every new decision in the log at the end.

## Goals that shape the architecture

1. Many small, independent games and apps; adding one never means rewriting the others.
2. Each game may use the technology that suits it (DOM UI, canvas, a game engine, a UI framework).
3. Everything builds to static files for GitHub Pages and works offline after the first load.
4. Nothing about a student leaves the browser. State lives in `sessionStorage`.
5. Shared look, language handling and storage, so games feel like one product.
6. Tests gate every merge and deploy.

## Folder structure

```
edu-playground/
├── apps/
│   ├── kreide-demo/             # Living demo of the design language (tokens, components, tuner)
│   └── portal/                  # Landing page: catalog, filters, about, Impressum, Datenschutz
│       ├── src/
│       │   ├── pages/           # /de/…, /en/… routes
│       │   ├── components/
│       │   └── catalog/         # reads game manifests at build time
│       └── tests/
│           ├── unit/
│           └── e2e/
├── games/
│   └── <game-id>/               # One folder per game, kebab-case id, e.g. "bruch-pizza"
│       ├── game.manifest.ts     # Metadata the portal reads (see "Game manifest")
│       ├── index.html
│       ├── package.json         # Own dependencies; may pick its own framework or engine
│       ├── vite.config.ts       # Uses the shared preset from tooling/
│       ├── src/
│       │   ├── logic/           # Pure TypeScript: rules, scoring, task generation. No DOM.
│       │   ├── ui/              # Rendering: DOM, canvas, framework components
│       │   ├── i18n/            # de.json, en.json – i18next resources
│       │   ├── assets/          # Self-hosted images, sounds, data
│       │   └── main.ts          # Boot: i18n, storage, tokens, service worker, mount
│       └── tests/
│           ├── unit/            # Vitest, against src/logic
│           └── e2e/             # Playwright: phone + desktop, offline, a11y, privacy
├── packages/                    # Shared, framework-agnostic building blocks
│   ├── design-tokens/           # tokens.css (CSS custom properties), fonts.css + self-hosted fonts, contrast tests
│   ├── ui/                      # Accessible primitives (buttons, dialogs, game chrome) as Web Components
│   ├── i18n/                    # Thin wrapper around i18next: shared config, typed resources, locale detection
│   ├── storage/                 # Versioned, namespaced sessionStorage adapter (swappable backend)
│   ├── game-sdk/                # Manifest types, game lifecycle, progress events, fullscreen helpers
│   ├── pwa/                     # Service worker / precache configuration helpers
│   ├── share/                   # Teacher sets in a link fragment (#set=…): JSON → deflate → base64url
│   ├── progress-code/           # Progress codes students write down: bits ↔ base 32 with a check symbol
│   ├── theme/                   # Color mode (system, light, dark, high contrast): boot script, top-bar switch
│   └── test-utils/              # Shared Playwright fixtures: viewports, offline, no-third-party, axe and WCAG checks
├── templates/
│   └── game-vanilla/            # Scaffold copied by `pnpm new:game <id>`
├── tooling/                     # Shared tsconfig, ESLint, Prettier and Vite presets
├── docs/                        # Architecture, compliance, testing, how-tos; accessibility/ holds the WCAG statements
├── .github/
│   ├── workflows/               # ci.yml (every PR), deploy.yml (main → Pages)
│   └── pull_request_template.md
├── CLAUDE.md                    # Standing project rules
├── STYLE_GUIDE.md
└── README.md
```

Rules for the structure:

- `games/*` may depend on `packages/*`, never on another game or on `apps/portal`.
- `packages/*` never depend on `games/*` or `apps/*`.
- `packages/*` stay framework-agnostic (plain TS, CSS, Web Components) so any game can use them.
  Framework-specific adapters, if ever needed, go in their own package (e.g. `packages/ui-react`).
- Anything used by two or more games moves into a package.

## Technology choices

| Area | Choice | Status | Why |
|---|---|---|---|
| Language | TypeScript, `strict` | decided | Safety across many small projects |
| Runtime / package manager | Node 22 LTS, **pnpm** workspaces | decided | Fast installs, strict per-package dependencies |
| Build orchestration | none at first; Turborepo later if builds get slow | decided | Keep the toolchain small until it hurts |
| Portal | **Astro** (static output) | decided | Ships almost no JS, great for a catalog, first-class i18n routing |
| Games | **Vite** per game; framework free choice | decided | One build tool, any rendering tech |
| Default game stack | Plain TS + Web Components from `packages/ui`; canvas games may use an engine such as Phaser or PixiJS | proposed | Smallest footprint; framework only when a game needs it |
| Shared UI primitives | Web Components (Lit or hand-written) | proposed | Usable from Astro, plain TS, React, Svelte |
| Styling | CSS custom properties from `design-tokens`, modern CSS (container queries, `:has`, `clamp`) | proposed | No runtime CSS-in-JS, works everywhere |
| i18n | **i18next**, wrapped by `packages/i18n` | decided | Mature (plurals, interpolation, `Intl` formatting), framework bindings exist for React, Svelte, Vue and Astro; the wrapper keeps setup and typing in one place |
| Storage | `packages/storage` over `sessionStorage`, versioned and namespaced per game | decided by brief | DSGVO-friendly default, swappable later |
| Offline | `packages/pwa`: a small generated precache service worker per game (see decision 7) | decided | Precaching static files is all we need; no Workbox dependency |
| Unit tests | **Vitest** | decided | Native to Vite, fast |
| E2E tests | **Playwright** (Chromium, WebKit, Firefox; phone + desktop viewports) | decided | Real browsers, offline emulation, request interception |
| Accessibility tests | **axe-core** via `@axe-core/playwright` | decided | Catches WCAG regressions automatically |
| Lint / format | ESLint (typescript-eslint) + Prettier | proposed | Widely known, good TS rules |
| CI / deploy | GitHub Actions → GitHub Pages | decided by brief | Free static hosting next to the code |

## Game manifest

Every game exports a manifest. The portal imports all manifests at build time to build the catalog, so
adding a game needs no portal code change.

```ts
// games/bruch-pizza/game.manifest.ts
import { defineGame } from '@edu/game-sdk';

export default defineGame({
  id: 'bruch-pizza',
  version: '0.1.0',
  status: 'experimental',            // 'experimental' | 'beta' | 'stable'
  title: { de: 'Bruch-Pizza', en: 'Fraction Pizza' },
  tagline: { de: 'Brüche mit Pizza', en: 'Fractions with pizza' }, // optional, ≤ 40, on the link-preview card
  summary: {
    de: 'Teile Pizzen gerecht auf und entdecke Brüche.',
    en: 'Share pizzas fairly and discover fractions.',
  },
  subjects: ['math'],                 // controlled vocabulary, see game-sdk
  purposes: ['discover', 'practice'], // 'practice' | 'discover' | 'challenge' | 'create'
  age: { min: 8, max: 11 },           // school level is derived: Volksschule / Sek I / Sek II
  languages: ['de', 'en'],
  topics: ['fractions'],              // free tags, shown as chips
  offline: true,
  privacy: { stores: ['progress:session'] }, // what is kept, where; empty list is the goal
  input: ['touch', 'mouse', 'keyboard'],
  estimatedMinutes: 10,
});
```

`defineGame` validates the manifest at build time (unknown subject, missing translation, invalid age
range all fail the build).

## Runtime contracts

- **Storage** – `createStore(gameId, { version, migrate })` returns a typed, namespaced store backed by
  `sessionStorage`. Keys are prefixed `edu:<gameId>:v<version>:`. A future backend (e.g. an opt-in
  class link) implements the same interface, so games do not change.
- **i18n** – `createI18n({ de, en })` returns a configured **i18next** instance: `lng` from the URL
  (`/de/`, `/en/`), then the browser, `fallbackLng: 'de'`, resources bundled (no HTTP backend, so it
  works offline and makes no requests). Keys are typed from the German resources through i18next's
  `CustomTypeOptions`, so a wrong key is a type error. In tests, `saveMissing` with a throwing handler
  turns a missing key into a failure. Games using React, Svelte or Vue may add the matching i18next
  binding on top of the same instance.
- **Game lifecycle** – games emit typed events (`game:start`, `task:solved`, `level:complete`) through
  `game-sdk`. Today these only drive local UI (progress, celebrations). Later, a teacher-dashboard
  adapter could listen to the same events without touching game code.

## Build and deploy

- `pnpm build` builds every workspace package, then `scripts/assemble-site.mjs` collects each
  `dist/` into the root `dist/`: `apps/portal` at the site root, other apps at `dist/<app>/`, and every
  game at `dist/games/<id>/`. A build without `index.html` fails. (Without a portal build the root
  forwards to the first app.)
- Builds use relative asset URLs (Vite: `base: './'`), so they work under any base path.
- Base path is `/edu-playground/` (GitHub Pages project site); every package reads it from one config.
- Each game registers its own service worker scoped to its folder, so games can be updated and cached
  independently. The portal's worker (written by `@edu/pwa/dir` after the Astro build) sits at the
  site root and answers navigations only for the portal's own pages, so the first visit to a game or
  app below it still reaches the network.
- The portal lists games from `games/<id>/game.manifest.ts` and apps (non-game tools such as the
  Kreide demo) from `apps/<id>/app.manifest.json`; both are discovered at build time.
- The portal is German at `/` and English at `/en/`. Games link back with `../../?lang=<lng>`; the
  root page forwards to `/en/` for `?lang=en`, or for an English browser when no `lang` is given.
- `ci.yml` runs on every pull request: install → lint → type check → unit tests → build → e2e + a11y.
- `deploy.yml` runs on every push to `main` (or by hand): it calls `ci.yml` as a reusable workflow,
  which uploads `dist/` as the Pages artifact, and deploys it only if every step passed.
- Live site: <https://lukasdiem.github.io/edu-playground/> (repository settings → Pages → Source:
  GitHub Actions).

## Future: anonymous teacher dashboard (not built yet)

Kept in mind so today's design does not block it:

- The lifecycle events and the storage interface are the only seams it needs.
- Concept and legal constraints are in [`COMPLIANCE.md`](COMPLIANCE.md#future-teacher-dashboard).
- It will need a backend, which GitHub Pages cannot host; that is a separate decision.

## Decision log

| # | Date | Decision | Status |
|---|---|---|---|
| 1 | 2026-12-07 | Static site on GitHub Pages, offline-first, `sessionStorage` only, no student accounts | accepted (brief) |
| 2 | 2026-12-07 | Portal framework: Astro + per-game Vite apps | accepted |
| 3 | 2026-12-07 | Monorepo tooling: pnpm workspaces | accepted |
| 4 | 2026-12-07 | Test stack: Vitest + Playwright + axe | accepted |
| 5 | 2026-12-07 | i18n: i18next behind a shared `packages/i18n` wrapper | accepted |
| 6 | 2026-12-07 | Fonts: Lexend for headings, Atkinson Hyperlegible Next for body, Atkinson Hyperlegible Mono for numbers; all self-hosted | accepted |
| 7 | 2026-12-08 | Offline: own ~40-line precache service worker generated by `@edu/pwa` at build time instead of `vite-plugin-pwa`/Workbox; it caches build files only and never stores responses at runtime | accepted |
| 8 | 2026-12-08 | Teacher-made content (first used by `error-invaders`) stays in `sessionStorage` like all game state. Teachers keep and share it as a JSON file or as a link that carries the set in the URL fragment (`#set=…`, never sent to a server). No `localStorage`. | accepted (Lukas) |
| 9 | 2026-12-08 | Portal built with Astro at the site root; non-game apps join the catalog through `apps/<id>/app.manifest.json`; the root service worker uses a page allow-list so it never answers navigations for games or apps | accepted |
| 10 | 2026-12-14 | The link codec for teacher sets (decision 8) moves into `packages/share`, because a second game (`formel-waage`) uses it; `error-invaders` keeps its API and delegates to the package | accepted |
| 11 | 2026-12-14 | `formel-waage` typesets math with KaTeX (MIT, npm, bundled and precached; woff2 fonts only) instead of hand-made HTML/CSS. LaTeX is built from the term model, never from user text; KaTeX's output is hidden from screen readers and the game's own German/English speech label is used. KaTeX over MathJax: synchronous, smaller, no runtime font or script loading | accepted (Lukas asked for proper rendering) |
| 12 | 2026-12-14 | Link previews: every page has Open Graph tags and a committed 1200×630 `share-card.png` (rendered by `scripts/share-cards.mjs`, not at build time, so the build needs no browser). Open Graph needs an absolute image URL, so the live site's origin is set once in `packages/share/src/meta.ts` (`SITE_ORIGIN`, `SITE_BASE`); this is the only exception to "no absolute URLs", and it is metadata, never a runtime request. Teacher editors get a "Teilen" button (Web Share API, otherwise text and link are copied); the text names the set, because previews never see the `#set=` fragment | accepted (Lukas asked for share cards) |
| 13 | 2026-12-14 | Teacher editors show the share link as a full-screen QR code for the projector. Encoding uses `qrcode-generator` (MIT, no dependencies, bundled and precached) in `packages/share`, because a correct QR encoder is not a few lines; the code is drawn as our own SVG, always dark on light, error correction M (L for long links), with a warning for very dense codes | accepted (Lukas asked for QR codes) |
| 14 | 2026-12-18 | Progress that outlives the tab uses a **progress code** instead of `localStorage`: `formel-waage` packs the best stars per built-in level and the endless record into a 12-symbol code (Crockford base 32 with a check symbol, versioned, fixed level order). Students write it down or photograph it and type it in next time; it merges with the tab's progress. It holds no name or other personal data, nothing is sent anywhere, and it works on shared school devices, where `localStorage` would mix students' results. Progress codes are the standard for every game with progress (rules in `COMPLIANCE.md`, "Progress codes") | accepted (Lukas asked for saved progress and for codes as the rule for all games) |
| 15 | 2026-12-18 | Progress may also be kept in `localStorage`, **only after an opt-in switch** ("Fortschritt auf diesem Gerät merken", off by default, turning it off deletes it), and only game progress. `packages/storage` offers `deviceBackend()`; manifests declare it as `progress:device-opt-in`. No cookie banner: § 165 Abs. 3 TKG 2021 allows storage that is strictly necessary for a service the user explicitly asked for. Progress codes stay the default for shared devices | accepted (Lukas chose the opt-in switch) |
| 14 | 2026-12-14 | Accessibility: every game and app has a WCAG 2.2 A/AA statement in `docs/accessibility/<id>.md` (kept out of the game folders). Shared Playwright checks in `@edu/test-utils` (axe in light and dark mode, Tab walk with focus visibility, contrast and obscuring, reflow at 320 px, text spacing, reduced motion) run on every screen state and fail on any finding the statement does not accept with a reason. Own checks on top of axe rather than a second engine for now (pa11y or IBM Equal Access can be added later) | accepted (Lukas asked for WCAG tests with reasons) |
| 16 | 2026-12-18 | Color mode switch in the portal and in every game: "Wie am Gerät" (default, follows `prefers-color-scheme`), light, dark and high contrast. Lives in `packages/theme`; the choice is a UI preference kept in `sessionStorage` under `edu:ui:v1:theme` (site-wide, not per game, gone with the tab; "Wie am Gerät" stores nothing) and applied as `data-theme` on `<html>` by a tiny inline boot script before the first paint. High contrast is a light theme in `tokens.css` with every text pair at AAA (7:1); axe runs on every screen in it too. Games add `eduTheme()` to their Vite plugins and the switch to their top bar | accepted (Lukas asked for a light/dark/high-contrast switch) |
| 17 | 2026-12-19 | `weichen-express` draws its world as **pixel art on `<canvas>`** (landscape, stations, trains, animals), with region palettes as hex constants in `src/render/palette.ts`. This is an exception to "tokens, never raw hex" for the in-world picture only: tokens describe UI surfaces, not orange trees and terracotta roofs, and the picture keeps its look in every color mode like a photo would. Everything a student reads or operates (station signs and buttons, cargo, feedback, dialogs) is HTML over the canvas and uses tokens. The picture is never the only carrier of information: every station is a named button and the route is stated in text | accepted (Lukas chose the 3/4 pixel style) |
| 18 | 2026-12-19 | The generic part of progress codes (bits ↔ Crockford base 32, check symbol, input normalising) moves into `packages/progress-code`, because `weichen-express` is the second game with a code. The package's check symbol is a weighted sum **mod 32 with odd weights**, which catches every single wrong symbol; the mod-31 sum in `formel-waage` misses a 0 ↔ Z typo. `formel-waage` keeps its own codec for now, so codes students already wrote down stay valid; it moves to the package with its next code version | accepted |
