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

  it('never writes responses into the cache at runtime', () => {
    expect(src).not.toMatch(/cache\.put/);
  });

  it('is valid JavaScript', () => {
    expect(() => new Function(src)).not.toThrow();
  });
});
