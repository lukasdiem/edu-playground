import { describe, expect, it } from 'vitest';
import { serviceWorkerSource } from '../src/sw-template.ts';

describe('serviceWorkerSource', () => {
  const src = serviceWorkerSource('edu-demo-abc', 'edu-demo-', ['./index.html', './assets/a.js']);

  it('precaches the page and the listed files', () => {
    expect(src).toContain('"./","./index.html","./assets/a.js"');
    expect(src).toContain('const CACHE = "edu-demo-abc"');
  });

  it('only handles same-origin GET requests', () => {
    expect(src).toContain("request.method !== 'GET'");
    expect(src).toContain('url.origin !== self.location.origin');
  });

  it('loads pages from the network first, so a new deploy shows up on the next visit', () => {
    expect(src).toContain("event.respondWith(networkFirst(request, './'))");
    expect(src).toMatch(/return fetch\(request\)\.catch\(\(\) => caches\.match\(cachedPath/);
  });

  it('never writes responses into the cache at runtime', () => {
    expect(src).not.toMatch(/cache\.put/);
  });

  it('is valid JavaScript', () => {
    expect(() => new Function(src)).not.toThrow();
  });
});

describe('serviceWorkerSource with a page list', () => {
  const src = serviceWorkerSource('edu-portal-abc', 'edu-portal-', ['./en/', './_astro/a.css'], ['./', './en/']);

  it('lists the pages it answers navigations for', () => {
    expect(src).toContain('const PAGES = ["./","./en/"]');
  });

  it('leaves other navigations in its scope to the network', () => {
    expect(src).toContain('!PAGES.includes(page)) return;');
  });

  it('is valid JavaScript', () => {
    expect(() => new Function(src)).not.toThrow();
  });
});

describe('serviceWorkerSource without a page list', () => {
  it('keeps answering every navigation with the cached page', () => {
    expect(serviceWorkerSource('c', 'p', [])).toContain('const PAGES = null');
  });
});

describe('serviceWorkerSource on a shared origin (pull request previews)', () => {
  const src = serviceWorkerSource('edu-portal-abc', 'edu-portal-', [], ['./']);

  it('names its cache after its scope, so the live site and a preview keep separate caches', () => {
    expect(src).toContain("const SCOPED_CACHE = CACHE + SCOPE");
    expect(src).toContain('caches.open(SCOPED_CACHE)');
  });

  it('deletes only older caches of its own scope, and unscoped caches from before', () => {
    const isOldCache = new Function('PREFIX', 'SCOPED_CACHE', 'SCOPE', `${/const isOldCache = [^\n]+/.exec(src)?.[0]}; return isOldCache;`)(
      'edu-portal-',
      'edu-portal-new@https://x.io/edu-playground/',
      '@https://x.io/edu-playground/',
    ) as (k: string) => boolean;
    expect(isOldCache('edu-portal-old@https://x.io/edu-playground/')).toBe(true);
    expect(isOldCache('edu-portal-old')).toBe(true);
    expect(isOldCache('edu-portal-new@https://x.io/edu-playground/')).toBe(false);
    expect(isOldCache('edu-portal-p5@https://x.io/edu-playground/pr-preview/pr-5/')).toBe(false);
    expect(isOldCache('edu-formel-waage-old@https://x.io/edu-playground/')).toBe(false);
  });
});
