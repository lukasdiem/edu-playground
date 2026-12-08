import { describe, expect, it } from 'vitest';
import { translationProblems } from '@edu/test-utils/unit';
import { PURPOSES, SUBJECTS } from '@edu/game-sdk';
import { RESOURCES, translator } from '../../src/i18n/index.ts';

describe('portal translations', () => {
  it('has every key in German and English, with matching placeholders', () => {
    expect(translationProblems(RESOURCES.de, RESOURCES.en)).toEqual([]);
  });

  it('names every subject and purpose of the game vocabulary', async () => {
    for (const lng of ['de', 'en'] as const) {
      const t = await translator(lng);
      for (const s of SUBJECTS) expect(t(`subject.${s}`)).not.toBe('');
      for (const p of PURPOSES) expect(t(`purpose.${p}`)).not.toBe('');
    }
  });

  it('fails loudly on a missing key', async () => {
    const t = await translator('de');
    expect(() => t('nope.missing')).toThrow(/Missing translation key/);
  });

  it('pluralizes the game count', async () => {
    const t = await translator('de');
    expect(t('catalog.count', { count: 1 })).toBe('1 Spiel');
    expect(t('catalog.count', { count: 3 })).toBe('3 Spiele');
  });
});
