import { describe, expect, it } from 'vitest';
import type { GameManifest } from '@edu/game-sdk';
import { appEntry, gameEntry, sortEntries, storageKinds, validateAppManifest } from '../../src/catalog/catalog.ts';
import { APPS, GAMES } from '../../src/catalog/discover.ts';
import type { AppManifest } from '../../src/catalog/types.ts';

const game = (over: Partial<GameManifest> = {}): GameManifest => ({
  id: 'bruch-pizza',
  version: '0.1.0',
  status: 'experimental',
  title: { de: 'Bruch-Pizza', en: 'Fraction Pizza' },
  summary: { de: 'Teile Pizzen.', en: 'Share pizzas.' },
  subjects: ['math'],
  purposes: ['discover'],
  age: { min: 8, max: 11 },
  languages: ['de', 'en'],
  topics: [],
  offline: true,
  privacy: { stores: ['progress:session'] },
  input: ['touch', 'mouse', 'keyboard'],
  estimatedMinutes: 10,
  ...over,
});

const app: AppManifest = {
  id: 'kreide-demo',
  title: { de: 'Kreide', en: 'Kreide' },
  summary: { de: 'Designsprache.', en: 'Design language.' },
  icon: 'palette',
  offline: false,
  privacy: { stores: [] },
};

describe('gameEntry', () => {
  it('derives school levels, subject icon and the site path', () => {
    const e = gameEntry(game());
    expect(e).toMatchObject({ kind: 'game', path: 'games/bruch-pizza/', icon: 'calculate', levels: ['volksschule', 'sek1'] });
  });

  it('rejects an invalid manifest, so the build fails', () => {
    expect(() => gameEntry(game({ subjects: [] }))).toThrow(/subjects must not be empty/);
  });
});

describe('appEntry', () => {
  it('lists an app at its folder without subjects or ages', () => {
    expect(appEntry(app)).toMatchObject({ kind: 'app', path: 'kreide-demo/', subjects: [], age: null, levels: [] });
  });

  it('rejects missing translations, unknown icons and bad storage declarations', () => {
    const bad = { ...app, title: { de: 'Kreide', en: '' }, icon: 'sparkles', privacy: { stores: ['notes:local'] } } as unknown as AppManifest;
    expect(validateAppManifest(bad)).toEqual(['title.en is missing', 'unknown icon: sparkles', 'invalid storage declaration: notes:local']);
  });
});

describe('sortEntries', () => {
  it('sorts by title in the page language', () => {
    const a = gameEntry(game({ id: 'a', title: { de: 'Zahlen', en: 'Apples' } }));
    const b = gameEntry(game({ id: 'b', title: { de: 'Äpfel', en: 'Numbers' } }));
    expect(sortEntries([a, b], 'de').map((e) => e.id)).toEqual(['b', 'a']);
    expect(sortEntries([a, b], 'en').map((e) => e.id)).toEqual(['a', 'b']);
  });
});

describe('the real catalog', () => {
  it('discovers every game and app from its manifest', () => {
    expect(GAMES.map((g) => g.id)).toContain('error-invaders');
    expect(APPS.map((a) => a.id)).toContain('kreide-demo');
  });

  it('declares only storage kinds the privacy page can explain', async () => {
    const de = (await import('../../src/i18n/de.json')).default;
    const known = Object.keys(de.privacy.kinds);
    expect(storageKinds([...GAMES, ...APPS]).filter((k) => !known.includes(k))).toEqual([]);
  });
});
