/** End of a timetable: how it went, the level now, and the forms to look at once more. */
import { regionOnTrip } from '../logic/adaptive.ts';
import type { Task } from '../logic/content/index.ts';
import type { Ctx, Screen, View } from './context.ts';
import { button, h, icon } from './dom.ts';
import { progressCard } from './progress-card.ts';
import { ruleText } from './texts.ts';

export function renderResults(ctx: Ctx, screen: Extract<Screen, { name: 'results' }>): View {
  const { t } = ctx;
  const { summary, progress, topic } = screen;

  const list = (tasks: Task[], kind: 'solid' | 'practise'): HTMLElement =>
    h(
      'ul',
      { class: `review review--${kind}` },
      ...tasks.map((task) =>
        h(
          'li',
          { class: 'review__item' },
          icon(kind === 'solid' ? 'check_circle' : 'lightbulb'),
          h(
            'div',
            {},
            h('p', { class: 'review__form', attrs: { lang: 'es' } }, h('span', { text: task.cue.replaceAll('___', '…') }), ' → ', h('b', { text: task.answer })),
            kind === 'practise' ? h('p', { class: 'rule', text: ruleText(t, task.rule) }) : null,
          ),
        ),
      ),
    );

  const el = h(
    'div',
    { class: 'results' },
    h(
      'section',
      { class: 'results__head' },
      h('p', { class: 'ticket', attrs: { 'aria-hidden': 'true' } }, h('span', { text: t(`topic.${topic}.title`) }), h('span', { text: t(`region.${regionOnTrip(progress.lang, progress.timetables)}`) })),
      h('h1', { text: t('results.title'), attrs: { tabindex: -1 } }),
      h('p', { class: 'lead', text: t('results.firstTry', { count: summary.firstTry, total: summary.total }) }),
      h('p', { text: t('results.levelNow', { level: progress.lang, region: t(`region.${regionOnTrip(progress.lang, progress.timetables)}`) }) }),
      h(
        'div',
        { class: 'row' },
        button({ variant: 'play', label: t('results.continue'), icon: 'arrow_forward', onClick: () => ctx.go({ name: 'play', topic, carry: summary.again }) }),
        button({ variant: 'text', label: t('results.leave'), icon: 'arrow_back', onClick: () => ctx.go({ name: 'start' }) }),
      ),
      h('p', { class: 'muted small', text: t('results.note') }),
    ),
    h(
      'section',
      { class: 'results__lists' },
      h(
        'div',
        { class: 'results__col' },
        h('h2', { text: t('results.practise') }),
        summary.practise.length > 0 ? list(summary.practise, 'practise') : h('p', { class: 'muted', text: t('results.nothing') }),
      ),
      summary.solid.length > 0 ? h('div', { class: 'results__col' }, h('h2', { text: t('results.solid') }), list(summary.solid, 'solid')) : null,
    ),
    progressCard(ctx, { input: false, headingId: 'progress-title' }),
  );

  return { el, title: t('results.title') };
}
