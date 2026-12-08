// Static server that mirrors the GitHub Pages layout under /edu-playground/ without a full site build:
//   /edu-playground/games/<id>/…  → games/<id>/dist/
//   /edu-playground/<app>/…       → apps/<app>/dist/
//   /edu-playground/…             → apps/portal/dist/
// Builds that do not exist answer 404. No dependencies.
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../../../', import.meta.url));
const base = '/edu-playground/';
const port = Number(process.env.PORT ?? 4340);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json',
};

function resolve(pathname) {
  if (!pathname.startsWith(base)) return null;
  const rest = normalize(pathname.slice(base.length)).replace(/^(\.\.[/\\])+/, '');
  const [first, second, ...tail] = rest.split('/');
  if (first === 'games' && second) return join(repo, 'games', second, 'dist', tail.join('/'));
  if (first && first !== 'portal' && existsSync(join(repo, 'apps', first, 'dist'))) return join(repo, 'apps', first, 'dist', [second ?? '', ...tail].join('/'));
  return join(repo, 'apps', 'portal', 'dist', rest);
}

createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  if (pathname === '/') {
    res.writeHead(302, { location: base }).end();
    return;
  }
  const file = resolve(pathname);
  if (file === null) {
    res.writeHead(404).end('not found');
    return;
  }
  try {
    const path = file.endsWith('/') || extname(file) === '' ? join(file, 'index.html') : file;
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(port, () => console.log(`portal on http://localhost:${port}${base}`));
