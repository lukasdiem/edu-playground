import { describe, expect, it } from 'vitest';
import { translationProblems } from '@edu/test-utils/unit';
import { validateManifest } from '@edu/game-sdk';
import manifest from '../../game.manifest.ts';
import de from '../../src/i18n/de.json';
import en from '../../src/i18n/en.json';
import { STARTER_LEVELS } from '../../src/logic/levels.ts';
import { parseSentence } from '../../src/logic/sentence.ts';
import { CATEGORIES } from '../../src/logic/sets.ts';

describe('translations', () => {
  it('every key exists in German and English, with no empty strings', () => {
    expect(translationProblems(de, en)).toEqual([]);
  });

  it('has a hint and a label for every category', () => {
    for (const c of CATEGORIES) {
      expect(de.feedback.hint[c]).toBeTruthy();
      expect(de.category[c]).toBeTruthy();
    }
  });
});

describe('manifest', () => {
  it('is valid', () => {
    expect(validateManifest(manifest)).toEqual([]);
  });
});

describe('starter levels', () => {
  it('has unique ids and at least eight sentences per level', () => {
    expect(new Set(STARTER_LEVELS.map((l) => l.id)).size).toBe(STARTER_LEVELS.length);
    for (const level of STARTER_LEVELS) expect(level.items.length).toBeGreaterThanOrEqual(8);
  });

  it.each(STARTER_LEVELS.flatMap((l) => l.items.map((i) => [l.id, i.text, i] as const)))('%s: %s parses and has rules in both languages', (_id, text, item) => {
    expect(parseSentence(text).ok).toBe(true);
    expect(typeof item.rule === 'object' && item.rule.de.length > 0 && item.rule.en.length > 0).toBe(true);
  });

  it('every level mixes in correct sentences to let through', () => {
    for (const level of STARTER_LEVELS) {
      const correct = level.items.filter((i) => {
        const r = parseSentence(i.text);
        return r.ok && r.value.target === null;
      });
      expect(correct.length, level.id).toBeGreaterThanOrEqual(4);
      expect(correct.length, level.id).toBeLessThanOrEqual(level.items.length / 2);
    }
  });
});
