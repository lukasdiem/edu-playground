/**
 * Solving a task: the lines written so far on a sheet, the moves to choose from, and Waagi with
 * feedback. Rules and checks live in logic/; this file maps clicks and keys to moves.
 */
import { termContains, type Term } from '../logic/expr.ts';
import { localize } from '../logic/levels.ts';
import { SPECIAL_MOVES, operandChoices, type ArithKind, type Op, type SpecialKind } from '../logic/ops.ts';
import { recordEndless, recordLevel } from '../logic/progress.ts';
import * as R from '../logic/rational.ts';
import { advance, type Run } from '../logic/runs.ts';
import { canUndo, current, levelStars, move, nextMove, reset, steps, taskStars, undo, useHint, type Feedback, type TaskState } from '../logic/session.ts';
import type { Ctx, Screen, View } from './context.ts';
import { append, button, h, icon, replayClass } from './dom.ts';
import { createMascot, type Mood } from './mascot.ts';
import { renderDispEquation, renderEquation, renderInterimNote, renderOp, renderResolveNote, renderTerm, speakEquation, speakOp } from './math.ts';
import { stars } from './texts.ts';

const ARITH: ArithKind[] = ['add', 'sub', 'mul', 'div'];
const KEYS: Record<string, ArithKind> = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', ':': 'div' };

type Tone = 'success' | 'warning' | 'info';
interface Message {
  tone: Tone;
  text: string;
  /** A move to show (concrete hint). */
  op?: Op;
}

export function renderPlay(ctx: Ctx, screen: Extract<Screen, { name: 'play' }>): View {
  const { t } = ctx;
  let run: Run = screen.run;
  let operator: ArithKind | null = null;
  let hintShown = false;
  let message: Message = { tone: 'info', text: t('feedback.start', { target: run.task.def.target }) };
  const mascot = createMascot();
  mascot.setMood('idle');

  const task = (): TaskState => run.task;
  const setRun = (r: Run): void => {
    run = r;
    screen.run = r; // a language switch re-renders from the screen object
  };

  // ---------- static frame ----------
  const kicker = h('span', { class: 'hud__kicker' });
  const heading = h('h1', { attrs: { tabindex: -1 } });
  const meter = h('div', { class: 'hud__meter' });
  const quit = button({ variant: 'text', label: t('play.quit'), icon: 'close', onClick: () => finish() });
  const hud = h('header', { class: 'hud' }, h('div', { class: 'hud__title' }, kicker, heading), meter, quit);

  const goal = h('div', { class: 'goal' });
  const lines = h('ol', { class: 'lines', attrs: { 'aria-label': t('play.lines') } });
  // Focusable so long lines can be scrolled with the keyboard on narrow screens.
  const simpleSteps = h('input', {
    class: 'switch__input',
    attrs: { type: 'checkbox', role: 'switch', checked: ctx.settings().simpleSteps },
    on: {
      change: () => {
        ctx.saveSettings({ ...ctx.settings(), simpleSteps: simpleSteps.checked });
        renderLines();
      },
    },
  });
  const stepsToggle = h('label', { class: 'switch' }, simpleSteps, h('span', { text: t('play.simpleSteps') }));
  const sheet = h('section', { class: 'sheet', attrs: { 'aria-label': t('play.sheet'), tabindex: 0 } }, stepsToggle, lines);
  const bubble = h('div', { class: 'bubble', attrs: { role: 'status', 'aria-live': 'polite' } });
  const coach = h('aside', { class: 'coach', attrs: { 'aria-label': t('play.coach') } }, h('div', { class: 'coach__waagi' }, mascot.el), bubble);
  const controls = h('section', { class: 'controls', attrs: { 'aria-label': t('play.controls') } });
  const el = h('div', { class: 'play' }, hud, goal, h('div', { class: 'arena' }, sheet, coach, controls));

  // ---------- moves ----------
  function apply(op: Op): void {
    const before = task();
    const r = move(before, op);
    setRun({ ...run, task: r.state } as Run);
    hintShown = false;
    react(r.feedback, op);
    operator = null;
    render();
    if (r.feedback.kind === 'moved') ctx.announce(`${speakOp(op, t)}. ${speakEquation(current(task()), t)}. ${message.text}`);
    else ctx.announce(message.text);
    if (task().solved) onSolved();
  }

  function react(f: Feedback, op: Op): void {
    const ctxKind = task().ctx.kind;
    if (f.kind === 'refused') {
      // A move that does not fit here gets its own explanation, so students learn when it applies.
      const target = task().def.target;
      message = { tone: 'warning', text: f.reason === 'notApplicable' && !('operand' in op) ? t(`refusedMove.${op.kind}`, { target }) : t(`refused.${f.reason}`, { target }) };
      setMood('oops');
      const last = lines.lastElementChild;
      if (last) replayClass(last, 'is-nudged');
      return;
    }
    let why = t(`why.${op.kind}`);
    if ((op.kind === 'mul' || op.kind === 'div') && ctxKind === 'formula' && op.operand.f.length > 0) why = t('why.formulaFactor');
    if (f.solved) {
      message = { tone: 'success', text: t('feedback.solved', { target: task().def.target }) };
      setMood('cheer');
    } else if (f.progress === 'closer') {
      message = { tone: 'success', text: `${t('feedback.closer')} ${why}` };
      setMood('happy');
    } else if (f.progress === 'same') {
      message = { tone: 'info', text: op.kind === 'swap' ? why : `${t('feedback.same')} ${why}` };
      setMood('think');
    } else {
      message = { tone: 'warning', text: t('feedback.detour') };
      setMood('think');
    }
  }

  function setMood(m: Mood): void {
    mascot.setMood(m);
  }

  function chooseOperator(k: ArithKind): void {
    operator = operator === k ? null : k;
    message = operator ? { tone: 'info', text: t('feedback.pickOperand', { op: t(`ops.${operator}.verb`) }) } : message;
    render(`op-${k}`);
  }

  function chooseOperand(term: Term): void {
    if (!operator) {
      message = { tone: 'info', text: t('feedback.noOperator') };
      setMood('think');
      render();
      const first = controls.querySelector<HTMLElement>('[data-key="op-add"]');
      first?.focus();
      return;
    }
    apply({ kind: operator, operand: term });
  }

  function hint(): void {
    const op = nextMove(task());
    if (!op) {
      message = { tone: 'info', text: t('hint.none') };
    } else if (!hintShown) {
      const target = task().def.target;
      const key = 'operand' in op && termContains(op.operand, target) ? (`${op.kind}Target` as const) : op.kind;
      message = { tone: 'info', text: t(`hint.${key}`, { target }) };
      hintShown = true;
    } else {
      setRun({ ...run, task: useHint(task()) } as Run);
      message = { tone: 'info', text: t('hint.try'), op };
    }
    setMood('think');
    render('hint');
    ctx.announce(message.text + (message.op ? ` ${speakOp(message.op, t)}` : ''));
  }

  function undoMove(): void {
    setRun({ ...run, task: undo(task()) } as Run);
    message = { tone: 'info', text: t('feedback.undone') };
    hintShown = false;
    setMood('idle');
    render('undo');
  }

  function resetTask(): void {
    setRun({ ...run, task: reset(task()) } as Run);
    message = { tone: 'info', text: t('feedback.reset') };
    operator = null;
    hintShown = false;
    setMood('idle');
    render('undo');
    ctx.announce(`${message.text} ${speakEquation(current(task()), t)}`);
  }

  function onSolved(): void {
    const n = taskStars(task());
    if (run.mode === 'endless') ctx.saveProgress(recordEndless(ctx.progress(), run.solved + 1));
    ctx.announce(`${message.text} ${t('play.starsEarned', { count: n })}`);
  }

  function next(): void {
    const r = advance(run);
    if (!r) {
      if (run.mode !== 'level') return;
      const all = [...run.stars, taskStars(task())];
      ctx.saveProgress(recordLevel(ctx.progress(), run.level.id, levelStars(all)));
      ctx.go({ name: 'results', level: run.level, stars: all, tasks: [...run.done, task()] });
      return;
    }
    setRun(r);
    operator = null;
    hintShown = false;
    message = { tone: 'info', text: t('feedback.start', { target: r.task.def.target }) };
    setMood('idle');
    render();
    heading.focus();
  }

  function finish(): void {
    if (run.mode === 'endless') {
      const solved = run.solved + (task().solved ? 1 : 0);
      ctx.saveProgress(recordEndless(ctx.progress(), solved));
      ctx.go({ name: 'endless-results', solved, tier: run.tier });
    } else ctx.go({ name: 'start' });
  }

  // ---------- rendering ----------
  function renderHud(): void {
    const r = run;
    if (r.mode === 'level') {
      kicker.textContent = localize(r.level.title, ctx.lng);
      heading.textContent = t('play.taskOf', { n: r.index + 1, total: r.level.tasks.length });
      const segs = r.level.tasks.map((_, i) => {
        const s = i < r.index ? r.stars[i] : i === r.index && r.task.solved ? taskStars(r.task) : 0;
        return h('li', { class: `${s ? `is-done is-${s}` : ''} ${i === r.index ? 'is-current' : ''}`.trim() });
      });
      meter.replaceChildren(h('ol', { class: 'progress', attrs: { 'aria-hidden': 'true' } }, ...segs));
    } else {
      kicker.textContent = t('play.endless', { tier: r.tier });
      heading.textContent = t('play.taskN', { n: r.count });
      meter.replaceChildren(
        h('span', { class: 'hud__stat' }, h('span', { text: t('play.solved') }), h('b', { text: String(r.solved + (r.task.solved ? 1 : 0)) })),
        h('span', { class: 'hud__stat' }, h('span', { text: t('play.tier') }), h('b', { text: `${r.tier}/8` })),
      );
    }
  }

  function renderGoal(): void {
    const s = task();
    const target = renderTerm({ c: R.ONE, f: [{ base: { kind: 'var', name: s.def.target }, exp: R.ONE }] }, t);
    goal.replaceChildren();
    append(
      goal,
      h('p', { class: 'goal__text' }, h('span', { text: t(s.ctx.kind === 'equation' ? 'play.solveFor' : 'play.rearrangeFor') }), ' ', target),
      h('p', { class: 'goal__par' }, icon('flag'), h('span', { text: t('play.par', { count: s.par }) })),
      h('p', { class: 'goal__steps' }, h('span', { text: t('play.steps', { count: steps(s) }) })),
      s.ctx.kind === 'formula' ? h('p', { class: 'goal__note muted', text: t('play.positive') }) : null,
    );
  }

  function renderLines(): void {
    const s = task();
    lines.replaceChildren(
      ...s.lines.flatMap((line, i) => {
        const last = i === s.lines.length - 1;
        const note = line.op ? renderOp(line.op, t) : line.resolve ? renderResolveNote(line.resolve, t) : last && operator ? pendingNote(operator) : null;
        const main = h('li', { class: `line ${last ? 'line--current' : ''} ${last && s.solved ? 'line--solved' : ''}`.trim() }, renderEquation(line.eq, t), note);
        const showSimple = ctx.settings().simpleSteps;
        const between = (line.interim ?? []).filter((x) => showSimple || !x.simple).map((x) => h('li', { class: 'line line--interim' }, renderDispEquation(x.eq, t), renderInterimNote(x.note, t)));
        return [main, ...between];
      }),
    );
    lines.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }

  function pendingNote(k: ArithKind): HTMLElement {
    const symbol = k === 'add' ? '+' : k === 'sub' ? '−' : k === 'mul' ? '·' : t('ops.divSymbol');
    return h('span', { class: 'm-opnote m-opnote--pending', attrs: { 'aria-hidden': 'true' } }, h('span', { class: 'm-bar', text: '|' }), h('span', { text: `${symbol} …` }));
  }

  function renderBubble(): void {
    bubble.className = `bubble bubble--${message.tone}`;
    const iconName = message.tone === 'success' ? 'check_circle' : message.tone === 'warning' ? 'lightbulb' : 'info';
    bubble.replaceChildren(icon(iconName), h('p', { text: message.text }, message.op ? ' ' : null, message.op ? renderOp(message.op, t) : null));
  }

  function renderControls(): void {
    const s = task();
    if (s.solved) {
      const n = taskStars(s);
      const isLast = run.mode === 'level' && run.index === run.level.tasks.length - 1;
      controls.replaceChildren(
        h(
          'div',
          { class: 'solved' },
          h('p', { class: 'stamp', attrs: { 'aria-hidden': 'true' }, text: t('play.stamp') }),
          stars(n, t('play.starsEarned', { count: n }), true),
          h('p', { class: 'solved__text', text: t(n === 3 ? 'play.perfect' : n === 2 ? 'play.good' : 'play.done', { par: s.par }) }),
          button({ variant: 'play', label: isLast ? t('play.toResults') : t('play.next'), icon: 'arrow_forward', onClick: next, attrs: { 'data-key': 'next' } }),
        ),
      );
      return;
    }
    const opButtons = ARITH.map((k) =>
      h(
        'button',
        {
          class: 'opbtn',
          attrs: { type: 'button', 'aria-pressed': String(operator === k), 'aria-label': t(`ops.${k}.label`), title: t(`ops.${k}.label`), 'data-key': `op-${k}` },
          on: { click: () => chooseOperator(k) },
        },
        h('span', { attrs: { 'aria-hidden': 'true' }, text: k === 'add' ? '+' : k === 'sub' ? '−' : k === 'mul' ? '·' : t('ops.divSymbol') }),
      ),
    );
    const choices = operandChoices(current(s));
    const chipButtons = choices.map((term, i) =>
      h(
        'button',
        { class: 'chip chip--math', attrs: { type: 'button', 'data-key': `operand-${i}` }, on: { click: () => chooseOperand(term) } },
        renderTerm(term, t),
      ),
    );
    const numberInput = h('input', {
      class: 'number__input',
      attrs: { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': t('play.ownNumber'), placeholder: t('play.ownNumberShort'), size: 4, 'data-key': 'own' },
    });
    const numberForm = h(
      'form',
      {
        class: 'number',
        on: {
          submit: (e) => {
            e.preventDefault();
            const value = R.parseRat(numberInput.value);
            if (!value) {
              message = { tone: 'warning', text: t('feedback.badNumber') };
              render('own');
              return;
            }
            numberInput.value = '';
            chooseOperand({ c: value, f: [] });
          },
        },
      },
      numberInput,
      h('button', { class: 'chip', attrs: { type: 'submit', 'aria-label': t('play.useNumber') } }, icon('check')),
    );
    const specials = SPECIAL_MOVES.map((k: SpecialKind) =>
      button({ variant: 'outlined', label: t(`moves.${k}.label`), ...(k === 'swap' ? { icon: 'swap_horiz' as const } : {}), class: 'move', onClick: () => apply({ kind: k }), attrs: { 'data-key': `move-${k}` } }),
    );
    const tools = h(
      'div',
      { class: 'tools' },
      button({ variant: 'text', label: t('play.undo'), icon: 'undo', onClick: undoMove, attrs: { 'data-key': 'undo', disabled: !canUndo(s) } }),
      button({ variant: 'text', label: t('play.reset'), icon: 'replay', onClick: resetTask, attrs: { 'data-key': 'reset', disabled: s.lines.length < 2, title: t('play.resetTitle') } }),
      button({ variant: 'tonal', label: t('play.hint'), icon: 'lightbulb', onClick: hint, attrs: { 'data-key': 'hint' } }),
    );
    controls.replaceChildren(
      tools,
      h(
        'div',
        { class: 'panel', attrs: { role: 'group', 'aria-labelledby': 'panel-calc' } },
        h('p', { class: 'panel__label', attrs: { id: 'panel-calc' } }, t('play.calcTitle')),
        h('div', { class: 'opgroup', attrs: { role: 'group', 'aria-label': t('play.operator') } }, ...opButtons),
        h('div', { class: 'operands', attrs: { role: 'group', 'aria-label': operator ? t('play.operandFor', { op: t(`ops.${operator}.verb`) }) : t('play.operand') } }, ...chipButtons, numberForm),
      ),
      h(
        'div',
        { class: 'panel panel--moves', attrs: { role: 'group', 'aria-labelledby': 'panel-moves' } },
        h('p', { class: 'panel__label', attrs: { id: 'panel-moves' } }, t('play.moves')),
        h('div', { class: 'moves' }, ...specials),
      ),
    );
  }

  function render(focusKey?: string): void {
    renderHud();
    renderGoal();
    renderLines();
    renderBubble();
    renderControls();
    if (focusKey) {
      const target = controls.querySelector<HTMLElement>(`[data-key="${focusKey}"]`) ?? controls.querySelector<HTMLElement>('[data-key="op-add"], [data-key="next"]');
      target?.focus({ preventScroll: true });
    } else if (task().solved) {
      controls.querySelector<HTMLElement>('[data-key="next"]')?.focus({ preventScroll: true });
    }
  }

  // ---------- keyboard ----------
  const onKey = (e: KeyboardEvent): void => {
    const inField = e.target instanceof HTMLInputElement;
    if (inField || e.altKey || e.metaKey || task().solved) return;
    // Single-character shortcuts only work while the focus is inside the game (WCAG 2.1.4).
    if (!(e.target instanceof Node && el.contains(e.target))) return;
    const k = KEYS[e.key];
    if (k && !e.ctrlKey) {
      e.preventDefault();
      chooseOperator(k);
    } else if ((e.key === 'z' && e.ctrlKey) || e.key === 'Backspace') {
      e.preventDefault();
      undoMove();
    } else if (e.key === 'h' && !e.ctrlKey) {
      e.preventDefault();
      hint();
    }
  };
  document.addEventListener('keydown', onKey);

  render();
  const title = run.mode === 'level' ? localize(run.level.title, ctx.lng) : t('play.endless', { tier: run.tier });
  return { el, title, destroy: () => document.removeEventListener('keydown', onKey) };
}
