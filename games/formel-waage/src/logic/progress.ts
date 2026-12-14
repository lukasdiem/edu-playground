/** Session progress: best stars per level, the endless-mode record, and teacher sets in this tab. */
import type { Stars } from './session.ts';
import { validateSetFile, type SetFile } from './sets.ts';

export interface Progress {
  /** Best stars per level id. */
  levels: Record<string, Stars>;
  /** Most tasks solved in one endless run. */
  endlessBest: number;
}

export const EMPTY_PROGRESS: Progress = { levels: {}, endlessBest: 0 };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStars = (v: unknown): v is Stars => v === 1 || v === 2 || v === 3;

export function isProgress(v: unknown): v is Progress {
  return isRecord(v) && isRecord(v.levels) && Object.values(v.levels).every(isStars) && typeof v.endlessBest === 'number';
}

export function recordLevel(p: Progress, levelId: string, stars: Stars): Progress {
  const prev = p.levels[levelId] ?? 0;
  return stars > prev ? { ...p, levels: { ...p.levels, [levelId]: stars } } : p;
}

export function recordEndless(p: Progress, solved: number): Progress {
  return solved > p.endlessBest ? { ...p, endlessBest: solved } : p;
}

export interface StoredSet {
  id: string;
  file: SetFile;
}

export function isStoredSets(v: unknown): v is StoredSet[] {
  return Array.isArray(v) && v.every((s) => isRecord(s) && typeof s.id === 'string' && /^custom-[a-z0-9-]+$/.test(s.id) && validateSetFile(s.file).ok);
}

/** Add or replace a set; newest first; at most `limit` sets are kept. */
export function upsertSet(sets: StoredSet[], set: StoredSet, limit = 12): StoredSet[] {
  return [set, ...sets.filter((s) => s.id !== set.id)].slice(0, limit);
}

/** UI preferences for this tab. */
export interface Settings {
  /** Show the simple in-between lines (whole fraction, every term, cancel). Double fractions are always shown. */
  simpleSteps: boolean;
}

export const DEFAULT_SETTINGS: Settings = { simpleSteps: true };

export function isSettings(v: unknown): v is Settings {
  return isRecord(v) && typeof v.simpleSteps === 'boolean';
}
