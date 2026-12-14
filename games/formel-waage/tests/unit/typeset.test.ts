import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { MAX_TIER, createRng, generateTask } from '../../src/logic/generator.ts';
import { STARTER_LEVELS } from '../../src/logic/levels.ts';
import { HUNT_LEVELS } from '../../src/logic/mistakes.ts';
import { eq } from '../../src/logic/parse.ts';
import { createTask, move, nextMove } from '../../src/logic/session.ts';
import type { Equation } from '../../src/logic/expr.ts';
import { texDisp, texSum } from '../../src/ui/math.ts';

/** KaTeX in strict mode: any LaTeX it would not typeset cleanly throws. */
const typeset = (src: string): string => katex.renderToString(`\\displaystyle ${src}`, { output: 'html', throwOnError: true, strict: 'error' });
const texEq = (e: Equation): string => `${texSum(e.left)} = ${texSum(e.right)}`;

/** Every line of the solver's way, with the in-between lines. */
function allLines(def: { eq: string; target: string }): string[] {
  let s = createTask(def);
  for (let i = 0; i < 12 && !s.solved; i++) {
    const op = nextMove(s);
    if (!op) break;
    s = move(s, op).state;
  }
  return s.lines.flatMap((l) => [texEq(l.eq), ...(l.interim ?? []).map((x) => `${texDisp(x.eq.left)} = ${texDisp(x.eq.right)}`)]);
}

describe('every formula the game shows typesets with KaTeX', () => {
  it.each(STARTER_LEVELS.map((l) => [l.id, l] as const))('level %s, every line of the way', (_, level) => {
    for (const task of level.tasks) for (const line of allLines(task)) expect(() => typeset(line), line).not.toThrow();
  });

  it('Fehler-finden lines and choices', () => {
    for (const l of HUNT_LEVELS)
      for (const item of l.items) for (const src of [...item.lines.map((x) => x.eq), item.fix, item.distractor]) expect(() => typeset(texEq(eq(src))), src).not.toThrow();
  });

  it('endless tasks of every tier', () => {
    const rng = createRng(42);
    for (let tier = 1; tier <= MAX_TIER; tier++) for (let i = 0; i < 10; i++) for (const line of allLines(generateTask(tier, rng))) expect(() => typeset(line), line).not.toThrow();
  });

  it('school notation: fractions, roots, indices, implicit products', () => {
    expect(texEq(eq('(x − 1)/4 = 2'))).toBe('\\frac{x - 1}{4} = 2');
    expect(texEq(eq('c = sqrt(a² + b²)'))).toBe('c = \\sqrt{{a}^{2} + {b}^{2}}');
    expect(texEq(eq('s = v·t + s0'))).toBe('s = v \\cdot t + s_{0}');
    expect(texEq(eq('3 + 2(x − 1) = 15'))).toBe('3 + 2 \\left(x - 1\\right) = 15');
    expect(texEq(eq('A = a·h/2'))).toBe('A = \\frac{a \\cdot h}{2}');
    expect(texEq(eq('ρ = m/V'))).toBe('\\rho = \\frac{m}{V}');
    expect(texEq(eq('Ω = U_ab'))).toBe('\\Omega = U_{ab}');
  });
});
