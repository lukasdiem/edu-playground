/**
 * Two separate difficulty dials, so nobody is held back in grammar for being slow with the switches:
 *
 * - language (1–5): which forms, how many stations, scaffolds on or off.
 * - track (1–4): train speed, waiting time at the signal, how many trains are out at once.
 *
 * Three right answers in a row raise the language level by one; three that were also quick raise it
 * by two ("Express"). Two mistakes among the last four lower it by one ("Regionalzug"). A train that
 * went wrong while the student never touched a switch counts as too fast, so only the track dial drops.
 */

export const LANG_MIN = 1;
export const LANG_MAX = 5;
export const TRACK_MIN = 1;
export const TRACK_MAX = 4;

export interface Skill {
  lang: number;
  track: number;
  /** Right answers in a row (first try) and how many of them were quick. */
  streak: number;
  quick: number;
  /** Quick right answers in a row; four raise the track dial. */
  quickRun: number;
  /** Last answers on the language dial, newest last (true = right on the first try). */
  recent: boolean[];
}

export function createSkill(lang = 1, track = 1): Skill {
  return { lang: clamp(lang, LANG_MIN, LANG_MAX), track: clamp(track, TRACK_MIN, TRACK_MAX), streak: 0, quick: 0, quickRun: 0, recent: [] };
}

export interface Outcome {
  correct: boolean;
  /** Right on the first attempt. */
  firstTry: boolean;
  /** Decided within the quick time (see QUICK_SECONDS). */
  quick: boolean;
  /** The student set a switch (or pressed "Abfahrt") for this train. */
  decided: boolean;
}

export type Change = 'express' | 'up' | 'down' | 'faster' | 'slower';

/** Seconds from a train appearing to the student's last decision that still count as quick. */
export const QUICK_SECONDS = 4;

export function update(skill: Skill, o: Outcome): { skill: Skill; changes: Change[] } {
  const s: Skill = { ...skill, recent: [...skill.recent] };
  const changes: Change[] = [];

  if (!o.correct && !o.decided) {
    // Not a grammar mistake: the train was simply too quick.
    s.quickRun = 0;
    if (s.track > TRACK_MIN) {
      s.track -= 1;
      changes.push('slower');
    }
    return { skill: s, changes };
  }

  const good = o.correct && o.firstTry;
  s.recent = [...s.recent, good].slice(-4);
  if (good) {
    s.streak += 1;
    if (o.quick) s.quick += 1;
    s.quickRun = o.quick ? s.quickRun + 1 : 0;
    if (s.streak >= 3) {
      const step = s.quick >= 3 ? 2 : 1;
      const before = s.lang;
      s.lang = clamp(s.lang + step, LANG_MIN, LANG_MAX);
      if (s.lang > before) changes.push(s.lang - before >= 2 ? 'express' : 'up');
      s.streak = 0;
      s.quick = 0;
    }
    if (s.quickRun >= 4) {
      s.quickRun = 0;
      if (s.track < TRACK_MAX) {
        s.track += 1;
        changes.push('faster');
      }
    }
  } else {
    s.streak = 0;
    s.quick = 0;
    s.quickRun = 0;
    if (s.recent.filter((r) => !r).length >= 2) {
      if (s.lang > LANG_MIN) {
        s.lang -= 1;
        changes.push('down');
      }
      s.recent = [];
    }
  }
  return { skill: s, changes };
}

/** Stations for a timetable on this language level. */
export function stationsFor(lang: number): number {
  return [2, 2, 3, 3, 4, 5][clamp(lang, LANG_MIN, LANG_MAX)] ?? 2;
}

export interface TrackSettings {
  /** World pixels per second. */
  speed: number;
  /** Seconds a train waits at the signal before it leaves by itself. */
  wait: number;
  /** Trains that may be on the line at once. */
  onLine: number;
}

export function trackSettings(track: number): TrackSettings {
  switch (clamp(track, TRACK_MIN, TRACK_MAX)) {
    case 1:
      return { speed: 22, wait: 6, onLine: 1 };
    case 2:
      return { speed: 27, wait: 4.5, onLine: 1 };
    case 3:
      return { speed: 32, wait: 3.5, onLine: 2 };
    default:
      return { speed: 38, wait: 2.5, onLine: 2 };
  }
}

/** Calm mode: one train at a time, it waits at the signal until "Abfahrt", and runs at a gentle speed. */
export const CALM: TrackSettings = { speed: 30, wait: Number.POSITIVE_INFINITY, onLine: 1 };

/** The landscapes, in the order a student travels through them. */
export const REGIONS = ['andalucia', 'valencia', 'castilla', 'pirineos', 'galicia'] as const;
export type Region = (typeof REGIONS)[number];

/** Where the journey starts at a language level. */
export function regionFor(lang: number): Region {
  return regionOnTrip(lang, 0);
}

/**
 * A different landscape for every timetable: the level picks where the journey starts and each
 * timetable played moves on to the next region, so no two timetables in a row look the same.
 */
export function regionOnTrip(lang: number, timetables: number): Region {
  const i = (Math.max(1, Math.round(lang)) - 1 + Math.max(0, Math.floor(timetables))) % REGIONS.length;
  return REGIONS[i] ?? 'andalucia';
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, Math.round(v)));
}
