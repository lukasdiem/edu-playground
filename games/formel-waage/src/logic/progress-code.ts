/**
 * Progress code: the best stars of every built-in level and the endless record, packed into a short
 * code such as "1A2B-3C4D-5E6F". Students write it down (or take a photo) and type it in next time.
 * Nothing is stored beyond the tab and nothing identifies a student, so it fits the privacy rules
 * (sessionStorage only, no accounts) and works on shared school devices.
 *
 * Layout (version 1, 55 bits, most significant first): 4 bits version, 2 bits per level in
 * CODE_LEVEL_IDS (0 = not played, 1–3 stars), 10 bits endless record (capped at 1023), zero padding.
 * The 11 data symbols are followed by one check symbol. Symbols use Crockford's base 32 (no I, L, O, U).
 */
import type { Progress } from './progress.ts';
import type { Stars } from './session.ts';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const VERSION = 1;
const DATA_SYMBOLS = 11;
const ENDLESS_BITS = 10;
const ENDLESS_MAX = 2 ** ENDLESS_BITS - 1;

/**
 * Fixed order of the levels in a code. Never reorder or remove entries; new levels need a new
 * version, so codes that students wrote down keep working.
 */
export const CODE_LEVEL_IDS: readonly string[] = [
  'plus-minus',
  'mal-durch',
  'zwei-schritte',
  'punkt-vor-strich',
  'beide-seiten',
  'klammern',
  'klammerausdruecke',
  'brueche',
  'formeln-1',
  'formeln-2',
  'formeln-klammern',
  'formeln-3',
  'quadrat-wurzel',
  'herausheben',
  'fehler-gleichungen',
  'fehler-klammern',
  'fehler-formeln',
];

function checkSymbol(values: number[]): number {
  // Prime modulus with weights 1…11: every single wrong symbol and most swaps are caught.
  return values.reduce((sum, v, i) => sum + v * (i + 1), 0) % 31;
}

export function encodeProgress(p: Progress): string {
  let bits = VERSION.toString(2).padStart(4, '0');
  for (const id of CODE_LEVEL_IDS) bits += (p.levels[id] ?? 0).toString(2).padStart(2, '0');
  bits += Math.min(Math.max(0, Math.floor(p.endlessBest)), ENDLESS_MAX).toString(2).padStart(ENDLESS_BITS, '0');
  bits = bits.padEnd(DATA_SYMBOLS * 5, '0');
  const values: number[] = [];
  for (let i = 0; i < DATA_SYMBOLS; i++) values.push(parseInt(bits.slice(i * 5, i * 5 + 5), 2));
  values.push(checkSymbol(values));
  const code = values.map((v) => ALPHABET[v]).join('');
  return `${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8)}`;
}

/** Upper case, without spaces and dashes; O → 0 and I, L → 1 as in Crockford's base 32. */
export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[\s\-–_.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
}

export type DecodeError = 'empty' | 'length' | 'symbol' | 'check' | 'version';
export type DecodeResult = { ok: true; progress: Progress } | { ok: false; error: DecodeError };

export function decodeProgress(input: string): DecodeResult {
  const code = normalizeCode(input);
  if (code.length === 0) return { ok: false, error: 'empty' };
  if (code.length !== DATA_SYMBOLS + 1) return { ok: false, error: 'length' };
  const values = [...code].map((c) => ALPHABET.indexOf(c));
  if (values.some((v) => v < 0)) return { ok: false, error: 'symbol' };
  const data = values.slice(0, DATA_SYMBOLS);
  if (checkSymbol(data) !== values[DATA_SYMBOLS]) return { ok: false, error: 'check' };
  const bits = data.map((v) => v.toString(2).padStart(5, '0')).join('');
  if (parseInt(bits.slice(0, 4), 2) !== VERSION) return { ok: false, error: 'version' };
  const levels: Record<string, Stars> = {};
  CODE_LEVEL_IDS.forEach((id, i) => {
    const s = parseInt(bits.slice(4 + i * 2, 6 + i * 2), 2);
    if (s === 1 || s === 2 || s === 3) levels[id] = s;
  });
  const at = 4 + CODE_LEVEL_IDS.length * 2;
  const endlessBest = parseInt(bits.slice(at, at + ENDLESS_BITS), 2);
  if (bits.slice(at + ENDLESS_BITS).includes('1')) return { ok: false, error: 'check' };
  return { ok: true, progress: { levels, endlessBest } };
}

/** Combine two progress states: the better result of each level and the higher record win. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const levels: Record<string, Stars> = { ...a.levels };
  for (const [id, s] of Object.entries(b.levels)) if (s > (levels[id] ?? 0)) levels[id] = s;
  return { levels, endlessBest: Math.max(a.endlessBest, b.endlessBest) };
}

export interface ProgressSummary {
  stars: number;
  maxStars: number;
  levelsDone: number;
  levels: number;
}

/** Stars and finished levels over the built-in levels (teacher sets do not count). */
export function summarize(p: Progress, ids: readonly string[] = CODE_LEVEL_IDS): ProgressSummary {
  const got = ids.map((id) => p.levels[id] ?? 0);
  return { stars: got.reduce<number>((a, b) => a + b, 0), maxStars: ids.length * 3, levelsDone: got.filter((s) => s > 0).length, levels: ids.length };
}

export function isEmptyProgress(p: Progress): boolean {
  return p.endlessBest === 0 && CODE_LEVEL_IDS.every((id) => !p.levels[id]);
}
