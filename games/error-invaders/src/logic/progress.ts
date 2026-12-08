/** Session progress: best result per level, and the teacher sets loaded in this tab. */
import { validateSetFile, type SetFile } from './sets.ts';
import type { Summary } from './engine.ts';

export interface LevelRecord {
  stars: 1 | 2 | 3;
  clean: number;
  total: number;
}

export type ProgressMap = Record<string, LevelRecord>;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function isProgressMap(v: unknown): v is ProgressMap {
  if (!isRecord(v)) return false;
  return Object.values(v).every(
    (r) => isRecord(r) && (r.stars === 1 || r.stars === 2 || r.stars === 3) && typeof r.clean === 'number' && typeof r.total === 'number',
  );
}

/** Keep the better of two results for a level. */
export function recordResult(progress: ProgressMap, levelId: string, summary: Summary): ProgressMap {
  const next: LevelRecord = { stars: summary.stars, clean: summary.clean, total: summary.total };
  const prev = progress[levelId];
  const better = !prev || next.stars > prev.stars || (next.stars === prev.stars && next.clean > prev.clean);
  return better ? { ...progress, [levelId]: next } : progress;
}

export interface StoredSet {
  id: string;
  file: SetFile;
}

export function isStoredSets(v: unknown): v is StoredSet[] {
  return (
    Array.isArray(v) &&
    v.every((s) => isRecord(s) && typeof s.id === 'string' && /^custom-[a-z0-9-]+$/.test(s.id) && validateSetFile(s.file).ok)
  );
}

/** Add or replace a set; newest first; at most `limit` sets are kept. */
export function upsertSet(sets: StoredSet[], set: StoredSet, limit = 12): StoredSet[] {
  return [set, ...sets.filter((s) => s.id !== set.id)].slice(0, limit);
}
