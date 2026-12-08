/** Small rendering helpers shared by the card and the detail sheet. */
import type { Locale } from '@edu/i18n';
import type { CatalogEntry } from './types.ts';

/** Subject colors for games; apps use the primary container so they never look like a subject. */
export function entryStyle(e: CatalogEntry): string {
  const s = e.subjects[0];
  if (e.kind === 'app' || s === undefined) {
    return '--subj: var(--kr-primary-container); --on-subj: var(--kr-on-primary-container); --subj-strong: var(--kr-primary)';
  }
  return `--subj: var(--kr-${s}); --on-subj: var(--kr-on-${s}); --subj-strong: var(--kr-${s}-strong)`;
}

/** Link into a game or app, carrying the page language (the games read `?lang=`). */
export function entryHref(e: CatalogEntry, lng: Locale): string {
  return `${import.meta.env.BASE_URL}${e.path}?lang=${lng}`;
}
