/** Catalog filters. Pure and DOM-free: used at build time, in the browser and in unit tests. */
import type { Purpose, SchoolLevel, Subject } from '@edu/game-sdk';

export interface Filterable {
  subjects: readonly Subject[];
  purposes: readonly Purpose[];
  levels: readonly SchoolLevel[];
}

/** `null` means "any". */
export interface CatalogFilter {
  subject: Subject | null;
  purpose: Purpose | null;
  level: SchoolLevel | null;
}

export const NO_FILTER: CatalogFilter = { subject: null, purpose: null, level: null };

export function matches(entry: Filterable, f: CatalogFilter): boolean {
  return (
    (f.subject === null || entry.subjects.includes(f.subject)) &&
    (f.purpose === null || entry.purposes.includes(f.purpose)) &&
    (f.level === null || entry.levels.includes(f.level))
  );
}

/** Values that occur in at least one entry, in the order of `all`. Used to show only useful chips. */
export function present<T extends string>(all: readonly T[], entries: readonly Filterable[], pick: (e: Filterable) => readonly T[]): T[] {
  const seen = new Set(entries.flatMap(pick));
  return all.filter((v) => seen.has(v));
}
