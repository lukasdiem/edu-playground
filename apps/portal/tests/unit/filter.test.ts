import { describe, expect, it } from 'vitest';
import { PURPOSES, SUBJECTS } from '@edu/game-sdk';
import { matches, NO_FILTER, present, type Filterable } from '../../src/catalog/filter.ts';

const spanish: Filterable = { subjects: ['language'], purposes: ['practice', 'challenge'], levels: ['sek1', 'sek2'] };
const pizza: Filterable = { subjects: ['math'], purposes: ['discover'], levels: ['volksschule'] };

describe('matches', () => {
  it('shows everything without a filter', () => {
    expect(matches(spanish, NO_FILTER)).toBe(true);
    expect(matches(pizza, NO_FILTER)).toBe(true);
  });

  it('filters by subject, purpose and school level', () => {
    expect(matches(spanish, { ...NO_FILTER, subject: 'language' })).toBe(true);
    expect(matches(pizza, { ...NO_FILTER, subject: 'language' })).toBe(false);
    expect(matches(spanish, { ...NO_FILTER, purpose: 'challenge' })).toBe(true);
    expect(matches(spanish, { ...NO_FILTER, purpose: 'create' })).toBe(false);
    expect(matches(spanish, { ...NO_FILTER, level: 'sek2' })).toBe(true);
    expect(matches(spanish, { ...NO_FILTER, level: 'volksschule' })).toBe(false);
  });

  it('combines filters with AND', () => {
    expect(matches(spanish, { subject: 'language', purpose: 'practice', level: 'sek1' })).toBe(true);
    expect(matches(spanish, { subject: 'language', purpose: 'discover', level: 'sek1' })).toBe(false);
  });
});

describe('present', () => {
  it('keeps only values that occur, in vocabulary order', () => {
    expect(present(SUBJECTS, [spanish, pizza], (e) => e.subjects)).toEqual(['math', 'language']);
    expect(present(PURPOSES, [spanish], (e) => e.purposes)).toEqual(['practice', 'challenge']);
    expect(present(SUBJECTS, [], (e) => e.subjects)).toEqual([]);
  });
});
