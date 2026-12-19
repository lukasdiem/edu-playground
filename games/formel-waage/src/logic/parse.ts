/**
 * Reads equations the way a teacher types them: `2(x + 3) = 14`, `A = a*h/2`, `E = m*c^2`,
 * `s = v*t + s0`, `r = sqrt(A/π)`. Letters are single-letter variables ("ab" is a·b); digits or
 * `_x` right after a letter are its index (s0 → s₀, m_1 → m₁). Brackets stay brackets.
 */
import * as R from './rational.ts';
import { DivisionByZero, group, normalizeSum, reciprocal, termOfSum, type Equation, type Sum, type Term } from './expr.ts';

export type ParseError = { code: 'empty' | 'noEquals' | 'manyEquals' | 'syntax' | 'divZero' | 'tooLong'; at?: number };
export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: ParseError };

export const MAX_INPUT = 120;

type Token =
  | { t: 'num'; v: R.Rat; at: number }
  | { t: 'var'; v: string; at: number }
  | { t: 'op'; v: '+' | '-' | '*' | '/' | '^' | '(' | ')'; at: number }
  | { t: 'sqrt'; at: number };

const LETTER = /[A-Za-zα-ωΑ-Ω]/;

function tokenize(src: string): Token[] | ParseError {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i] as string;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/\d/.test(ch)) {
      const m = /^\d{1,6}(?:[.,]\d{1,4})?/.exec(src.slice(i));
      if (!m) return { code: 'syntax', at: i };
      const value = R.parseRat(m[0]);
      if (!value) return { code: 'syntax', at: i };
      out.push({ t: 'num', v: value, at: i });
      i += m[0].length;
      continue;
    }
    if (src.startsWith('sqrt', i) || ch === '√') {
      out.push({ t: 'sqrt', at: i });
      i += ch === '√' ? 1 : 4;
      continue;
    }
    if (LETTER.test(ch)) {
      const m = /^[A-Za-zα-ωΑ-Ω](?:_[A-Za-z0-9]{1,4}|\d{1,2})?/.exec(src.slice(i));
      const name = (m?.[0] ?? ch).replace('_', '');
      out.push({ t: 'var', v: name, at: i });
      i += m?.[0].length ?? 1;
      continue;
    }
    const map: Record<string, '+' | '-' | '*' | '/' | '^' | '(' | ')'> = {
      '+': '+', '-': '-', '−': '-', '–': '-', '*': '*', '·': '*', '×': '*', '/': '/', ':': '/', '÷': '/', '^': '^', '(': '(', ')': ')', '[': '(', ']': ')',
    };
    const op = map[ch];
    if (op) {
      out.push({ t: 'op', v: op, at: i });
      i++;
      continue;
    }
    if (ch === '²' || ch === '³') {
      out.push({ t: 'op', v: '^', at: i }, { t: 'num', v: R.rat(ch === '²' ? 2 : 3), at: i });
      i++;
      continue;
    }
    return { code: 'syntax', at: i };
  }
  return out;
}

class Parser {
  i = 0;
  readonly tokens: Token[];
  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  peek(): Token | undefined {
    return this.tokens[this.i];
  }
  isOp(v: string): boolean {
    const t = this.peek();
    return t?.t === 'op' && t.v === v;
  }
  fail(): never {
    const at = this.peek()?.at;
    const error: ParseError = at === undefined ? { code: 'syntax' } : { code: 'syntax', at };
    throw error;
  }

  sum(): Sum {
    const terms: Term[] = [];
    let sign = 1;
    if (this.isOp('+')) this.i++;
    else if (this.isOp('-')) {
      this.i++;
      sign = -1;
    }
    for (;;) {
      const t = this.product();
      // A bracket standing alone keeps its bracket: 7 − (x + 2) is not rewritten as 7 − x − 2.
      const parts: Term[] = t.length > 1 ? [{ c: R.ONE, f: [group(t)] }] : t;
      terms.push(...parts.map((x) => (sign < 0 ? { c: R.neg(x.c), f: x.f } : x)));
      if (this.isOp('+')) sign = 1;
      else if (this.isOp('-')) sign = -1;
      else break;
      this.i++;
    }
    return terms;
  }

  /** A product as a sum (so that a lone bracket can stay a plain sum). */
  product(): Sum {
    let acc: Sum = this.power();
    for (;;) {
      const t = this.peek();
      if (this.isOp('*')) {
        this.i++;
        acc = mulAsWritten(acc, this.power());
      } else if (this.isOp('/')) {
        this.i++;
        const d = termOfSum(normalizeSum(this.power()));
        if (R.isZero(d.c)) throw new DivisionByZero();
        acc = mulAsWritten(acc, [reciprocal(d)]);
      } else if (t && (t.t === 'var' || t.t === 'sqrt' || (t.t === 'op' && t.v === '('))) {
        acc = mulAsWritten(acc, this.power()); // implicit: 2x, 2(x+1), ab
      } else return acc;
    }
  }

  power(): Sum {
    const base = this.primary();
    if (this.isOp('^')) {
      this.i++;
      let neg = false;
      if (this.isOp('-')) {
        this.i++;
        neg = true;
      }
      const t = this.peek();
      if (t?.t !== 'num' || !R.isInt(t.v) || t.v.n > 4) this.fail();
      this.i++;
      const e = R.rat(neg ? -t.v.n : t.v.n);
      return [{ c: R.ONE, f: [group(base, e)] }];
    }
    return base;
  }

  primary(): Sum {
    const t = this.peek();
    if (!t) this.fail();
    if (t.t === 'num') {
      this.i++;
      return [{ c: t.v, f: [] }];
    }
    if (t.t === 'var') {
      this.i++;
      return [{ c: R.ONE, f: [{ base: { kind: 'var', name: t.v }, exp: R.ONE }] }];
    }
    if (t.t === 'sqrt') {
      this.i++;
      const inner = this.isOp('(') ? this.bracket() : this.primary();
      return [{ c: R.ONE, f: [group(inner, R.HALF)] }];
    }
    if (t.t === 'op' && t.v === '(') return this.bracket();
    if (t.t === 'op' && t.v === '-') {
      this.i++;
      return this.power().map((x) => ({ c: R.neg(x.c), f: x.f }));
    }
    return this.fail();
  }

  bracket(): Sum {
    this.i++; // (
    const inner = this.sum();
    if (!this.isOp(')')) this.fail();
    this.i++;
    return inner;
  }
}

/** Multiply as written: a sum with several terms becomes a bracket instead of being expanded. */
function mulAsWritten(a: Sum, b: Sum): Sum {
  const ta = a.length === 1 ? (a[0] as Term) : { c: R.ONE, f: [group(a)] };
  const tb = b.length === 1 ? (b[0] as Term) : { c: R.ONE, f: [group(b)] };
  return [{ c: R.mul(ta.c, tb.c), f: [...ta.f, ...tb.f] }];
}

export function parseSide(src: string): ParseResult<Sum> {
  const tokens = tokenize(src);
  if (!Array.isArray(tokens)) return { ok: false, error: tokens };
  if (tokens.length === 0) return { ok: false, error: { code: 'empty' } };
  const p = new Parser(tokens);
  try {
    const s = p.sum();
    if (p.i < tokens.length) p.fail();
    return { ok: true, value: normalizeSum(s, false) };
  } catch (e) {
    if (e instanceof DivisionByZero) return { ok: false, error: { code: 'divZero' } };
    if (e instanceof R.Overflow) return { ok: false, error: { code: 'syntax' } };
    if (typeof e === 'object' && e !== null && 'code' in e) return { ok: false, error: e as ParseError };
    throw e;
  }
}

export function parseEquation(src: string): ParseResult<Equation> {
  if (src.trim() === '') return { ok: false, error: { code: 'empty' } };
  if (src.length > MAX_INPUT) return { ok: false, error: { code: 'tooLong' } };
  const parts = src.split('=');
  if (parts.length < 2) return { ok: false, error: { code: 'noEquals' } };
  if (parts.length > 2) return { ok: false, error: { code: 'manyEquals' } };
  const left = parseSide(parts[0] as string);
  if (!left.ok) return left;
  const right = parseSide(parts[1] as string);
  if (!right.ok) {
    const at = right.error.at;
    return { ok: false, error: at === undefined ? right.error : { code: right.error.code, at: at + (parts[0] as string).length + 1 } };
  }
  return { ok: true, value: { left: left.value, right: right.value } };
}

/** For built-in content: throws on a typo. */
export function eq(src: string): Equation {
  const r = parseEquation(src);
  if (!r.ok) throw new Error(`Cannot parse "${src}": ${r.error.code}`);
  return r.value;
}
