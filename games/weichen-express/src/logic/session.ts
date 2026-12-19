/**
 * One timetable being played: glues the trains (engine), the tasks (timetable) and the two
 * difficulty dials (adaptive) together. Pure and DOM-free; the play screen calls `tick` every frame.
 */
import { CALM, stationsFor, trackSettings, update, QUICK_SECONDS, TRACK_MIN, type Change, type Region, type Skill, type TrackSettings } from './adaptive.ts';
import { regionOfTopic, topicById, type Group, type Task, type TopicId } from './content/index.ts';
import { addTrain, createEngine, depart, removeTrain, setHeld, step, toggle, type EngineState, type ToggleResult, type Train } from './engine.ts';
import { layoutsWith } from './layouts.ts';
import { orient, settingFor, stationsOf, switchesOf, type Layout, type Orientation, type SwitchStates } from './network.ts';
import { createRng, type Rng } from './rng.ts';
import type { Season } from './season.ts';
import { createTimetable, nextGroup, record, summarize, type Result, type Summary, type Timetable } from './timetable.ts';

/** Seconds an arrived train stays at its station. */
export const LINGER = 1.6;
/** Seconds two trains that bumped into each other stay on the crossing before their cargo comes again. */
export const CRASH_LINGER = 2.4;

export interface Cargo {
  task: Task;
  attempt: 1 | 2;
  /** Number of the task in the timetable, from 1. */
  number: number;
}

export interface Session {
  topic: TopicId;
  /** Seed of this timetable; also picks the scenery. */
  seed: number;
  calm: boolean;
  skill: Skill;
  readonly startSkill: Skill;
  region: Region;
  /** Time of year for the picture only. */
  season: Season;
  layout: Layout;
  engine: EngineState;
  tt: Timetable;
  rng: Rng;
  /** Sign of each station, in the order of `stationsOf(layout)`. */
  labels: string[];
  pending: Cargo[];
  cargo: Map<number, Cargo>;
  linger: Map<number, number>;
  departedAt: Map<number, number>;
  started: number;
  done: boolean;
}

export type SessionEvent =
  | { type: 'labels'; labels: string[] }
  | { type: 'train'; train: Train; cargo: Cargo }
  | { type: 'departed'; train: Train }
  | { type: 'arrived'; train: Train; cargo: Cargo; stationId: string; label: string; correct: boolean; result: Result | null; changes: Change[]; tooFast: boolean }
  | { type: 'crash'; trains: [Train, Train]; cargo: Cargo[]; changes: Change[]; x: number; y: number }
  | { type: 'removed'; trainId: number }
  | { type: 'done'; summary: Summary };

export interface SessionOptions {
  topic: TopicId;
  skill: Skill;
  calm: boolean;
  orientation: Orientation;
  seed: number;
  /** Picks one of the networks for this number of stations (e.g. the count of timetables played). */
  variant: number;
  /** Forms that needed practice last time; they come back in this timetable. */
  carry?: readonly Group[];
  season?: Season;
}

export function createSession(o: SessionOptions): Session {
  const topic = topicById(o.topic);
  const stations = Math.min(stationsFor(o.skill.lang), topic.maxStations);
  // Crossing lines only when two trains may be out at once, so stopping one makes sense.
  const crossings = !o.calm && trackSettings(o.skill.track).onLine > 1;
  const options = layoutsWith(stations, crossings);
  const base = options[o.variant % options.length] ?? options[0];
  if (!base) throw new Error(`no layout for ${stations} stations`);
  const layout = orient(base, o.orientation);
  const rng = createRng(o.seed);
  const switches: SwitchStates = {};
  for (const s of switchesOf(layout)) switches[s.id] = rng() < 0.5 ? 0 : 1;
  return {
    topic: o.topic,
    seed: o.seed,
    calm: o.calm,
    skill: o.skill,
    startSkill: o.skill,
    region: regionOfTopic(o.topic, o.skill.lang, o.variant),
    season: o.season ?? { name: 'summer', festival: null },
    layout,
    engine: createEngine(layout, switches),
    tt: createTimetable(topic, stations, undefined, o.carry),
    rng,
    labels: [],
    pending: [],
    cargo: new Map(),
    linger: new Map(),
    departedAt: new Map(),
    started: 0,
    done: false,
  };
}

export function settingsOf(s: Session): TrackSettings {
  return s.calm ? CALM : trackSettings(s.skill.track);
}

export function totalTrains(s: Session): number {
  return s.tt.planned + s.tt.repeats.length + s.tt.groups.filter((g) => g.family.startsWith('repeat:')).length;
}

export function labelOf(s: Session, stationId: string): string {
  const i = stationsOf(s.layout).findIndex((st) => st.id === stationId);
  return s.labels[i] ?? '';
}

export function stationFor(s: Session, label: string): string | null {
  const i = s.labels.indexOf(label);
  return i === -1 ? null : (stationsOf(s.layout)[i]?.id ?? null);
}

export function waitingTrain(s: Session): Train | null {
  return s.engine.trains.find((t) => t.state === 'waiting') ?? null;
}

export function toggleSwitch(s: Session, id: string): ToggleResult {
  return toggle(s.engine, id);
}

/**
 * Sets every switch on the way to a station (tapping a station instead of each switch). Switches a
 * train is crossing stay as they are; the result says whether the route could be set.
 */
export function routeTo(s: Session, stationId: string): 'switched' | 'same' | 'locked' {
  let changed = false;
  let locked = false;
  for (const [id, v] of Object.entries(settingFor(s.layout, stationId))) {
    if (s.engine.switches[id] === v) continue;
    const r = toggle(s.engine, id);
    if (r === 'switched') changed = true;
    else if (r === 'locked') locked = true;
  }
  return locked ? 'locked' : changed ? 'switched' : 'same';
}

/** Stop a train on its way (to let another one over the crossing first), or let it go on. */
export function holdTrain(s: Session, trainId: number, held: boolean): boolean {
  return setHeld(s.engine, trainId, held);
}

export function departNow(s: Session): Train | null {
  const t = waitingTrain(s);
  if (!t || !depart(s.engine, t.id)) return null;
  s.departedAt.set(t.id, t.age);
  return t;
}

function scramble(s: Session): void {
  for (const sw of switchesOf(s.layout)) s.engine.switches[sw.id] = s.rng() < 0.5 ? 0 : 1;
}

function startGroup(s: Session, g: Group): void {
  s.labels = [...g.labels];
  s.pending = g.tasks.map((task) => ({ task, attempt: 1 as const, number: ++s.started }));
}

export function tick(s: Session, dt: number): SessionEvent[] {
  if (s.done) return [];
  const events: SessionEvent[] = [];
  const settings = settingsOf(s);

  for (const e of step(s.engine, dt, settings.speed)) {
    if (e.type === 'departed') {
      s.departedAt.set(e.train.id, e.train.age);
      events.push(e);
      continue;
    }
    if (e.type === 'crash') {
      // Not a grammar mistake: the cargo comes again as it was, and only the track dial slows down.
      const cargo = e.trains
        .flatMap((t) => {
          const c = s.cargo.get(t.id);
          return c ? [c] : [];
        })
        .sort((a, b) => a.number - b.number);
      s.pending.unshift(...cargo);
      for (const t of e.trains) s.linger.set(t.id, CRASH_LINGER);
      const changes: Change[] = [];
      if (s.skill.track > TRACK_MIN) {
        s.skill = { ...s.skill, track: s.skill.track - 1, quickRun: 0 };
        changes.push('slower');
      }
      events.push({ type: 'crash', trains: e.trains, cargo, changes, x: e.x, y: e.y });
      continue;
    }
    const cargo = s.cargo.get(e.train.id);
    if (!cargo) continue;
    const label = labelOf(s, e.stationId);
    const correct = label === cargo.task.answer;
    const decisionAt = e.train.lastDecision ?? (s.calm ? (s.departedAt.get(e.train.id) ?? null) : null);
    const decided = decisionAt !== null;
    let changes: Change[] = [];
    let result: Result | null = null;
    if (cargo.attempt === 1) {
      const r = update(s.skill, { correct, firstTry: correct, quick: decided && decisionAt <= QUICK_SECONDS, decided });
      s.skill = r.skill;
      changes = r.changes;
    }
    if (correct) result = cargo.attempt === 1 ? 'first' : 'second';
    else if (cargo.attempt === 2) result = 'missed';
    else s.pending.unshift({ ...cargo, attempt: 2 });
    if (result) record(s.tt, cargo.task, [...s.labels], result);
    s.linger.set(e.train.id, LINGER);
    events.push({ type: 'arrived', train: e.train, cargo, stationId: e.stationId, label, correct, result, changes, tooFast: !correct && !decided && cargo.attempt === 1 });
  }

  for (const [id, left] of s.linger) {
    const next = left - dt;
    if (next > 0) s.linger.set(id, next);
    else {
      s.linger.delete(id);
      s.cargo.delete(id);
      removeTrain(s.engine, id);
      events.push({ type: 'removed', trainId: id });
    }
  }

  const onLine = s.engine.trains.filter((t) => t.state !== 'arrived');
  if (s.pending.length === 0 && s.engine.trains.length === 0) {
    const g = nextGroup(s.tt, s.skill.lang, s.rng);
    if (!g) {
      s.done = true;
      events.push({ type: 'done', summary: summarize(s.tt) });
      return events;
    }
    startGroup(s, g);
    events.push({ type: 'labels', labels: [...s.labels] });
  }
  const running = onLine.filter((t) => t.state === 'running').length;
  const waiting = onLine.some((t) => t.state === 'waiting');
  const next = s.pending[0];
  // After a bump the line is cleared first; then the cargo comes again.
  const blocked = s.engine.trains.some((t) => t.state === 'crashed');
  if (next && !waiting && !blocked && running < settings.onLine) {
    s.pending.shift();
    // With no other train on its way, every new train finds the switches in a random position, so
    // "flip it once" never works by itself: the route has to be read each time.
    if (running === 0) scramble(s);
    const train = addTrain(s.engine, next.number, Number.isFinite(settings.wait) ? settings.wait : null);
    s.cargo.set(train.id, next);
    events.push({ type: 'train', train, cargo: next });
  }
  return events;
}
