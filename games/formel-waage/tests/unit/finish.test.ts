import { describe, expect, it } from 'vitest';
import { printDispEquation, printEquation, printTerm } from '../../src/logic/display.ts';
import { evalSum, type Sum, type Term } from '../../src/logic/expr.ts';
import { resolveDoubleFractions } from '../../src/logic/finish.ts';
import { MAX_TIER, createRng, generateTask } from '../../src/logic/generator.ts';
import { STARTER_LEVELS } from '../../src/logic/levels.ts';
import { eq } from '../../src/logic/parse.ts';
import { DEFAULT_SETTINGS, isSettings } from '../../src/logic/progress.ts';
import { createTask, current, move, nextMove, steps, type TaskState } from '../../src/logic/session.ts';

const isFraction = (t: Term): boolean => t.c.d > 1 || t.f.some((f) => f.exp.n < 0);
/** A fraction inside a bracket that is itself in a fraction. */
function hasDoubleFraction(s: Sum): boolean {
  return s.some((t) => t.f.some((f) => f.base.kind === 'group' && ((isFraction(t) && f.base.sum.some(isFraction)) || hasDoubleFraction(f.base.sum))));
}

function solveAll(def: { eq: string; target: string }): TaskState {
  let s = createTask(def);
  for (let i = 0; i < 12 && !s.solved; i++) {
    const op = nextMove(s);
    if (!op) break;
    s = move(s, op).state;
  }
  return s;
}

describe('double fractions are resolved at the end', () => {
  it('K/(1 + p/100) = K0: expand with 100, multiply out, cancel', () => {
    const r = resolveDoubleFractions(eq('K/(1 + p/100) = K0'));
    if (!r) throw new Error('not resolved');
    expect(printTerm(r.by)).toBe('100');
    expect(r.lines.map((l) => [printDispEquation(l.eq), l.note])).toEqual([
      ['[100·K]/[100·(1 +[p]/[100])] = K0', 'multiplyOut'],
      ['[100·K]/[100·1 +100·[p]/[100]] = K0', 'simplify'],
    ]);
    expect(printEquation(r.result)).toBe('[100K]/[100 +p] = K0');
  });

  it('a bracket over a variable: (O/4 − a²/2)/a = h becomes (O − 2a²)/(4a)', () => {
    const r = resolveDoubleFractions(eq('(O/4 − a²/2)/a = h'));
    expect(r && printEquation(r.result)).toBe('[O −2a^2]/[4a] = h');
  });

  it('nothing to do for plain fractions', () => {
    expect(resolveDoubleFractions(eq('2A/h − a = c'))).toBeNull();
    expect(resolveDoubleFractions(eq('x = 13/2'))).toBeNull();
  });

  it('the result is the same equation (numeric check)', () => {
    for (const src of ['K/(1 + p/100) = K0', '(O/4 − a²/2)/a = h', '(O/2 − r²·π)/(r·π) = h', '3/(x/2 + 1/3) = y']) {
      const before = eq(src);
      const r = resolveDoubleFractions(before);
      if (!r) throw new Error(src);
      const env = { K: 3, p: 7, K0: 2, O: 50, a: 2, h: 3, r: 2, π: Math.PI, x: 5, y: 1 };
      const diff = (e: typeof before) => evalSum(e.left, env) - evalSum(e.right, env);
      expect(diff(r.result)).toBeCloseTo(diff(before), 9);
      expect(hasDoubleFraction(r.result.left) || hasDoubleFraction(r.result.right)).toBe(false);
    }
  });

  it('in a task: the clean result is the last line, and resolving is no step', () => {
    const s = solveAll({ eq: 'K = K0 + K0·p/100', target: 'K0' });
    expect(s.solved).toBe(true);
    expect(printEquation(current(s))).toBe('[100K]/[100 +p] = K0');
    const solvedLine = s.lines[s.lines.length - 2];
    expect(solvedLine?.resolve && printTerm(solvedLine.resolve)).toBe('100');
    expect(solvedLine?.op).toBeUndefined();
    expect(steps(s)).toBe(2);
  });

  it('no level task and no endless task ends with a double fraction', () => {
    const defs = STARTER_LEVELS.flatMap((l) => l.tasks);
    const rng = createRng(7);
    for (let tier = 1; tier <= MAX_TIER; tier++) for (let i = 0; i < 25; i++) defs.push(generateTask(tier, rng));
    for (const d of defs) {
      const end = current(solveAll(d));
      expect(hasDoubleFraction(end.left) || hasDoubleFraction(end.right), d.eq).toBe(false);
    }
  });
});

describe('simple in-between steps can be hidden', () => {
  it('dividing a sum: simple lines; a double fraction: not simple', () => {
    const a = createTask({ eq: 'A = a·h/2', target: 'h' });
    const divA = move(move(a, { kind: 'mul', operand: { c: { n: 2, d: 1 }, f: [] } }).state, { kind: 'div', operand: { c: { n: 1, d: 1 }, f: [{ base: { kind: 'var', name: 'a' }, exp: { n: 1, d: 1 } }] } }).state;
    const simple = divA.lines.flatMap((l) => l.interim ?? []);
    expect(simple.length).toBeGreaterThan(0);
    expect(simple.every((x) => x.simple)).toBe(true);
    const dbl = move(createTask({ eq: 'A = a·h/2', target: 'h' }), { kind: 'div', operand: { c: { n: 1, d: 1 }, f: [{ base: { kind: 'var', name: 'a' }, exp: { n: 1, d: 1 } }] } }).state;
    const notes = dbl.lines.flatMap((l) => l.interim ?? []).map((x) => [x.note, x.simple ?? false]);
    expect(notes[0]).toEqual(['doubleFraction', false]);
  });

  it('settings: shown by default, validated', () => {
    expect(DEFAULT_SETTINGS.simpleSteps).toBe(true);
    expect(isSettings({ simpleSteps: false })).toBe(true);
    expect(isSettings({ simpleSteps: 'no' })).toBe(false);
    expect(isSettings(null)).toBe(false);
  });
});
