import { describe, expect, it } from 'vitest';
import type { Summary } from '../../src/logic/engine.ts';
import { isProgressMap, isStoredSets, recordResult, upsertSet } from '../../src/logic/progress.ts';
import { SET_FORMAT, type SetFile } from '../../src/logic/sets.ts';

const summary = (stars: 1 | 2 | 3, clean: number): Summary => ({ total: 10, clean, helped: 0, missed: 0, bestStreak: 0, score: 0, stars });

describe('progress', () => {
  it('keeps the better result', () => {
    let p = recordResult({}, 'a', summary(2, 7));
    p = recordResult(p, 'a', summary(1, 3));
    expect(p.a).toEqual({ stars: 2, clean: 7, total: 10 });
    p = recordResult(p, 'a', summary(2, 8));
    expect(p.a?.clean).toBe(8);
  });

  it('validates stored shapes', () => {
    expect(isProgressMap({ a: { stars: 3, clean: 1, total: 1 } })).toBe(true);
    expect(isProgressMap({ a: { stars: 4, clean: 1, total: 1 } })).toBe(false);
    expect(isProgressMap([])).toBe(false);
  });
});

describe('stored sets', () => {
  const file: SetFile = { format: SET_FORMAT, version: 1, title: 'x', sentences: [{ text: 'Hola.', rule: '' }] };

  it('validates ids and files', () => {
    expect(isStoredSets([{ id: 'custom-abc', file }])).toBe(true);
    expect(isStoredSets([{ id: 'evil id', file }])).toBe(false);
    expect(isStoredSets([{ id: 'custom-abc', file: { ...file, sentences: [] } }])).toBe(false);
  });

  it('upserts newest first with a limit', () => {
    let sets = upsertSet([], { id: 'custom-a', file });
    sets = upsertSet(sets, { id: 'custom-b', file });
    sets = upsertSet(sets, { id: 'custom-a', file });
    expect(sets.map((s) => s.id)).toEqual(['custom-a', 'custom-b']);
    expect(upsertSet(sets, { id: 'custom-c', file }, 2).map((s) => s.id)).toEqual(['custom-c', 'custom-a']);
  });
});
