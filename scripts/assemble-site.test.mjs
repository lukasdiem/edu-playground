import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assembleSite } from './assemble-site.mjs';

function fakeBuild(root, path, html = '<!doctype html>') {
  mkdirSync(join(root, path, 'dist'), { recursive: true });
  writeFileSync(join(root, path, 'dist', 'index.html'), html);
}

test('places apps in sub-folders and games under games/', () => {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  fakeBuild(root, 'apps/kreide-demo');
  fakeBuild(root, 'games/error-invaders');
  mkdirSync(join(root, 'games/not-built'), { recursive: true });

  assert.deepEqual(assembleSite(root), ['kreide-demo/', 'games/error-invaders/']);
  assert.ok(existsSync(join(root, 'dist/kreide-demo/index.html')));
  assert.ok(existsSync(join(root, 'dist/games/error-invaders/index.html')));
  assert.ok(!existsSync(join(root, 'dist/games/not-built')));
  assert.ok(existsSync(join(root, 'dist/.nojekyll')));
});

test('without a portal the root forwards to the first app with a relative URL', () => {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  fakeBuild(root, 'apps/kreide-demo');
  assembleSite(root);
  const html = readFileSync(join(root, 'dist/index.html'), 'utf8');
  assert.match(html, /url=kreide-demo\//);
  assert.doesNotMatch(html, /(href|url)=\//, 'must not use absolute paths (Pages base path)');
});

test('the portal becomes the site root', () => {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  fakeBuild(root, 'apps/portal', 'portal');
  fakeBuild(root, 'apps/kreide-demo');
  assert.deepEqual(assembleSite(root), ['', 'kreide-demo/']);
  assert.equal(readFileSync(join(root, 'dist/index.html'), 'utf8'), 'portal');
});

test('a build without index.html fails', () => {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  mkdirSync(join(root, 'games/broken/dist'), { recursive: true });
  assert.throws(() => assembleSite(root), /games\/broken\/dist has no index.html/);
});

test('nothing built fails', () => {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  assert.throws(() => assembleSite(root), /Nothing to deploy/);
});
