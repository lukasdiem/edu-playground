import { describe, expect, it } from 'vitest';
import { createMemoryBackend, createStore, deviceBackend } from '../src/index.ts';

const isNumber = (v: unknown): v is number => typeof v === 'number';

describe('createStore', () => {
  it('namespaces keys by game and version', () => {
    const backend = createMemoryBackend();
    const store = createStore('demo-game', { version: 2, backend });
    store.set('score', 5);
    expect(backend.getItem('edu:demo-game:v2:score')).toBe('5');
    expect(store.get('score', isNumber)).toBe(5);
    expect(store.keys()).toEqual(['score']);
  });

  it('returns undefined for wrong shapes and broken JSON', () => {
    const backend = createMemoryBackend();
    const store = createStore('demo', { version: 1, backend });
    store.set('x', 'text');
    backend.setItem('edu:demo:v1:y', '{broken');
    expect(store.get('x', isNumber)).toBeUndefined();
    expect(store.get('y', isNumber)).toBeUndefined();
  });

  it('clears only its own keys', () => {
    const backend = createMemoryBackend();
    backend.setItem('other', '1');
    const store = createStore('demo', { version: 1, backend });
    store.set('a', 1);
    store.clear();
    expect(store.keys()).toEqual([]);
    expect(backend.getItem('other')).toBe('1');
  });

  it('rejects invalid ids and versions', () => {
    expect(() => createStore('Bad Id', { version: 1 })).toThrow();
    expect(() => createStore('ok', { version: 0 })).toThrow();
  });

  it('survives a backend that throws on write', () => {
    const backend = createMemoryBackend();
    backend.setItem = () => {
      throw new Error('quota');
    };
    const store = createStore('demo', { version: 1, backend });
    expect(() => store.set('a', 1)).not.toThrow();
  });
});

describe('deviceBackend', () => {
  it('falls back to memory when localStorage is not available (Node)', () => {
    const store = createStore('demo', { version: 1, backend: deviceBackend() });
    store.set('a', 1);
    expect(store.get('a', isNumber)).toBe(1);
  });
});
