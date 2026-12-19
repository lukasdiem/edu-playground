# Edu Playground

Small educational games and apps for school students, in German and English. Everything runs in the
browser, works offline after the first visit, and stores nothing about the player beyond the current
browser tab. No sign-ups, no tracking.

**Live site: <https://lukasdiem.github.io/edu-playground/>** – deployed automatically from `main` once
all tests pass.

> Status: setting up. The first step defines the rules, architecture and design language; the code
> skeleton follows.

## Principles in one minute

- **Learning is the game.** Students should want to keep playing.
- **Deutsch und Englisch** by default.
- **Any screen**, from phone to fullscreen projector.
- **Privacy by design**: no accounts, no personal data, `sessionStorage` only, no third-party requests,
  in line with DSGVO and Austrian law.
- **Offline first**: one load, then play without internet.
- **Tested**: every game and page has tests, and nothing ships unless they all pass.

## Documentation

| Document | What's in it |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Standing project rules for contributors and AI agents |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Folder structure, technology choices, game manifest, decision log |
| [docs/COMPLIANCE.md](docs/COMPLIANCE.md) | Austrian law, DSGVO, accessibility, future teacher dashboard |
| [docs/TESTING.md](docs/TESTING.md) | Required tests and the test-change policy |
| [docs/ADDING_A_GAME.md](docs/ADDING_A_GAME.md) | Step-by-step guide and game design checklist |
| [STYLE_GUIDE.md](STYLE_GUIDE.md) | "Kreide" design language: color, type, spacing, motion |
| [apps/kreide-demo](apps/kreide-demo) | Living demo of the design language with a color tuner ([live](https://lukasdiem.github.io/edu-playground/kreide-demo/)) |
| [games/error-invaders](games/error-invaders) | First game: shoot the wrong word in falling Spanish sentences; teachers can make their own sets |
| [games/formel-waage](games/formel-waage) | Rearrange equations and formulas step by step (AHS 3.–5. Klasse); stacked fractions, hints, endless mode, teacher links |

## Getting started

```sh
corepack enable          # provides pnpm
pnpm install
pnpm --filter kreide-demo build && pnpm --filter kreide-demo serve   # http://localhost:4322/
pnpm --filter error-invaders dev                                    # play the first game locally
pnpm typecheck           # TypeScript, strict
pnpm test                # unit tests (e.g. token contrast, game logic)
pnpm test:e2e            # Playwright, phone + desktop
pnpm build               # everything, assembled into dist/ exactly as it is deployed
```

## Deployment

Every push to `main` runs [`deploy.yml`](.github/workflows/deploy.yml): the full CI (build, unit,
e2e and accessibility tests) and then, only if all pass, a deploy of `dist/` to GitHub Pages.
`pnpm build` places the portal at the site root, other apps at `/<app>/` and every game at
`/games/<id>/`, so a new game is deployed without touching the pipeline.

## License

[MIT](LICENSE)
