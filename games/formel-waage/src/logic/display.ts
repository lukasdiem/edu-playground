/**
 * Lines that are shown but not simplified: after "| : 2" the student first sees the whole
 * fraction, (2x + 6)/2 = 12/2, then each term divided, then the reduced line. A double fraction is
 * resolved in its own line. These in-between lines are written by the game and never count as steps.
 *
 * A display expression is a sum as the algebra knows it, or a fraction or product of display
 * expressions that has not been simplified yet.
 */
import * as R from './rational.ts';
import { isNumber, type Equation, type Factor, type Sum, type Term } from './expr.ts';
import type { Op } from './ops.ts';

export type Disp = { k: 'sum'; s: Sum } | { k: 'frac'; num: Disp; den: Disp } | { k: 'prod'; parts: Disp[] } | { k: 'add'; parts: Disp[]; signs: (1 | -1)[] };

export interface DispEquation {
  left: Disp;
  right: Disp;
}

/** What happens between this in-between line and the next one. */
export type InterimNote = 'eachTerm' | 'doubleFraction' | 'simplify' | 'multiplyOut';

export interface Interim {
  eq: DispEquation;
  note: InterimNote;
  /** A simple in-between line (whole fraction, every term, cancel) that students may hide. Double fractions are never simple. */
  simple?: boolean;
}

const sum = (s: Sum): Disp => ({ k: 'sum', s });
const termDisp = (t: Term): Disp => sum([t]);

function hasFraction(t: Term): boolean {
  return t.c.d > 1 || t.f.some((f) => R.sign(f.exp) < 0);
}

/** Numerator and denominator of a term: 3x/(4y) → 3x and 4y. */
export function splitTerm(t: Term): { num: Term; den: Term } {
  const pos: Factor[] = t.f.filter((f) => R.sign(f.exp) > 0);
  const neg: Factor[] = t.f.filter((f) => R.sign(f.exp) < 0).map((f) => ({ base: f.base, exp: R.neg(f.exp) }));
  return { num: { c: R.rat(t.c.n), f: pos }, den: { c: R.rat(t.c.d), f: neg } };
}

const positive = (t: Term): Term => ({ c: R.abs(t.c), f: t.f });

/** Product as written in school: a number first (2·A is written 2A), then the rest. */
function times(a: Term, m: Term): Disp {
  return isNumber(m) ? { k: 'prod', parts: [termDisp(m), termDisp(a)] } : { k: 'prod', parts: [termDisp(a), termDisp(m)] };
}

/** In-between lines for a move; empty when the move needs none. */
export function interimLines(before: Equation, op: Op): Interim[] {
  if (op.kind !== 'div' && op.kind !== 'mul') return [];
  const lines = op.kind === 'div' ? divLines(before, op.operand) : mulLines(before, op.operand);
  return lines;
}

function divLines(e: Equation, d: Term): Interim[] {
  const sides = [e.left, e.right];
  // 1: the whole side over the divisor.
  const whole = sides.map((s) => ({ k: 'frac', num: sum(s), den: termDisp(d) }) as Disp);
  const out: Interim[] = [];
  // 2a: a sum divided by a number: every term divided (Punkt vor Strich!).
  const multi = sides.some((s) => s.length > 1) && isNumber(d);
  // 2b: a fraction divided again: resolve the double fraction.
  const double = sides.some((s) => s.length === 1 && hasFraction(s[0] as Term));
  if (multi) {
    out.push({ eq: { left: whole[0] as Disp, right: whole[1] as Disp }, note: 'eachTerm', simple: true });
    const each = sides.map((s) => (s.length > 1 ? eachTermDiv(s, d) : (whole[sides.indexOf(s)] as Disp)));
    out.push({ eq: { left: each[0] as Disp, right: each[1] as Disp }, note: 'simplify', simple: true });
    return out;
  }
  out.push(double ? { eq: { left: whole[0] as Disp, right: whole[1] as Disp }, note: 'doubleFraction' } : { eq: { left: whole[0] as Disp, right: whole[1] as Disp }, note: 'simplify', simple: true });
  if (double) {
    const resolved = sides.map((s, i) => {
      const t = s[0];
      if (s.length !== 1 || !t || !hasFraction(t)) return whole[i] as Disp;
      const { num, den } = splitTerm(t);
      const sign = R.sign(t.c) < 0 ? -1 : 1;
      const n: Disp = sign < 0 ? { k: 'add', parts: [termDisp(num)], signs: [-1] } : termDisp(num);
      return { k: 'frac', num: n, den: { k: 'prod', parts: [termDisp(den), termDisp(d)] } } as Disp;
    });
    out.push({ eq: { left: resolved[0] as Disp, right: resolved[1] as Disp }, note: 'simplify' });
  }
  return out;
}

function eachTermDiv(s: Sum, d: Term): Disp {
  return {
    k: 'add',
    parts: s.map((t) => ({ k: 'frac', num: termDisp(positive(t)), den: termDisp(d) }) as Disp),
    signs: s.map((t) => (R.sign(t.c) < 0 ? -1 : 1)),
  };
}

function mulLines(e: Equation, m: Term): Interim[] {
  const sides = [e.left, e.right];
  if (!sides.some((s) => s.some(hasFraction))) return [];
  const shown = sides.map((s) => {
    if (s.length === 1 && hasFraction(s[0] as Term)) {
      const t = s[0] as Term;
      const { num, den } = splitTerm(positive(t));
      const frac: Disp = { k: 'frac', num: times(num, m), den: termDisp(den) };
      return R.sign(t.c) < 0 ? ({ k: 'add', parts: [frac], signs: [-1] } as Disp) : frac;
    }
    if (s.length > 1 && isNumber(m)) {
      // Every term times the number.
      return {
        k: 'add',
        parts: s.map((t) => {
          const { num, den } = splitTerm(positive(t));
          return hasFraction(t) ? ({ k: 'frac', num: times(num, m), den: termDisp(den) } as Disp) : times(positive(t), m);
        }),
        signs: s.map((t) => (R.sign(t.c) < 0 ? -1 : 1)),
      } as Disp;
    }
    return (isNumber(m) ? { k: 'prod', parts: [termDisp(m), sum(s)] } : { k: 'prod', parts: [sum(s), termDisp(m)] }) as Disp;
  });
  return [{ eq: { left: shown[0] as Disp, right: shown[1] as Disp }, note: 'simplify', simple: true }];
}

// ---------- plain-text printing (for comparing lines and for tests) ----------

function printFactor(f: Factor, alone: boolean): string {
  let core: string;
  if (f.base.kind === 'var') core = f.base.name;
  else {
    const inner = printSum(f.base.sum);
    core = f.exp.d === 2 || (alone && R.isOne(f.exp)) || f.base.sum.length === 1 ? inner : `(${inner})`;
  }
  if (f.exp.d === 2) return `√(${core})${f.exp.n === 1 ? '' : `^${f.exp.n}`}`;
  return R.isOne(f.exp) ? core : `${core}^${R.key(f.exp)}`;
}

function printProduct(k: number, fs: Factor[], alone: boolean): string {
  const showK = k !== 1 || fs.length === 0;
  const parts = fs.map((f) => printFactor(f, alone && fs.length === 1 && !showK));
  return (showK ? String(k) : '') + parts.join('·');
}

export function printTerm(t: Term): string {
  const { num, den } = splitTerm(positive(t));
  const n = printProduct(num.c.n, num.f, true);
  if (den.f.length === 0 && den.c.n === 1) return printProduct(num.c.n, num.f, false);
  return `[${n}]/[${printProduct(den.c.n, den.f, true)}]`;
}

export function printSum(s: Sum): string {
  if (s.length === 0) return '0';
  return s.map((t, i) => (R.sign(t.c) < 0 ? '−' : i > 0 ? '+' : '') + printTerm(t)).join(' ');
}

export function printDisp(d: Disp): string {
  switch (d.k) {
    case 'sum':
      return printSum(d.s);
    case 'frac':
      return `[${printDisp(d.num)}]/[${printDisp(d.den)}]`;
    case 'prod':
      return d.parts.map((p) => (p.k === 'sum' && p.s.length > 1 ? `(${printDisp(p)})` : printDisp(p))).join('·');
    case 'add':
      return d.parts.map((p, i) => (d.signs[i] === -1 ? '−' : i > 0 ? '+' : '') + printDisp(p)).join(' ');
  }
}

export const printEquation = (e: Equation): string => `${printSum(e.left)} = ${printSum(e.right)}`;
export const printDispEquation = (e: DispEquation): string => `${printDisp(e.left)} = ${printDisp(e.right)}`;

/** Drop in-between lines that would look exactly like the line before or the result. */
export function dedupeInterim(before: Equation, lines: Interim[], after: Equation): Interim[] {
  const out: Interim[] = [];
  let prev = printEquation(before);
  for (const l of lines) {
    const text = printDispEquation(l.eq);
    if (text === prev || text === printEquation(after)) continue;
    out.push(l);
    prev = text;
  }
  return out;
}
