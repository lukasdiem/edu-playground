/**
 * Equations as students write them in Austrian schools, typeset with KaTeX (self-hosted, no
 * network): real fraction bars, root signs, raised exponents, italic variables, "·" between letters
 * and ":" for division. The layout is built here as LaTeX from the term model, never from user text.
 * Each rendered equation also gets a spoken version (German or English) for screen readers; the
 * KaTeX output itself is hidden from them.
 */
import katex from 'katex';
import type { TFunction } from 'i18next';
import type { Equation, Factor, Sum, Term } from '../logic/expr.ts';
import type { Op } from '../logic/ops.ts';
import type { Disp, DispEquation, InterimNote } from '../logic/display.ts';
import * as R from '../logic/rational.ts';
import { h } from './dom.ts';

// ---------- LaTeX from the term model ----------

const GREEK_LOWER = 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi o pi rho varsigma sigma tau upsilon phi chi psi omega'.split(' ');
const GREEK_UPPER = 'A B Gamma Delta E Z H Theta I K Lambda M N Xi O Pi P - Sigma T Upsilon Phi X Psi Omega'.split(' ');

/** A letter as LaTeX: Latin as is, Greek as its command (ρ → \\rho, Ω → \\Omega). */
function texLetter(ch: string): string {
  if (/^[A-Za-z0-9]$/.test(ch)) return ch;
  const code = ch.codePointAt(0) ?? 0;
  const lower = GREEK_LOWER[code - 0x3b1];
  if (lower) return lower.length === 1 ? lower : `\\${lower}`;
  const upper = GREEK_UPPER[code - 0x391];
  if (upper && upper !== '-') return upper.length === 1 ? `\\mathrm{${upper}}` : `\\${upper}`;
  throw new Error(`no LaTeX for "${ch}"`);
}

/** Variable name with its index as subscript: s0 → s_{0}, ρ → \\rho, π upright as usual. */
function texVar(name: string): string {
  const [base = '', ...index] = [...name];
  const b = texLetter(base);
  return index.length ? `${b}_{${index.map(texLetter).join('')}}` : b;
}

const parens = (inner: string): string => `\\left(${inner}\\right)`;

/** A factor with a positive power. `alone`: the only thing in a numerator or denominator. */
function texFactor(f: Factor, alone: boolean): string {
  const e = f.exp;
  let core: string;
  if (f.base.kind === 'var') core = texVar(f.base.name);
  else {
    const inner = texSum(f.base.sum);
    const single = f.base.sum.length === 1;
    core = e.d === 2 || (alone && R.isOne(e)) || (single && R.isOne(e)) ? inner : parens(inner);
  }
  if (e.d === 2) {
    const r = `\\sqrt{${core}}`;
    return e.n === 1 ? r : `${r}^{${e.n}}`;
  }
  if (R.isOne(e)) return core;
  return `{${core}}^{${R.key(e)}}`;
}

function texProduct(k: number, factors: Factor[], alone: boolean): string {
  const showK = k !== 1 || factors.length === 0;
  // 2x, 2(x + 1), 2√a; between letters and brackets a multiplication dot: a·b, x·(a + b).
  const fs = factors.map((f) => texFactor(f, alone && factors.length === 1 && !showK)).join(' \\cdot ');
  return `${showK ? String(k) : ''}${showK && fs ? ' ' : ''}${fs}`;
}

/** A term without its sign. */
export function texTerm(t: Term): string {
  const num = t.f.filter((f) => R.sign(f.exp) > 0);
  const den = t.f.filter((f) => R.sign(f.exp) < 0).map((f) => ({ base: f.base, exp: R.neg(f.exp) }));
  const p = Math.abs(t.c.n);
  const q = t.c.d;
  if (den.length === 0 && q === 1) return texProduct(p, num, false);
  return `\\frac{${texProduct(p, num, true)}}{${texProduct(q, den, true)}}`;
}

export function texSum(s: Sum): string {
  if (s.length === 0) return '0';
  return s
    .map((t, i) => {
      const negative = R.sign(t.c) < 0;
      const sign = i > 0 ? (negative ? ' - ' : ' + ') : negative ? '-' : '';
      return sign + texTerm(t);
    })
    .join('');
}

function isPlainNumber(d: Disp): boolean {
  const t = d.k === 'sum' && d.s.length === 1 ? d.s[0] : undefined;
  return !!t && t.f.length === 0 && R.sign(t.c) > 0 && R.isInt(t.c);
}

function startsWithLetterOrBracket(d: Disp): boolean {
  if (d.k === 'add') return true;
  if (d.k !== 'sum') return false;
  const first = d.s[0];
  return d.s.length > 1 || (d.s.length === 1 && !!first && R.isOne(first.c) && first.f.length > 0);
}

export function texDisp(d: Disp): string {
  switch (d.k) {
    case 'sum':
      return texSum(d.s);
    case 'frac':
      return `\\frac{${texDisp(d.num)}}{${texDisp(d.den)}}`;
    case 'prod':
      return d.parts
        .map((p, i) => {
          const inner = texDisp(p);
          const body = (p.k === 'sum' && p.s.length > 1) || p.k === 'add' ? parens(inner) : inner;
          // 2a and 2(x + 1) without a dot, as in school; otherwise a multiplication dot.
          const prev = d.parts[i - 1];
          if (i === 0) return body;
          return prev && isPlainNumber(prev) && startsWithLetterOrBracket(p) ? ` ${body}` : ` \\cdot ${body}`;
        })
        .join('');
    case 'add':
      return d.parts
        .map((p, i) => {
          const neg = (d.signs[i] ?? 1) < 0;
          return (i === 0 ? (neg ? '-' : '') : neg ? ' - ' : ' + ') + texDisp(p);
        })
        .join('');
  }
}

/** Typeset LaTeX that this module built. Fractions keep full size (display style). */
function tex(src: string, cls: string): HTMLElement {
  const el = h('span', { class: cls, attrs: { 'aria-hidden': 'true' } });
  katex.render(`\\displaystyle ${src}`, el, { output: 'html', throwOnError: true, strict: 'error', trust: false });
  return el;
}

function equationEl(left: string, right: string, label: string): HTMLElement {
  return h(
    'span',
    { class: 'm-eq', attrs: { role: 'img', 'aria-label': label } },
    tex(left, 'm-side m-side--left'),
    tex('=', 'm-side m-op--eq'),
    tex(right, 'm-side m-side--right'),
  );
}

export function renderEquation(e: Equation, t: TFunction): HTMLElement {
  return equationEl(texSum(e.left), texSum(e.right), speakEquation(e, t));
}

export function renderTerm(term: Term, t: TFunction): HTMLElement {
  return h('span', { class: 'm-term', attrs: { role: 'img', 'aria-label': speakTerm(term, t) } }, tex(texTerm(term), 'm-tex'));
}

/** Austrian notation for the move written behind a line: "| −3", "| :2", "| ·t". */
export function opSymbol(op: Op, t: TFunction): string {
  switch (op.kind) {
    case 'add':
      return '+';
    case 'sub':
      return '−';
    case 'mul':
      return '·';
    case 'div':
      return t('ops.divSymbol');
    default:
      return '';
  }
}

const TEX_OP: Record<string, string> = { '+': '+', '−': '-', '·': '\\cdot', ':': '\\mathbin{:}', '÷': '\\div' };

export function renderOp(op: Op, t: TFunction): HTMLElement {
  if ('operand' in op) {
    const negative = R.sign(op.operand.c) < 0;
    const body = texTerm(op.operand);
    const operand = negative ? parens(`-${body}`) : body;
    const symbol = TEX_OP[opSymbol(op, t)] ?? '';
    return h(
      'span',
      { class: 'm-opnote', attrs: { role: 'img', 'aria-label': speakOp(op, t) } },
      h('span', { class: 'm-bar', attrs: { 'aria-hidden': 'true' }, text: '|' }),
      tex(`${symbol} ${operand}`, 'm-tex'),
    );
  }
  return h('span', { class: 'm-opnote m-opnote--text' }, h('span', { class: 'm-bar', attrs: { 'aria-hidden': 'true' }, text: '|' }), h('span', { text: t(`moves.${op.kind}.note`) }));
}

// ---------- speech ----------

function speakVar(name: string): string {
  return name.length > 1 ? `${name.slice(0, 1)} ${name.slice(1)}` : name;
}

function speakFactor(f: Factor, t: TFunction): string {
  const base = f.base.kind === 'var' ? speakVar(f.base.name) : f.base.sum.length > 1 || f.exp.d === 2 ? `(${speakSum(f.base.sum, t)})` : speakSum(f.base.sum, t);
  const e = f.exp;
  if (e.d === 2) return t('speech.root', { x: base }) + (e.n === 1 ? '' : ` ${t('speech.power', { n: e.n })}`);
  if (R.isOne(e)) return base;
  if (e.n === 2 && e.d === 1) return `${base} ${t('speech.squared')}`;
  return `${base} ${t('speech.power', { n: R.key(e) })}`;
}

function speakProduct(k: number, fs: Factor[], t: TFunction): string {
  const parts = [...(k !== 1 || fs.length === 0 ? [String(k)] : []), ...fs.map((f) => speakFactor(f, t))];
  return parts.join(` ${t('speech.times')} `);
}

export function speakTerm(term: Term, t: TFunction): string {
  const num = term.f.filter((f) => R.sign(f.exp) > 0);
  const den = term.f.filter((f) => R.sign(f.exp) < 0).map((f) => ({ base: f.base, exp: R.neg(f.exp) }));
  const sign = R.sign(term.c) < 0 ? `${t('speech.minus')} ` : '';
  const p = Math.abs(term.c.n);
  const q = term.c.d;
  if (den.length === 0 && q === 1) return sign + speakProduct(p, num, t);
  return sign + t('speech.fraction', { num: speakProduct(p, num, t), den: speakProduct(q, den, t) });
}

export function speakSum(s: Sum, t: TFunction): string {
  if (s.length === 0) return '0';
  return s
    .map((term, i) => {
      const spoken = speakTerm({ c: R.abs(term.c), f: term.f }, t);
      const negative = R.sign(term.c) < 0;
      if (i === 0) return negative ? `${t('speech.minus')} ${spoken}` : spoken;
      return `${negative ? t('speech.minus') : t('speech.plus')} ${spoken}`;
    })
    .join(' ');
}

export function speakEquation(e: Equation, t: TFunction): string {
  return `${speakSum(e.left, t)} ${t('speech.equals')} ${speakSum(e.right, t)}`;
}

export function speakOp(op: Op, t: TFunction): string {
  if ('operand' in op) return t(`speech.op.${op.kind}`, { x: speakTerm(op.operand, t) });
  return t(`moves.${op.kind}.label`);
}

// ---------- in-between lines (not simplified) ----------

function speakDisp(d: Disp, t: TFunction): string {
  switch (d.k) {
    case 'sum':
      return speakSum(d.s, t);
    case 'frac':
      return t('speech.fraction', { num: speakDisp(d.num, t), den: speakDisp(d.den, t) });
    case 'prod':
      return d.parts.map((p) => (p.k === 'sum' && p.s.length > 1 ? `(${speakDisp(p, t)})` : speakDisp(p, t))).join(` ${t('speech.times')} `);
    case 'add':
      return d.parts.map((p, i) => `${(d.signs[i] ?? 1) < 0 ? `${t('speech.minus')} ` : i > 0 ? `${t('speech.plus')} ` : ''}${speakDisp(p, t)}`).join(' ');
  }
}

export function renderDispEquation(e: DispEquation, t: TFunction): HTMLElement {
  return equationEl(texDisp(e.left), texDisp(e.right), `${speakDisp(e.left, t)} ${t('speech.equals')} ${speakDisp(e.right, t)}`);
}

export function renderInterimNote(note: InterimNote, t: TFunction): HTMLElement {
  return h('span', { class: 'm-opnote m-opnote--text' }, h('span', { class: 'm-bar', attrs: { 'aria-hidden': 'true' }, text: '|' }), h('span', { text: t(`interim.${note}`) }));
}

/** "| Doppelbruch auflösen: erweitern mit 100" behind a solved line that still has a double fraction. */
export function renderResolveNote(by: Term, t: TFunction): HTMLElement {
  return h(
    'span',
    { class: 'm-opnote m-opnote--text' },
    h('span', { class: 'm-bar', attrs: { 'aria-hidden': 'true' }, text: '|' }),
    h('span', { text: `${t('interim.resolve')} ` }),
    renderTerm(by, t),
  );
}
