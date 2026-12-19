// Updates a checkout of the `gh-pages` branch, which GitHub Pages serves (decision 17):
//
//   <root>/                       the live site, built from main
//   <root>/pr-preview/pr-<n>/     a preview of every open pull request from this repository
//
//   node scripts/pages-branch.mjs site    <checkout> <dist>         replace the live site, keep previews
//   node scripts/pages-branch.mjs preview <checkout> <dist> <n>     add or replace the preview of PR n
//   node scripts/pages-branch.mjs remove  <checkout> <n>            delete the preview of PR n
//
// The git side (fetch, commit, push with retry) lives in .github/scripts/publish-pages.sh.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PREVIEW_DIR = 'pr-preview';

/** Folder of a pull request's preview below the site root, e.g. `pr-preview/pr-12`. */
export function previewPath(pr) {
  const n = Number(pr);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`not a pull request number: ${pr}`);
  return `${PREVIEW_DIR}/pr-${n}`;
}

/** Without `.nojekyll`, Pages runs Jekyll and drops folders that start with `_` (Astro's `_astro/`). */
function ensureNoJekyll(checkout) {
  writeFileSync(join(checkout, '.nojekyll'), '');
}

function copyBuild(dist, to) {
  if (!existsSync(join(dist, 'index.html'))) throw new Error(`${dist} has no index.html`);
  mkdirSync(to, { recursive: true });
  cpSync(dist, to, { recursive: true });
}

/** Replaces everything at the root with `dist`, except `.git` and the previews. */
export function publishSite(checkout, dist) {
  if (!existsSync(join(dist, 'index.html'))) throw new Error(`${dist} has no index.html`);
  for (const name of readdirSync(checkout)) {
    if (name === '.git' || name === PREVIEW_DIR) continue;
    rmSync(join(checkout, name), { recursive: true, force: true });
  }
  copyBuild(dist, checkout);
  ensureNoJekyll(checkout);
}

/** Adds or replaces the preview of one pull request; nothing else changes. */
export function publishPreview(checkout, dist, pr) {
  const to = join(checkout, previewPath(pr));
  rmSync(to, { recursive: true, force: true });
  copyBuild(dist, to);
  ensureNoJekyll(checkout);
}

/** Deletes the preview of one pull request. Returns false if there was none. */
export function removePreview(checkout, pr) {
  const at = join(checkout, previewPath(pr));
  if (!existsSync(at)) return false;
  rmSync(at, { recursive: true, force: true });
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [mode, checkout, a, b] = process.argv.slice(2);
  if (mode === 'site' && checkout && a) publishSite(checkout, a);
  else if (mode === 'preview' && checkout && a && b) publishPreview(checkout, a, b);
  else if (mode === 'remove' && checkout && a) removePreview(checkout, a);
  else {
    console.error('usage: pages-branch.mjs site <checkout> <dist> | preview <checkout> <dist> <n> | remove <checkout> <n>');
    process.exit(2);
  }
}
