/**
 * Builds the catalog from game and app manifests. Pure: the build-time discovery (`import.meta.glob`)
 * lives in `discover.ts`, so this file can be unit-tested with any manifests.
 */
import { schoolLevels, validateManifest, type GameManifest, type Subject } from '@edu/game-sdk';
import { ICONS, type IconName } from '../icons.ts';
import type { AppManifest, CatalogEntry } from './types.ts';

export const SUBJECT_ICONS: Record<Subject, IconName> = {
  math: 'calculate',
  language: 'menu_book',
  science: 'science',
  society: 'public',
  arts: 'palette',
  logic: 'extension',
};

export function gameEntry(m: GameManifest): CatalogEntry {
  const errors = validateManifest(m);
  if (errors.length > 0) throw new Error(`Invalid manifest "${m.id}":\n- ${errors.join('\n- ')}`);
  const first = m.subjects[0] ?? 'logic';
  return {
    kind: 'game',
    id: m.id,
    path: `games/${m.id}/`,
    title: m.title,
    summary: m.summary,
    icon: SUBJECT_ICONS[first],
    subjects: m.subjects,
    purposes: m.purposes,
    age: m.age,
    levels: schoolLevels(m.age),
    estimatedMinutes: m.estimatedMinutes,
    contentLanguage: m.contentLanguage ?? null,
    offline: m.offline,
    stores: m.privacy.stores,
  };
}

/** Returns a list of problems; empty means valid. */
export function validateAppManifest(m: AppManifest): string[] {
  const errors: string[] = [];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(m.id)) errors.push('id must be kebab-case');
  for (const field of ['title', 'summary'] as const) {
    for (const lng of ['de', 'en'] as const) {
      if (typeof m[field]?.[lng] !== 'string' || m[field][lng].trim() === '') errors.push(`${field}.${lng} is missing`);
    }
  }
  if (!(m.icon in ICONS)) errors.push(`unknown icon: ${String(m.icon)}`);
  if (typeof m.offline !== 'boolean') errors.push('offline must be true or false');
  for (const s of m.privacy?.stores ?? []) if (!/^[a-z-]+:(session|device-opt-in)$/.test(s)) errors.push(`invalid storage declaration: ${s}`);
  return errors;
}

export function appEntry(m: AppManifest): CatalogEntry {
  const errors = validateAppManifest(m);
  if (errors.length > 0) throw new Error(`Invalid app manifest "${m.id}":\n- ${errors.join('\n- ')}`);
  return {
    kind: 'app',
    id: m.id,
    path: `${m.id}/`,
    title: m.title,
    summary: m.summary,
    icon: m.icon,
    subjects: [],
    purposes: [],
    age: null,
    levels: [],
    estimatedMinutes: null,
    contentLanguage: null,
    offline: m.offline,
    stores: m.privacy.stores,
  };
}

/** Alphabetical by title in the page language, so the order is stable and predictable. */
export function sortEntries(entries: readonly CatalogEntry[], lng: 'de' | 'en'): CatalogEntry[] {
  const collator = new Intl.Collator(lng, { sensitivity: 'base' });
  return [...entries].sort((a, b) => collator.compare(a.title[lng], b.title[lng]) || a.id.localeCompare(b.id));
}

/** The storage kinds (`progress`, `settings`, …) declared anywhere in the catalog, sorted. */
export function storageKinds(entries: readonly CatalogEntry[]): string[] {
  return [...new Set(entries.flatMap((e) => e.stores.map((s) => s.split(':')[0] ?? s)))].sort();
}
