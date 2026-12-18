/** End of a level (stars, every task with its result) and end of an endless run. */
import { STARTER_LEVELS, localize } from '../logic/levels.ts';
import { HUNT_LEVELS, startHunt } from '../logic/mistakes.ts';
import { eq } from '../logic/parse.ts';
import { startEndless, startLevel } from '../logic/runs.ts';
import { current, levelStars, steps } from '../logic/session.ts';
import type { Ctx, Screen, View } from './context.ts';
import { button, h } from './dom.ts';
import { renderEquation } from './math.ts';
import { progressCard } from './progress-card.ts';
import { levelTitle, stars } from './texts.ts';

export function renderResults(ctx: Ctx, screen: Extract<Screen, { name: 'results' }>): View {
  const { t } = ctx;
  const title = levelTitle(screen.level, ctx.lng);
  const total = levelStars(screen.stars);
  const i = STARTER_LEVELS.findIndex((l) => l.id === screen.level.id);
  const next = i >= 0 ? STARTER_LEVELS[i + 1] : undefined;

  const review = h(
    'ol',
    { class: 'review' },
    ...screen.tasks.map((task, n) => {
      const s = screen.stars[n] ?? 1;
      return h(
        'li',
        { class: 'review__item' },
        h('p', { class: 'review__head' }, h('span', { text: t('results.task', { n: n + 1 }) }), stars(s, t('results.taskStars', { count: s }))),
        h('p', { class: 'review__eq' }, renderEquation(task.lines[0]?.eq ?? current(task), t)),
        h('p', { class: 'review__eq review__eq--result' }, renderEquation(current(task), t)),
        h('p', { class: 'muted small', text: t('results.stepsOf', { count: steps(task), par: task.par }) }),
      );
    }),
  );

  const el = h(
    'div',
    { class: 'results' },
    h(
      'section',
      { class: 'results__head' },
      h('p', { class: 'stamp', attrs: { 'aria-hidden': 'true' }, text: t('results.stamp') }),
      h('h1', { text: t('results.title', { title }), attrs: { tabindex: -1 } }),
      stars(total, t('results.stars', { count: total }), true),
      h('p', { class: 'lead', text: t(`results.verdict${total}`) }),
      h(
        'div',
        { class: 'row' },
        next ? button({ variant: 'play', label: t('results.next'), icon: 'arrow_forward', onClick: () => ctx.go({ name: 'play', run: startLevel(next) }) }) : null,
        button({ variant: next ? 'tonal' : 'play', label: t('results.again'), icon: 'replay', onClick: () => ctx.go({ name: 'play', run: startLevel(screen.level) }) }),
        button({ variant: 'text', label: t('results.levels'), icon: 'arrow_back', onClick: () => ctx.go({ name: 'start' }) }),
      ),
    ),
    progressCard(ctx, { input: false, headingId: 'progress-title' }),
    h('section', { class: 'results__review', attrs: { 'aria-labelledby': 'review-title' } }, h('h2', { text: t('results.review'), attrs: { id: 'review-title' } }), review),
  );
  return { el, title: t('results.title', { title }) };
}

export function renderEndlessResults(ctx: Ctx, screen: Extract<Screen, { name: 'endless-results' }>): View {
  const { t } = ctx;
  const best = ctx.progress().endlessBest;
  const el = h(
    'div',
    { class: 'results' },
    h(
      'section',
      { class: 'results__head' },
      screen.solved > 0 ? h('p', { class: 'stamp', attrs: { 'aria-hidden': 'true' }, text: t('results.stamp') }) : null,
      h('h1', { text: t('results.endlessTitle'), attrs: { tabindex: -1 } }),
      h('dl', { class: 'stats' }, stat(t('results.solved'), screen.solved), stat(t('results.tier'), screen.tier), stat(t('results.best'), best)),
      h(
        'div',
        { class: 'row' },
        button({ variant: 'play', label: t('results.again'), icon: 'replay', onClick: () => ctx.go({ name: 'play', run: startEndless(Math.max(1, screen.tier - 1)) }) }),
        button({ variant: 'text', label: t('results.levels'), icon: 'arrow_back', onClick: () => ctx.go({ name: 'start' }) }),
      ),
    ),
    progressCard(ctx, { input: false, headingId: 'progress-title' }),
  );
  return { el, title: t('results.endlessTitle') };
}

function stat(label: string, value: number): HTMLElement {
  return h('div', { class: 'stat' }, h('dt', { text: label }), h('dd', { text: String(value) }));
}

export function renderHuntResults(ctx: Ctx, screen: Extract<Screen, { name: 'hunt-results' }>): View {
  const { t } = ctx;
  const title = localize(screen.level.title, ctx.lng);
  const total = levelStars(screen.stars);
  const i = HUNT_LEVELS.findIndex((l) => l.id === screen.level.id);
  const next = i >= 0 ? HUNT_LEVELS[i + 1] : undefined;
  const review = h(
    'ol',
    { class: 'review' },
    ...screen.level.items.map((item, n) => {
      const s = screen.stars[n] ?? 1;
      return h(
        'li',
        { class: 'review__item' },
        h('p', { class: 'review__head' }, h('span', { text: t('hunt.itemOf', { n: n + 1, total: screen.level.items.length }) }), stars(s, t('results.taskStars', { count: s }))),
        h('p', { class: 'review__eq review__eq--wrong' }, renderEquation(eq(item.lines[item.wrong]?.eq ?? item.fix), t)),
        h('p', { class: 'review__eq review__eq--result' }, renderEquation(eq(item.fix), t)),
        h('p', { class: 'muted small', text: t(`mistakes.${item.kind}`) }),
      );
    }),
  );
  const el = h(
    'div',
    { class: 'results' },
    h(
      'section',
      { class: 'results__head' },
      h('p', { class: 'stamp', attrs: { 'aria-hidden': 'true' }, text: t('results.stamp') }),
      h('h1', { text: t('results.title', { title }), attrs: { tabindex: -1 } }),
      stars(total, t('results.stars', { count: total }), true),
      h('p', { class: 'lead', text: t(`hunt.verdict${total}`) }),
      h(
        'div',
        { class: 'row' },
        next ? button({ variant: 'play', label: t('results.next'), icon: 'arrow_forward', onClick: () => ctx.go({ name: 'hunt', run: startHunt(next) }) }) : null,
        button({ variant: next ? 'tonal' : 'play', label: t('results.again'), icon: 'replay', onClick: () => ctx.go({ name: 'hunt', run: startHunt(screen.level) }) }),
        button({ variant: 'text', label: t('results.levels'), icon: 'arrow_back', onClick: () => ctx.go({ name: 'start' }) }),
      ),
    ),
    progressCard(ctx, { input: false, headingId: 'progress-title' }),
    h('section', { class: 'results__review', attrs: { 'aria-labelledby': 'review-title' } }, h('h2', { text: t('hunt.review'), attrs: { id: 'review-title' } }), review),
  );
  return { el, title: t('results.title', { title }) };
}
