/**
 * A timetable ("Fahrplan") is one round: about ten trains on one network, in groups that share the
 * station signs. Groups are made one at a time, so a level change shows up in the next group. A task
 * that went wrong twice comes back once more at the end of the timetable.
 */
import type { Group, Task, Topic } from './content/types.ts';
import type { Rng } from './rng.ts';

export const TIMETABLE_TRAINS = 10;
/** At most this many repeats are added to a timetable. */
export const MAX_REPEATS = 3;

export type Result = 'first' | 'second' | 'missed';

export interface Delivery {
  task: Task;
  labels: string[];
  result: Result;
}

export interface Timetable {
  topic: Topic;
  stations: number;
  planned: number;
  /** Groups handed out so far. */
  groups: Group[];
  /** Tasks to repeat, with the signs they were asked with. */
  repeats: Group[];
  deliveries: Delivery[];
  recentFamilies: string[];
  recentKeys: string[];
}

export function createTimetable(topic: Topic, stations: number, planned = TIMETABLE_TRAINS): Timetable {
  return { topic, stations: Math.min(stations, topic.maxStations), planned, groups: [], repeats: [], deliveries: [], recentFamilies: [], recentKeys: [] };
}

export function tasksHandedOut(tt: Timetable): number {
  return tt.groups.reduce((n, g) => n + g.tasks.length, 0);
}

/** The next group, or null when the timetable is complete. */
export function nextGroup(tt: Timetable, level: number, rng: Rng): Group | null {
  const left = tt.planned - tasksHandedOut(tt);
  if (left > 0) {
    const avoid = new Set([...tt.recentFamilies.slice(-3), ...tt.recentKeys.slice(-12)]);
    const g = tt.topic.group(level, tt.stations, rng, avoid);
    const group: Group = { ...g, tasks: g.tasks.slice(0, left) };
    tt.groups.push(group);
    tt.recentFamilies.push(group.family);
    tt.recentKeys.push(...group.tasks.map((t) => t.key));
    return group;
  }
  const repeat = tt.repeats.shift();
  if (repeat) {
    tt.groups.push(repeat);
    return repeat;
  }
  return null;
}

/** Record how a task ended. A task missed on both tries is queued once for the end of the timetable. */
export function record(tt: Timetable, task: Task, labels: string[], result: Result): void {
  tt.deliveries.push({ task, labels, result });
  const isRepeat = tt.deliveries.filter((d) => d.task.key === task.key).length > 1;
  if (result === 'missed' && !isRepeat && tt.repeats.length < MAX_REPEATS) {
    tt.repeats.push({ family: `repeat:${task.key}`, labels, tasks: [task] });
  }
}

export interface Summary {
  total: number;
  firstTry: number;
  /** Forms that went right on the first try every time. */
  solid: Task[];
  /** Forms that needed a second try or were missed at least once. */
  practise: Task[];
}

export function summarize(tt: Timetable): Summary {
  const byKey = new Map<string, { task: Task; ok: boolean }>();
  for (const d of tt.deliveries) {
    const prev = byKey.get(d.task.key);
    byKey.set(d.task.key, { task: d.task, ok: (prev?.ok ?? true) && d.result === 'first' });
  }
  const entries = [...byKey.values()];
  return {
    total: tt.deliveries.length,
    firstTry: tt.deliveries.filter((d) => d.result === 'first').length,
    solid: entries.filter((e) => e.ok).map((e) => e.task),
    practise: entries.filter((e) => !e.ok).map((e) => e.task),
  };
}
