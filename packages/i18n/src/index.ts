/**
 * Shared i18next setup for every game and page.
 *
 * - Resources are bundled (no HTTP backend): works offline and makes no requests.
 * - German is the default and the fallback language.
 * - In strict mode (tests) a missing key throws instead of silently falling back.
 */
import i18next, { type i18n as I18n } from 'i18next';

export const LOCALES = ['de', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'de';

/** A nested translation resource as found in `de.json` / `en.json`. */
export interface ResourceTree {
  [key: string]: string | ResourceTree;
}

export interface CreateI18nOptions {
  lng?: Locale;
  /** Throw on a missing key. Use in tests. */
  strict?: boolean;
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

export interface DetectLocaleInput {
  /** `location.search`, e.g. `?lang=en`. */
  search?: string;
  /** `navigator.languages`. */
  languages?: readonly string[];
}

/** URL parameter `lang` wins, then the browser languages, then German. */
export function detectLocale(input: DetectLocaleInput = {}): Locale {
  const fromUrl = new URLSearchParams(input.search ?? '').get('lang');
  if (isLocale(fromUrl)) return fromUrl;
  for (const tag of input.languages ?? []) {
    const base = tag.toLowerCase().split('-')[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

export async function createI18n(
  resources: Record<Locale, ResourceTree>,
  options: CreateI18nOptions = {},
): Promise<I18n> {
  const instance = i18next.createInstance();
  await instance.init({
    lng: options.lng ?? DEFAULT_LOCALE,
    fallbackLng: options.strict ? false : DEFAULT_LOCALE,
    supportedLngs: [...LOCALES],
    resources: { de: { translation: resources.de }, en: { translation: resources.en } },
    interpolation: { escapeValue: false }, // we only ever write text with textContent
    returnNull: false,
    saveMissing: options.strict === true,
    missingKeyHandler: options.strict
      ? (_lngs, _ns, key) => {
          throw new Error(`Missing translation key: ${key}`);
        }
      : false,
  });
  return instance;
}

/** Collect every leaf key of a resource tree as dotted paths. */
export function flattenKeys(tree: ResourceTree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.set(path, value);
    else for (const [k, v] of flattenKeys(value, path)) out.set(k, v);
  }
  return out;
}

export type { I18n };
