import { SITE_PAGES } from '@edu/game-sdk';
import { createI18n, type Locale } from '@edu/i18n';
import de from './de.json';
import en from './en.json';

export const RESOURCES = { de, en };

export type Translate = (key: string, options?: Record<string, unknown>) => string;

/** Build-time translator. Strict: a missing key throws, so the build fails instead of showing a key. */
export async function translator(lng: Locale): Promise<Translate> {
  const i18n = await createI18n(RESOURCES, { lng, strict: true });
  return (key, options) => i18n.t(key, options ?? {});
}

/** Site-relative paths of each page per language, so the language switch can link the counterpart. */
export const ROUTES = {
  home: { de: '', en: 'en/' },
  // Shared with the games, which link to these pages from their start screens.
  privacy: SITE_PAGES.privacy,
  imprint: SITE_PAGES.imprint,
} as const satisfies Record<string, Record<Locale, string>>;
export type Route = keyof typeof ROUTES;
