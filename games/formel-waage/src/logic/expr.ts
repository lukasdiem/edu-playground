/**
 * Algebra on equations, kept close to how they are written in school.
 *
 * A side of an equation is a sum of terms. A term is a fraction coefficient times a product of
 * factors; a factor is a variable or a bracket (a nested sum), raised to a fractional power
 * (−1 = in the denominator, 1/2 = square root). Brackets stay brackets until the student expands
 * them; everything else is simplified right away: like terms are combined, factors cancel.
 *
 * The order of terms and factors is kept for display; comparisons use sorted keys.
 */
import * as R from './rational.ts';
import type { Rat } from './rational.ts';

export type Base = { kind: 'var'; name: string } | { kind: 'group'; sum: Sum };
export interface Factor {
  base: Base;
  exp: Rat;
}
export interface Term {
  c: Rat;
  f: Factor[];
}
export type Sum = Term[];
export interface Equation {
  left: Sum;
  right: Sum;
}

export class DivisionByZero extends Error {
  constructor() {
    super('division by zero');
  }
}

// ---------- constructors ----------

export const num = (n: number, d = 1): Term => ({ c: R.rat(n, d), f: [] });
export const v = (name: string, exp: Rat = R.ONE): Term => ({ c: R.ONE, f: [{ base: { kind: 'var', name }, exp }] });
export const group = (sum: Sum, exp: Rat = R.ONE): Factor => ({ base: { kind: 'group', sum }, exp });

// ---------- keys ----------

export function baseKey(b: Base): string {
  return b.kind === 'var' ? b.name : `(${sumKey(b.sum)})`;
}
function factorKey(f: Factor): string {
  return R.isOne(f.exp) ? baseKey(f.base) : `${baseKey(f.base)}^${R.key(f.exp)}`;
}
/** Key of the variable part of a term (coefficient left out): like terms share it. */
export function monoKey(t: Term): string {
  return t.f.map(factorKey).sort().join('*');
}
export function termKey(t: Term): string {
  return `${R.key(t.c)}*${monoKey(t)}`;
}
export function sumKey(s: Sum): string {
  return s.length === 0 ? '0' : s.map(termKey).sort().join('+');
}
/** Same equation, whichever side is left. */
export function equationKey(e: Equation): string {
  const [a, b] = [sumKey(e.left), sumKey(e.right)].sort();
  return `${a}=${b}`;
}

// ---------- normalization ----------

/** Simplify one term. Returns null when the term is zero. */
export function normalizeTerm(t: Term): Term | null {
  let c = t.c;
  if (R.isZero(c)) return null;
  const queue: Factor[] = [...t.f];
  const merged: Factor[] = [];
  while (queue.length > 0) {
    const f = queue.shift() as Factor;
    if (f.base.kind === 'group') {
      const inner = normalizeSum(f.base.sum);
      if (inner.length === 0) {
        if (R.sign(f.exp) > 0) return null;
        throw new DivisionByZero();
      }
      if (inner.length === 1) {
        const only = inner[0] as Term;
        // (c·a·b)^e → c^e·a^e·b^e, when every power stays a whole number (or the result stays exact).
        const cPow = R.powRat(only.c, f.exp);
        const powsOk = only.f.every((g) => R.isInt(R.mul(g.exp, f.exp)));
        if (cPow && (R.isInt(f.exp) || powsOk)) {
          c = R.mul(c, cPow);
          queue.unshift(...only.f.map((g) => ({ base: g.base, exp: R.mul(g.exp, f.exp) })));
          continue;
        }
      }
      const base: Base = { kind: 'group', sum: inner };
      pushFactor(merged, { base, exp: f.exp });
    } else {
      pushFactor(merged, f);
    }
  }
  return { c, f: merged.filter((f) => !R.isZero(f.exp)) };
}

function pushFactor(list: Factor[], f: Factor): void {
  const k = baseKey(f.base);
  const i = list.findIndex((g) => baseKey(g.base) === k);
  if (i < 0) list.push(f);
  else {
    const g = list[i] as Factor;
    list[i] = { base: g.base, exp: R.add(g.exp, f.exp) };
  }
}

/**
 * Simplify a sum: simplify terms, drop "1·( … )" brackets, combine like terms, drop zeros.
 * `combine: false` keeps like terms apart, so a task shows up as written (x/2 + x/3 = 10).
 */
export function normalizeSum(s: Sum, combine = true): Sum {
  const flat: Term[] = [];
  for (const raw of s) {
    const t = normalizeTerm(raw);
    if (!t) continue;
    const only = t.f[0];
    if (t.f.length === 1 && only && only.base.kind === 'group' && R.isOne(only.exp) && R.isOne(t.c)) flat.push(...only.base.sum);
    else flat.push(t);
  }
  const out: Term[] = [];
  const index = new Map<string, number>();
  for (const t of flat) {
    const k = combine ? monoKey(t) : `${out.length}`;
    const i = index.get(k);
    if (i === undefined) {
      index.set(k, out.length);
      out.push(t);
    } else {
      const prev = out[i] as Term;
      out[i] = { c: R.add(prev.c, t.c), f: prev.f };
    }
  }
  return out.filter((t) => !R.isZero(t.c));
}

export function normalizeEquation(e: Equation, combine = true): Equation {
  return { left: normalizeSum(e.left, combine), right: normalizeSum(e.right, combine) };
}

/** True if combining like terms would change the equation. */
export function canCombine(e: Equation): boolean {
  return [e.left, e.right].some((s) => new Set(s.map(monoKey)).size < s.length);
}

// ---------- arithmetic ----------

export function mulTerms(a: Term, b: Term): Term {
  return { c: R.mul(a.c, b.c), f: [...a.f, ...b.f] };
}

export function reciprocal(t: Term): Term {
  if (R.isZero(t.c)) throw new DivisionByZero();
  return { c: R.div(R.ONE, t.c), f: t.f.map((f) => ({ base: f.base, exp: R.neg(f.exp) })) };
}

/** A whole side as one term: itself if it has one term, otherwise a bracket. */
export function termOfSum(s: Sum): Term {
  if (s.length === 0) return { c: R.ZERO, f: [] };
  if (s.length === 1) return s[0] as Term;
  return { c: R.ONE, f: [group(s)] };
}

export function isNumber(t: Term): boolean {
  return t.f.length === 0;
}

/**
 * Multiply a whole side by a term. A number is multiplied into every term (as in school:
 * "jedes Glied mal 2"); a variable or bracket multiplies a sum as a whole: (s − s₀) · v.
 */
export function mulSide(side: Sum, t: Term): Sum {
  if (isNumber(t) || side.length <= 1) return normalizeSum(side.map((x) => mulTerms(x, t)));
  return normalizeSum([mulTerms({ c: R.ONE, f: [group(side)] }, t)]);
}

export function powSide(side: Sum, exp: Rat): Sum {
  const t = termOfSum(side);
  if (R.isZero(t.c)) return [];
  return normalizeSum([{ c: R.ONE, f: [group([t], exp)] }]);
}

/** Expand every bracket with power 1: 2(x + 3) → 2x + 6. */
export function expandSide(side: Sum): Sum {
  let current = side;
  for (let guard = 0; guard < 20; guard++) {
    let changed = false;
    const next: Term[] = [];
    for (const t of current) {
      const gi = t.f.findIndex((f) => f.base.kind === 'group' && R.isOne(f.exp));
      if (gi < 0) {
        next.push(t);
        continue;
      }
      changed = true;
      const g = t.f[gi] as Factor;
      const rest: Term = { c: t.c, f: t.f.filter((_, i) => i !== gi) };
      for (const inner of (g.base as { sum: Sum }).sum) next.push(mulTerms(rest, inner));
    }
    current = normalizeSum(next);
    if (!changed) break;
  }
  return current;
}

export function hasBracket(side: Sum): boolean {
  return side.some((t) => t.f.some((f) => f.base.kind === 'group' && R.isOne(f.exp)));
}

/** Terms of a side that contain the variable exactly once as a plain factor (a·x, x, x/2). */
function linearIn(t: Term, name: string): boolean {
  return t.f.some((f) => f.base.kind === 'var' && f.base.name === name && R.isOne(f.exp)) && !t.f.some((f) => f.base.kind === 'group' && contains(f.base.sum, name));
}

export function canFactorOut(side: Sum, name: string): boolean {
  return side.filter((t) => linearIn(t, name)).length >= 2;
}

/** "Herausheben": a·x + b·x → x·(a + b). */
export function factorOut(side: Sum, name: string): Sum {
  const hits = side.filter((t) => linearIn(t, name));
  if (hits.length < 2) return side;
  const inner = hits.map((t) => mulTerms(t, v(name, R.rat(-1))));
  const first = side.indexOf(hits[0] as Term);
  const out: Term[] = [];
  side.forEach((t, i) => {
    if (i === first) out.push({ c: R.ONE, f: [{ base: { kind: 'var', name }, exp: R.ONE }, group(normalizeSum(inner))] });
    else if (!hits.includes(t)) out.push(t);
  });
  return normalizeSum(out);
}

// ---------- inspection ----------

export function contains(s: Sum, name: string): boolean {
  return s.some((t) => termContains(t, name));
}
export function termContains(t: Term, name: string): boolean {
  return t.f.some((f) => (f.base.kind === 'var' ? f.base.name === name : contains(f.base.sum, name)));
}

export function variables(e: Equation): string[] {
  const out: string[] = [];
  const walk = (s: Sum): void => {
    for (const t of s)
      for (const f of t.f) {
        if (f.base.kind === 'var') {
          if (!out.includes(f.base.name)) out.push(f.base.name);
        } else walk(f.base.sum);
      }
  };
  walk(e.left);
  walk(e.right);
  return out;
}

export function evalSum(s: Sum, env: Record<string, number>): number {
  let total = 0;
  for (const t of s) {
    let p = R.toNumber(t.c);
    for (const f of t.f) {
      const base = f.base.kind === 'var' ? (env[f.base.name] ?? Number.NaN) : evalSum(f.base.sum, env);
      p *= base ** R.toNumber(f.exp);
    }
    total += p;
  }
  return total;
}

/** x = … with nothing else on that side and no x on the other side. */
export function isIsolated(e: Equation, name: string): boolean {
  const alone = (s: Sum): boolean => {
    const t = s[0];
    return s.length === 1 && t !== undefined && R.isOne(t.c) && t.f.length === 1 && t.f[0]?.base.kind === 'var' && t.f[0].base.name === name && R.isOne(t.f[0].exp);
  };
  return (alone(e.left) && !contains(e.right, name)) || (alone(e.right) && !contains(e.left, name));
}

/** Count of symbols; a rough measure of how complicated an equation looks. */
export function size(e: Equation): number {
  const s = (x: Sum): number => x.reduce((acc, t) => acc + 1 + (R.isInt(t.c) ? 0 : 1) + t.f.reduce((a, f) => a + 1 + (f.base.kind === 'group' ? s(f.base.sum) : 0) + (R.isOne(f.exp) ? 0 : 1), 0), 0);
  return s(e.left) + s(e.right);
}
