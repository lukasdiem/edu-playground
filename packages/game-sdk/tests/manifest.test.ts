import { describe, expect, it } from 'vitest';
import { TAGLINE_MAX, defineGame, schoolLevels, validateManifest, type GameManifest } from '../src/manifest.ts';

const valid: GameManifest = {
  id: 'demo-game',
  version: '0.1.0',
  status: 'experimental',
  title: { de: 'Demo', en: 'Demo' },
  summary: { de: 'Ein Test.', en: 'A test.' },
  subjects: ['math'],
  purposes: ['practice'],
  age: { min: 8, max: 10 },
  languages: ['de', 'en'],
  topics: [],
  offline: true,
  privacy: { stores: ['progress:session'] },
  input: ['touch', 'mouse', 'keyboard'],
  estimatedMinutes: 5,
};

describe('validateManifest', () => {
  it('accepts a valid manifest', () => {
    expect(validateManifest(valid)).toEqual([]);
    expect(defineGame(valid)).toBe(valid);
  });

  it('accepts progress kept on the device after an opt-in switch', () => {
    expect(validateManifest({ ...valid, privacy: { stores: ['progress:session', 'progress:device-opt-in'] } })).toEqual([]);
  });

  it('reports every problem', () => {
    const bad = {
      ...valid,
      id: 'Demo Game',
      title: { de: '', en: 'x' },
      subjects: ['cooking'],
      age: { min: 12, max: 9 },
      input: ['touch'],
      privacy: { stores: ['progress:local'] },
    } as unknown as GameManifest; // deliberately invalid values
    const errors = validateManifest(bad);
    expect(errors).toEqual(
      expect.arrayContaining([
        'id must be kebab-case',
        'title.de is missing',
        'unknown subject: cooking',
        'age must be whole years between 5 and 19, min ≤ max',
        'every game must be playable with a keyboard',
        'invalid storage declaration: progress:local',
      ]),
    );
    expect(() => defineGame(bad)).toThrow(/Invalid manifest/);
  });

  it('checks the optional tagline for the link-preview card', () => {
    expect(validateManifest({ ...valid, tagline: { de: 'Kurz und klar', en: 'Short and clear' } })).toEqual([]);
    const errors = validateManifest({ ...valid, tagline: { de: 'x'.repeat(TAGLINE_MAX + 1), en: '' } });
    expect(errors).toContain(`tagline.de must be at most ${TAGLINE_MAX} characters`);
    expect(errors.some((e) => e.startsWith('tagline.en'))).toBe(true);
  });
});

describe('schoolLevels', () => {
  it('maps age ranges to Austrian school levels', () => {
    expect(schoolLevels({ min: 6, max: 9 })).toEqual(['volksschule']);
    expect(schoolLevels({ min: 8, max: 11 })).toEqual(['volksschule', 'sek1']);
    expect(schoolLevels({ min: 12, max: 18 })).toEqual(['sek1', 'sek2']);
    expect(schoolLevels({ min: 15, max: 18 })).toEqual(['sek2']);
  });
});
