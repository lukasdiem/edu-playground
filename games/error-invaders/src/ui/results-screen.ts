/** End of a level: a stamp, the numbers, and every correction once more to read through. */
import { summarize } from '../logic/engine.ts';
import { STARTER_LEVELS } from '../logic/levels.ts';
import { fixedToken } from '../logic/sentence.ts';
import { localize } from '../logic/sets.ts';
import type { Ctx, Screen, View } from './context.ts';
import { button, h, icon } from './dom.ts';
import { sentencesOf } from './play-screen.ts';
import { setTitle } from './texts.ts';

export function renderResults(ctx: Ctx, screen: Extract<Screen, { name: 'results' }>): View {
  const { t } = ctx;
  const { set, game } = screen;
  const summary = summarize(game);
  const sentences = sentencesOf(set);
  const title = setTitle(set, ctx.lng);
  const starterIndex = STARTER_LEVELS.findIndex((l) => l.id === set.id);
  const next = starterIndex >= 0 ? STARTER_LEVELS[starterIndex + 1] : undefined;

  const stat = (label: string, value: number): HTMLElement => h('div', { class: 'stat' }, h('dt', { text: label }), h('dd', { text: String(value) }));

  const review = h(
    'ol',
    { class: 'review' },
    ...sentences.map((s, i) => {
      const outcome = game.outcomes[i];
      const line = h('p', { class: 'correction', attrs: { lang: 'es' } });
      s.tokens.forEach((tok, j) => {
        if (j > 0) line.append(' ');
        if (s.target && j === s.target.index) line.append(h('s', { text: tok }), ' ', h('mark', { text: fixedToken(s.target) }));
        else line.append(tok);
      });
      const rule = localize(set.items[i]?.rule ?? '', ctx.lng);
      const badgeIcon = outcome === 'clean' ? 'check_circle' : outcome === 'helped' ? 'lightbulb' : 'flag';
      const badgeText = outcome === 'clean' ? t('results.clean') : outcome === 'helped' ? t('results.helped') : t('results.missed');
      return h(
        'li',
        { class: `review__item is-${outcome ?? 'missed'}` },
        h('span', { class: 'review__badge' }, icon(badgeIcon), h('span', { text: badgeText })),
        s.target ? line : h('p', { class: 'correction', attrs: { lang: 'es' } }, h('span', { text: s.tokens.join(' ') }), ' ', h('span', { class: 'badge', text: t('results.reviewCorrect') })),
        h('p', { class: 'rule', text: rule || t('results.noRule') }),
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
      h(
        'p',
        { class: 'stars stars--big', attrs: { role: 'img', 'aria-label': t('results.stars', { stars: summary.stars }) } },
        ...[1, 2, 3].map((n) => icon(n <= summary.stars ? 'star_fill' : 'star', n <= summary.stars ? 'is-on' : '')),
      ),
      h(
        'dl',
        { class: 'stats' },
        stat(t('results.clean'), summary.clean),
        stat(t('results.helped'), summary.helped),
        stat(t('results.missed'), summary.missed),
        stat(t('results.bestStreak'), summary.bestStreak),
        stat(t('results.score'), summary.score),
      ),
      h(
        'div',
        { class: 'row' },
        next
          ? button({ variant: 'play', label: t('results.next'), icon: 'arrow_forward', onClick: () => ctx.go({ name: 'play', set: next }) })
          : null,
        button({ variant: next ? 'tonal' : 'play', label: t('results.again'), icon: 'replay', onClick: () => ctx.go({ name: 'play', set }) }),
        button({ variant: 'text', label: t('results.levels'), icon: 'arrow_back', onClick: () => ctx.go({ name: 'start' }) }),
      ),
    ),
    h('section', { class: 'results__review', attrs: { 'aria-labelledby': 'review-title' } }, h('h2', { text: t('results.review'), attrs: { id: 'review-title' } }), review),
  );

  return { el, title: t('results.title', { title }) };
}
