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
  /** Forms that needed practice in the timetable before ("Freie Fahrt"): mixed in between new groups. */
  carry: Group[];
}

/** At most this many forms come back from the timetable before. */
export const MAX_CARRY = 3;

export function createTimetable(topic: Topic, stations: number, planned = TIMETABLE_TRAINS, carry: readonly Group[] = []): Timetable {
  const n = Math.min(stations, topic.maxStations);
  const fitting = carry.flatMap((g) => fitLabels(g, n)).slice(0, MAX_CARRY);
  return { topic, stations: n, planned, groups: [], repeats: [], deliveries: [], recentFamilies: [], recentKeys: [], carry: fitting };
}

/**
 * A carried group keeps its signs if the network has as many stations; with fewer stations some wrong
 * signs are left out (never the answers). With more stations it cannot be asked fairly and is dropped.
 */
function fitLabels(g: Group, stations: number): Group[] {
  if (g.labels.length === stations) return [g];
  if (g.labels.length < stations) return [];
  const answers = new Set(g.tasks.map((t) => t.answer));
  if (answers.size > stations) return [];
  const keep = new Set([...answers, ...g.labels.filter((l) => !answers.has(l)).slice(0, stations - answers.size)]);
  return [{ ...g, labels: g.labels.filter((l) => keep.has(l)) }];
}

export function tasksHandedOut(tt: Timetable): number {
  return tt.groups.reduce((n, g) => n + g.tasks.length, 0);
}

/** The next group, or null when the timetable is complete. */
export function nextGroup(tt: Timetable, level: number, rng: Rng): Group | null {
  const left = tt.planned - tasksHandedOut(tt);
  // Every second group is a form from last time, while there are any.
  if (left > 0 && tt.carry.length > 0 && tt.groups.length % 2 === 1) {
    const carried = tt.carry.shift() as Group;
    const group: Group = { ...carried, tasks: carried.tasks.slice(0, left) };
    tt.groups.push(group);
    tt.recentKeys.push(...group.tasks.map((t) => t.key));
    return group;
  }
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
  /** The practise forms with the signs they were asked with, to come back in the next timetable. */
  again: Group[];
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
    again: entries
      .filter((e) => !e.ok)
      .flatMap((e) => {
        const d = tt.deliveries.find((x) => x.task.key === e.task.key);
        return d ? [{ family: `again:${e.task.key}`, labels: d.labels, tasks: [e.task] }] : [];
      }),
  };
}
