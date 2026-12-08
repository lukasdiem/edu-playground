/**
 * Site-wide pages that every game and app links to (Impressum, Datenschutz). The portal builds them at
 * these paths, relative to the site root; games link to them with a relative URL so the GitHub Pages
 * base path keeps working.
 */
export type Lang = 'de' | 'en';

export const SITE_PAGES = {
  imprint: { de: 'impressum/', en: 'en/imprint/' },
  privacy: { de: 'datenschutz/', en: 'en/privacy/' },
} as const satisfies Record<string, Record<Lang, string>>;

export type SitePage = keyof typeof SITE_PAGES;

/**
 * Relative link to a site page from a page `depth` folders below the site root
 * (a game at games/<id>/ has depth 2, an app at <id>/ has depth 1).
 */
export function sitePageHref(page: SitePage, lng: Lang, depth: number): string {
  if (!Number.isInteger(depth) || depth < 0) throw new RangeError(`depth must be a whole number ≥ 0, got ${depth}`);
  return `${'../'.repeat(depth)}${SITE_PAGES[page][lng]}`;
}
