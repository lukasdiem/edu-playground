/**
 * Track networks: a tree that starts in the tunnel, splits at switches and ends at stations.
 * Every node owns the piece of track that leads to it from its parent (or from the tunnel).
 */
import { length, sample, transpose, type Pt } from './geometry.ts';

export type SwitchState = 0 | 1;

export interface StationNode {
  kind: 'station';
  id: string;
  path: Pt[];
}

export interface SwitchNode {
  kind: 'switch';
  id: string;
  path: Pt[];
  branches: [TrackNode, TrackNode];
}

export type TrackNode = StationNode | SwitchNode;

export type Orientation = 'landscape' | 'portrait';

export interface Layout {
  id: string;
  /** World size in pixels. */
  width: number;
  height: number;
  orientation: Orientation;
  root: TrackNode;
}

export const WORLD_LONG = 320;
export const WORLD_SHORT = 180;
/** Where the stations' track ends, along the direction of travel. */
export const STATION_END = 262;

export function station(id: string, path: Pt[]): StationNode {
  return { kind: 'station', id, path };
}

export function junction(id: string, path: Pt[], a: TrackNode, b: TrackNode): SwitchNode {
  return { kind: 'switch', id, path, branches: [a, b] };
}

export function nodes(root: TrackNode): TrackNode[] {
  const out: TrackNode[] = [];
  const queue: TrackNode[] = [root];
  while (queue.length > 0) {
    const n = queue.shift() as TrackNode;
    out.push(n);
    if (n.kind === 'switch') queue.push(...n.branches);
  }
  return out;
}

export function switchesOf(layout: Layout): SwitchNode[] {
  return nodes(layout.root).filter((n): n is SwitchNode => n.kind === 'switch');
}

/** Stations, sorted along the cross axis (top to bottom in landscape, left to right in portrait). */
export function stationsOf(layout: Layout): StationNode[] {
  const cross = layout.orientation === 'landscape' ? 1 : 0;
  return nodes(layout.root)
    .filter((n): n is StationNode => n.kind === 'station')
    .sort((a, b) => (endOf(a)[cross] ?? 0) - (endOf(b)[cross] ?? 0));
}

export function endOf(node: TrackNode): Pt {
  return node.path[node.path.length - 1] ?? [0, 0];
}

export function parentOf(layout: Layout, node: TrackNode): SwitchNode | null {
  return switchesOf(layout).find((s) => s.branches.includes(node)) ?? null;
}

export type SwitchStates = Record<string, SwitchState>;

/** The nodes a train passes with the current switch states, from the tunnel to a station. */
export function routeFrom(start: TrackNode, states: SwitchStates): TrackNode[] {
  const out: TrackNode[] = [start];
  let n = start;
  while (n.kind === 'switch') {
    n = n.branches[states[n.id] ?? 0];
    out.push(n);
  }
  return out;
}

export function destination(layout: Layout, states: SwitchStates): StationNode {
  const last = routeFrom(layout.root, states).at(-1);
  if (!last || last.kind !== 'station') throw new Error('route without a station');
  return last;
}

/** Switch states that lead from the tunnel to `stationId` (only the switches on the way). */
export function settingFor(layout: Layout, stationId: string): SwitchStates {
  const walk = (n: TrackNode, acc: SwitchStates): SwitchStates | null => {
    if (n.kind === 'station') return n.id === stationId ? acc : null;
    return walk(n.branches[0], { ...acc, [n.id]: 0 }) ?? walk(n.branches[1], { ...acc, [n.id]: 1 });
  };
  const found = walk(layout.root, {});
  if (!found) throw new Error(`no route to ${stationId}`);
  return found;
}

export function trackLength(node: TrackNode): number {
  return length(node.path);
}

function mapNode(n: TrackNode, f: (p: Pt[]) => Pt[]): TrackNode {
  return n.kind === 'station' ? station(n.id, f(n.path)) : junction(n.id, f(n.path), mapNode(n.branches[0], f), mapNode(n.branches[1], f));
}

/** The same network for a portrait screen: trains come from the top and stations are at the bottom. */
export function orient(layout: Layout, orientation: Orientation): Layout {
  if (layout.orientation === orientation) return layout;
  return { ...layout, orientation, width: layout.height, height: layout.width, root: mapNode(layout.root, transpose) };
}

/** Direction a branch takes right after its switch, seen from the train: towards smaller or larger cross coordinate. */
export function branchSide(layout: Layout, sw: SwitchNode, index: SwitchState): 'minus' | 'straight' | 'plus' {
  const cross = layout.orientation === 'landscape' ? 1 : 0;
  const path = sw.branches[index].path;
  const start = path[0];
  const probe = path[Math.min(path.length - 1, 24)];
  if (!start || !probe) return 'straight';
  const delta = (probe[cross] ?? 0) - (start[cross] ?? 0);
  return delta < -2 ? 'minus' : delta > 2 ? 'plus' : 'straight';
}

/** A place where two pieces of track cross on the level, with the distance along each piece. */
export interface Crossing {
  a: TrackNode;
  da: number;
  b: TrackNode;
  db: number;
  x: number;
  y: number;
}

/** Level crossings of a network: pieces that are not neighbours at a switch but touch each other. */
export function crossingsOf(layout: Layout): Crossing[] {
  const pieces = nodes(layout.root);
  const out: Crossing[] = [];
  const STEP = 0.5;
  for (let i = 0; i < pieces.length; i++) {
    for (let j = i + 1; j < pieces.length; j++) {
      const a = pieces[i] as TrackNode;
      const b = pieces[j] as TrackNode;
      const related = parentOf(layout, a) === parentOf(layout, b) || parentOf(layout, a) === b || parentOf(layout, b) === a;
      if (related) continue;
      const sa = sample(a.path, STEP);
      const sb = sample(b.path, STEP);
      let best = { d: 2, ia: -1, ib: -1 };
      sa.forEach((p, ia) =>
        sb.forEach((q, ib) => {
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < best.d) best = { d, ia, ib };
        }),
      );
      const p = sa[best.ia];
      if (best.ia >= 0 && p) out.push({ a, da: best.ia * STEP, b, db: best.ib * STEP, x: p.x, y: p.y });
    }
  }
  return out;
}
