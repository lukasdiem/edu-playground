import { describe, expect, it } from 'vitest';
import { parseSeason, seasonOf } from '../../src/logic/season.ts';

const at = (m: number, d: number) => seasonOf(new Date(2026, m - 1, d));

describe('seasons by the calendar', () => {
  it('follows the meteorological seasons', () => {
    expect(at(1, 20).name).toBe('winter');
    expect(at(3, 1).name).toBe('spring');
    expect(at(7, 15).name).toBe('summer');
    expect(at(10, 3).name).toBe('autumn');
    expect(at(12, 1).name).toBe('winter');
  });

  it('knows Navidad (8 Dec – 6 Jan) and the Día de Muertos (28 Oct – 2 Nov)', () => {
    expect(at(12, 7).festival).toBeNull();
    expect(at(12, 8).festival).toBe('navidad');
    expect(at(1, 6).festival).toBe('navidad');
    expect(at(1, 7).festival).toBeNull();
    expect(at(10, 27).festival).toBeNull();
    expect(at(10, 28)).toEqual({ name: 'autumn', festival: 'muertos' });
    expect(at(11, 2).festival).toBe('muertos');
    expect(at(11, 3).festival).toBeNull();
  });

  it('a preview link can pick a season; anything else is ignored', () => {
    expect(parseSeason('spring')).toEqual({ name: 'spring', festival: null });
    expect(parseSeason('muertos')).toEqual({ name: 'autumn', festival: 'muertos' });
    expect(parseSeason('navidad')).toEqual({ name: 'winter', festival: 'navidad' });
    expect(parseSeason('<script>')).toBeNull();
    expect(parseSeason(null)).toBeNull();
  });
});
