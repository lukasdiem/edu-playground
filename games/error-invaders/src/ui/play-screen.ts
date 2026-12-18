/**
 * The game board. Rules live in logic/engine.ts; this file turns its state into DOM, runs the
 * frame loop, maps touch, mouse and keyboard input to `shoot` / `letPass`, and shows feedback.
 */
import {
  createGame,
  letPass,
  pause,
  resume,
  shoot,
  speedFactor,
  step,
  summarize,
  type GameEvent,
  type GameState,
  type Invader,
  type Outcome,
} from '../logic/engine.ts';
import { fixedToken, parseSentence, type Sentence } from '../logic/sentence.ts';
import { localize, type SentenceSet } from '../logic/sets.ts';
import type { Ctx, Screen, View } from './context.ts';
import { button, h, icon, prefersReducedMotion, replayClass } from './dom.ts';
import { categoryLabel, hintFor, setTitle } from './texts.ts';

/** How long a resolved card stays on the board to show what happened (ms). */
const HIT_LINGER = 900;
const PASS_LINGER = 650;
const LAND_LINGER = 1600;
const RESULTS_DELAY = 1100;

export function sentencesOf(set: SentenceSet): Sentence[] {
  return set.items.map((item) => {
    const r = parseSentence(item.text);
    if (!r.ok) throw new Error(`Invalid sentence in ${set.id}: ${item.text}`);
    return r.value;
  });
}

interface CardView {
  el: HTMLElement;
  invader: Invader;
  items: HTMLButtonElement[];
  height: number;
}

export function renderPlay(ctx: Ctx, screen: Extract<Screen, { name: 'play' }>): View {
  const { t } = ctx;
  const set = screen.set;
  const sentences = sentencesOf(set);
  const game: GameState = (screen.game ??= createGame(sentences, { tempo: ctx.tempo, seed: Math.floor(Math.random() * 2 ** 31) }));
  // "Passt" is always there, so its presence never gives away whether a sentence is correct.
  const hasCorrect = true;
  const title = setTitle(set, ctx.lng);
  const reduced = prefersReducedMotion();

  const cards = new Map<number, CardView>();
  const resolvedOrder: Outcome[] = game.outcomes.filter((o): o is Outcome => o !== null);
  let keyboardMode = false;
  let raf = 0;
  let last = 0;
  let boardHeight = 0;
  let overTimer = 0;
  const timers = new Set<number>();

  // ---------- HUD ----------
  const segments = h('ol', { class: 'progress', attrs: { 'aria-hidden': 'true' } }, ...sentences.map(() => h('li')));
  const count = h('span', { class: 'hud__count' });
  const streakValue = h('b');
  const scoreValue = h('b');
  const pace = h('span', { class: 'pace', attrs: { 'aria-live': 'polite' } });
  const pauseLabel = h('span', { text: t('play.pause') });
  const pauseIcon = h('span', { class: 'hud__pause-icon' }, icon('pause'));
  const pauseBtn = h('button', { class: 'btn btn--tonal hud__pause', attrs: { type: 'button' }, on: { click: () => togglePause() } }, pauseIcon, pauseLabel);

  const hud = h(
    'div',
    { class: 'hud' },
    h(
      'div',
      { class: 'hud__title' },
      h('span', { class: 'hud__cat', text: categoryLabel(t, set) }),
      h('h1', { text: title, attrs: { tabindex: -1, lang: set.source === 'starter' ? ctx.lng : null } }),
    ),
    h('div', { class: 'hud__progress' }, segments, count),
    h('p', { class: 'hud__stat' }, h('span', { text: t('play.streak') }), streakValue, pace),
    h('p', { class: 'hud__stat' }, h('span', { text: t('play.score') }), scoreValue),
    pauseBtn,
  );

  // ---------- Board ----------
  const shot = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  shot.setAttribute('class', 'shot');
  shot.setAttribute('aria-hidden', 'true');
  const chalk = h('div', { class: 'chalk', attrs: { 'aria-hidden': 'true', title: t('play.chalk') } });
  const pausedLayer = h(
    'div',
    { class: 'paused', attrs: { hidden: true, role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'paused-title' } },
    h('h2', { text: t('play.paused'), attrs: { id: 'paused-title' } }),
    h('p', { text: t('play.pausedHint') }),
    h(
      'div',
      { class: 'row' },
      button({ variant: 'filled', label: t('play.resume'), icon: 'play_arrow', onClick: () => togglePause(), class: 'paused__resume' }),
      button({ variant: 'text', label: t('play.quit'), icon: 'close', onClick: () => ctx.go({ name: 'start' }) }),
    ),
  );
  const board = h('div', { class: 'board', attrs: { role: 'group', 'aria-label': t('play.board'), tabindex: -1 } }, shot, h('div', { class: 'ground' }, chalk), pausedLayer);

  // ---------- Feedback ----------
  const feedback = h('div', { class: 'feedback', attrs: { 'aria-live': 'polite', 'aria-atomic': 'true' } });
  showBanner('info', t('play.readyMixed'));

  const el = h('div', { class: 'play' }, hud, h('div', { class: 'arena' }, board, h('aside', { class: 'side' }, feedback)));

  // ---------- Rendering helpers ----------
  function correctionLine(sentence: Sentence): HTMLElement {
    const line = h('p', { class: 'correction', attrs: { lang: 'es' } });
    sentence.tokens.forEach((tok, i) => {
      if (i > 0) line.append(' ');
      if (sentence.target && i === sentence.target.index) {
        line.append(h('s', { text: tok }), ' ', h('mark', { text: fixedToken(sentence.target) }));
      } else line.append(tok);
    });
    return line;
  }

  function showBanner(kind: 'success' | 'warning' | 'info', titleText: string, extra: { item?: number; points?: number; note?: string; hint?: string } = {}): void {
    const iconName = kind === 'success' ? 'check_circle' : kind === 'warning' ? 'lightbulb' : 'info';
    const sentence = extra.item !== undefined ? sentences[extra.item] : undefined;
    const rule = extra.item !== undefined ? localize(set.items[extra.item]?.rule ?? '', ctx.lng) : '';
    const banner = h(
      'div',
      { class: `banner banner--${kind}` },
      icon(iconName),
      h(
        'div',
        { class: 'banner__body' },
        h('p', { class: 'banner__title' }, h('span', { text: titleText }), extra.points ? h('span', { class: 'points', text: t('feedback.points', { points: extra.points }) }) : null),
        sentence && kind !== 'warning' ? correctionLine(sentence) : null,
        rule && kind !== 'warning' ? h('p', { class: 'rule', text: rule }) : null,
        extra.hint ? h('p', { class: 'rule' }, h('b', { text: `${t('feedback.hintTitle')}: ` }), extra.hint) : null,
        extra.note ? h('p', { class: 'note', text: extra.note }) : null,
      ),
    );
    feedback.replaceChildren(banner);
  }

  function updateHud(): void {
    resolvedOrder.forEach((o, i) => {
      const seg = segments.children[i];
      if (seg) seg.className = `is-${o}`;
    });
    const done = resolvedOrder.length;
    count.replaceChildren(
      h('span', { attrs: { 'aria-hidden': 'true' }, text: `${done}/${sentences.length}` }),
      h('span', { class: 'visually-hidden', text: t('play.progress', { done, total: sentences.length }) }),
    );
    streakValue.textContent = String(game.streak);
    scoreValue.textContent = String(game.score);
    const factor = speedFactor(game);
    pace.className = `pace ${game.calm ? 'pace--calm' : factor > 1 ? 'pace--fast' : ''}`.trim();
    pace.textContent = game.calm ? t('play.calmer') : factor > 1 ? t('play.faster') : '';
  }

  function buildCard(invader: Invader): CardView {
    const sentence = sentences[invader.item];
    if (!sentence) throw new Error('unknown sentence');
    const items: HTMLButtonElement[] = sentence.tokens.map((tok, i) => {
      const b = h('button', { class: 'word', text: tok, attrs: { type: 'button', 'data-token': i } });
      if (invader.tried.includes(i)) markOk(b);
      b.addEventListener('click', () => {
        aimAt(b);
        handle(shoot(game, invader.id, i));
      });
      return b;
    });
    if (hasCorrect) {
      const pass = h(
        'button',
        { class: 'pass', attrs: { type: 'button', title: t('play.letPassLabel') }, on: { click: () => handle(letPass(game, invader.id)) } },
        icon('check'),
        h('span', { text: t('play.letPass') }),
        h('span', { class: 'visually-hidden', text: `: ${t('play.letPassLabel')}` }),
      );
      items.push(pass);
    }
    const words = h('div', { class: 'invader__words', attrs: { lang: 'es' } }, ...items.filter((b) => b.classList.contains('word')));
    const el = h(
      'div',
      { class: 'invader heft', attrs: { role: 'group', 'aria-label': t('play.sentenceLabel', { text: sentence.tokens.join(' ') }), 'data-lane': invader.lane, 'data-id': invader.id } },
      words,
      hasCorrect ? items[items.length - 1] : null,
    );
    board.insertBefore(el, shot);
    const view: CardView = { el, invader, items, height: el.offsetHeight };
    cards.set(invader.id, view);
    return view;
  }

  function markOk(b: HTMLButtonElement): void {
    b.classList.add('is-ok');
    if (!b.querySelector('.ico')) b.prepend(icon('check'));
  }

  function place(view: CardView): void {
    const travel = Math.max(0, boardHeight - view.height - groundHeight());
    view.el.style.transform = `translate3d(0, ${Math.round(view.invader.y * travel)}px, 0)`;
  }

  function groundHeight(): number {
    return (board.querySelector('.ground') as HTMLElement | null)?.offsetHeight ?? 0;
  }

  function measure(): void {
    boardHeight = board.clientHeight;
    for (const v of cards.values()) {
      v.height = v.el.offsetHeight;
      place(v);
    }
  }

  function aimAt(target: HTMLElement): void {
    const b = board.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    const x = r.left + r.width / 2 - b.left;
    chalk.style.transform = `translateX(${Math.round(x - chalk.offsetWidth / 2)}px)`;
  }

  function fireLine(target: HTMLElement, kind: 'hit' | 'miss'): void {
    if (reduced) return;
    const b = board.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    const c = chalk.getBoundingClientRect();
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', String(c.left + c.width / 2 - b.left));
    line.setAttribute('y1', String(c.top - b.top));
    line.setAttribute('x2', String(r.left + r.width / 2 - b.left));
    line.setAttribute('y2', String(r.bottom - b.top));
    line.setAttribute('class', `shot__line shot__line--${kind}`);
    shot.append(line);
    later(() => line.remove(), 260);
  }

  function later(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  }

  function retire(view: CardView, cls: string, ms: number): void {
    cards.delete(view.invader.id);
    const hadFocus = view.el.contains(document.activeElement);
    view.el.classList.add(cls, 'is-done');
    for (const b of view.items) b.disabled = true;
    if (hadFocus) focusNext();
    later(() => view.el.remove(), ms);
  }

  function lowestCard(): CardView | undefined {
    return [...cards.values()].sort((a, b) => b.invader.y - a.invader.y)[0];
  }

  function focusNext(): void {
    const next = lowestCard();
    if (next && keyboardMode) next.items[0]?.focus({ preventScroll: true });
    else board.focus({ preventScroll: true });
  }

  // ---------- Events from the engine ----------
  function handle(events: GameEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'spawn': {
          const view = buildCard(e.invader);
          place(view);
          const sentence = sentences[e.invader.item];
          if (sentence) ctx.announce(t('play.newSentence', { text: sentence.tokens.join(' ') }));
          const active = document.activeElement;
          if (keyboardMode && (active === board || active === document.body || active === null)) view.items[0]?.focus({ preventScroll: true });
          break;
        }
        case 'hit': {
          resolvedOrder.push(game.outcomes[e.invader.item] ?? 'clean');
          const view = cards.get(e.invader.id);
          const sentence = sentences[e.invader.item];
          if (view && sentence?.target) {
            const word = view.items[sentence.target.index];
            if (word) {
              fireLine(word, 'hit');
              word.classList.add('is-hit');
              word.append(h('span', { class: 'word__fix', text: fixedToken(sentence.target) }));
            }
            retire(view, 'is-hit', HIT_LINGER);
          }
          showBanner('success', t('feedback.hitTitle'), { item: e.invader.item, points: e.points });
          break;
        }
        case 'letThrough': {
          resolvedOrder.push(game.outcomes[e.invader.item] ?? 'clean');
          const view = cards.get(e.invader.id);
          if (view) retire(view, 'is-passed', PASS_LINGER);
          showBanner('success', e.landed ? t('feedback.landedCorrectTitle') : t('feedback.letThroughTitle'), { item: e.invader.item, points: e.points });
          break;
        }
        case 'wrong': {
          const view = cards.get(e.invader.id);
          const sentence = sentences[e.invader.item];
          const category = set.items[e.invader.item]?.category;
          const hint = e.triesOnSentence >= 2 ? hintFor(t, category) : undefined;
          if (view && e.token !== null) {
            const word = view.items[e.token];
            if (word) {
              fireLine(word, 'miss');
              markOk(word);
              replayClass(word, 'is-nudged');
            }
          } else if (view) replayClass(view.el, 'is-nudged');
          const word = e.token !== null ? sentence?.tokens[e.token] ?? '' : '';
          const text =
            e.reason === 'correctWord' ? t('feedback.wrongWord', { word }) : e.reason === 'sentenceIsCorrect' ? t('feedback.sentenceIsCorrect') : t('feedback.hasError');
          showBanner('warning', text, hint ? { hint } : {});
          break;
        }
        case 'landed': {
          resolvedOrder.push(...(e.willReturn ? [] : (['missed'] as const)));
          const view = cards.get(e.invader.id);
          const sentence = sentences[e.invader.item];
          if (view && sentence?.target) {
            const word = view.items[sentence.target.index];
            if (word) {
              word.classList.add('is-hit');
              word.append(h('span', { class: 'word__fix', text: fixedToken(sentence.target) }));
            }
            retire(view, 'is-landed', LAND_LINGER);
          }
          showBanner('info', t('feedback.landedTitle'), { item: e.invader.item, ...(e.willReturn ? { note: t('feedback.landedReturn') } : {}) });
          break;
        }
        case 'over': {
          overTimer = window.setTimeout(() => {
            ctx.saveResult(set.id, summarize(game));
            ctx.go({ name: 'results', set, game });
          }, RESULTS_DELAY);
          break;
        }
      }
    }
    updateHud();
  }

  // ---------- Loop ----------
  function frame(now: number): void {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    if (game.phase === 'playing') {
      handle(step(game, dt));
      for (const v of cards.values()) place(v);
    }
    raf = requestAnimationFrame(frame);
  }

  function showPaused(paused: boolean): void {
    pausedLayer.hidden = !paused;
    board.classList.toggle('is-paused', paused);
    pauseLabel.textContent = paused ? t('play.resume') : t('play.pause');
    pauseIcon.replaceChildren(icon(paused ? 'play_arrow' : 'pause'));
  }

  function togglePause(): void {
    if (game.phase === 'over') return;
    if (game.phase === 'paused') {
      resume(game);
      showPaused(false);
      focusNext();
    } else {
      pause(game);
      showPaused(true);
      pausedLayer.querySelector<HTMLButtonElement>('.paused__resume')?.focus();
    }
  }

  // ---------- Keyboard ----------
  function onKey(e: KeyboardEvent): void {
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, select')) return;
    // A single-letter shortcut only works while the focus is inside the game (WCAG 2.1.4), so
    // speech input or a stray key elsewhere on the page never pauses by accident.
    if ((e.key === 'p' || e.key === 'P') && target && el.contains(target)) {
      e.preventDefault();
      togglePause();
      return;
    }
    if (e.key === 'Escape' && game.phase === 'playing') {
      togglePause();
      return;
    }
    if (e.key === 'Tab') keyboardMode = true;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) || game.phase !== 'playing') return;
    keyboardMode = true;
    e.preventDefault();
    const ordered = [...cards.values()].sort((a, b) => b.invader.y - a.invader.y);
    const current = ordered.findIndex((c) => c.el.contains(document.activeElement));
    if (current === -1) {
      ordered[0]?.items[0]?.focus({ preventScroll: true });
      return;
    }
    const card = ordered[current];
    if (!card) return;
    const index = card.items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const delta = e.key === 'ArrowLeft' ? -1 : 1;
      const next = (index + delta + card.items.length) % card.items.length;
      card.items[next]?.focus({ preventScroll: true });
    } else {
      const other = ordered[(current + (e.key === 'ArrowDown' ? -1 : 1) + ordered.length) % ordered.length];
      other?.items[Math.min(Math.max(index, 0), other.items.length - 1)]?.focus({ preventScroll: true });
    }
  }

  const onPointer = (): void => {
    keyboardMode = false;
  };
  const onFocus = (e: FocusEvent): void => {
    const target = e.target as HTMLElement;
    if (target.matches('.word, .pass')) aimAt(target);
  };
  const onVisibility = (): void => {
    if (document.hidden && game.phase === 'playing') togglePause();
  };

  const resize = new ResizeObserver(measure);
  resize.observe(board);
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', onPointer, true);
  document.addEventListener('visibilitychange', onVisibility);
  board.addEventListener('focusin', onFocus);

  // Rebuild after a language switch: the game state survives, the DOM is new.
  queueMicrotask(() => {
    measure();
    for (const inv of game.invaders) place(buildCard(inv));
    if (game.phase === 'paused') showPaused(true);
    if (game.phase === 'over') {
      ctx.saveResult(set.id, summarize(game));
      ctx.go({ name: 'results', set, game });
      return;
    }
    updateHud();
    raf = requestAnimationFrame(frame);
  });

  return {
    el,
    title,
    destroy() {
      cancelAnimationFrame(raf);
      window.clearTimeout(overTimer);
      for (const id of timers) window.clearTimeout(id);
      resize.disconnect();
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
