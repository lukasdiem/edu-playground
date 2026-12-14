import { describe, expect, it } from 'vitest';
import de from '../../src/i18n/de.json';
import en from '../../src/i18n/en.json';
import { printDispEquation, printEquation } from '../../src/logic/display.ts';
import { evalSum } from '../../src/logic/expr.ts';
import { HUNT_LEVELS, MISTAKE_KINDS, huntOptions, huntStars, nextHunt, noteOp, pickFix, pickLine, startHunt } from '../../src/logic/mistakes.ts';
import { eq, parseSide } from '../../src/logic/parse.ts';
import { createTask, move, steps } from '../../src/logic/session.ts';
import type { Op } from '../../src/logic/ops.ts';

const holds = (src: string, env: Record<string, number>): boolean => {
  const e = eq(src);
  return Math.abs(evalSum(e.left, env) - evalSum(e.right, env)) < 1e-9;
};

const all = HUNT_LEVELS.flatMap((l) => l.items.map((item, i) => ({ id: `${l.id} #${i + 1}`, item })));

describe('Fehlersuche: every worked solution has exactly one mistake where it says', () => {
  it.each(all)('$id', ({ item }) => {
    expect(item.wrong).toBeGreaterThanOrEqual(1);
    expect(item.wrong).toBeLessThan(item.lines.length);
    item.lines.forEach((line, i) => {
      if (i < item.wrong) expect(holds(line.eq, item.check), `line ${i} should hold`).toBe(true);
      if (i === item.wrong) expect(holds(line.eq, item.check), `line ${i} should be wrong`).toBe(false);
      if (line.note) expect(() => noteOp(line.note as string)).not.toThrow();
    });
    expect(holds(item.fix, item.check)).toBe(true);
    expect(holds(item.distractor, item.check)).toBe(false);
    const options = new Set([item.fix, item.distractor, item.lines[item.wrong]?.eq]);
    expect(options.size).toBe(3);
  });

  it('levels have unique ids, at least five items and grades in order', () => {
    const ids = HUNT_LEVELS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const l of HUNT_LEVELS) expect(l.items.length).toBeGreaterThanOrEqual(5);
    const grades = HUNT_LEVELS.map((l) => l.grade);
    expect([...grades].sort()).toEqual(grades);
  });

  it('every mistake kind is used and explained in German and English', () => {
    const used = new Set(all.map((a) => a.item.kind));
    for (const kind of MISTAKE_KINDS) {
      expect(used.has(kind), kind).toBe(true);
      expect(de.mistakes[kind]).toBeTruthy();
      expect(en.mistakes[kind]).toBeTruthy();
    }
  });
});

describe('Fehlersuche: the flow', () => {
  const level = HUNT_LEVELS[1];
  if (!level) throw new Error('missing level');

  it('a right line and a right fix give three stars', () => {
    let run = startHunt(level);
    const item = level.items[0];
    if (!item) throw new Error('missing item');
    const found = pickLine(run, item.wrong);
    expect(found.result).toBe('found');
    run = found.run;
    expect(run.phase).toBe('fix');
    expect(huntOptions(run)).toHaveLength(3);
    expect(huntOptions(run)).toContain(item.fix);
    const fixed = pickFix(run, item.fix);
    expect(fixed.result).toBe('right');
    expect(fixed.run.stars).toEqual([3]);
    expect(fixed.run.phase).toBe('done');
  });

  it('wrong taps tell where to look and cost stars', () => {
    let run = startHunt(level);
    const item = level.items[1]; // 5 lines, mistake in line 1
    run = nextHunt(pickFix(pickLine(run, 1).run, level.items[0]?.fix ?? '').run) ?? run;
    expect(run.index).toBe(1);
    expect(item?.wrong).toBe(1);
    const after = pickLine(run, 3);
    expect(after.result).toBe('follows');
    const again = pickLine(after.run, 3);
    expect(again.run.checked).toEqual([3]);
    run = pickLine(again.run, 1).run;
    const same = pickFix(run, item?.lines[1]?.eq ?? '');
    expect(same.result).toBe('same');
    expect(same.run.rejected).toHaveLength(1);
    const wrong = pickFix(same.run, item?.distractor ?? '');
    expect(wrong.result).toBe('wrong');
    const done = pickFix(wrong.run, item?.fix ?? '');
    expect(done.run.stars).toEqual([3, 1]);
  });

  it('a line above the mistake is "fine"', () => {
    const formulas = HUNT_LEVELS[2];
    const first = formulas?.items[0];
    if (!formulas || !first) throw new Error('missing');
    expect(first.wrong).toBe(2);
    expect(pickLine(startHunt(formulas), 1).result).toBe('fine');
  });

  it('options change order between items and the level ends after the last item', () => {
    let run = startHunt(level);
    const orders: number[] = [];
    for (;;) {
      const item = level.items[run.index];
      if (!item) throw new Error('missing');
      run = pickLine(run, item.wrong).run;
      orders.push(huntOptions(run).indexOf(item.fix));
      run = pickFix(run, item.fix).run;
      const n = nextHunt(run);
      if (!n) break;
      run = n;
    }
    expect(new Set(orders).size).toBe(3);
    expect(run.stars).toHaveLength(level.items.length);
  });

  it('stars: no miss 3, up to two misses 2, more 1', () => {
    expect([0, 1, 2, 3, 7].map(huntStars)).toEqual([3, 2, 2, 1, 1]);
  });

  it('notes turn into moves', () => {
    expect(noteOp('expand')).toEqual({ kind: 'expand' });
    const div = noteOp(':(−2)');
    expect(div.kind).toBe('div');
    expect('operand' in div && div.operand.c).toEqual({ n: -2, d: 1 });
    expect(noteOp('−s0').kind).toBe('sub');
    expect(() => noteOp('?5')).toThrow();
  });
});

describe('in-between lines: the whole fraction first, then simplify', () => {
  const operand = (src: string) => {
    const r = parseSide(src);
    if (!r.ok || !r.value[0]) throw new Error(src);
    return r.value[0];
  };
  const play = (src: string, target: string, op: Op) => {
    const s = move(createTask({ eq: src, target }), op).state;
    const line = s.lines[s.lines.length - 2];
    return { interim: (line?.interim ?? []).map((i) => [printDispEquation(i.eq), i.note]), result: printEquation(s.lines[s.lines.length - 1]?.eq ?? eq('0 = 0')), steps: steps(s) };
  };

  it('dividing a sum: whole fraction, then every term, then the result', () => {
    const r = play('2x + 6 = 12', 'x', { kind: 'div', operand: operand('2') });
    expect(r.interim).toEqual([
      ['[2x +6]/[2] = [12]/[2]', 'eachTerm'],
      ['[2x]/[2] +[6]/[2] = [12]/[2]', 'simplify'],
    ]);
    expect(r.result).toBe('x +3 = 6');
    expect(r.steps).toBe(1); // in-between lines are no steps
  });

  it('a double fraction gets its own line before it is resolved', () => {
    const r = play('A = a·h/2', 'h', { kind: 'div', operand: operand('a') });
    expect(r.interim).toEqual([
      ['[A]/[a] = [[a·h]/[2]]/[a]', 'doubleFraction'],
      ['[A]/[a] = [a·h]/[2·a]', 'simplify'],
    ]);
  });

  it('a single term: the fraction, then cancel', () => {
    expect(play('3x = 12', 'x', { kind: 'div', operand: operand('3') }).interim).toEqual([['[3x]/[3] = [12]/[3]', 'simplify']]);
  });

  it('multiplying without fractions needs no in-between line', () => {
    expect(play('5x − 2 = 3x + 6', 'x', { kind: 'mul', operand: operand('2') }).interim).toEqual([]);
  });

  it('adding needs no in-between line', () => {
    expect(play('x + 5 = 12', 'x', { kind: 'sub', operand: operand('5') }).interim).toEqual([]);
  });
});

describe('parser keeps brackets students must resolve', () => {
  it('a minus before a bracket stays a bracket', () => {
    expect(printEquation(eq('7 − (x + 2) = 1'))).toBe('7 −(x +2) = 1');
  });
  it('a number before a bracket stays a bracket', () => {
    expect(printEquation(eq('3 + 2(x − 1) = 15'))).toBe('3 +2(x −1) = 15');
  });
});
