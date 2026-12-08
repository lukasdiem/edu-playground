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
