/** Exact fractions. Small numbers only; anything outside the safe integer range throws `Overflow`. */

export interface Rat {
  readonly n: number;
  readonly d: number;
}

export class Overflow extends Error {
  constructor() {
    super('number too large');
  }
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function rat(n: number, d = 1): Rat {
  if (d === 0) throw new RangeError('denominator 0');
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d)) throw new Overflow();
  if (Math.abs(n) > 1e9 || Math.abs(d) > 1e9) throw new Overflow();
  const g = gcd(n, d);
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g || 0, d: (s * d) / g };
}

export const ZERO = rat(0);
export const ONE = rat(1);
export const HALF = rat(1, 2);

export const add = (a: Rat, b: Rat): Rat => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Rat, b: Rat): Rat => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Rat, b: Rat): Rat => rat(a.n * b.n, a.d * b.d);
export const div = (a: Rat, b: Rat): Rat => rat(a.n * b.d, a.d * b.n);
export const neg = (a: Rat): Rat => rat(-a.n, a.d);
export const abs = (a: Rat): Rat => rat(Math.abs(a.n), a.d);
export const isZero = (a: Rat): boolean => a.n === 0;
export const isOne = (a: Rat): boolean => a.n === 1 && a.d === 1;
export const isInt = (a: Rat): boolean => a.d === 1;
export const eq = (a: Rat, b: Rat): boolean => a.n === b.n && a.d === b.d;
export const sign = (a: Rat): number => Math.sign(a.n);
export const toNumber = (a: Rat): number => a.n / a.d;
export const key = (a: Rat): string => (a.d === 1 ? String(a.n) : `${a.n}/${a.d}`);

/** Integer power. */
export function powInt(a: Rat, e: number): Rat {
  if (!Number.isInteger(e)) throw new RangeError('integer exponent expected');
  if (e < 0) return powInt(div(ONE, a), -e);
  let r = ONE;
  for (let i = 0; i < e; i++) r = mul(r, a);
  return r;
}

function intRoot(n: number, k: number): number | null {
  if (n < 0) return null;
  const r = Math.round(n ** (1 / k));
  for (const c of [r - 1, r, r + 1]) if (c >= 0 && c ** k === n) return c;
  return null;
}

/** a^e for a rational exponent, if the result is rational (e.g. 4^(1/2) = 2); otherwise null. */
export function powRat(a: Rat, e: Rat): Rat | null {
  if (isInt(e)) return powInt(a, e.n);
  if (a.n < 0) return null;
  const n = intRoot(a.n, e.d);
  const d = intRoot(a.d, e.d);
  if (n === null || d === null) return null;
  return powInt(rat(n, d), e.n);
}

/** Parse "3", "-3", "3/4", "2,5" or "2.5" into a fraction; null if it is not a number. */
export function parseRat(text: string): Rat | null {
  const t = text.trim().replace(/\s+/g, '').replace('−', '-');
  let m = /^(-?\d{1,6})\/(\d{1,6})$/.exec(t);
  if (m) return Number(m[2]) === 0 ? null : rat(Number(m[1]), Number(m[2]));
  m = /^(-?)(\d{1,6})(?:[.,](\d{1,4}))?$/.exec(t);
  if (!m) return null;
  const frac = m[3] ?? '';
  const value = rat(Number(`${m[2]}${frac}`), 10 ** frac.length);
  return m[1] ? neg(value) : value;
}
