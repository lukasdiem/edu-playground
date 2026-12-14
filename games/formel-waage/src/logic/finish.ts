/**
 * A solved task must not end with a double fraction such as K/(1 + p/100) = K0. The game resolves
 * it in the open: expand with the common denominator of the inner fractions (here 100), multiply
 * out, cancel, and write the clean result 100K/(100 + p) = K0. These lines are written by the
 * game and are no steps.
 */
import { DivisionByZero, baseKey, mulTerms, normalizeSum, normalizeTerm, type Equation, type Factor, type Sum, type Term } from './expr.ts';
import type { Disp, Interim } from './display.ts';
import { splitTerm } from './display.ts';
import * as R from './rational.ts';

const isFraction = (t: Term): boolean => t.c.d > 1 || t.f.some((f) => R.sign(f.exp) < 0);

/** The bracket in `t` that makes it a double fraction, if any. */
function nestedGroup(t: Term): Factor | undefined {
  return t.f.find(
    (f) =>
      f.base.kind === 'group' &&
      R.isInt(f.exp) &&
      Math.abs(f.exp.n) === 1 &&
      f.base.sum.some(isFraction) &&
      (R.sign(f.exp) < 0 || isFraction({ c: t.c, f: t.f.filter((g) => g !== f) })),
  );
}

/** Common denominator of the terms of a sum: 2, 4 → 4; a, a² → a². */
function commonDenominator(s: Sum): Term {
  let c = 1;
  const f: Factor[] = [];
  for (const t of s) {
    c = (c * t.c.d) / R.gcd(c, t.c.d);
    for (const g of t.f) {
      if (R.sign(g.exp) >= 0) continue;
      const exp = R.neg(g.exp);
      const i = f.findIndex((h) => baseKey(h.base) === baseKey(g.base));
      const prev = f[i];
      if (!prev) f.push({ base: g.base, exp });
      else if (R.toNumber(exp) > R.toNumber(prev.exp)) f[i] = { base: g.base, exp };
    }
  }
  return { c: R.rat(c), f };
}

const powTerm = (t: Term, e: 1 | -1): Term => (e === 1 ? t : { c: R.div(R.ONE, t.c), f: t.f.map((g) => ({ base: g.base, exp: R.neg(g.exp) })) });

/** The term without its double fraction, and the factor it was expanded with. */
function resolveTerm(t: Term): { term: Term; by: Term } | null {
  const g = nestedGroup(t);
  if (!g || g.base.kind !== 'group') return null;
  const by = commonDenominator(g.base.sum);
  const inner = normalizeSum(g.base.sum.map((x) => mulTerms(x, by)), false);
  const e = R.sign(g.exp) < 0 ? 1 : -1;
  const rest = t.f.filter((f) => f !== g);
  const raw = mulTerms({ c: t.c, f: [...rest, { base: { kind: 'group', sum: inner }, exp: g.exp }] }, powTerm(by, e));
  const term = normalizeTerm(raw);
  if (!term) throw new DivisionByZero();
  return { term, by };
}

export interface Resolution {
  /** What the double fraction is expanded with (the first one, if there are several). */
  by: Term;
  lines: Interim[];
  result: Equation;
}

const sumDisp = (s: Sum): Disp => ({ k: 'sum', s });
const positive = (t: Term): Term => ({ c: R.abs(t.c), f: t.f });

/** One side, with every double fraction shown as `step` makes it. */
function sideDisp(s: Sum, step: (t: Term, by: Term) => Disp): Disp {
  if (!s.some((t) => resolveTerm(t))) return sumDisp(s);
  return {
    k: 'add',
    parts: s.map((t) => {
      const r = resolveTerm(t);
      return r ? step(positive(t), r.by) : sumDisp([positive(t)]);
    }),
    signs: s.map((t) => (R.sign(t.c) < 0 ? -1 : 1)),
  };
}

/** by·(num) over by·(den): the expanded fraction. */
function expanded(t: Term, by: Term): Disp {
  const { num, den } = splitTerm(t);
  return { k: 'frac', num: { k: 'prod', parts: [sumDisp([by]), sumDisp([num])] }, den: { k: 'prod', parts: [sumDisp([by]), sumDisp([den])] } };
}

/** The bracket multiplied out term by term: 100·1 + 100·p/100. */
function multipliedOut(t: Term, by: Term): Disp {
  const { num, den } = splitTerm(t);
  const part = (x: Term): Disp => {
    const g = x.f.find((f) => f.base.kind === 'group' && f.base.sum.some(isFraction));
    const rest: Term = { c: x.c, f: x.f.filter((f) => f !== g) };
    if (!g || g.base.kind !== 'group') return { k: 'prod', parts: [sumDisp([by]), sumDisp([x])] };
    const out: Disp = { k: 'add', parts: g.base.sum.map((y) => ({ k: 'prod', parts: [sumDisp([by]), sumDisp([positive(y)])] }) as Disp), signs: g.base.sum.map((y) => (R.sign(y.c) < 0 ? -1 : 1)) };
    const restEmpty = R.isOne(rest.c) && rest.f.length === 0;
    return restEmpty ? out : { k: 'prod', parts: [sumDisp([rest]), out] };
  };
  return { k: 'frac', num: part(num), den: part(den) };
}

/** Lines that resolve the double fractions of a solved equation, or null when there are none. */
export function resolveDoubleFractions(e: Equation): Resolution | null {
  const all = [...e.left, ...e.right].map(resolveTerm).filter((r) => r !== null);
  const first = all[0];
  if (!first) return null;
  const fix = (s: Sum): Sum => s.map((t) => resolveTerm(t)?.term ?? t);
  return {
    by: first.by,
    lines: [
      { eq: { left: sideDisp(e.left, expanded), right: sideDisp(e.right, expanded) }, note: 'multiplyOut' },
      { eq: { left: sideDisp(e.left, multipliedOut), right: sideDisp(e.right, multipliedOut) }, note: 'simplify' },
    ],
    result: { left: fix(e.left), right: fix(e.right) },
  };
}
