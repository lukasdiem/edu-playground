/**
 * One task being solved: the lines written so far, mistakes, hints, and the feedback for each move.
 * Any order of allowed moves is fine; the task is solved as soon as the variable stands alone.
 */
import { dedupeInterim, interimLines, type Interim } from './display.ts';
import { isIsolated, type Equation, type Term } from './expr.ts';
import { resolveDoubleFractions } from './finish.ts';
import { applyOp, kindOf, type Op, type OpContext, type Refusal } from './ops.ts';
import { eq as parse } from './parse.ts';
import type { TaskDef } from './levels.ts';
import { solve } from './solver.ts';

export interface Line {
  eq: Equation;
  /** The move that led from this line to the next one. */
  op?: Op;
  /** Lines the game writes between this line and the next (whole fraction, double fraction). */
  interim?: Interim[];
  /** The solved line had a double fraction: the game expands it with this and writes the clean result below. */
  resolve?: Term;
}

export interface TaskState {
  def: TaskDef;
  ctx: OpContext;
  lines: Line[];
  /** Moves that were not allowed. */
  mistakes: number;
  /** Hints that named a move. */
  hints: number;
  /** Fewest moves needed from the start. */
  par: number;
  solved: boolean;
  /** The lines before "start over", so that undo can bring them back. Cleared by the next move. */
  resetFrom?: Line[];
}

export type Progress = 'closer' | 'same' | 'detour';
export type Feedback =
  | { kind: 'refused'; op: Op; reason: Refusal }
  | { kind: 'moved'; op: Op; progress: Progress; solved: boolean };

export function createTask(def: TaskDef): TaskState {
  const start = parse(def.eq);
  const ctx: OpContext = { target: def.target, kind: kindOf(start, def.target) };
  const plan = solve(start, ctx);
  return { def, ctx, lines: [{ eq: start }], mistakes: 0, hints: 0, par: plan?.distance ?? 1, solved: isIsolated(start, def.target) };
}

export function current(s: TaskState): Equation {
  return (s.lines[s.lines.length - 1] as Line).eq;
}

/** Moves that count as steps: swapping sides is free. */
export function steps(s: TaskState): number {
  return s.lines.filter((l) => l.op && l.op.kind !== 'swap').length;
}

function distance(e: Equation, ctx: OpContext): number {
  return solve(e, ctx)?.distance ?? Number.POSITIVE_INFINITY;
}

export function move(s: TaskState, op: Op): { state: TaskState; feedback: Feedback } {
  if (s.solved) return { state: s, feedback: { kind: 'refused', op, reason: 'notApplicable' } };
  const before = current(s);
  const r = applyOp(before, op, s.ctx);
  if (!r.ok) {
    const counts = r.reason !== 'notApplicable' && r.reason !== 'tooBig';
    return { state: { ...s, mistakes: s.mistakes + (counts ? 1 : 0) }, feedback: { kind: 'refused', op, reason: r.reason } };
  }
  const interim = dedupeInterim(before, interimLines(before, op), r.value);
  const lines: Line[] = [...s.lines.slice(0, -1), interim.length > 0 ? { eq: before, op, interim } : { eq: before, op }, { eq: r.value }];
  const solved = isIsolated(r.value, s.ctx.target);
  // A solution never ends with a double fraction: resolve it in its own lines (no step).
  const res = solved ? resolveDoubleFractions(r.value) : null;
  if (res) lines.splice(-1, 1, { eq: r.value, resolve: res.by, interim: dedupeInterim(r.value, res.lines, res.result) }, { eq: res.result });
  const d0 = distance(before, s.ctx);
  const d1 = solved ? 0 : distance(r.value, s.ctx);
  const progress: Progress = op.kind === 'swap' ? 'same' : d1 < d0 ? 'closer' : d1 === d0 ? 'same' : 'detour';
  const { resetFrom: _dropped, ...rest } = s;
  return { state: { ...rest, lines, solved }, feedback: { kind: 'moved', op, progress, solved } };
}

export function undo(s: TaskState): TaskState {
  if (s.solved) return s;
  if (s.lines.length < 2) {
    if (!s.resetFrom) return s;
    const { resetFrom, ...rest } = s;
    return { ...rest, lines: resetFrom };
  }
  const lines = s.lines.slice(0, -1);
  const last = lines[lines.length - 1] as Line;
  lines[lines.length - 1] = { eq: last.eq };
  return { ...s, lines };
}

export function canUndo(s: TaskState): boolean {
  return !s.solved && (s.lines.length > 1 || s.resetFrom !== undefined);
}

/**
 * Start over from the original equation. Mistakes and hints stay counted (they belong to the task);
 * the steps start from zero. Undo right after brings the old way back.
 */
export function reset(s: TaskState): TaskState {
  if (s.lines.length < 2 || s.solved) return s;
  const first = s.lines[0] as Line;
  return { ...s, lines: [{ eq: first.eq }], resetFrom: s.lines };
}

/** The next move of a shortest way from here, or null if none is found. */
export function nextMove(s: TaskState): Op | null {
  return solve(current(s), s.ctx)?.ops[0] ?? null;
}

export function useHint(s: TaskState): TaskState {
  return { ...s, hints: s.hints + 1 };
}

export type Stars = 1 | 2 | 3;

export function taskStars(s: TaskState): Stars {
  const n = steps(s);
  if (s.mistakes === 0 && s.hints === 0 && n <= s.par) return 3;
  if (s.mistakes + s.hints <= 2 && n <= s.par + 2) return 2;
  return 1;
}

export function levelStars(stars: Stars[]): Stars {
  if (stars.length === 0) return 1;
  const share = stars.reduce((a, b) => a + b, 0) / (3 * stars.length);
  return share >= 0.85 ? 3 : share >= 0.6 ? 2 : 1;
}
