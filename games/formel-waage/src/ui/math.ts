/**
 * Equations as students write them in Austrian schools: real fraction bars (numerator over
 * denominator), a root sign with a bar, raised exponents, variables in italics, "·" between
 * letters and ":" for division. Each rendered equation also gets a spoken version for screen readers.
 */
import type { TFunction } from 'i18next';
import type { Equation, Factor, Sum, Term } from '../logic/expr.ts';
import type { Op } from '../logic/ops.ts';
import type { Disp, DispEquation, InterimNote } from '../logic/display.ts';
import * as R from '../logic/rational.ts';
import { h } from './dom.ts';

type Node = HTMLElement | string;

/** Variable name with its index as subscript: s0 → s₀, m1 → m₁, π upright. */
function variable(name: string): HTMLElement {
  const base = name.slice(0, 1);
  const index = name.slice(1);
  return h('span', { class: base === 'π' ? 'm-var m-var--const' : 'm-var' }, base, index ? h('sub', { text: index }) : null);
}

function frac(num: Node[], den: Node[]): HTMLElement {
  return h('span', { class: 'm-frac' }, h('span', { class: 'm-num' }, ...num), h('span', { class: 'm-den' }, ...den));
}

function root(inner: Node[]): HTMLElement {
  return h('span', { class: 'm-root' }, h('span', { class: 'm-radical', text: '√' }), h('span', { class: 'm-radicand' }, ...inner));
}

function parens(inner: Node[]): Node[] {
  return [h('span', { class: 'm-paren', text: '(' }), ...inner, h('span', { class: 'm-paren', text: ')' })];
}

/** A factor with a positive power. `alone`: the only thing in a numerator or denominator. */
function factorNodes(f: Factor, alone: boolean): Node[] {
  const e = f.exp;
  let core: Node[];
  if (f.base.kind === 'var') core = [variable(f.base.name)];
  else {
    const inner = sumNodes(f.base.sum);
    const isRootOnly = e.d === 2;
    const single = f.base.sum.length === 1;
    core = isRootOnly || (alone && R.isOne(e)) || (single && R.isOne(e)) ? inner : parens(inner);
  }
  if (e.d === 2) {
    const r = root(core);
    return e.n === 1 ? [r] : [r, h('sup', { text: String(e.n) })];
  }
  if (R.isOne(e)) return core;
  return [...core, h('sup', { text: R.key(e) })];
}

function product(k: number, factors: Factor[], alone: boolean): Node[] {
  const out: Node[] = [];
  const showK = k !== 1 || factors.length === 0;
  if (showK) out.push(h('span', { class: 'm-num-lit', text: String(k) }));
  factors.forEach((f, i) => {
    // 2x, 2(x + 1), 2√a; between letters and brackets a multiplication dot: a·b, x·(a + b).
    if (i > 0) out.push(h('span', { class: 'm-op m-op--dot', text: '·' }));
    out.push(...factorNodes(f, alone && factors.length === 1 && !showK));
  });
  return out;
}

/** A term without its sign. */
export function termNodes(t: Term): Node[] {
  const num = t.f.filter((f) => R.sign(f.exp) > 0);
  const den = t.f.filter((f) => R.sign(f.exp) < 0).map((f) => ({ base: f.base, exp: R.neg(f.exp) }));
  const p = Math.abs(t.c.n);
  const q = t.c.d;
  if (den.length === 0 && q === 1) return product(p, num, false);
  return [frac(product(p, num, true), product(q, den, true))];
}

export function sumNodes(s: Sum): Node[] {
  if (s.length === 0) return [h('span', { class: 'm-num-lit', text: '0' })];
  const out: Node[] = [];
  s.forEach((t, i) => {
    const negative = R.sign(t.c) < 0;
    if (i > 0) out.push(h('span', { class: 'm-op', text: negative ? '−' : '+' }));
    else if (negative) out.push(h('span', { class: 'm-sign', text: '−' }));
    out.push(...termNodes(t));
  });
  return out;
}

export function renderEquation(e: Equation, t: TFunction): HTMLElement {
  return h(
    'span',
    { class: 'm-eq', attrs: { role: 'img', 'aria-label': speakEquation(e, t) } },
    h('span', { class: 'm-side m-side--left', attrs: { 'aria-hidden': 'true' } }, ...sumNodes(e.left)),
    h('span', { class: 'm-op m-op--eq', attrs: { 'aria-hidden': 'true' }, text: '=' }),
    h('span', { class: 'm-side m-side--right', attrs: { 'aria-hidden': 'true' } }, ...sumNodes(e.right)),
  );
}

export function renderTerm(term: Term, t: TFunction): HTMLElement {
  return h('span', { class: 'm-term', attrs: { role: 'img', 'aria-label': speakTerm(term, t) } }, h('span', { attrs: { 'aria-hidden': 'true' } }, ...termNodes(term)));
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

export function renderOp(op: Op, t: TFunction): HTMLElement {
  if ('operand' in op) {
    const negative = R.sign(op.operand.c) < 0;
    const body = termNodes(op.operand);
    const operand = negative ? parens([h('span', { class: 'm-sign', text: '−' }), ...body]) : body;
    return h(
      'span',
      { class: 'm-opnote', attrs: { role: 'img', 'aria-label': speakOp(op, t) } },
      h('span', { attrs: { 'aria-hidden': 'true' } }, h('span', { class: 'm-bar', text: '|' }), h('span', { class: 'm-op', text: opSymbol(op, t) }), ...operand),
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

function dispNodes(d: Disp): Node[] {
  switch (d.k) {
    case 'sum':
      return sumNodes(d.s);
    case 'frac':
      return [frac(dispNodes(d.num), dispNodes(d.den))];
    case 'prod':
      return d.parts.flatMap((p, i) => {
        const inner = dispNodes(p);
        const body = p.k === 'sum' && p.s.length > 1 ? parens(inner) : p.k === 'add' ? parens(inner) : inner;
        // 2a and 2(x + 1) without a dot, as in school; otherwise a multiplication dot.
        const prev = d.parts[i - 1];
        const prevIsNumber = prev?.k === 'sum' && prev.s.length === 1 && prev.s[0]?.f.length === 0 && R.sign(prev.s[0].c) > 0 && R.isInt(prev.s[0].c);
        const startsWithLetterOrBracket = (p.k === 'sum' && (p.s.length > 1 || (p.s.length === 1 && R.isOne(p.s[0]?.c ?? R.ZERO) && (p.s[0]?.f.length ?? 0) > 0))) || p.k === 'add';
        if (i === 0 || (prevIsNumber && startsWithLetterOrBracket)) return body;
        return [h('span', { class: 'm-op m-op--dot', text: '·' }), ...body];
      });
    case 'add':
      return d.parts.flatMap((p, i) => {
        const sign = d.signs[i] ?? 1;
        const op = i === 0 ? (sign < 0 ? [h('span', { class: 'm-sign', text: '−' })] : []) : [h('span', { class: 'm-op', text: sign < 0 ? '−' : '+' })];
        return [...op, ...dispNodes(p)];
      });
  }
}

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
  return h(
    'span',
    { class: 'm-eq', attrs: { role: 'img', 'aria-label': `${speakDisp(e.left, t)} ${t('speech.equals')} ${speakDisp(e.right, t)}` } },
    h('span', { class: 'm-side m-side--left', attrs: { 'aria-hidden': 'true' } }, ...dispNodes(e.left)),
    h('span', { class: 'm-op m-op--eq', attrs: { 'aria-hidden': 'true' }, text: '=' }),
    h('span', { class: 'm-side m-side--right', attrs: { 'aria-hidden': 'true' } }, ...dispNodes(e.right)),
  );
}

export function renderInterimNote(note: InterimNote, t: TFunction): HTMLElement {
  return h('span', { class: 'm-opnote m-opnote--text' }, h('span', { class: 'm-bar', attrs: { 'aria-hidden': 'true' }, text: '|' }), h('span', { text: t(`interim.${note}`) }));
}
