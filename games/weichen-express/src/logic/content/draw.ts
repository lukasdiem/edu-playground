/**
 * Draws the trains of a group so the order gives nothing away: every train picks its station sign at
 * random, so the same sign can come twice in a row and no fixed "first a, then b" rhythm appears.
 */
import type { Rng } from '../rng.ts';

/**
 * Picks `count` items. Each pick first chooses an answer at random among the answers that still have an
 * unused item, then an unused item with that answer. Items with keys in `avoid` are used only when
 * nothing else is left.
 */
export function drawByAnswer<T>(rng: Rng, items: readonly T[], answerOf: (item: T) => string, count: number, avoid: (item: T) => boolean = () => false): T[] {
  const left = [...items];
  const out: T[] = [];
  while (out.length < count && left.length > 0) {
    const fresh = left.filter((i) => !avoid(i));
    const from = fresh.length > 0 ? fresh : left;
    const answers = [...new Set(from.map(answerOf))];
    const answer = answers[Math.floor(rng() * answers.length)];
    const matching = from.filter((i) => answerOf(i) === answer);
    const item = matching[Math.floor(rng() * matching.length)];
    if (item === undefined) break;
    out.push(item);
    left.splice(left.indexOf(item), 1);
  }
  return out;
}
