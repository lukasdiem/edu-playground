/**
 * The moves a student can make, whether each is an equivalence transformation here, and what the
 * equation looks like afterwards. Moves always act on both sides, so a step can never "forget" a
 * side; what can go wrong is a move that is not allowed (·0, ÷0, ÷x when x may be 0) or a detour.
 */
import * as R from './rational.ts';
import {
  DivisionByZero,
  canCombine,
  canFactorOut,
  expandSide,
  factorOut,
  hasBracket,
  isNumber,
  mulSide,
  normalizeSum,
  powSide,
  reciprocal,
  termContains,
  termKey,
  type Equation,
  type Sum,
  type Term,
} from './expr.ts';
import { contains, variables } from './expr.ts';

export type ArithKind = 'add' | 'sub' | 'mul' | 'div';
export type Op =
  | { kind: ArithKind; operand: Term }
  | { kind: 'combine' }
  | { kind: 'expand' }
  | { kind: 'factor' }
  | { kind: 'swap' }
  | { kind: 'sqrt' }
  | { kind: 'square' };
export type OpKind = Op['kind'];

/** "equation": one unknown, which may be any number (also 0). "formula": all quantities are positive. */
export type TaskKind = 'equation' | 'formula';
export interface OpContext {
  target: string;
  kind: TaskKind;
}

export type Refusal = 'mulZero' | 'divZero' | 'mulVariable' | 'divVariable' | 'tooBig' | 'notApplicable';
export type OpResult = { ok: true; value: Equation } | { ok: false; reason: Refusal };

export function kindOf(e: Equation, target: string): TaskKind {
  const vars = variables(e);
  return vars.length === 1 && vars[0] === target ? 'equation' : 'formula';
}

const positive = (t: Term): Term => ({ c: R.abs(t.c), f: t.f });

/** Why a move is not allowed; null if it is. */
export function refusal(e: Equation, op: Op, ctx: OpContext): Refusal | null {
  switch (op.kind) {
    case 'mul':
    case 'div':
      if (R.isZero(op.operand.c)) return op.kind === 'mul' ? 'mulZero' : 'divZero';
      // An unknown that may be 0: dividing can lose a solution, multiplying can add one.
      if (ctx.kind === 'equation' && termContains(op.operand, ctx.target)) return op.kind === 'mul' ? 'mulVariable' : 'divVariable';
      return null;
    case 'combine':
      return canCombine(e) ? null : 'notApplicable';
    case 'expand':
      return hasBracket(e.left) || hasBracket(e.right) ? null : 'notApplicable';
    case 'factor':
      return canFactorOut(e.left, ctx.target) || canFactorOut(e.right, ctx.target) ? null : 'notApplicable';
    case 'sqrt':
    case 'square':
      // Only for formulas: there every quantity is positive, so both directions keep the solutions.
      return ctx.kind === 'formula' ? null : 'notApplicable';
    default:
      return null;
  }
}

export function applyOp(e: Equation, op: Op, ctx: OpContext): OpResult {
  const why = refusal(e, op, ctx);
  if (why) return { ok: false, reason: why };
  try {
    return { ok: true, value: transform(e, op, ctx) };
  } catch (err) {
    if (err instanceof R.Overflow) return { ok: false, reason: 'tooBig' };
    if (err instanceof DivisionByZero) return { ok: false, reason: 'divZero' };
    throw err;
  }
}

function both(e: Equation, f: (s: Sum) => Sum): Equation {
  return { left: f(e.left), right: f(e.right) };
}

function transform(e: Equation, op: Op, ctx: OpContext): Equation {
  switch (op.kind) {
    case 'add':
      return both(e, (s) => normalizeSum([...s, op.operand]));
    case 'sub':
      return both(e, (s) => normalizeSum([...s, { c: R.neg(op.operand.c), f: op.operand.f }]));
    case 'mul':
      return both(e, (s) => mulSide(s, op.operand));
    case 'div': {
      const r = reciprocal(op.operand);
      return both(e, (s) => mulSide(s, r));
    }
    case 'combine':
      return both(e, (s) => normalizeSum(s));
    case 'expand':
      return both(e, expandSide);
    case 'factor':
      return both(e, (s) => factorOut(s, ctx.target));
    case 'swap':
      return { left: e.right, right: e.left };
    case 'sqrt':
      return both(e, (s) => powSide(s, R.HALF));
    case 'square':
      return both(e, (s) => powSide(s, R.rat(2)));
  }
}

/** Numbers and terms of the equation the student can pick for + − · ÷ (sign left off). */
export function operandChoices(e: Equation, limit = 12): Term[] {
  const out: Term[] = [];
  const seen = new Set<string>();
  const push = (t: Term, allowOne = false): void => {
    const p = positive(t);
    if (R.isZero(p.c) || (!allowOne && isNumber(p) && R.isOne(p.c))) return;
    const k = termKey(p);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(p);
  };
  const terms = [...e.left, ...e.right];
  // Whole terms first (what is added or subtracted), then their parts (what is multiplied).
  // A lone 1 is worth adding or subtracting, never multiplying by.
  for (const t of terms) push(t, true);
  for (const t of terms) {
    if (!R.isInt(t.c)) push({ c: R.abs(t.c), f: [] });
    if (Math.abs(t.c.n) > 1) push({ c: R.rat(Math.abs(t.c.n)), f: [] });
    if (t.c.d > 1) push({ c: R.rat(t.c.d), f: [] });
    if (t.f.length > 1 || !R.isOne(t.c) || t.f.some((f) => !R.isOne(R.abs(f.exp)))) {
      for (const f of t.f) {
        const e1 = R.abs(f.exp);
        push({ c: R.ONE, f: [{ base: f.base, exp: e1 }] });
        if (!R.isOne(e1) && R.isInt(e1)) push({ c: R.ONE, f: [{ base: f.base, exp: R.ONE }] });
      }
    }
  }
  return out.slice(0, limit);
}

export type SpecialKind = Exclude<OpKind, ArithKind>;

/** Every special move, in the fixed order the game always shows them (whether they fit or not). */
export const SPECIAL_MOVES: readonly SpecialKind[] = ['combine', 'expand', 'factor', 'sqrt', 'square', 'swap'];

/** Which special moves make sense to show for this equation. */
export function specialMoves(e: Equation, ctx: OpContext): SpecialKind[] {
  const out: SpecialKind[] = [];
  if (refusal(e, { kind: 'combine' }, ctx) === null) out.push('combine');
  if (refusal(e, { kind: 'expand' }, ctx) === null) out.push('expand');
  if (refusal(e, { kind: 'factor' }, ctx) === null) out.push('factor');
  if (ctx.kind === 'formula') {
    const hasSquare = (s: Sum): boolean => s.some((t) => t.f.some((f) => R.isInt(f.exp) && Math.abs(f.exp.n) >= 2));
    const hasRoot = (s: Sum): boolean => s.some((t) => t.f.some((f) => !R.isInt(f.exp)));
    if (hasSquare(e.left) || hasSquare(e.right)) out.push('sqrt');
    if (hasRoot(e.left) || hasRoot(e.right)) out.push('square');
  }
  out.push('swap');
  return out;
}

/** The moves a solver tries: those that remove something in the way of the unknown. */
export function sensibleOps(e: Equation, ctx: OpContext): Op[] {
  const ops: Op[] = [];
  const seen = new Set<string>();
  const add = (op: Op): void => {
    const k = op.kind + ('operand' in op ? termKey(op.operand) : '');
    if (seen.has(k)) return;
    seen.add(k);
    ops.push(op);
  };
  const targetBoth = contains(e.left, ctx.target) && contains(e.right, ctx.target);
  for (const side of [e.left, e.right]) {
    const has = contains(side, ctx.target);
    for (const t of side) {
      const tHas = termContains(t, ctx.target);
      if (side.length > 1 || (targetBoth && tHas)) {
        if (!tHas || targetBoth) add({ kind: R.sign(t.c) > 0 ? 'sub' : 'add', operand: positive(t) });
      }
      // Clear denominators.
      if (side.length > 1 || !has) {
        if (t.c.d > 1) add({ kind: 'mul', operand: { c: R.rat(t.c.d), f: [] } });
        for (const f of t.f) if (R.sign(f.exp) < 0) add({ kind: 'mul', operand: { c: R.ONE, f: [{ base: f.base, exp: R.neg(f.exp) }] } });
      }
    }
    const only = side[0];
    if (side.length === 1 && only && has) {
      // ·2 for x/2 (as in school), ÷c otherwise.
      if (Math.abs(only.c.n) === 1 && only.c.d > 1) add({ kind: 'mul', operand: { c: R.rat(only.c.n * only.c.d), f: [] } });
      else if (!R.isOne(only.c)) add({ kind: 'div', operand: { c: only.c, f: [] } });
      for (const f of only.f) {
        const isTarget = f.base.kind === 'var' && f.base.name === ctx.target;
        if (isTarget && R.sign(f.exp) > 0) continue;
        if (R.sign(f.exp) > 0) add({ kind: 'div', operand: { c: R.ONE, f: [f] } });
        else add({ kind: 'mul', operand: { c: R.ONE, f: [{ base: f.base, exp: R.neg(f.exp) }] } });
      }
    }
  }
  for (const k of specialMoves(e, ctx)) if (k !== 'swap') add({ kind: k } as Op);
  return ops.filter((op) => refusal(e, op, ctx) === null);
}
