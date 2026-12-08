/**
 * Sentence syntax used by starter levels, teacher files and the text editor:
 *
 *   Yo [soy|estoy] cansado. :: Zustände → estar.
 *
 * `[wrong|fix]` marks the one error (it may span several words). A sentence without brackets is
 * correct, and the player has to let it pass. Everything after `::` is the one-line rule.
 */

export interface Target {
  /** Index of the token that holds the error. */
  index: number;
  /** Punctuation glued to the error, e.g. `¿` in `¿[Donde|Dónde]`. */
  prefix: string;
  wrong: string;
  fix: string;
  suffix: string;
}

export interface Sentence {
  /** Tokens as shown to the player. The wrong part is one token even if it has spaces. */
  tokens: string[];
  target: Target | null;
}

export type SentenceError =
  | 'empty'
  | 'unclosed'
  | 'multiple'
  | 'noWrong'
  | 'noFix'
  | 'sameFix'
  | 'tooLong'
  | 'tooManyWords';

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: SentenceError };

export const MAX_SENTENCE_CHARS = 160;
export const MAX_WORDS = 16;
export const MAX_RULE_CHARS = 200;

/** Split on whitespace, but keep `[...]` together. Returns null on unbalanced brackets. */
function splitTokens(text: string): string[] | null {
  const tokens: string[] = [];
  let current = '';
  let depth = 0;
  for (const ch of text) {
    if (ch === '[') {
      if (depth > 0) return null;
      depth = 1;
    } else if (ch === ']') {
      if (depth === 0) return null;
      depth = 0;
    }
    if (/\s/.test(ch) && depth === 0) {
      if (current) tokens.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (depth > 0) return null;
  if (current) tokens.push(current);
  return tokens;
}

const collapse = (s: string): string => s.replace(/\s+/g, ' ').trim();

export function parseSentence(input: string): ParseResult<Sentence> {
  const text = collapse(input);
  if (text === '') return { ok: false, error: 'empty' };
  if (text.length > MAX_SENTENCE_CHARS) return { ok: false, error: 'tooLong' };
  const raw = splitTokens(text);
  if (raw === null) return { ok: false, error: 'unclosed' };
  if (raw.length > MAX_WORDS) return { ok: false, error: 'tooManyWords' };

  let target: Target | null = null;
  const tokens: string[] = [];
  for (const [index, token] of raw.entries()) {
    const open = token.indexOf('[');
    if (open === -1) {
      tokens.push(token);
      continue;
    }
    if (target) return { ok: false, error: 'multiple' };
    const close = token.indexOf(']');
    const inner = token.slice(open + 1, close);
    const bar = inner.indexOf('|');
    if (bar === -1) return { ok: false, error: 'noFix' };
    const wrong = collapse(inner.slice(0, bar));
    const fix = collapse(inner.slice(bar + 1));
    if (wrong === '') return { ok: false, error: 'noWrong' };
    if (fix === '' || fix.includes('|')) return { ok: false, error: 'noFix' };
    if (wrong === fix) return { ok: false, error: 'sameFix' };
    target = { index, prefix: token.slice(0, open), wrong, fix, suffix: token.slice(close + 1) };
    tokens.push(target.prefix + wrong + target.suffix);
  }
  return { ok: true, value: { tokens, target } };
}

/** The sentence as it should be. */
export function correctedText(s: Sentence): string {
  return s.tokens.map((t, i) => (s.target && i === s.target.index ? fixedToken(s.target) : t)).join(' ');
}

export function fixedToken(t: Target): string {
  return t.prefix + t.fix + t.suffix;
}

/** Back to the bracket syntax. `formatSentence(parseSentence(x))` round-trips. */
export function formatSentence(s: Sentence): string {
  return s.tokens
    .map((t, i) => (s.target && i === s.target.index ? `${s.target.prefix}[${s.target.wrong}|${s.target.fix}]${s.target.suffix}` : t))
    .join(' ');
}

const LEADING = /^[¿¡"'«“„(]+/u;
const TRAILING = /[.,;:!?"'»”“)…]+$/u;

/** Words of a plain sentence, for the guided editor where the teacher taps the wrong word. */
export function plainWords(text: string): string[] {
  return collapse(text).split(' ').filter(Boolean);
}

/**
 * Guided editor: mark word `index` of a plain sentence as wrong with the given fix.
 * Punctuation around the word stays outside the brackets. `index` null means the sentence is correct.
 */
export function markError(plain: string, index: number | null, fix: string): string {
  const words = plainWords(plain.replace(/[[\]|]/g, ''));
  if (index === null) return words.join(' ');
  return words
    .map((w, i) => {
      if (i !== index) return w;
      let prefix = LEADING.exec(w)?.[0] ?? '';
      let suffix = TRAILING.exec(w.slice(prefix.length))?.[0] ?? '';
      let core = w.slice(prefix.length, w.length - suffix.length);
      if (core === '') {
        core = w;
        prefix = '';
        suffix = '';
      }
      return `${prefix}[${core}|${collapse(fix)}]${suffix}`;
    })
    .join(' ');
}

export interface Line {
  sentence: Sentence;
  rule: string;
}

/** One line of the text format: `sentence :: rule`. */
export function parseLine(line: string): ParseResult<Line> {
  const sep = line.indexOf('::');
  const sentencePart = sep === -1 ? line : line.slice(0, sep);
  const rule = sep === -1 ? '' : collapse(line.slice(sep + 2)).slice(0, MAX_RULE_CHARS);
  const parsed = parseSentence(sentencePart);
  if (!parsed.ok) return parsed;
  return { ok: true, value: { sentence: parsed.value, rule } };
}

export function formatLine(l: Line): string {
  return l.rule ? `${formatSentence(l.sentence)} :: ${l.rule}` : formatSentence(l.sentence);
}
