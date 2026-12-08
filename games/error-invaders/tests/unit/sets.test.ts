import { describe, expect, it } from 'vitest';
import { parseSentence } from '../../src/logic/sentence.ts';
import {
  SET_FORMAT,
  fileNameFor,
  formatSetText,
  localize,
  parseSetJson,
  parseSetText,
  setFromFile,
  toSetFile,
  validateSetFile,
} from '../../src/logic/sets.ts';
import { decodeSet, encodeSet, setParamFromHash, shareUrl } from '../../src/logic/share.ts';

const TEXT = `# ser / estar
Yo [soy|estoy] cansado. :: Zustände → estar.

Hoy es lunes. :: Richtig!
Yo [soy cansado.
Madrid [está|es] grande.`;

describe('text format', () => {
  it('parses lines, skips comments and blanks, reports problems with line numbers', () => {
    const { lines, problems } = parseSetText(TEXT);
    expect(lines).toHaveLength(3);
    expect(problems).toEqual([{ line: 5, error: 'unclosed' }]);
    expect(formatSetText(lines)).toBe(
      'Yo [soy|estoy] cansado. :: Zustände → estar.\nHoy es lunes. :: Richtig!\nMadrid [está|es] grande.',
    );
  });
});

describe('set files', () => {
  const { lines } = parseSetText(TEXT);
  const file = toSetFile('  ser oder estar – 3B ', lines);

  it('serialises only title, sentences and rules', () => {
    expect(file).toEqual({
      format: SET_FORMAT,
      version: 1,
      title: 'ser oder estar – 3B',
      sentences: [
        { text: 'Yo [soy|estoy] cansado.', rule: 'Zustände → estar.' },
        { text: 'Hoy es lunes.', rule: 'Richtig!' },
        { text: 'Madrid [está|es] grande.', rule: '' },
      ],
    });
  });

  it('round-trips through JSON', () => {
    expect(parseSetJson(JSON.stringify(file))).toEqual({ ok: true, value: file });
  });

  it.each([
    ['not json', 'notJson'],
    ['{"format":"other"}', 'wrongFormat'],
    [JSON.stringify({ format: SET_FORMAT, version: 99, title: 'x', sentences: [] }), 'newerVersion'],
    [JSON.stringify({ format: SET_FORMAT, version: 1, title: ' ', sentences: [{ text: 'a' }] }), 'noTitle'],
    [JSON.stringify({ format: SET_FORMAT, version: 1, title: 'x', sentences: [] }), 'noSentences'],
    [JSON.stringify({ format: SET_FORMAT, version: 1, title: 'x', sentences: Array(61).fill({ text: 'a' }) }), 'tooMany'],
  ])('rejects %s', (json, code) => {
    const r = parseSetJson(json);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error.code).toBe(code);
  });

  it('points at the broken sentence', () => {
    const r = validateSetFile({ format: SET_FORMAT, version: 1, title: 'x', sentences: [{ text: 'ok' }, { text: '[a|a]' }] });
    expect(r).toEqual({ ok: false, error: { code: 'badSentence', index: 1, error: 'sameFix' } });
  });

  it('rejects a rule smuggled into the sentence text', () => {
    const r = validateSetFile({ format: SET_FORMAT, version: 1, title: 'x', sentences: [{ text: 'Hola :: adiós' }] });
    expect(r.ok).toBe(false);
  });

  it('cuts overlong titles and rules, ignores unknown fields', () => {
    const r = validateSetFile({
      format: SET_FORMAT,
      version: 1,
      title: 't'.repeat(200),
      name: 'Max Mustermann',
      sentences: [{ text: 'Hola.', rule: 'r'.repeat(500), extra: true }],
    });
    expect(r.ok && r.value.title.length).toBe(80);
    expect(r.ok && r.value.sentences[0]?.rule.length).toBe(200);
    expect(r.ok && Object.keys(r.value)).toEqual(['format', 'version', 'title', 'sentences']);
  });

  it('becomes a playable custom set', () => {
    const set = setFromFile(file, 'custom-1');
    expect(set.source).toBe('custom');
    expect(set.items.every((i) => parseSentence(i.text).ok)).toBe(true);
  });

  it('makes safe file names', () => {
    expect(fileNameFor('ser oder estar – 3B!')).toBe('ser-oder-estar-3b.error-invaders.json');
    expect(fileNameFor('¿Qué?')).toBe('que.error-invaders.json');
    expect(fileNameFor('!!!')).toBe('saetze.error-invaders.json');
  });

  it('localizes built-in and teacher text', () => {
    expect(localize({ de: 'Hallo', en: 'Hello' }, 'en')).toBe('Hello');
    expect(localize('Hola', 'de')).toBe('Hola');
  });
});

describe('share links', () => {
  const file = toSetFile('Prueba', parseSetText('Me [gusto|gusta] el chocolate. :: gustar → gusta.').lines);

  it('encode and decode round-trip', async () => {
    const encoded = await encodeSet(file);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(await decodeSet(encoded)).toEqual({ ok: true, value: file });
  });

  it('puts the set in the fragment, never in the query', async () => {
    const url = shareUrl('https://example.org/edu-playground/games/error-invaders/?lang=en#old', 'abc');
    expect(url).toBe('https://example.org/edu-playground/games/error-invaders/#set=abc');
    expect(setParamFromHash(new URL(url).hash)).toBe('abc');
    expect(setParamFromHash('#other=1')).toBeNull();
  });

  it('rejects garbage', async () => {
    expect((await decodeSet('!!!')).ok).toBe(false);
    expect((await decodeSet('')).ok).toBe(false);
    expect((await decodeSet('AAAA')).ok).toBe(false);
  });

  it('rejects data that inflates beyond the limit', async () => {
    const huge = new TextEncoder().encode(' '.repeat(200_000));
    const packed = await new Response(new Blob([huge]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
    let bin = '';
    for (const b of new Uint8Array(packed)) bin += String.fromCharCode(b);
    const encoded = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(await decodeSet(encoded)).toEqual({ ok: false, error: { code: 'wrongFormat' } });
  });
});
