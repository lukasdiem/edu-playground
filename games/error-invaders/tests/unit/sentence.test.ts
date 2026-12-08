import { describe, expect, it } from 'vitest';
import {
  correctedText,
  formatLine,
  formatSentence,
  markError,
  parseLine,
  parseSentence,
  plainWords,
} from '../../src/logic/sentence.ts';

function ok(text: string) {
  const r = parseSentence(text);
  if (!r.ok) throw new Error(`expected ${text} to parse, got ${r.error}`);
  return r.value;
}

describe('parseSentence', () => {
  it('finds the wrong word and its fix', () => {
    const s = ok('Yo [soy|estoy] cansado.');
    expect(s.tokens).toEqual(['Yo', 'soy', 'cansado.']);
    expect(s.target).toEqual({ index: 1, prefix: '', wrong: 'soy', fix: 'estoy', suffix: '' });
    expect(correctedText(s)).toBe('Yo estoy cansado.');
  });

  it('keeps punctuation around the error outside the fix', () => {
    const s = ok('¿[Donde|Dónde] vives?');
    expect(s.tokens[0]).toBe('¿Donde');
    expect(correctedText(s)).toBe('¿Dónde vives?');
    const t = ok('Hoy hace [frio|frío].');
    expect(t.tokens[2]).toBe('frio.');
    expect(correctedText(t)).toBe('Hoy hace frío.');
  });

  it('allows several words inside the brackets', () => {
    const s = ok('[Yo|A mí] me gusta bailar.');
    expect(s.tokens).toEqual(['Yo', 'me', 'gusta', 'bailar.']);
    const t = ok('No es mi hermano, [en realidad|actually] es mi primo.');
    expect(t.tokens[4]).toBe('en realidad');
  });

  it('treats a sentence without brackets as correct', () => {
    expect(ok('  El agua   está fría. ').tokens).toEqual(['El', 'agua', 'está', 'fría.']);
    expect(ok('El agua está fría.').target).toBeNull();
  });

  it.each([
    ['', 'empty'],
    ['Yo [soy|estoy cansado.', 'unclosed'],
    ['Yo soy] cansado.', 'unclosed'],
    ['Yo [[soy|estoy]] cansado.', 'unclosed'],
    ['[Yo|A mí] me [gusto|gusta] bailar.', 'multiple'],
    ['Yo [soy] cansado.', 'noFix'],
    ['Yo [soy|] cansado.', 'noFix'],
    ['Yo [|estoy] cansado.', 'noWrong'],
    ['Yo [soy|soy] cansado.', 'sameFix'],
    ['a '.repeat(17), 'tooManyWords'],
    ['x'.repeat(161), 'tooLong'],
  ])('rejects %j with %s', (text, error) => {
    expect(parseSentence(text)).toEqual({ ok: false, error });
  });

  it('round-trips through formatSentence', () => {
    for (const text of ['¿[Que|Qué] quieres comer?', 'Me gustan [los|las] flores rojas.', 'Gracias por todo.']) {
      expect(formatSentence(ok(text))).toBe(text);
    }
  });
});

describe('lines', () => {
  it('splits sentence and rule at ::', () => {
    const r = parseLine('Yo [soy|estoy] cansado. :: Zustände → estar.');
    expect(r.ok && r.value.rule).toBe('Zustände → estar.');
    expect(r.ok && formatLine(r.value)).toBe('Yo [soy|estoy] cansado. :: Zustände → estar.');
  });

  it('allows a missing rule', () => {
    const r = parseLine('Yo [soy|estoy] cansado.');
    expect(r.ok && r.value.rule).toBe('');
  });
});

describe('markError (guided editor)', () => {
  it('wraps the chosen word and keeps punctuation outside', () => {
    expect(markError('Yo soy cansado.', 1, 'estoy')).toBe('Yo [soy|estoy] cansado.');
    expect(markError('Hoy hace frio.', 2, 'frío')).toBe('Hoy hace [frio|frío].');
    expect(markError('¿Donde vives?', 0, 'Dónde')).toBe('¿[Donde|Dónde] vives?');
  });

  it('returns the clean sentence for a correct one and strips syntax characters', () => {
    expect(markError('  El agua [está]  fría. ', null, '')).toBe('El agua está fría.');
  });

  it('handles a token that is only punctuation', () => {
    expect(markError('Hola ¿ qué', 1, '¡')).toBe('Hola [¿|¡] qué');
  });

  it('produces text the parser accepts', () => {
    const r = parseSentence(markError('Me gusto las tapas.', 1, 'gustan'));
    expect(r.ok && correctedText(r.value)).toBe('Me gustan las tapas.');
  });

  it('lists plain words', () => {
    expect(plainWords(' a  b c ')).toEqual(['a', 'b', 'c']);
  });
});
