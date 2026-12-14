/**
 * "Fehlersuche": worked solutions with exactly one typical mistake. Students find the first wrong
 * line and pick its correct version. Every line is checked in the unit tests against a sample
 * solution (`check`): lines before the mistake hold, the mistake and the distractor do not, the
 * fix does.
 */
import type { Grade, Text } from './levels.ts';
import type { Op } from './ops.ts';
import { parseSide } from './parse.ts';
import type { Stars } from './session.ts';

export const MISTAKE_KINDS = [
  'wrongInverse',
  'oneTermOnly',
  'mulEveryTerm',
  'oneSideOnly',
  'signDivide',
  'klapustri',
  'minusBracket',
  'expandAll',
  'cancelSum',
  'divideNotMultiply',
  'fractionBracket',
  'rootSum',
] as const;
export type MistakeKind = (typeof MISTAKE_KINDS)[number];

export interface WorkedLine {
  eq: string;
  /** The move written behind the line: '−5', '+4', '·3', ':2', ':(−2)', or 'expand', 'sqrt', 'combine'. */
  note?: string;
}

export interface Mistake {
  target: string;
  lines: WorkedLine[];
  /** Index of the first wrong line (the task itself is line 0). */
  wrong: number;
  /** The wrong line as it should be. */
  fix: string;
  /** Another wrong version, offered as a choice. */
  distractor: string;
  kind: MistakeKind;
  /** Values that solve the task, for the checks. */
  check: Record<string, number>;
}

export interface HuntLevel {
  id: string;
  title: Text;
  blurb: Text;
  grade: Grade;
  items: Mistake[];
}

export const HUNT_LEVELS: HuntLevel[] = [
  {
    id: 'fehler-gleichungen',
    title: { de: 'Fehlersuche: Gleichungen', en: 'Spot the mistake: equations' },
    blurb: { de: 'Wo ist die Waage aus dem Gleichgewicht geraten?', en: 'Where did the balance tip over?' },
    grade: 4,
    items: [
      {
        target: 'x',
        lines: [{ eq: 'x + 5 = 12', note: '−5' }, { eq: 'x = 17' }],
        wrong: 1,
        fix: 'x = 7',
        distractor: 'x = 12',
        kind: 'wrongInverse',
        check: { x: 7 },
      },
      {
        target: 'x',
        lines: [{ eq: '6x + 4 = 10', note: ':2' }, { eq: '3x + 4 = 5', note: '−4' }, { eq: '3x = 1', note: ':3' }, { eq: 'x = 1/3' }],
        wrong: 1,
        fix: '3x + 2 = 5',
        distractor: '3x + 4 = 10',
        kind: 'oneTermOnly',
        check: { x: 1 },
      },
      {
        target: 'x',
        lines: [{ eq: '−2x = 8', note: ':(−2)' }, { eq: 'x = 4' }],
        wrong: 1,
        fix: 'x = −4',
        distractor: 'x = −16',
        kind: 'signDivide',
        check: { x: -4 },
      },
      {
        target: 'x',
        lines: [{ eq: '4x + 7 = 2x + 15', note: '−2x' }, { eq: '4x + 7 = 15', note: '−7' }, { eq: '4x = 8', note: ':4' }, { eq: 'x = 2' }],
        wrong: 1,
        fix: '2x + 7 = 15',
        distractor: '6x + 7 = 15',
        kind: 'oneSideOnly',
        check: { x: 4 },
      },
      {
        target: 'x',
        lines: [{ eq: 'x/3 + 2 = 6', note: '·3' }, { eq: 'x + 2 = 18', note: '−2' }, { eq: 'x = 16' }],
        wrong: 1,
        fix: 'x + 6 = 18',
        distractor: 'x + 2 = 6',
        kind: 'mulEveryTerm',
        check: { x: 12 },
      },
    ],
  },
  {
    id: 'fehler-klammern',
    title: { de: 'Fehlersuche: KlaPuStri und Klammern', en: 'Spot the mistake: order of operations and brackets' },
    blurb: { de: 'Klammer vor Punkt vor Strich – und das Minus vor der Klammer.', en: 'Brackets, then times, then plus – and the minus before a bracket.' },
    grade: 4,
    items: [
      {
        target: 'x',
        lines: [{ eq: '3 + 2(x − 1) = 15' }, { eq: '5(x − 1) = 15', note: ':5' }, { eq: 'x − 1 = 3', note: '+1' }, { eq: 'x = 4' }],
        wrong: 1,
        fix: '3 + 2x − 2 = 15',
        distractor: '3 + 2x − 1 = 15',
        kind: 'klapustri',
        check: { x: 7 },
      },
      {
        target: 'x',
        lines: [{ eq: '12 − 3(x + 2) = 0', note: 'expand' }, { eq: '12 − 3x + 6 = 0', note: 'combine' }, { eq: '18 − 3x = 0', note: '+3x' }, { eq: '18 = 3x', note: ':3' }, { eq: '6 = x' }],
        wrong: 1,
        fix: '12 − 3x − 6 = 0',
        distractor: '12 − 3x + 2 = 0',
        kind: 'minusBracket',
        check: { x: 2 },
      },
      {
        target: 'x',
        lines: [{ eq: '2(x + 3) = 16', note: 'expand' }, { eq: '2x + 3 = 16', note: '−3' }, { eq: '2x = 13', note: ':2' }, { eq: 'x = 13/2' }],
        wrong: 1,
        fix: '2x + 6 = 16',
        distractor: '2x + 5 = 16',
        kind: 'expandAll',
        check: { x: 5 },
      },
      {
        target: 'x',
        lines: [{ eq: '(x + 6)/2 = 7' }, { eq: 'x + 3 = 7', note: '−3' }, { eq: 'x = 4' }],
        wrong: 1,
        fix: 'x/2 + 3 = 7',
        distractor: 'x + 6 = 7',
        kind: 'cancelSum',
        check: { x: 8 },
      },
      {
        target: 'x',
        lines: [{ eq: '5x − (2x − 4) = 19', note: 'expand' }, { eq: '5x − 2x − 4 = 19', note: 'combine' }, { eq: '3x − 4 = 19', note: '+4' }, { eq: '3x = 23', note: ':3' }, { eq: 'x = 23/3' }],
        wrong: 1,
        fix: '5x − 2x + 4 = 19',
        distractor: '5x + 2x − 4 = 19',
        kind: 'minusBracket',
        check: { x: 5 },
      },
      {
        target: 'x',
        lines: [{ eq: '4 + 6x = 16' }, { eq: '10x = 16', note: ':10' }, { eq: 'x = 8/5' }],
        wrong: 1,
        fix: '6x = 12',
        distractor: '10x = 12',
        kind: 'klapustri',
        check: { x: 2 },
      },
    ],
  },
  {
    id: 'fehler-formeln',
    title: { de: 'Fehlersuche: Formeln', en: 'Spot the mistake: formulas' },
    blurb: { de: 'Typische Fehler beim Umformen von Formeln.', en: 'Typical mistakes when rearranging formulas.' },
    grade: 5,
    items: [
      {
        target: 'h',
        lines: [{ eq: 'A = a·h/2', note: '·2' }, { eq: '2A = a·h', note: ':a' }, { eq: '2A·a = h' }],
        wrong: 2,
        fix: '2A/a = h',
        distractor: '2A − a = h',
        kind: 'divideNotMultiply',
        check: { A: 6, a: 3, h: 4 },
      },
      {
        target: 'a',
        lines: [{ eq: 'U = 2a + 2b', note: '−2b' }, { eq: 'U − 2b = 2a', note: ':2' }, { eq: 'U − b = a' }],
        wrong: 2,
        fix: 'U/2 − b = a',
        distractor: '2(U − 2b) = a',
        kind: 'oneTermOnly',
        check: { U: 10, a: 3, b: 2 },
      },
      {
        target: 'c',
        lines: [{ eq: 'c² = a² + b²', note: 'sqrt' }, { eq: 'c = a + b' }],
        wrong: 1,
        fix: 'c = sqrt(a² + b²)',
        distractor: 'c² = a + b',
        kind: 'rootSum',
        check: { a: 3, b: 4, c: 5 },
      },
      {
        target: 't',
        lines: [{ eq: 'v = s/t', note: '·t' }, { eq: 'v·t = s', note: ':v' }, { eq: 't = s·v' }],
        wrong: 2,
        fix: 't = s/v',
        distractor: 't = v/s',
        kind: 'divideNotMultiply',
        check: { s: 10, t: 2, v: 5 },
      },
      {
        target: 't',
        lines: [{ eq: 's = v·t + s0', note: '−s0' }, { eq: 's − s0 = v·t', note: ':v' }, { eq: 's − s0/v = t' }],
        wrong: 2,
        fix: '(s − s0)/v = t',
        distractor: 's/v − s0 = t',
        kind: 'fractionBracket',
        check: { s: 10, s0: 4, v: 3, t: 2 },
      },
      {
        target: 'a',
        lines: [{ eq: 'U = 2(a + b)', note: 'expand' }, { eq: 'U = 2a + b', note: '−b' }, { eq: 'U − b = 2a', note: ':2' }, { eq: '(U − b)/2 = a' }],
        wrong: 1,
        fix: 'U = 2a + 2b',
        distractor: 'U = a + 2b',
        kind: 'expandAll',
        check: { U: 10, a: 3, b: 2 },
      },
    ],
  },
];

const SPECIAL = ['expand', 'combine', 'sqrt'] as const;
const ARITH = { '+': 'add', '−': 'sub', '·': 'mul', ':': 'div' } as const;

/** The move behind a worked line as an Op, for rendering: '−5' → sub 5, ':(−2)' → div −2, 'expand' → expand. */
export function noteOp(note: string): Op {
  const special = SPECIAL.find((k) => k === note);
  if (special) return { kind: special };
  const sym = note.slice(0, 1);
  const kind = sym in ARITH ? ARITH[sym as keyof typeof ARITH] : null;
  const operand = parseSide(note.slice(1).replace(/^\((.*)\)$/, '$1'));
  const term = operand.ok && operand.value.length === 1 ? operand.value[0] : undefined;
  if (!kind || !term) throw new Error(`bad note "${note}"`);
  return { kind, operand: term };
}

/** Stars for one item: wrong taps on lines and wrong corrections both count. */
export function huntStars(misses: number): Stars {
  return misses === 0 ? 3 : misses <= 2 ? 2 : 1;
}

export function huntById(id: string): HuntLevel | undefined {
  return HUNT_LEVELS.find((l) => l.id === id);
}

/** A run through one hunt level. Phase "find": tap the first wrong line; "fix": pick its correct version. */
export interface HuntRun {
  level: HuntLevel;
  index: number;
  /** Stars of the finished items. */
  stars: Stars[];
  phase: 'find' | 'fix' | 'done';
  misses: number;
  /** Lines tapped that were not the mistake. */
  checked: number[];
  /** Options picked that were wrong. */
  rejected: string[];
}

export function startHunt(level: HuntLevel): HuntRun {
  return { level, index: 0, stars: [], phase: 'find', misses: 0, checked: [], rejected: [] };
}

export function huntItem(run: HuntRun): Mistake {
  const item = run.level.items[run.index];
  if (!item) throw new Error(`no item ${run.index} in ${run.level.id}`);
  return item;
}

/** found: the first wrong line; fine: a correct line above it; follows: a line below that follows from the mistake. */
export type LinePick = 'found' | 'fine' | 'follows';

export function pickLine(run: HuntRun, line: number): { run: HuntRun; result: LinePick } {
  const item = huntItem(run);
  if (run.phase !== 'find' || line < 1 || line >= item.lines.length) throw new Error('not pickable');
  if (line === item.wrong) return { run: { ...run, phase: 'fix' }, result: 'found' };
  const checked = run.checked.includes(line) ? run.checked : [...run.checked, line];
  return { run: { ...run, misses: run.misses + 1, checked }, result: line < item.wrong ? 'fine' : 'follows' };
}

/** The three choices for the wrong line, in an order that differs from item to item. */
export function huntOptions(run: HuntRun): string[] {
  const item = huntItem(run);
  const wrongLine = item.lines[item.wrong]?.eq ?? '';
  const base = [item.fix, wrongLine, item.distractor];
  const k = run.index % base.length;
  return [...base.slice(k), ...base.slice(0, k)];
}

/** right: the fix; same: the wrong line again; wrong: the distractor. */
export type FixPick = 'right' | 'same' | 'wrong';

export function pickFix(run: HuntRun, option: string): { run: HuntRun; result: FixPick } {
  const item = huntItem(run);
  if (run.phase !== 'fix') throw new Error('not in fix phase');
  if (option === item.fix) return { run: { ...run, phase: 'done', stars: [...run.stars, huntStars(run.misses)] }, result: 'right' };
  const rejected = run.rejected.includes(option) ? run.rejected : [...run.rejected, option];
  return { run: { ...run, misses: run.misses + 1, rejected }, result: option === item.lines[item.wrong]?.eq ? 'same' : 'wrong' };
}

/** The next item, or null when the level is over. */
export function nextHunt(run: HuntRun): HuntRun | null {
  if (run.phase !== 'done') throw new Error('item not done');
  if (run.index + 1 >= run.level.items.length) return null;
  return { ...run, index: run.index + 1, phase: 'find', misses: 0, checked: [], rejected: [] };
}
