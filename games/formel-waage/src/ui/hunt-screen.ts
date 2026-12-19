/**
 * "Fehler finden": a worked solution with one typical mistake. Students tap the first wrong line,
 * pick what it should have said, and Waagi explains the mistake.
 */
import { localize } from '../logic/levels.ts';
import { huntItem, huntOptions, nextHunt, noteOp, pickFix, pickLine, type HuntRun } from '../logic/mistakes.ts';
import { eq } from '../logic/parse.ts';
import { recordLevel } from '../logic/progress.ts';
import { levelStars } from '../logic/session.ts';
import type { Ctx, Screen, View } from './context.ts';
import { button, h, icon, replayClass } from './dom.ts';
import { createMascot } from './mascot.ts';
import { renderEquation, renderOp } from './math.ts';
import { stars } from './texts.ts';

type Tone = 'success' | 'warning' | 'info';

export function renderHunt(ctx: Ctx, screen: Extract<Screen, { name: 'hunt' }>): View {
  const { t } = ctx;
  let run: HuntRun = screen.run;
  let message: { tone: Tone; text: string } = { tone: 'info', text: t('hunt.find') };
  const mascot = createMascot();
  mascot.setMood('think');

  const setRun = (r: HuntRun): void => {
    run = r;
    screen.run = r; // a language switch re-renders from the screen object
  };

  const kicker = h('span', { class: 'hud__kicker', text: localize(run.level.title, ctx.lng) });
  const heading = h('h1', { attrs: { tabindex: -1 } });
  const meter = h('div', { class: 'hud__meter' });
  const quit = button({ variant: 'text', label: t('play.quit'), icon: 'close', onClick: () => ctx.go({ name: 'start' }) });
  const hud = h('header', { class: 'hud' }, h('div', { class: 'hud__title' }, kicker, heading), meter, quit);

  const lines = h('ol', { class: 'lines lines--hunt', attrs: { 'aria-label': t('hunt.lines') } });
  const sheet = h('section', { class: 'sheet', attrs: { 'aria-label': t('hunt.lines') } }, lines);
  const bubble = h('div', { class: 'bubble', attrs: { role: 'status', 'aria-live': 'polite' } });
  const coach = h('aside', { class: 'coach', attrs: { 'aria-label': t('play.coach') } }, h('div', { class: 'coach__waagi' }, mascot.el), bubble);
  const controls = h('section', { class: 'controls', attrs: { 'aria-label': t('play.controls') } });
  const el = h('div', { class: 'play hunt' }, hud, h('div', { class: 'arena' }, sheet, coach, controls));

  function say(tone: Tone, text: string): void {
    message = { tone, text };
    ctx.announce(text);
  }

  function onLine(i: number): void {
    const r = pickLine(run, i);
    setRun(r.run);
    if (r.result === 'found') {
      say('info', t('hunt.found'));
      mascot.setMood('happy');
    } else {
      say('warning', t(`hunt.${r.result}`));
      mascot.setMood('oops');
    }
    render();
    if (r.result === 'found') controls.querySelector<HTMLElement>('.hunt-option')?.focus();
    else {
      const li = lines.querySelector(`[data-line="${i}"]`);
      if (li) replayClass(li, 'is-nudged');
    }
  }

  function onOption(option: string): void {
    const r = pickFix(run, option);
    setRun(r.run);
    if (r.result === 'right') {
      say('success', `${t('hunt.fixed')} ${t(`mistakes.${huntItem(run).kind}`)}`);
      mascot.setMood('cheer');
      if (run.index === run.level.items.length - 1) {
        ctx.saveProgress(recordLevel(ctx.progress(), run.level.id, levelStars(run.stars)));
      }
    } else {
      say('warning', t(`hunt.${r.result}`));
      mascot.setMood('oops');
    }
    render();
    controls.querySelector<HTMLElement>(r.result === 'right' ? '[data-key="next"]' : '.hunt-option:not(:disabled)')?.focus();
  }

  function next(): void {
    const n = nextHunt(run);
    if (!n) {
      ctx.go({ name: 'hunt-results', level: run.level, stars: run.stars });
      return;
    }
    setRun(n);
    message = { tone: 'info', text: t('hunt.find') };
    mascot.setMood('think');
    render();
    heading.focus();
  }

  function badge(kind: 'ok' | 'follows' | 'wrong' | 'fixed'): HTMLElement {
    const name = kind === 'wrong' ? 'close' : kind === 'fixed' ? 'check_circle' : 'check';
    const key = kind === 'ok' ? 'hunt.badgeOk' : kind === 'follows' ? 'hunt.badgeFollows' : kind === 'wrong' ? 'hunt.badgeWrong' : 'hunt.badgeFixed';
    return h('span', { class: `hunt-badge hunt-badge--${kind}` }, icon(name), h('span', { text: t(key) }));
  }

  function renderLines(): void {
    const item = huntItem(run);
    const found = run.phase !== 'find';
    const rows = item.lines.flatMap((line, i) => {
      const e = eq(line.eq);
      const note = line.note ? renderOp(noteOp(line.note), t) : null;
      const isWrong = found && i === item.wrong;
      const isOk = run.checked.includes(i);
      const side = h('span', { class: 'line__side' }, note, isWrong ? badge('wrong') : isOk ? badge(i < item.wrong ? 'ok' : 'follows') : null, i === 0 ? h('span', { class: 'hunt-task', text: t('hunt.task') }) : null);
      const cls = `line ${isWrong ? 'line--struck' : ''}`.trim();
      let row: HTMLElement;
      if (i === 0 || found) row = h('li', { class: cls, attrs: { 'data-line': i } }, renderEquation(e, t), side);
      else
        row = h(
          'li',
          { class: cls, attrs: { 'data-line': i } },
          h('button', { class: 'line__pick', attrs: { type: 'button' }, on: { click: () => onLine(i) } }, renderEquation(e, t), side),
        );
      if (isWrong && run.phase === 'done') {
        const fixed = h('li', { class: 'line line--fixed' }, renderEquation(eq(item.fix), t), h('span', { class: 'line__side' }, badge('fixed')));
        return [row, fixed];
      }
      return [row];
    });
    lines.replaceChildren(...rows);
  }

  function renderBubble(): void {
    bubble.className = `bubble bubble--${message.tone}`;
    const iconName = message.tone === 'success' ? 'check_circle' : message.tone === 'warning' ? 'lightbulb' : 'info';
    bubble.replaceChildren(icon(iconName), h('p', { text: message.text }));
  }

  function renderControls(): void {
    if (run.phase === 'find') {
      controls.replaceChildren(h('p', { class: 'hunt-prompt', text: t('hunt.find') }));
      return;
    }
    if (run.phase === 'fix') {
      controls.replaceChildren(
        h('p', { class: 'hunt-prompt', text: t('hunt.choose'), attrs: { id: 'hunt-choose' } }),
        h(
          'div',
          { class: 'hunt-options', attrs: { role: 'group', 'aria-labelledby': 'hunt-choose' } },
          ...huntOptions(run).map((o) =>
            h('button', { class: 'chip chip--math hunt-option', attrs: { type: 'button', disabled: run.rejected.includes(o) }, on: { click: () => onOption(o) } }, renderEquation(eq(o), t)),
          ),
        ),
      );
      return;
    }
    const n = run.stars[run.stars.length - 1] ?? 1;
    const isLast = run.index === run.level.items.length - 1;
    controls.replaceChildren(
      h(
        'div',
        { class: 'solved' },
        stars(n, t('play.starsEarned', { count: n }), true),
        button({ variant: 'play', label: isLast ? t('play.toResults') : t('hunt.next'), icon: 'arrow_forward', onClick: next, attrs: { 'data-key': 'next' } }),
      ),
    );
  }

  function renderHud(): void {
    heading.textContent = t('hunt.itemOf', { n: run.index + 1, total: run.level.items.length });
    const segs = run.level.items.map((_, i) => {
      const s = run.stars[i] ?? 0;
      return h('li', { class: `${s ? `is-done is-${s}` : ''} ${i === run.index ? 'is-current' : ''}`.trim() });
    });
    meter.replaceChildren(h('ol', { class: 'progress', attrs: { 'aria-hidden': 'true' } }, ...segs));
  }

  function render(): void {
    renderHud();
    renderLines();
    renderBubble();
    renderControls();
  }

  render();
  return { el, title: t('hunt.itemOf', { n: run.index + 1, total: run.level.items.length }) };
}
