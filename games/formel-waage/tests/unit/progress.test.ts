import { describe, expect, it } from 'vitest';
import { STARTER_LEVELS } from '../../src/logic/levels.ts';
import { HUNT_LEVELS } from '../../src/logic/mistakes.ts';
import { SPECIAL_MOVES, applyOp, specialMoves, type OpContext } from '../../src/logic/ops.ts';
import { eq } from '../../src/logic/parse.ts';
import { EMPTY_PROGRESS, type Progress } from '../../src/logic/progress.ts';
import { CODE_LEVEL_IDS, decodeProgress, encodeProgress, isEmptyProgress, mergeProgress, normalizeCode, summarize } from '../../src/logic/progress-code.ts';
import { canUndo, createTask, current, move, nextMove, reset, steps, undo } from '../../src/logic/session.ts';
import * as R from '../../src/logic/rational.ts';

const full: Progress = {
  levels: Object.fromEntries(CODE_LEVEL_IDS.map((id, i) => [id, ((i % 3) + 1) as 1 | 2 | 3])),
  endlessBest: 42,
};

describe('progress code', () => {
  it('covers every built-in level exactly once', () => {
    const ids = [...STARTER_LEVELS, ...HUNT_LEVELS].map((l) => l.id);
    expect([...CODE_LEVEL_IDS].sort()).toEqual([...ids].sort());
    expect(new Set(CODE_LEVEL_IDS).size).toBe(CODE_LEVEL_IDS.length);
  });

  it('looks like XXXX-XXXX-XXXX in Crockford base 32', () => {
    for (const p of [EMPTY_PROGRESS, full]) expect(encodeProgress(p)).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
  });

  it('round-trips stars and the endless record', () => {
    for (const p of [EMPTY_PROGRESS, full, { levels: { herausheben: 3 as const }, endlessBest: 0 }]) {
      const r = decodeProgress(encodeProgress(p));
      expect(r).toEqual({ ok: true, progress: p });
    }
  });

  it('keeps a code stable for the same progress', () => {
    // A code that a student wrote down must keep working after updates: this pins version 1.
    expect(encodeProgress({ levels: { 'plus-minus': 3, 'mal-durch': 2 }, endlessBest: 5 })).toBe(encodeProgress({ levels: { 'mal-durch': 2, 'plus-minus': 3 }, endlessBest: 5 }));
    expect(encodeProgress(EMPTY_PROGRESS)).toBe('2000-0000-0002');
  });

  it('caps the endless record and ignores teacher sets', () => {
    const r = decodeProgress(encodeProgress({ levels: { 'custom-abc': 3 }, endlessBest: 5000 }));
    expect(r).toEqual({ ok: true, progress: { levels: {}, endlessBest: 1023 } });
  });

  it('accepts lower case, spaces and look-alike letters', () => {
    const code = encodeProgress(full);
    expect(decodeProgress(code.toLowerCase().replace(/-/g, ' '))).toEqual({ ok: true, progress: full });
    expect(normalizeCode('o1l-I')).toBe('0111');
  });

  it('catches every single wrong symbol', () => {
    const code = normalizeCode(encodeProgress(full));
    const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    for (let i = 0; i < code.length; i++) {
      for (const c of alphabet) {
        if (c === code[i]) continue;
        const broken = code.slice(0, i) + c + code.slice(i + 1);
        expect(decodeProgress(broken).ok, broken).toBe(false);
      }
    }
  });

  it('explains what is wrong with a bad code', () => {
    expect(decodeProgress('')).toEqual({ ok: false, error: 'empty' });
    expect(decodeProgress('ABC')).toEqual({ ok: false, error: 'length' });
    expect(decodeProgress('UUUU-UUUU-UUUU')).toEqual({ ok: false, error: 'symbol' });
  });

  it('merges by keeping the better result', () => {
    const a: Progress = { levels: { 'plus-minus': 3, 'mal-durch': 1 }, endlessBest: 4 };
    const b: Progress = { levels: { 'mal-durch': 2, brueche: 1 }, endlessBest: 2 };
    expect(mergeProgress(a, b)).toEqual({ levels: { 'plus-minus': 3, 'mal-durch': 2, brueche: 1 }, endlessBest: 4 });
  });

  it('sums up stars and played levels', () => {
    expect(summarize(EMPTY_PROGRESS)).toEqual({ stars: 0, maxStars: CODE_LEVEL_IDS.length * 3, levelsDone: 0, levels: CODE_LEVEL_IDS.length });
    expect(summarize({ levels: { 'plus-minus': 3, brueche: 2, 'custom-x': 3 }, endlessBest: 0 }).stars).toBe(5);
    expect(isEmptyProgress(EMPTY_PROGRESS)).toBe(true);
    expect(isEmptyProgress({ levels: {}, endlessBest: 1 })).toBe(false);
  });
});

describe('start over', () => {
  const def = { eq: '2x + 3 = 11', target: 'x' };

  it('goes back to the original equation and keeps mistakes and hints', () => {
    let s = createTask(def);
    s = move(s, { kind: 'mul', operand: { c: R.ZERO, f: [] } }).state; // refused: counts as a mistake
    s = move(s, { kind: 'add', operand: { c: R.rat(5), f: [] } }).state;
    s = move(s, { kind: 'sub', operand: { c: R.rat(8), f: [] } }).state;
    expect(steps(s)).toBe(2);
    const r = reset(s);
    expect(r.lines).toHaveLength(1);
    expect(current(r)).toEqual(eq('2x + 3 = 11'));
    expect(steps(r)).toBe(0);
    expect(r.mistakes).toBe(1);
  });

  it('can be undone right away, but not after the next move', () => {
    let s = createTask(def);
    s = move(s, { kind: 'sub', operand: { c: R.rat(3), f: [] } }).state;
    const r = reset(s);
    expect(canUndo(r)).toBe(true);
    expect(undo(r).lines).toEqual(s.lines);
    const after = move(r, nextMove(r) ?? { kind: 'swap' }).state;
    expect(after.resetFrom).toBeUndefined();
    expect(undo(undo(after)).lines).toHaveLength(1);
  });

  it('does nothing on a fresh or solved task', () => {
    const fresh = createTask(def);
    expect(reset(fresh)).toBe(fresh);
    expect(canUndo(fresh)).toBe(false);
    let s = fresh;
    for (let i = 0; i < 5 && !s.solved; i++) s = move(s, nextMove(s) ?? { kind: 'swap' }).state;
    expect(s.solved).toBe(true);
    expect(reset(s)).toBe(s);
  });
});

describe('moves that are always shown', () => {
  const eqCtx: OpContext = { target: 'x', kind: 'equation' };
  it('include every special move the game knows', () => {
    const shown = new Set(SPECIAL_MOVES);
    const cases: [string, OpContext][] = [
      ['a·x + b·x = c', { target: 'x', kind: 'formula' }],
      ['A = a²', { target: 'a', kind: 'formula' }],
      ['2(x + 1) + x = 4', eqCtx],
    ];
    for (const [e, ctx] of cases) for (const k of specialMoves(eq(e), ctx)) expect(shown.has(k), k).toBe(true);
  });
  it('are refused with "notApplicable" where they do not fit, so the game can explain why', () => {
    const e = eq('2x + 3 = 11');
    for (const kind of ['combine', 'expand', 'factor', 'sqrt', 'square'] as const) {
      expect(applyOp(e, { kind }, eqCtx)).toEqual({ ok: false, reason: 'notApplicable' });
    }
  });
});
