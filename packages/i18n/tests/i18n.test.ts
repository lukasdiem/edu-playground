import { describe, expect, it } from 'vitest';
import { createI18n, detectLocale, flattenKeys } from '../src/index.ts';

describe('detectLocale', () => {
  it('prefers the URL parameter', () => {
    expect(detectLocale({ search: '?lang=en', languages: ['de-AT'] })).toBe('en');
  });
  it('falls back to the browser languages', () => {
    expect(detectLocale({ search: '', languages: ['fr-FR', 'en-GB'] })).toBe('en');
  });
  it('ignores unknown values and defaults to German', () => {
    expect(detectLocale({ search: '?lang=xx', languages: ['fr'] })).toBe('de');
    expect(detectLocale()).toBe('de');
  });
});

describe('createI18n', () => {
  const resources = { de: { a: { b: 'Hallo {{name}}' } }, en: { a: { b: 'Hello {{name}}' } } };

  it('translates with interpolation', async () => {
    const i18n = await createI18n(resources, { lng: 'en' });
    expect(i18n.t('a.b', { name: 'Ana' })).toBe('Hello Ana');
  });

  it('throws on a missing key in strict mode', async () => {
    const i18n = await createI18n(resources, { lng: 'de', strict: true });
    expect(() => i18n.t('a.missing')).toThrow(/Missing translation key/);
  });
});

describe('flattenKeys', () => {
  it('returns dotted leaf paths', () => {
    expect([...flattenKeys({ a: { b: 'x', c: { d: 'y' } }, e: 'z' }).keys()]).toEqual(['a.b', 'a.c.d', 'e']);
  });
});
