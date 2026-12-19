import { describe, expect, it } from 'vitest';
import { equationKey, evalSum, isIsolated, sumKey, type Equation } from '../../src/logic/expr.ts';
import { applyOp, kindOf, operandChoices, specialMoves, type Op, type OpContext } from '../../src/logic/ops.ts';
import { eq, parseEquation } from '../../src/logic/parse.ts';
import * as R from '../../src/logic/rational.ts';

const n = (k: number, d = 1) => ({ c: R.rat(k, d), f: [] });
const v = (name: string) => ({ c: R.ONE, f: [{ base: { kind: 'var' as const, name }, exp: R.ONE }] });
const xCtx: OpContext = { target: 'x', kind: 'equation' };

function run(src: string, ops: Op[], ctx: OpContext = xCtx): Equation {
  let e = eq(src);
  for (const op of ops) {
    const r = applyOp(e, op, ctx);
    if (!r.ok) throw new Error(r.reason);
    e = r.value;
  }
  return e;
}
const same = (a: Equation, b: string) => expect(equationKey(a)).toBe(equationKey(eq(b)));

describe('rational numbers', () => {
  it('reduces and keeps the sign in the numerator', () => {
    expect(R.rat(4, -6)).toEqual({ n: -2, d: 3 });
    expect(R.add(R.rat(1, 2), R.rat(1, 3))).toEqual({ n: 5, d: 6 });
  });
  it('parses school notation', () => {
    expect(R.parseRat('3/4')).toEqual({ n: 3, d: 4 });
    expect(R.parseRat('−2')).toEqual({ n: -2, d: 1 });
    expect(R.parseRat('0,5')).toEqual({ n: 1, d: 2 });
    expect(R.parseRat('abc')).toBeNull();
    expect(R.parseRat('1/0')).toBeNull();
  });
  it('takes exact roots only', () => {
    expect(R.powRat(R.rat(9, 4), R.HALF)).toEqual({ n: 3, d: 2 });
    expect(R.powRat(R.rat(2), R.HALF)).toBeNull();
  });
});

describe('parser', () => {
  it('reads implicit products, fractions, powers, roots and indices', () => {
    same(eq('2x + 3 = 11'), '2*x+3=11');
    same(eq('A = a·h/2'), 'A = 1/2 a h');
    same(eq('E = m·c²'), 'E = m*c^2');
    same(eq('s = v·t + s_0'), 's = v*t + s0');
    same(eq('r = √A'), 'r = sqrt(A)');
  });
  it('keeps brackets as written', () => {
    expect(sumKey(eq('2(x + 3) = 14').left)).toBe('2*(1*x+3*)');
  });
  it('does not combine like terms in the task', () => {
    expect(eq('x/2 + x/3 = 10').left).toHaveLength(2);
  });
  it('reports what is wrong', () => {
    expect(parseEquation('2x + 3')).toMatchObject({ ok: false, error: { code: 'noEquals' } });
    expect(parseEquation('x = 1 = 2')).toMatchObject({ ok: false, error: { code: 'manyEquals' } });
    expect(parseEquation('x + = 2')).toMatchObject({ ok: false, error: { code: 'syntax' } });
    expect(parseEquation('x/0 = 2')).toMatchObject({ ok: false, error: { code: 'divZero' } });
    expect(parseEquation('')).toMatchObject({ ok: false, error: { code: 'empty' } });
  });
});

describe('moves act on both sides and simplify', () => {
  it('solves 2x + 3 = 11 in any order', () => {
    same(run('2x + 3 = 11', [{ kind: 'sub', operand: n(3) }, { kind: 'div', operand: n(2) }]), 'x = 4');
    // Dividing first is allowed too: every term is divided.
    same(run('2x + 3 = 11', [{ kind: 'div', operand: n(2) }, { kind: 'sub', operand: n(3, 2) }]), 'x = 4');
  });
  it('divides a bracket term as a whole: 2(x + 3) = 14 → x + 3 = 7', () => {
    same(run('2(x + 3) = 14', [{ kind: 'div', operand: n(2) }]), 'x + 3 = 7');
  });
  it('expands brackets', () => {
    same(run('3(x − 2) = 2x + 1', [{ kind: 'expand' }]), '3x − 6 = 2x + 1');
  });
  it('clears denominators: (x + 2)/3 = (x − 1)/2 · 6', () => {
    same(run('(x + 2)/3 = (x − 1)/2', [{ kind: 'mul', operand: n(6) }]), '2(x + 2) = 3(x − 1)');
  });
  it('keeps the other side as one fraction when dividing by a variable: s − s₀ = v·t', () => {
    const ctx: OpContext = { target: 't', kind: 'formula' };
    same(run('s = v·t + s0', [{ kind: 'sub', operand: v('s0') }, { kind: 'div', operand: v('v') }], ctx), '(s − s0)/v = t');
  });
  it('takes roots of squares in formulas: E = m·c² → c = √(E/m)', () => {
    const ctx: OpContext = { target: 'c', kind: 'formula' };
    const e = run('E = m·c²', [{ kind: 'div', operand: v('m') }, { kind: 'sqrt' }], ctx);
    expect(isIsolated(e, 'c')).toBe(true);
    same(e, 'sqrt(E/m) = c');
  });
  it('factors out the unknown', () => {
    const ctx: OpContext = { target: 'x', kind: 'formula' };
    same(run('a·x + b·x = c', [{ kind: 'factor' }], ctx), 'x(a + b) = c');
  });
  it('combines like terms on request', () => {
    same(run('x/2 + x/3 = 10', [{ kind: 'combine' }]), '5x/6 = 10');
  });
});

describe('not every move is allowed', () => {
  it('refuses ·0 and ÷0', () => {
    expect(applyOp(eq('2x = 6'), { kind: 'mul', operand: n(0) }, xCtx)).toEqual({ ok: false, reason: 'mulZero' });
    expect(applyOp(eq('2x = 6'), { kind: 'div', operand: n(0) }, xCtx)).toEqual({ ok: false, reason: 'divZero' });
  });
  it('refuses multiplying or dividing by the unknown in an equation, where x may be 0', () => {
    expect(applyOp(eq('3x = 2x'), { kind: 'div', operand: v('x') }, xCtx)).toEqual({ ok: false, reason: 'divVariable' });
    expect(applyOp(eq('x = 2'), { kind: 'mul', operand: v('x') }, xCtx)).toEqual({ ok: false, reason: 'mulVariable' });
  });
  it('allows it in formulas, where quantities are positive', () => {
    expect(applyOp(eq('v = s/t'), { kind: 'mul', operand: v('t') }, { target: 't', kind: 'formula' }).ok).toBe(true);
  });
  it('offers roots only for formulas', () => {
    expect(specialMoves(eq('A = a²'), { target: 'a', kind: 'formula' })).toContain('sqrt');
    expect(applyOp(eq('x = 4'), { kind: 'sqrt' }, xCtx)).toEqual({ ok: false, reason: 'notApplicable' });
  });
  it('stops numbers from growing without bound', () => {
    let e = eq('x = 1');
    let refused = false;
    for (let i = 0; i < 10 && !refused; i++) {
      const r = applyOp(e, { kind: 'mul', operand: n(999) }, xCtx);
      if (r.ok) e = r.value;
      else refused = r.reason === 'tooBig';
    }
    expect(refused).toBe(true);
  });
});

describe('every allowed move keeps the solution (numeric check)', () => {
  const cases: [string, Record<string, number>, Op[]][] = [
    ['2(x + 3) = 14', { x: 4 }, [{ kind: 'expand' }, { kind: 'sub', operand: n(6) }, { kind: 'mul', operand: n(-3) }, { kind: 'add', operand: v('x') }, { kind: 'swap' }]],
    ['x/2 + x/3 = 10', { x: 12 }, [{ kind: 'mul', operand: n(6) }, { kind: 'div', operand: n(5) }]],
    ['A = (a + c)/2 · h', { A: 15, a: 4, c: 6, h: 3 }, [{ kind: 'mul', operand: n(2) }, { kind: 'div', operand: v('h') }, { kind: 'sub', operand: v('c') }]],
    ['F = G·m1·m2/r²', { F: 2, G: 3, m1: 4, m2: 6, r: 6 }, [{ kind: 'mul', operand: { c: R.ONE, f: [{ base: { kind: 'var', name: 'r' }, exp: R.rat(2) }] } }, { kind: 'div', operand: v('F') }, { kind: 'sqrt' }]],
  ];
  it.each(cases)('%s', (src, env, ops) => {
    let e = eq(src);
    const ctx = { target: Object.keys(env)[0] === 'x' ? 'x' : 'a', kind: kindOf(e, 'x') };
    for (const op of ops) {
      const r = applyOp(e, op, ctx);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      e = r.value;
      expect(evalSum(e.left, env)).toBeCloseTo(evalSum(e.right, env), 9);
    }
  });
});

describe('operand choices', () => {
  it('offers whole terms and their parts, without signs and without 1', () => {
    const keys = operandChoices(eq('5x − 2 = 3x + 6')).map((t) => sumKey([t]));
    expect(keys).toEqual(expect.arrayContaining(['5*x', '2*', '3*x', '6*', '1*x', '5*', '3*']));
    expect(keys).not.toContain('-2*');
  });
  it('offers the denominator of a formula', () => {
    expect(operandChoices(eq('v = s/t')).map((t) => sumKey([t]))).toContain('1*t');
  });
});
