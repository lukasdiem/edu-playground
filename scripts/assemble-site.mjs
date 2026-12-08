// Assembles the GitHub Pages site in <root>/dist/ from the build output of every workspace app and game.
//
//   apps/portal/dist   → dist/                (the landing page, once it exists)
//   apps/<name>/dist   → dist/<name>/         (other apps, e.g. the Kreide design demo)
//   games/<id>/dist    → dist/games/<id>/
//
// New games and apps are picked up automatically: build to `dist/` with relative asset URLs (Vite:
// `base: './'`) and they appear on the site. Run after `pnpm -r build`.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORTAL = 'portal';

/** Lists the sub-folders of `dir` that contain a built `dist/` folder. */
function builtPackages(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => statSync(join(dir, name)).isDirectory() && existsSync(join(dir, name, 'dist')))
    .sort();
}

/**
 * Copies every build into `<root>/dist`. Returns the site-relative paths it wrote, e.g. `kreide-demo/`.
 * Throws if a build has no index.html, so a broken build never reaches Pages.
 */
export function assembleSite(root) {
  const out = join(root, 'dist');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  const entries = [];
  const copy = (from, to) => {
    if (!existsSync(join(from, 'index.html'))) throw new Error(`${relative(root, from)} has no index.html`);
    cpSync(from, join(out, to), { recursive: true });
    entries.push(to === '' ? '' : `${to}/`);
  };

  const apps = builtPackages(join(root, 'apps'));
  if (apps.includes(PORTAL)) copy(join(root, 'apps', PORTAL, 'dist'), '');
  for (const app of apps.filter((a) => a !== PORTAL)) copy(join(root, 'apps', app, 'dist'), app);
  for (const game of builtPackages(join(root, 'games'))) copy(join(root, 'games', game, 'dist'), `games/${game}`);

  // Until the portal exists, the site root forwards to the first app so the Pages URL is never a 404.
  if (!apps.includes(PORTAL)) {
    const target = entries[0];
    if (target === undefined) throw new Error('Nothing to deploy: no app or game has a dist/ folder');
    writeFileSync(join(out, 'index.html'), redirectPage(target));
  }
  writeFileSync(join(out, '.nojekyll'), '');
  return entries;
}

/** A text-free forward page (no user-facing strings to translate); the link is for no-JS, no-refresh cases. */
export function redirectPage(target) {
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="0; url=${target}">
<link rel="canonical" href="${target}">
<title>Edu Playground</title>
</head>
<body><a href="${target}">Edu Playground</a></body>
</html>
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const entries = assembleSite(root);
  console.log(`Assembled dist/ with: ${entries.map((e) => `/${e}`).join(', ')}`);
}
