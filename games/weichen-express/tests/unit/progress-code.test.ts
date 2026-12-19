import { describe, expect, it } from 'vitest';
import { CODE_TOPIC_IDS, decodeProgress, encodeProgress, isEmptyProgress, mergeProgress } from '../../src/logic/progress-code.ts';
import type { ProgressMap } from '../../src/logic/progress.ts';

const sample: ProgressMap = {
  presente: { lang: 3, track: 2, timetables: 4 },
  articulos: { lang: 5, track: 4, timetables: 31 },
};

describe('progress code', () => {
  it('round trips', () => {
    expect(decodeProgress(encodeProgress(sample))).toEqual({ ok: true, progress: sample });
    expect(decodeProgress(encodeProgress({}))).toEqual({ ok: true, progress: {} });
  });

  it('is stable: the same progress always gives the same code', () => {
    expect(encodeProgress({ ...sample })).toBe(encodeProgress(sample));
    expect(encodeProgress(sample)).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
  });

  it('caps the count of timetables', () => {
    const r = decodeProgress(encodeProgress({ presente: { lang: 1, track: 1, timetables: 200 } }));
    expect(r.ok && r.progress.presente?.timetables).toBe(31);
  });

  it('rejects every single wrong symbol', () => {
    const code = encodeProgress(sample).replaceAll('-', '');
    const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    for (let i = 0; i < code.length; i++) {
      for (const c of alphabet) {
        if (c === code[i]) continue;
        expect(decodeProgress(code.slice(0, i) + c + code.slice(i + 1)).ok).toBe(false);
      }
    }
  });

  it('explains wrong codes', () => {
    expect(decodeProgress('')).toEqual({ ok: false, error: 'empty' });
    expect(decodeProgress('12')).toEqual({ ok: false, error: 'length' });
  });

  it('merging never lowers progress', () => {
    const other: ProgressMap = { presente: { lang: 2, track: 3, timetables: 1 }, 'ser-estar-hay': { lang: 1, track: 1, timetables: 1 } };
    const m = mergeProgress(sample, other);
    expect(m.presente).toEqual({ lang: 3, track: 3, timetables: 4 });
    expect(m['ser-estar-hay']).toEqual({ lang: 1, track: 1, timetables: 1 });
    expect(m.articulos).toEqual(sample.articulos);
  });

  it('knows every topic and when nothing was played', () => {
    expect(CODE_TOPIC_IDS).toEqual(['presente', 'ser-estar-hay', 'articulos', 'satzbau']);
    expect(isEmptyProgress({})).toBe(true);
    expect(isEmptyProgress(sample)).toBe(false);
  });
});
