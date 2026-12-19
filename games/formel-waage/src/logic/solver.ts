/**
 * Shortest way to the solution (breadth-first search over sensible moves). Used for the step goal
 * of a task ("Par"), for hints, and to tell a step that helps from a detour.
 */
import { equationKey, isIsolated, size, type Equation } from './expr.ts';
import { applyOp, sensibleOps, type Op, type OpContext } from './ops.ts';

export interface Plan {
  /** Number of moves still needed. */
  distance: number;
  /** The moves of one shortest way. */
  ops: Op[];
}

const MAX_DEPTH = 8;
const MAX_NODES = 6000;

/** Prefer the order taught in school: brackets, then + and −, then · and ÷, then roots. */
const ORDER: Record<Op['kind'], number> = { combine: 0, expand: 0, factor: 3, add: 1, sub: 1, mul: 2, div: 2, sqrt: 4, square: 5, swap: 6 };

const cache = new Map<string, Plan | null>();

export function solve(start: Equation, ctx: OpContext): Plan | null {
  const cacheKey = `${ctx.kind}:${ctx.target}:${equationKey(start)}`;
  const hit = cache.get(cacheKey);
  if (hit !== undefined) return hit;
  const result = search(start, ctx);
  if (cache.size > 2000) cache.clear();
  cache.set(cacheKey, result);
  return result;
}

function search(start: Equation, ctx: OpContext): Plan | null {
  if (isIsolated(start, ctx.target)) return { distance: 0, ops: [] };
  const startSize = size(start);
  let frontier: { e: Equation; path: Op[] }[] = [{ e: start, path: [] }];
  const seen = new Set([equationKey(start)]);
  let nodes = 0;
  for (let depth = 1; depth <= MAX_DEPTH && frontier.length > 0; depth++) {
    const next: { e: Equation; path: Op[] }[] = [];
    for (const node of frontier) {
      const ops = sensibleOps(node.e, ctx).sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
      for (const op of ops) {
        const r = applyOp(node.e, op, ctx);
        if (!r.ok) continue;
        const k = equationKey(r.value);
        if (seen.has(k)) continue;
        seen.add(k);
        const path = [...node.path, op];
        if (isIsolated(r.value, ctx.target)) return { distance: depth, ops: path };
        // Equations that balloon are never part of a sensible way.
        if (size(r.value) > startSize * 3 + 12) continue;
        next.push({ e: r.value, path });
        if (++nodes > MAX_NODES) return null;
      }
    }
    frontier = next;
  }
  return null;
}
