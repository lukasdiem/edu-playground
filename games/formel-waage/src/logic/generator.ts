/**
 * Endless mode: new tasks on eight tiers. Equations are built backwards from a whole-number
 * solution, so the numbers stay friendly; formulas come from a bank of school formulas with a
 * random target. Seeded, so tests can repeat a run.
 */
import type { TaskDef } from './levels.ts';

export const MAX_TIER = 8;

export type Rng = () => number;

/** mulberry32: tiny, fast, good enough for picking numbers. */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (rng: Rng, min: number, max: number): number => min + Math.floor(rng() * (max - min + 1));
const pick = <T>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length)] as T;
const nonZero = (rng: Rng, min: number, max: number): number => {
  for (;;) {
    const n = int(rng, min, max);
    if (n !== 0) return n;
  }
};

/** "+ 3" / "− 3" for a signed number in the middle of an expression. */
const signed = (n: number): string => (n < 0 ? `− ${-n}` : `+ ${n}`);
/** A number at the start of a side. */
const lead = (n: number): string => (n < 0 ? `−${-n}` : `${n}`);
/** "3x", "x", "−x", "−3x". */
const coef = (a: number, v = 'x'): string => (a === 1 ? v : a === -1 ? `−${v}` : `${lead(a)}${v}`);

/** Each formula with the variables it may be solved for (all quantities positive). */
const FORMULAS: { eq: string; targets: string[]; tier: 7 | 8 }[] = [
  { eq: 'A = a·b', targets: ['a', 'b'], tier: 7 },
  { eq: 'U = 2a + 2b', targets: ['a', 'b'], tier: 7 },
  { eq: 'A = a·h/2', targets: ['a', 'h'], tier: 7 },
  { eq: 'v = s/t', targets: ['s', 't'], tier: 7 },
  { eq: 'F = m·a', targets: ['m', 'a'], tier: 7 },
  { eq: 'ρ = m/V', targets: ['m', 'V'], tier: 7 },
  { eq: 'P = U·I', targets: ['U', 'I'], tier: 7 },
  { eq: 'R = U/I', targets: ['U', 'I'], tier: 7 },
  { eq: 'u = 2r·π', targets: ['r'], tier: 7 },
  { eq: 'V = a·b·c', targets: ['a', 'b', 'c'], tier: 7 },
  { eq: 'W = F·s', targets: ['F', 's'], tier: 7 },
  { eq: 'E = m·g·h', targets: ['m', 'h'], tier: 7 },
  { eq: 'Z = K·p·t/100', targets: ['K', 'p', 't'], tier: 7 },
  { eq: 'A = (a + c)/2 · h', targets: ['h', 'a', 'c'], tier: 8 },
  { eq: 's = v·t + s0', targets: ['t', 'v', 's0'], tier: 8 },
  { eq: 'y = k·x + d', targets: ['k', 'x', 'd'], tier: 8 },
  { eq: 'a = (v − v0)/t', targets: ['v', 't'], tier: 8 },
  { eq: 'E = m·c²', targets: ['m', 'c'], tier: 8 },
  { eq: 'A = r²·π', targets: ['r'], tier: 8 },
  { eq: 'E = m·v²/2', targets: ['m', 'v'], tier: 8 },
  { eq: 'V = a²·h', targets: ['a', 'h'], tier: 8 },
  { eq: 'c² = a² + b²', targets: ['a', 'c'], tier: 8 },
  { eq: 'K = K0 + K0·p/100', targets: ['K0', 'p'], tier: 8 },
  { eq: 'O = 2a² + 4a·h', targets: ['h'], tier: 8 },
];

export function generateTask(tier: number, rng: Rng): TaskDef {
  const t = Math.max(1, Math.min(MAX_TIER, Math.round(tier)));
  const s = nonZero(rng, -12, 12); // the solution
  const x = (eq: string): TaskDef => ({ eq, target: 'x' });
  switch (t) {
    case 1: {
      const a = nonZero(rng, -15, 15);
      return pick(rng, [x(`x ${signed(a)} = ${lead(s + a)}`), x(`${lead(s + a)} = x ${signed(a)}`), x(`${Math.abs(a)} + x = ${lead(s + Math.abs(a))}`)]);
    }
    case 2: {
      const a = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, -2, -3, -4, -5]);
      const form = int(rng, 0, 2);
      if (form === 0) return x(`${coef(a)} = ${lead(a * s)}`);
      if (form === 1) return x(`${lead(a * s)} = ${coef(a)}`);
      return x(`x/${Math.abs(a)} = ${lead(s)}`);
    }
    case 3: {
      const a = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9]);
      const b = nonZero(rng, -15, 15);
      const form = int(rng, 0, 2);
      if (form === 0) return x(`${coef(a)} ${signed(b)} = ${lead(a * s + b)}`);
      if (form === 1) return x(`${Math.abs(b)} − ${coef(a)} = ${lead(Math.abs(b) - a * s)}`);
      // x/a ± b = c with x a multiple of a
      return x(`x/${a} ${signed(b)} = ${lead(s + b)}`);
    }
    case 4: {
      let a = nonZero(rng, -6, 9);
      let c = nonZero(rng, -6, 9);
      if (a === c) c = a + 1 === 0 ? a + 2 : a + 1;
      if (c === 0) c = 2;
      if (a === 0) a = 3;
      const b = nonZero(rng, -15, 15);
      const d = a * s + b - c * s;
      return x(`${coef(a)} ${signed(b)} = ${coef(c)} ${signed(d)}`);
    }
    case 5: {
      const a = pick(rng, [2, 3, 4, 5, -2, -3]);
      const b = nonZero(rng, -9, 9);
      if (rng() < 0.5) return x(`${lead(a)}(x ${signed(b)}) = ${lead(a * (s + b))}`);
      let c = pick(rng, [1, 2, 3, 4, 5, -1, -2]);
      if (c === a) c = a + 1;
      const d = a * (s + b) - c * s;
      return x(`${lead(a)}(x ${signed(b)}) = ${coef(c)} ${signed(d)}`);
    }
    case 6: {
      if (rng() < 0.5) {
        const a = pick(rng, [2, 3, 4, 5]);
        const b = nonZero(rng, -9, 9);
        const k = nonZero(rng, -6, 6);
        // (x + b)/a = k  →  x = a·k − b
        return x(`(x ${signed(b)})/${a} = ${lead(k)}`);
      }
      const [a, b] = pick(rng, [[2, 3], [2, 4], [3, 4], [2, 5], [3, 6], [4, 6]] as const);
      const m = nonZero(rng, -4, 4) * a * b; // solution divisible by both
      return x(`x/${a} + x/${b} = ${lead(m / a + m / b)}`);
    }
    default: {
      const bank = FORMULAS.filter((f) => f.tier === t || (t === 8 && rng() < 0.3));
      const f = pick(rng, bank);
      return { eq: f.eq, target: pick(rng, f.targets) };
    }
  }
}
