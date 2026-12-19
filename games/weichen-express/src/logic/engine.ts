/**
 * Trains on a network. Pure and deterministic: the UI calls `step` with the elapsed time and
 * reacts to the events. Switches can be set until the train's head reaches them; a train that is
 * still crossing a switch locks it.
 */
import { poseAt, type Pose } from './geometry.ts';
import { crossingsOf, routeFrom, switchesOf, trackLength, type Crossing, type Layout, type SwitchNode, type SwitchState, type SwitchStates, type TrackNode } from './network.ts';

/** Length of a train (engine + tender + wagons) in world pixels. */
export const TRAIN_LENGTH = 60;
/** A switch locks when a train's head is this close to it. */
export const LOCK_DISTANCE = 8;
/** Trains stop this far before the end of the station track. */
export const STOP_MARGIN = 4;
/** A waiting train stands this far into the picture, just past the tunnel. */
export const SIGNAL_AT = 30;

/** How close to a crossing (along the track) a train has to be to block it. */
export const CROSSING_ZONE = 5;

export type TrainState = 'waiting' | 'running' | 'arrived' | 'crashed';

export interface Train {
  id: number;
  /** Opaque reference for the UI (e.g. the index of the task in the timetable). */
  ref: number;
  state: TrainState;
  /** Nodes travelled so far; the last one is where the head is. */
  trail: TrackNode[];
  /** Distance of the head along the last node's path. */
  d: number;
  /** Seconds until a waiting train leaves by itself; `null` waits for `depart`. */
  waitLeft: number | null;
  /** Seconds since the train appeared. */
  age: number;
  /** Seconds since the train appeared when a switch was last set while this train was on its way (null: never). */
  lastDecision: number | null;
  /** Stopped on the line by the student (to let another train cross first). */
  held: boolean;
}

export interface EngineState {
  layout: Layout;
  switches: SwitchStates;
  trains: Train[];
  nextId: number;
  crossings: Crossing[];
}

export type EngineEvent =
  | { type: 'departed'; train: Train }
  | { type: 'arrived'; train: Train; stationId: string }
  | { type: 'crash'; trains: [Train, Train]; x: number; y: number };

export function createEngine(layout: Layout, switches?: SwitchStates): EngineState {
  const states: SwitchStates = {};
  for (const s of switchesOf(layout)) states[s.id] = switches?.[s.id] ?? 0;
  return { layout, switches: states, trains: [], nextId: 1, crossings: crossingsOf(layout) };
}

/** A new train at the signal. `wait` seconds until it leaves by itself, or `null` to wait for `depart`. */
export function addTrain(state: EngineState, ref: number, wait: number | null): Train {
  const train: Train = { id: state.nextId++, ref, state: 'waiting', trail: [state.layout.root], d: SIGNAL_AT, waitLeft: wait, age: 0, lastDecision: null, held: false };
  state.trains.push(train);
  return train;
}

export function removeTrain(state: EngineState, id: number): void {
  state.trains = state.trains.filter((t) => t.id !== id);
}

export function depart(state: EngineState, id: number): boolean {
  const train = state.trains.find((t) => t.id === id);
  if (!train || train.state !== 'waiting' || blockedAtSignal(state, train)) return false;
  train.state = 'running';
  train.waitLeft = null;
  return true;
}

/** Another train is still on the first section, too close to leave safely. */
function blockedAtSignal(state: EngineState, train: Train): boolean {
  return state.trains.some((t) => t !== train && t.state === 'running' && t.trail.length === 1 && t.d - TRAIN_LENGTH < SIGNAL_AT + 12);
}

/** Stop a train on the line, or let it go on. Only running trains can be held. */
export function setHeld(state: EngineState, id: number, held: boolean): boolean {
  const train = state.trains.find((t) => t.id === id);
  if (!train || train.state !== 'running') return false;
  train.held = held;
  return true;
}

/** The part of `node` the train's body covers, as distances along the node, or null. */
export function span(train: Train, node: TrackNode): [number, number] | null {
  let left = TRAIN_LENGTH;
  for (let i = train.trail.length - 1; i >= 0 && left > 0; i--) {
    const n = train.trail[i] as TrackNode;
    const to = i === train.trail.length - 1 ? train.d : trackLength(n);
    const from = Math.max(0, to - left);
    if (n === node) return [from, to];
    left -= to - from;
  }
  return null;
}

function covers(train: Train, node: TrackNode, d: number): boolean {
  const sp = span(train, node);
  return sp !== null && sp[0] - CROSSING_ZONE <= d && d <= sp[1] + CROSSING_ZONE;
}

/** Where a train is `back` pixels behind its head (for wagons and the lock check). */
export function locate(train: Train, back = 0): { node: TrackNode; d: number } {
  let i = train.trail.length - 1;
  let d = train.d - back;
  while (d < 0 && i > 0) {
    i -= 1;
    d += trackLength(train.trail[i] as TrackNode);
  }
  return { node: train.trail[i] as TrackNode, d };
}

export function poseOf(train: Train, back = 0): Pose {
  const at = locate(train, back);
  return poseAt(at.node.path, at.d);
}

export function isLocked(state: EngineState, sw: SwitchNode): boolean {
  return state.trains.some((t) => {
    if (t.state !== 'running') return false;
    const head = t.trail[t.trail.length - 1];
    if (head === sw && trackLength(sw) - t.d <= LOCK_DISTANCE) return true;
    // Head already past the switch, but the tail may still be on it.
    const idx = t.trail.indexOf(sw);
    if (idx === -1 || idx === t.trail.length - 1) return false;
    const tail = locate(t, TRAIN_LENGTH);
    return t.trail.indexOf(tail.node) <= idx;
  });
}

export type ToggleResult = 'switched' | 'locked' | 'unknown';

export function toggle(state: EngineState, switchId: string): ToggleResult {
  const sw = switchesOf(state.layout).find((s) => s.id === switchId);
  if (!sw) return 'unknown';
  if (isLocked(state, sw)) return 'locked';
  state.switches[switchId] = (state.switches[switchId] === 1 ? 0 : 1) as SwitchState;
  for (const t of state.trains) if (t.state !== 'arrived') t.lastDecision = t.age;
  return 'switched';
}

/** The station a train will reach with the switches as they are now. */
export function headingTo(state: EngineState, train: Train): string {
  const head = train.trail[train.trail.length - 1] as TrackNode;
  const last = routeFrom(head, state.switches).at(-1);
  return last?.id ?? '';
}

/** Advance all trains by `dt` seconds at `speed` pixels per second. */
export function step(state: EngineState, dt: number, speed: number): EngineEvent[] {
  const events: EngineEvent[] = [];
  for (const t of state.trains) {
    if (t.state === 'arrived' || t.state === 'crashed') continue;
    t.age += dt;
    if (t.state === 'waiting') {
      if (t.waitLeft !== null) {
        t.waitLeft = Math.max(0, t.waitLeft - dt);
        if (t.waitLeft === 0 && !blockedAtSignal(state, t)) {
          t.state = 'running';
          t.waitLeft = null;
          events.push({ type: 'departed', train: t });
        }
      }
      continue;
    }
    if (t.held) continue;
    // Keep distance to a train ahead on the same piece of track.
    let move = speed * dt;
    const head = t.trail[t.trail.length - 1] as TrackNode;
    for (const other of state.trains) {
      if (other === t || other.state === 'waiting') continue;
      const tail = locate(other, TRAIN_LENGTH);
      if (tail.node === head && tail.d > t.d) move = Math.min(move, Math.max(0, tail.d - t.d - 6));
    }
    t.d += move;
    // Cross switches as long as the head runs past the end of a piece.
    for (;;) {
      const node = t.trail[t.trail.length - 1] as TrackNode;
      const len = trackLength(node);
      if (node.kind === 'station') {
        if (t.d >= len - STOP_MARGIN) {
          t.d = len - STOP_MARGIN;
          t.state = 'arrived';
          events.push({ type: 'arrived', train: t, stationId: node.id });
        }
        break;
      }
      if (t.d < len) break;
      t.d -= len;
      t.trail.push(node.branches[state.switches[node.id] ?? 0]);
    }
  }
  // Two trains on a crossing at the same time bump into each other.
  for (const c of state.crossings) {
    const onLine = state.trains.filter((t) => t.state === 'running');
    const ta = onLine.find((t) => covers(t, c.a, c.da));
    const tb = onLine.find((t) => t !== ta && covers(t, c.b, c.db));
    if (ta && tb) {
      ta.state = 'crashed';
      tb.state = 'crashed';
      ta.held = false;
      tb.held = false;
      events.push({ type: 'crash', trains: [ta, tb], x: c.x, y: c.y });
    }
  }
  return events;
}
