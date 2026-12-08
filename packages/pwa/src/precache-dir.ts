/**
 * Writes `sw.js` into a finished static build folder, for builds that do not go through the Vite
 * plugin (e.g. the Astro portal). Every `index.html` becomes a page URL (`./`, `./en/`, …) that the
 * worker answers navigations for; every other file is precached as is.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { serviceWorkerSource } from './sw-template.ts';

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

export interface PrecacheResult {
  pages: string[];
  files: string[];
  cacheName: string;
}

/** Scans `dir`, writes `dir/sw.js` and returns what it precaches. */
export function writeServiceWorkerForDir(dir: string, id: string): PrecacheResult {
  const pages: string[] = [];
  const files: string[] = [];
  const hash = createHash('sha256');
  for (const path of walk(dir)) {
    const rel = relative(dir, path).split(sep).join('/');
    if (rel === 'sw.js' || rel.endsWith('.map')) continue;
    hash.update(rel);
    hash.update(readFileSync(path));
    if (rel === 'index.html' || rel.endsWith('/index.html')) pages.push(`./${rel.slice(0, -'index.html'.length)}`);
    else files.push(`./${rel}`);
  }
  pages.sort();
  const prefix = `edu-${id}-`;
  const cacheName = `${prefix}${hash.digest('hex').slice(0, 12)}`;
  // `./` is always precached by the template; list the other pages as files too.
  const precache = [...pages.filter((p) => p !== './'), ...files];
  writeFileSync(join(dir, 'sw.js'), serviceWorkerSource(cacheName, prefix, precache, pages));
  return { pages, files, cacheName };
}
