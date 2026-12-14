import { describe, expect, it } from 'vitest';
import { translationProblems } from '@edu/test-utils/unit';
import { validateManifest } from '@edu/game-sdk';
import manifest from '../../game.manifest.ts';
import de from '../../src/i18n/de.json';
import en from '../../src/i18n/en.json';
import { MAX_TIER, createRng, generateTask } from '../../src/logic/generator.ts';
import { STARTER_LEVELS } from '../../src/logic/levels.ts';
import { kindOf } from '../../src/logic/ops.ts';
import { eq } from '../../src/logic/parse.ts';
import { EMPTY_PROGRESS, isProgress, isStoredSets, recordEndless, recordLevel, upsertSet } from '../../src/logic/progress.ts';
import { advance, nextTier, startEndless, startLevel } from '../../src/logic/runs.ts';
import { createTask, current, levelStars, move, nextMove, steps, taskStars, undo, useHint } from '../../src/logic/session.ts';
import { SET_FORMAT, checkTask, defaultTarget, toSetFile, validateSetFile } from '../../src/logic/sets.ts';
import { decodeSet, encodeSet } from '../../src/logic/share.ts';
import { solve } from '../../src/logic/solver.ts';
import * as R from '../../src/logic/rational.ts';

const n = (k: number) => ({ c: R.rat(k), f: [] });

/** Play a task along the solver's way. */
function autoSolve(def: { eq: string; target: string }) {
  let s = createTask(def);
  for (let i = 0; i < 12 && !s.solved; i++) {
    const op = nextMove(s);
    if (!op) throw new Error(`stuck: ${def.eq}`);
    s = move(s, op).state;
  }
  return s;
}

describe('translations and manifest', () => {
  it('every key exists in German and English, with no empty strings', () => {
    expect(translationProblems(de, en)).toEqual([]);
  });
  it('manifest is valid', () => {
    expect(validateManifest(manifest)).toEqual([]);
  });
});

describe('starter levels', () => {
  it('have unique ids and five or more tasks each', () => {
    expect(new Set(STARTER_LEVELS.map((l) => l.id)).size).toBe(STARTER_LEVELS.length);
    for (const l of STARTER_LEVELS) expect(l.tasks.length, l.id).toBeGreaterThanOrEqual(5);
  });
  it('go from numbers (3./4. Klasse) to formulas (5. Klasse)', () => {
    const grades = STARTER_LEVELS.map((l) => l.grade ?? 0);
    expect([...grades].sort()).toEqual(grades);
    expect(grades[0]).toBe(3);
    expect(grades.at(-1)).toBe(5);
  });
  it.each(STARTER_LEVELS.flatMap((l) => l.tasks.map((t) => [l.id, t.eq, t.target] as const)))('%s: %s (for %s) is checked and solvable', (_id, src, target) => {
    expect(checkTask({ eq: src, target }).ok).toBe(true);
    const s = autoSolve({ eq: src, target });
    expect(s.solved).toBe(true);
    expect(steps(s)).toBe(s.par);
    expect(taskStars(s)).toBe(3);
  });
  it('equation levels have whole-number solutions', () => {
    for (const l of STARTER_LEVELS) {
      for (const t of l.tasks) {
        const e = eq(t.eq);
        if (kindOf(e, t.target) !== 'equation') continue;
        const end = current(autoSolve(t));
        const other = end.left.length === 1 && end.left[0]?.f.length === 1 ? end.right : end.left;
        expect(other.length <= 1 && (other[0]?.c.d ?? 1) === 1, `${l.id}: ${t.eq}`).toBe(true);
      }
    }
  });
});

describe('a task session', () => {
  it('accepts any valid order and counts steps', () => {
    let s = createTask({ eq: '2x + 3 = 11', target: 'x' });
    expect(s.par).toBe(2);
    let r = move(s, { kind: 'div', operand: n(2) });
    expect(r.feedback).toMatchObject({ kind: 'moved', progress: 'closer' });
    s = r.state;
    r = move(s, { kind: 'sub', operand: { c: R.rat(3, 2), f: [] } });
    expect(r.feedback).toMatchObject({ kind: 'moved', solved: true });
    expect(r.state.solved).toBe(true);
    expect(steps(r.state)).toBe(2);
    expect(taskStars(r.state)).toBe(3);
  });
  it('tells a detour from progress and can undo it', () => {
    const s = createTask({ eq: 'x + 5 = 12', target: 'x' });
    expect(move(s, { kind: 'add', operand: n(5) }).feedback).toMatchObject({ kind: 'moved', progress: 'same' });
    const r = move(s, { kind: 'mul', operand: n(2) });
    expect(r.feedback).toMatchObject({ kind: 'moved', progress: 'detour' });
    const back = undo(r.state);
    expect(back.lines).toHaveLength(1);
    expect(back.lines[0]?.op).toBeUndefined();
  });
  it('counts a move that is not allowed as a mistake and leaves the equation alone', () => {
    const s = createTask({ eq: '3x = 2x + 4', target: 'x' });
    const r = move(s, { kind: 'div', operand: { c: R.ONE, f: [{ base: { kind: 'var', name: 'x' }, exp: R.ONE }] } });
    expect(r.feedback).toEqual(expect.objectContaining({ kind: 'refused', reason: 'divVariable' }));
    expect(r.state.mistakes).toBe(1);
    expect(r.state.lines).toHaveLength(1);
  });
  it('swapping sides is free', () => {
    const s = move(createTask({ eq: '12 = x + 5', target: 'x' }), { kind: 'swap' }).state;
    expect(steps(s)).toBe(0);
  });
  it('gives fewer stars for hints, mistakes and long ways', () => {
    let s = createTask({ eq: 'x + 5 = 12', target: 'x' });
    s = useHint(s);
    s = move(s, { kind: 'sub', operand: n(5) }).state;
    expect(taskStars(s)).toBe(2);
    let t = createTask({ eq: 'x + 5 = 12', target: 'x' });
    for (let i = 0; i < 3; i++) t = move(t, { kind: 'mul', operand: n(0) }).state;
    t = move(t, { kind: 'sub', operand: n(5) }).state;
    expect(taskStars(t)).toBe(1);
  });
  it('rates a level by its share of stars', () => {
    expect(levelStars([3, 3, 3, 3, 2])).toBe(3);
    expect(levelStars([2, 2, 2])).toBe(2);
    expect(levelStars([1, 1, 2])).toBe(1);
  });
});

describe('runs', () => {
  it('a level run walks through every task and ends', () => {
    const level = STARTER_LEVELS[0];
    if (!level) throw new Error('no level');
    let run = startLevel(level);
    let count = 1;
    for (;;) {
      run = { ...run, task: autoSolve(run.task.def) };
      const next = advance(run);
      if (!next) break;
      if (next.mode !== 'level') throw new Error('mode');
      run = next;
      count++;
    }
    expect(count).toBe(level.tasks.length);
  });
  it('endless mode goes up after two good tasks and down after two weak ones', () => {
    expect(nextTier(3, [3, 2]).tier).toBe(4);
    expect(nextTier(3, [1, 1]).tier).toBe(2);
    expect(nextTier(3, [3, 1]).tier).toBe(3);
    expect(nextTier(MAX_TIER, [3, 3]).tier).toBe(MAX_TIER);
    expect(nextTier(1, [1, 1]).tier).toBe(1);
    const run = startEndless(1, 42);
    const next = advance({ ...run, task: autoSolve(run.task.def) });
    expect(next).toMatchObject({ mode: 'endless', solved: 1, count: 2 });
  });
});

describe('endless generator', () => {
  it.each(Array.from({ length: MAX_TIER }, (_, i) => i + 1))('tier %i makes solvable, unsolved tasks', (tier) => {
    const rng = createRng(tier * 101);
    for (let i = 0; i < 60; i++) {
      const def = generateTask(tier, rng);
      const check = checkTask(def);
      expect(check.ok, def.eq).toBe(true);
      const e = eq(def.eq);
      expect(solve(e, { target: def.target, kind: kindOf(e, def.target) }), def.eq).not.toBeNull();
    }
  });
  it('is repeatable with the same seed', () => {
    const a = generateTask(4, createRng(9));
    const b = generateTask(4, createRng(9));
    expect(a).toEqual(b);
  });
});

describe('teacher sets', () => {
  const file = toSetFile('Gleichungen 4B', [
    { eq: '2(x + 3) = 14', target: 'x' },
    { eq: 'v = s/t', target: 't' },
  ]);
  it('checks each task', () => {
    expect(checkTask({ eq: '2x = 4', target: 'y' })).toEqual({ ok: false, error: { code: 'targetMissing' } });
    expect(checkTask({ eq: 'x = 4', target: 'x' })).toEqual({ ok: false, error: { code: 'alreadySolved' } });
    expect(checkTask({ eq: 'x² + x = 4', target: 'x' })).toEqual({ ok: false, error: { code: 'unsolvable' } });
    expect(checkTask({ eq: '2x + = 4', target: 'x' })).toMatchObject({ ok: false, error: { code: 'parse' } });
    expect(checkTask({ eq: 'A = a·b', target: 'b' })).toEqual({ ok: true, value: { par: 1 } });
  });
  it('picks x, or the last variable on the right side, as default target', () => {
    expect(defaultTarget('3x + 1 = 7')).toBe('x');
    expect(defaultTarget('A = a·b')).toBe('b');
    expect(defaultTarget('nonsense')).toBeNull();
  });
  it('validates untrusted files', () => {
    expect(validateSetFile(file)).toEqual({ ok: true, value: file });
    expect(validateSetFile({ ...file, format: 'other' })).toMatchObject({ ok: false, error: { code: 'wrongFormat' } });
    expect(validateSetFile({ ...file, version: 99 })).toMatchObject({ ok: false, error: { code: 'newerVersion' } });
    expect(validateSetFile({ ...file, title: ' ' })).toMatchObject({ ok: false, error: { code: 'noTitle' } });
    expect(validateSetFile({ ...file, tasks: [] })).toMatchObject({ ok: false, error: { code: 'noTasks' } });
    expect(validateSetFile({ ...file, tasks: [{ eq: 'x = = 2', target: 'x' }] })).toMatchObject({ ok: false, error: { code: 'badTask', index: 0 } });
    expect(validateSetFile({ ...file, tasks: Array.from({ length: 21 }, () => ({ eq: '2x = 4', target: 'x' })) })).toMatchObject({ ok: false, error: { code: 'tooMany' } });
    expect(file.format).toBe(SET_FORMAT);
  });
  it('round-trips through a link', async () => {
    expect(await decodeSet(await encodeSet(file))).toEqual({ ok: true, value: file });
    expect(await decodeSet('garbage!')).toEqual({ ok: false, error: { code: 'wrongFormat' } });
  });
});

describe('progress', () => {
  it('keeps the best stars and the endless record', () => {
    let p = recordLevel(EMPTY_PROGRESS, 'plus-minus', 2);
    p = recordLevel(p, 'plus-minus', 1);
    expect(p.levels['plus-minus']).toBe(2);
    p = recordEndless(recordEndless(p, 7), 3);
    expect(p.endlessBest).toBe(7);
    expect(isProgress(p)).toBe(true);
    expect(isProgress({ levels: { a: 4 }, endlessBest: 0 })).toBe(false);
  });
  it('stores teacher sets newest first, limited', () => {
    const file = toSetFile('T', [{ eq: '2x = 4', target: 'x' }]);
    let sets = upsertSet([], { id: 'custom-a', file });
    sets = upsertSet(sets, { id: 'custom-b', file });
    sets = upsertSet(sets, { id: 'custom-a', file });
    expect(sets.map((s) => s.id)).toEqual(['custom-a', 'custom-b']);
    expect(isStoredSets(sets)).toBe(true);
    expect(isStoredSets([{ id: 'evil', file }])).toBe(false);
  });
});
