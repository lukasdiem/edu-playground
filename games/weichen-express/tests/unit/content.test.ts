import { describe, expect, it } from 'vitest';
import { translationProblems } from '@edu/test-utils/unit';
import { validateManifest } from '@edu/game-sdk';
import manifest from '../../game.manifest.ts';
import de from '../../src/i18n/de.json';
import en from '../../src/i18n/en.json';
import { TOPICS } from '../../src/logic/content/index.ts';
import { conjugateRegular, IRREGULAR, REGULAR, formsOf } from '../../src/logic/content/presente.ts';
import { NOUNS } from '../../src/logic/content/articulos.ts';
import { SER_ESTAR_ITEMS } from '../../src/logic/content/ser-estar-hay.ts';
import { PERSONS } from '../../src/logic/content/types.ts';
import { createRng } from '../../src/logic/rng.ts';

describe('translations and manifest', () => {
  it('every key exists in German and English, with no empty strings', () => {
    expect(translationProblems(de, en)).toEqual([]);
  });
  it('manifest is valid', () => {
    expect(validateManifest(manifest)).toEqual([]);
  });
  it('has a text for every rule category', () => {
    for (const c of new Set(SER_ESTAR_ITEMS.map((i) => i.category))) expect(de.rule.serEstar[c]).toBeTruthy();
    for (const c of new Set(NOUNS.map((i) => i.category))) expect(de.rule.article[c]).toBeTruthy();
    for (const p of PERSONS) expect(de.person[p]).toBeTruthy();
  });
});

describe('present tense', () => {
  it('conjugates regular verbs', () => {
    expect(conjugateRegular('hablar')).toEqual({ yo: 'hablo', tu: 'hablas', el: 'habla', nosotros: 'hablamos', vosotros: 'habláis', ellos: 'hablan' });
    expect(conjugateRegular('comer').nosotros).toBe('comemos');
    expect(conjugateRegular('vivir').vosotros).toBe('vivís');
  });
  it('has six different forms for every verb, so every sign is unique', () => {
    for (const v of [...REGULAR, ...IRREGULAR]) expect(new Set(Object.values(formsOf(v))).size, v.infinitive).toBe(6);
  });
});

describe('groups', () => {
  for (const topic of TOPICS) {
    for (let level = 1; level <= 5; level++) {
      for (let stations = 2; stations <= topic.maxStations; stations++) {
        it(`${topic.id}, level ${level}, ${stations} stations: one sign per station, every answer on a sign`, () => {
          for (let seed = 1; seed <= 25; seed++) {
            const g = topic.group(level, stations, createRng(seed * 7 + level), new Set());
            expect(g.labels).toHaveLength(stations);
            expect(new Set(g.labels).size).toBe(stations);
            expect(g.tasks.length).toBeGreaterThanOrEqual(1);
            for (const t of g.tasks) {
              expect(g.labels).toContain(t.answer);
              expect(t.cue.length).toBeGreaterThan(0);
            }
          }
        });
      }
    }
  }

  it('scaffolds only on the first two levels', () => {
    const p = TOPICS[0];
    if (!p) throw new Error('topic');
    expect(p.group(1, 2, createRng(1), new Set()).tasks.every((t) => t.hint !== null)).toBe(true);
    expect(p.group(3, 3, createRng(1), new Set()).tasks.every((t) => t.hint === null)).toBe(true);
  });

  it('avoids the families it is told to avoid', () => {
    const p = TOPICS[0];
    if (!p) throw new Error('topic');
    const all = new Set(REGULAR.map((v) => `presente:${v.infinitive}`));
    all.delete('presente:comer');
    for (let seed = 1; seed < 10; seed++) expect(p.group(1, 2, createRng(seed), all).family).toBe('presente:comer');
  });
});
