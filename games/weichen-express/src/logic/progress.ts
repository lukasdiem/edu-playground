/** What the tab remembers: the level per topic and the settings. Session storage only. */
import { LANG_MAX, LANG_MIN, TRACK_MAX, TRACK_MIN } from './adaptive.ts';
import { TOPIC_IDS, type TopicId } from './content/index.ts';

export interface TopicProgress {
  lang: number;
  track: number;
  /** Timetables finished in this tab. */
  timetables: number;
}

export type ProgressMap = Partial<Record<TopicId, TopicProgress>>;

export const START_LEVELS = [1, 3, 5] as const;
export type StartLevel = (typeof START_LEVELS)[number];

/** How fast the picture runs: students who are sure of themselves can speed the trains up. */
export const SPEEDS = [1, 1.5, 2, 4] as const;
export type Speed = (typeof SPEEDS)[number];

export interface Settings {
  calm: boolean;
  startLevel: StartLevel;
  speed: Speed;
}

export const DEFAULT_SETTINGS: Settings = { calm: false, startLevel: 1, speed: 1 };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const inRange = (v: unknown, lo: number, hi: number): boolean => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;

export function isProgressMap(v: unknown): v is ProgressMap {
  if (!isRecord(v)) return false;
  return Object.entries(v).every(
    ([k, p]) =>
      (TOPIC_IDS as readonly string[]).includes(k) &&
      isRecord(p) &&
      inRange(p.lang, LANG_MIN, LANG_MAX) &&
      inRange(p.track, TRACK_MIN, TRACK_MAX) &&
      inRange(p.timetables, 0, 10_000),
  );
}

export function isSettings(v: unknown): v is Settings {
  return isRecord(v) && typeof v.calm === 'boolean' && (START_LEVELS as readonly unknown[]).includes(v.startLevel) && (SPEEDS as readonly unknown[]).includes(v.speed);
}

/** Settings stored by an older version of the game lack newer fields: fill them in. */
export function readSettings(v: unknown): Settings | null {
  if (!isRecord(v)) return null;
  const merged = { ...DEFAULT_SETTINGS, ...v };
  return isSettings(merged) ? merged : null;
}
