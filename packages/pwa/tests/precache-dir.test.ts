import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { writeServiceWorkerForDir } from '../src/precache-dir.ts';

function site(): string {
  const dir = mkdtempSync(join(tmpdir(), 'pwa-'));
  mkdirSync(join(dir, 'en'));
  mkdirSync(join(dir, '_astro'));
  writeFileSync(join(dir, 'index.html'), 'de');
  writeFileSync(join(dir, 'en', 'index.html'), 'en');
  writeFileSync(join(dir, '_astro', 'a.css'), 'body{}');
  writeFileSync(join(dir, '_astro', 'a.css.map'), '{}');
  return dir;
}

describe('writeServiceWorkerForDir', () => {
  it('turns index.html files into pages and precaches the rest, without source maps', () => {
    const dir = site();
    const result = writeServiceWorkerForDir(dir, 'portal');
    expect(result.pages).toEqual(['./', './en/']);
    expect(result.files).toEqual(['./_astro/a.css']);
    const sw = readFileSync(join(dir, 'sw.js'), 'utf8');
    expect(sw).toContain('const FILES = ["./","./en/","./_astro/a.css"]');
    expect(sw).toContain('const PAGES = ["./","./en/"]');
  });

  it('changes the cache name when a file changes', () => {
    const dir = site();
    const first = writeServiceWorkerForDir(dir, 'portal').cacheName;
    expect(writeServiceWorkerForDir(dir, 'portal').cacheName).toBe(first);
    writeFileSync(join(dir, '_astro', 'a.css'), 'body{color:red}');
    expect(writeServiceWorkerForDir(dir, 'portal').cacheName).not.toBe(first);
  });
});
