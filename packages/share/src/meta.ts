/**
 * Link previews: when a link to the site is pasted into Teams, WhatsApp or Moodle, these Open Graph
 * tags give it a title, a short text and a card image. The tags are static per page; the data a
 * teacher shares sits in the URL fragment, which previews never see.
 */

/** Where the site lives. Open Graph needs an absolute image URL, so this is the one place it is set. */
export const SITE_ORIGIN = 'https://lukasdiem.github.io';
export const SITE_BASE = '/edu-playground/';
export const SITE_NAME = 'Edu Playground';

/** File name of the card image every page ships next to its index.html. */
export const CARD_FILE = 'share-card.png';
export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

export interface ShareMeta {
  title: string;
  description: string;
  /** Path of the page below the site base, e.g. `games/formel-waage/` or `` for the portal. */
  path: string;
  /** Folder of the card image below the site base, if it is not `path` (e.g. the English portal uses the root card). */
  cardPath?: string;
  /** Text describing the card image, for screen readers in apps that show it. */
  imageAlt: string;
  locale?: 'de_AT' | 'en_GB';
}

const escape = (s: string): string => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function pageUrl(path: string, origin = SITE_ORIGIN, base = SITE_BASE): string {
  return `${origin}${base}${path}`;
}

/** The `<meta>` tags for one page, as HTML. */
export function shareMetaTags(m: ShareMeta, origin = SITE_ORIGIN, base = SITE_BASE): string {
  const url = pageUrl(m.path, origin, base);
  const tags: [string, string, string][] = [
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', SITE_NAME],
    ['property', 'og:locale', m.locale ?? 'de_AT'],
    ['property', 'og:title', m.title],
    ['property', 'og:description', m.description],
    ['property', 'og:url', url],
    ['property', 'og:image', `${pageUrl(m.cardPath ?? m.path, origin, base)}${CARD_FILE}`],
    ['property', 'og:image:type', 'image/png'],
    ['property', 'og:image:width', String(CARD_WIDTH)],
    ['property', 'og:image:height', String(CARD_HEIGHT)],
    ['property', 'og:image:alt', m.imageAlt],
    ['name', 'twitter:card', 'summary_large_image'],
  ];
  return tags.map(([attr, key, value]) => `<meta ${attr}="${key}" content="${escape(value)}" />`).join('\n    ');
}

/** The parts of a game or app manifest a preview needs (structural, so this package stays independent). */
export interface PreviewSource {
  id: string;
  title: { de: string };
  summary: { de: string };
  tagline?: { de: string };
}

/** Preview data for a game (`games/<id>/`) or app (`<id>/`). Previews use German, the default language. */
export function manifestShareMeta(m: PreviewSource, folder: 'games/' | '' = 'games/'): ShareMeta {
  return {
    title: m.title.de,
    description: m.summary.de,
    path: `${folder}${m.id}/`,
    imageAlt: m.tagline ? `${m.title.de} – ${m.tagline.de}` : m.title.de,
  };
}
