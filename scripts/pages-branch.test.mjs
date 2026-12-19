import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { previewPath, publishPreview, publishSite, removePreview } from './pages-branch.mjs';

function dir(files) {
  const root = mkdtempSync(join(tmpdir(), 'pages-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

const read = (root, path) => readFileSync(join(root, path), 'utf8');

test('previewPath only accepts pull request numbers', () => {
  assert.equal(previewPath('12'), 'pr-preview/pr-12');
  assert.equal(previewPath(3), 'pr-preview/pr-3');
  for (const bad of ['', '0', '-1', '1.5', '../x', 'abc']) assert.throws(() => previewPath(bad));
});

test('publishing the site replaces the old site and keeps every preview', () => {
  const checkout = dir({
    '.git/HEAD': 'ref',
    'index.html': 'old',
    'games/old-game/index.html': 'gone',
    'pr-preview/pr-4/index.html': 'preview 4',
  });
  const dist = dir({ 'index.html': 'new', '_astro/a.css': 'css', 'games/formel-waage/index.html': 'fw' });

  publishSite(checkout, dist);

  assert.equal(read(checkout, 'index.html'), 'new');
  assert.equal(read(checkout, '_astro/a.css'), 'css');
  assert.equal(read(checkout, 'games/formel-waage/index.html'), 'fw');
  assert.ok(!existsSync(join(checkout, 'games/old-game')));
  assert.equal(read(checkout, 'pr-preview/pr-4/index.html'), 'preview 4');
  assert.equal(read(checkout, '.git/HEAD'), 'ref');
  assert.ok(existsSync(join(checkout, '.nojekyll')));
});

test('publishing a preview replaces only that preview', () => {
  const checkout = dir({
    'index.html': 'live',
    'pr-preview/pr-4/index.html': 'preview 4',
    'pr-preview/pr-5/index.html': 'old 5',
    'pr-preview/pr-5/stale.js': 'stale',
  });
  publishPreview(checkout, dir({ 'index.html': 'new 5' }), '5');

  assert.equal(read(checkout, 'pr-preview/pr-5/index.html'), 'new 5');
  assert.ok(!existsSync(join(checkout, 'pr-preview/pr-5/stale.js')));
  assert.equal(read(checkout, 'pr-preview/pr-4/index.html'), 'preview 4');
  assert.equal(read(checkout, 'index.html'), 'live');
  assert.ok(existsSync(join(checkout, '.nojekyll')), 'an empty branch still gets .nojekyll');
});

test('removing a preview deletes only that preview', () => {
  const checkout = dir({ 'index.html': 'live', 'pr-preview/pr-4/index.html': 'p4', 'pr-preview/pr-5/index.html': 'p5' });
  assert.equal(removePreview(checkout, 4), true);
  assert.equal(removePreview(checkout, 4), false);
  assert.ok(!existsSync(join(checkout, 'pr-preview/pr-4')));
  assert.equal(read(checkout, 'pr-preview/pr-5/index.html'), 'p5');
  assert.equal(read(checkout, 'index.html'), 'live');
});

test('a build without index.html is never published', () => {
  const checkout = dir({ 'index.html': 'live' });
  assert.throws(() => publishSite(checkout, dir({ 'a.js': '' })));
  assert.throws(() => publishPreview(checkout, dir({ 'a.js': '' }), 1));
  assert.equal(read(checkout, 'index.html'), 'live');
});
