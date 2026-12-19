/**
 * The shunting yard ("Satzbau"): words wait as wagons on sidings, and the student couples them behind
 * the engine in the right order. Pure and DOM-free like session.ts; it reuses the timetable (repeats,
 * forms that come back next time, summary) and the language dial. There is no track dial here.
 */
import { createSkill, update, type Change, type Region, type Skill } from './adaptive.ts';
import { regionOfTopic, topicById, type Group, type Task } from './content/index.ts';
import { rightOrders, sentenceById, written, type Sentence } from './content/satzbau.ts';
import { poseAt, route, type Pose } from './geometry.ts';
import { junction, orient, station, STATION_END, WORLD_LONG, WORLD_SHORT, nodes, trackLength, type Layout, type Orientation, type TrackNode } from './network.ts';
import { createRng, shuffle, type Rng } from './rng.ts';
import type { Season } from './season.ts';
import { createTimetable, nextGroup, record, summarize, type Result, type Summary, type Timetable } from './timetable.ts';

/** Sentences per timetable in the yard (each one takes longer than a train). */
export const YARD_SENTENCES = 8;
/** Sidings in the yard. */
export const SIDINGS = 4;
/** Wagons per siding at most. */
export const SLOTS = 2;
/** Seconds per wagon that still count as quick. */
export const QUICK_PER_WAGON = 2.5;
/** Levels on which a wagon that does not belong stands on the sidings too. */
export const DECOY_FROM = 4;

export interface Wagon {
  id: number;
  text: string;
  /** Where it waits when not coupled. */
  siding: number;
  slot: number;
  decoy: boolean;
}

export interface Yard {
  sentence: Sentence;
  task: Task;
  wagons: Wagon[];
  /** Coupled wagons, from the engine outwards. */
  train: number[];
  attempt: 1 | 2;
  /** Number of the sentence in the timetable, from 1. */
  number: number;
  /** Seconds since the yard was set up. */
  age: number;
  /** After a wrong first try: the first wagon that was in the wrong place. */
  wrongAt: number | null;
}

export interface CouplingSession {
  topic: 'satzbau';
  seed: number;
  skill: Skill;
  readonly startSkill: Skill;
  region: Region;
  season: Season;
  tt: Timetable;
  rng: Rng;
  yard: Yard | null;
  started: number;
  done: boolean;
}

export interface CouplingOptions {
  skill: Skill;
  seed: number;
  carry?: readonly Group[];
  season?: Season;
  /** Timetables played before: picks the region, like on the routing lines. */
  timetables?: number;
}

export function createCoupling(o: CouplingOptions): CouplingSession {
  const s: CouplingSession = {
    topic: 'satzbau',
    seed: o.seed,
    skill: o.skill,
    startSkill: o.skill,
    region: regionOfTopic('satzbau', o.skill.lang, o.timetables ?? 0),
    season: o.season ?? { name: 'summer', festival: null },
    tt: createTimetable(topicById('satzbau'), 1, YARD_SENTENCES, o.carry),
    rng: createRng(o.seed),
    yard: null,
    started: 0,
    done: false,
  };
  nextYard(s);
  return s;
}

/** The wagons needed for the sentence (decoys excluded). */
export function needed(y: Yard): number {
  return y.sentence.words.length;
}

function setUp(s: CouplingSession, task: Task, attempt: 1 | 2, number: number): Yard {
  const sentence = sentenceById(task.key.replace(/^satzbau:/, ''));
  const texts = [...sentence.words.map((text) => ({ text, decoy: false }))];
  if (sentence.decoy && s.skill.lang >= DECOY_FROM) texts.push({ text: sentence.decoy, decoy: true });
  // Wagons are spread over the sidings in a random order, never in the order of the sentence.
  let order = shuffle(s.rng, texts);
  for (let k = 0; k < 5 && order.every((w, i) => w.text === texts[i]?.text); k++) order = shuffle(s.rng, texts);
  const places = shuffle(
    s.rng,
    Array.from({ length: SIDINGS * SLOTS }, (_, i) => ({ siding: i % SIDINGS, slot: Math.floor(i / SIDINGS) })),
  )
    .slice(0, order.length)
    // Fill the front slot of a siding before the back one.
    .sort((a, b) => a.slot - b.slot);
  const wagons = order.map((w, i) => ({ id: i + 1, text: w.text, decoy: w.decoy, siding: places[i]?.siding ?? 0, slot: places[i]?.slot ?? 0 }));
  return { sentence, task, wagons, train: [], attempt, number, age: 0, wrongAt: null };
}

function nextYard(s: CouplingSession): void {
  const g = nextGroup(s.tt, s.skill.lang, s.rng);
  const task = g?.tasks[0];
  if (!task) {
    s.yard = null;
    s.done = true;
    return;
  }
  s.yard = setUp(s, task, 1, ++s.started);
}

export function advance(s: CouplingSession, dt: number): void {
  if (s.yard) s.yard.age += dt;
}

/** Couple a waiting wagon behind the last one. */
export function couple(s: CouplingSession, wagonId: number): boolean {
  const y = s.yard;
  if (!y || y.train.includes(wagonId) || !y.wagons.some((w) => w.id === wagonId)) return false;
  y.train.push(wagonId);
  y.wrongAt = null;
  return true;
}

/** Uncouple a wagon; every wagon behind it goes back to its siding too. Returns the wagons moved. */
export function uncouple(s: CouplingSession, wagonId: number): number[] {
  const y = s.yard;
  if (!y) return [];
  const i = y.train.indexOf(wagonId);
  if (i === -1) return [];
  y.wrongAt = null;
  return y.train.splice(i);
}

export function textsOf(y: Yard, ids: readonly number[] = y.train): string[] {
  return ids.map((id) => y.wagons.find((w) => w.id === id)?.text ?? '');
}

export function canDepart(y: Yard): boolean {
  return y.train.length === needed(y);
}

export type DepartResult =
  | { type: 'right'; result: Result; changes: Change[]; sentence: string }
  | { type: 'wrong'; at: number; decoy: boolean; changes: Change[] }
  | { type: 'missed'; changes: Change[]; sentence: string; rule: Task['rule'] };

/** How many wagons from the engine are right, against the right order that fits best. */
export function rightPrefix(y: Yard): number {
  const train = textsOf(y);
  let best = 0;
  for (const order of rightOrders(y.sentence)) {
    let k = 0;
    while (k < train.length && train[k] === order[k]) k++;
    best = Math.max(best, k);
  }
  return best;
}

/** The train leaves. Right: the next sentence comes. Wrong on the first try: the wagons from the first wrong one go back. */
export function departYard(s: CouplingSession): DepartResult | null {
  const y = s.yard;
  if (!y || !canDepart(y)) return null;
  const k = rightPrefix(y);
  const correct = k === needed(y);
  let changes: Change[] = [];
  if (y.attempt === 1) {
    const quick = y.age <= QUICK_PER_WAGON * needed(y) + 2;
    const r = update(s.skill, { correct, firstTry: correct, quick, decided: true });
    s.skill = r.skill;
    changes = r.changes;
  }
  const sentence = written(y.sentence.words, y.sentence.question);
  if (correct) {
    const result: Result = y.attempt === 1 ? 'first' : 'second';
    record(s.tt, y.task, [], result);
    return { type: 'right', result, changes, sentence };
  }
  if (y.attempt === 1) {
    const decoy = y.train.some((id) => y.wagons.find((w) => w.id === id)?.decoy === true);
    y.attempt = 2;
    y.wrongAt = y.train[k] ?? null;
    y.train.splice(k);
    return { type: 'wrong', at: k, decoy, changes };
  }
  record(s.tt, y.task, [], 'missed');
  return { type: 'missed', changes, sentence, rule: y.task.rule };
}

/** After the feedback for a finished sentence: set up the next one, or end the timetable. */
export function nextSentence(s: CouplingSession): Summary | null {
  nextYard(s);
  return s.done ? summarize(s.tt) : null;
}

export function totalSentences(s: CouplingSession): number {
  return s.tt.planned + s.tt.repeats.length + s.tt.groups.filter((g) => g.family.startsWith('repeat:')).length;
}

export { createSkill };

// ---------- The yard ----------

const E = STATION_END;
/** Sidings (top to bottom in landscape) and the main track where the train is put together. */
export function yardLayout(orientation: Orientation): Layout {
  const ys = [32, 62, 92, 122];
  const main = 152;
  const base: Layout = {
    id: 'rangierbahnhof',
    width: WORLD_LONG,
    height: WORLD_SHORT,
    orientation: 'landscape',
    root: junction(
      'w1',
      route([-12, main], [20, main]),
      station('main', route([20, main], [E, main])),
      junction(
        'w2',
        route([20, main], [44, ys[3] ?? 0], [52, ys[3] ?? 0]),
        station('s3', route([52, ys[3] ?? 0], [E, ys[3] ?? 0])),
        junction(
          'w3',
          route([52, ys[3] ?? 0], [76, ys[2] ?? 0], [84, ys[2] ?? 0]),
          station('s2', route([84, ys[2] ?? 0], [E, ys[2] ?? 0])),
          junction('w4', route([84, ys[2] ?? 0], [108, ys[1] ?? 0], [116, ys[1] ?? 0]), station('s1', route([116, ys[1] ?? 0], [E, ys[1] ?? 0])), station('s0', route([116, ys[1] ?? 0], [140, ys[0] ?? 0], [E, ys[0] ?? 0]))),
        ),
      ),
    ),
  };
  return orient(base, orientation);
}

/** Spacing of wagons on a track, in world pixels. */
export const WAGON_GAP = 30;

function nodeById(layout: Layout, id: string): TrackNode {
  const n = nodes(layout.root).find((x) => x.id === id);
  if (!n) throw new Error(`no track ${id}`);
  return n;
}

/** Where the engine stands on the main track. */
export function enginePose(layout: Layout, pushed = 0): Pose {
  return poseAt(nodeById(layout, 'main').path, 16 + pushed);
}

/** Where a wagon stands: on the main track behind the engine, or on its siding. */
export function wagonPose(layout: Layout, y: Yard, w: Wagon, pushed = 0): Pose {
  const i = y.train.indexOf(w.id);
  if (i >= 0) return poseAt(nodeById(layout, 'main').path, 16 + WAGON_GAP * (i + 1) + pushed);
  const n = nodeById(layout, `s${w.siding}`);
  // Two wagon lengths between slots, and every other siding shifted by one, so neighbouring labels never meet.
  return poseAt(n.path, trackLength(n) - 18 - WAGON_GAP * (2 * w.slot + (w.siding % 2)));
}
