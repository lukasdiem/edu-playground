import { runInNewContext } from 'node:vm';
import { createMemoryBackend } from '@edu/storage';
import { describe, expect, it } from 'vitest';
import { applyThemeMode, currentThemeMode, isThemeMode, readThemeMode, setThemeMode, themeBootScript, THEME_MODES, writeThemeMode } from '../src/index.ts';

const root = (): { dataset: Record<string, string | undefined> } => ({ dataset: {} });

describe('theme mode', () => {
  it('knows the four modes', () => {
    expect(THEME_MODES).toEqual(['auto', 'light', 'dark', 'contrast']);
    expect(isThemeMode('contrast')).toBe(true);
    expect(isThemeMode('sepia')).toBe(false);
    expect(isThemeMode(1)).toBe(false);
  });

  it('defaults to auto and stores nothing for auto', () => {
    const backend = createMemoryBackend();
    expect(readThemeMode(backend)).toBe('auto');
    writeThemeMode('dark', backend);
    expect(readThemeMode(backend)).toBe('dark');
    expect(backend.getItem('edu:ui:v1:theme')).toBe('"dark"');
    writeThemeMode('auto', backend);
    expect(backend.length).toBe(0);
  });

  it('ignores unknown stored values', () => {
    const backend = createMemoryBackend();
    backend.setItem('edu:ui:v1:theme', '"neon"');
    expect(readThemeMode(backend)).toBe('auto');
  });

  it('applies data-theme, none for auto', () => {
    const r = root();
    applyThemeMode('contrast', r);
    expect(r.dataset['theme']).toBe('contrast');
    expect(currentThemeMode(r)).toBe('contrast');
    applyThemeMode('auto', r);
    expect('theme' in r.dataset).toBe(false);
    expect(currentThemeMode(r)).toBe('auto');
  });

  it('stores and applies together', () => {
    const r = root();
    const backend = createMemoryBackend();
    setThemeMode('light', r, backend);
    expect(r.dataset['theme']).toBe('light');
    expect(readThemeMode(backend)).toBe('light');
  });
});

describe('boot script', () => {
  const run = (stored: string | null, throws = false): Record<string, string | undefined> => {
    const dataset: Record<string, string | undefined> = {};
    const sessionStorage = {
      getItem: (k: string) => {
        if (throws) throw new Error('blocked');
        return k === 'edu:ui:v1:theme' ? stored : null;
      },
    };
    runInNewContext(themeBootScript(), { sessionStorage, document: { documentElement: { dataset } } });
    return dataset;
  };

  it('applies what the store wrote', () => {
    const backend = createMemoryBackend();
    writeThemeMode('contrast', backend);
    expect(run(backend.getItem('edu:ui:v1:theme'))['theme']).toBe('contrast');
    expect(run('"dark"')['theme']).toBe('dark');
  });

  it('leaves the page alone for nothing, junk or blocked storage', () => {
    expect(run(null)).toEqual({});
    expect(run('"auto"')).toEqual({});
    expect(run('{oops')).toEqual({});
    expect(run('"dark"', true)).toEqual({});
  });
});
