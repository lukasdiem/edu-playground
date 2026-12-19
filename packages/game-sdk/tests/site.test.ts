import { describe, expect, it } from 'vitest';
import { SITE_PAGES, sitePageHref } from '../src/site.ts';

describe('site pages', () => {
  it('has a German and an English path for every page, relative to the site root', () => {
    for (const paths of Object.values(SITE_PAGES)) {
      for (const p of Object.values(paths)) {
        expect(p).toMatch(/^[a-z/-]+\/$/);
        expect(p.startsWith('/')).toBe(false);
      }
    }
  });

  it('links up from a game folder without hard-coding the base path', () => {
    expect(sitePageHref('imprint', 'de', 2)).toBe('../../impressum/');
    expect(sitePageHref('privacy', 'en', 2)).toBe('../../en/privacy/');
    expect(sitePageHref('imprint', 'en', 1)).toBe('../en/imprint/');
    expect(sitePageHref('privacy', 'de', 0)).toBe('datenschutz/');
  });

  it('rejects a negative or fractional depth', () => {
    expect(() => sitePageHref('imprint', 'de', -1)).toThrow(RangeError);
    expect(() => sitePageHref('imprint', 'de', 1.5)).toThrow(RangeError);
  });
});
