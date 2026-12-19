/** Title screen: Waagi, the levels, endless mode, and teacher sets. */
import { createLegalLinks } from '@edu/game-sdk';
import { STARTER_LEVELS, localize, type Level } from '../logic/levels.ts';
import { HUNT_LEVELS, startHunt, type HuntLevel } from '../logic/mistakes.ts';
import { eq } from '../logic/parse.ts';
import { levelFromFile } from '../logic/sets.ts';
import type { Ctx, Screen, View } from './context.ts';
import { button, h, icon } from './dom.ts';
import { createMascot } from './mascot.ts';
import { renderEquation } from './math.ts';
import { progressCard } from './progress-card.ts';
import { startEndless, startLevel } from '../logic/runs.ts';
import { levelTitle, noticeBanner, stars } from './texts.ts';

export function renderStart(ctx: Ctx, screen: Extract<Screen, { name: 'start' }>): View {
  const { t } = ctx;
  const progress = ctx.progress();
  const recommended = STARTER_LEVELS.find((l) => !progress.levels[l.id])?.id ?? null;
  const play = (level: Level): void => ctx.go({ name: 'play', run: startLevel(level) });

  function levelCard(level: Level, n: number | null, onRemove?: () => void, onEdit?: () => void): HTMLElement {
    const title = levelTitle(level, ctx.lng);
    const best = progress.levels[level.id];
    const isNext = level.id === recommended;
    const first = level.tasks[0];
    const actions = h('div', { class: 'level__actions' });
    if (onEdit) actions.append(h('button', { class: 'icon-btn', attrs: { type: 'button', 'aria-label': t('start.edit', { title }), title: t('start.edit', { title }) }, on: { click: onEdit } }, icon('edit')));
    if (onRemove) actions.append(h('button', { class: 'icon-btn', attrs: { type: 'button', 'aria-label': t('start.remove', { title }), title: t('start.remove', { title }) }, on: { click: onRemove } }, icon('delete')));
    actions.append(
      button({ variant: isNext ? 'play' : 'tonal', label: t('start.play'), icon: 'play_arrow', onClick: () => play(level), attrs: { 'aria-label': t('start.playLevel', { title }) } }),
    );
    return h(
      'li',
      { class: `level heft ${isNext ? 'level--next' : ''}`.trim(), attrs: { 'data-level': level.id } },
      h(
        'p',
        { class: 'level__kicker' },
        n === null ? null : h('span', { class: 'level__num', text: t('start.levelN', { n }) }),
        level.grade ? h('span', { class: 'level__grade', text: t(`start.grade${level.grade}`) }) : null,
      ),
      h('h3', { class: 'level__title', text: title }),
      localize(level.blurb, ctx.lng) ? h('p', { class: 'level__blurb', text: localize(level.blurb, ctx.lng) }) : null,
      first ? h('p', { class: 'level__sample' }, renderEquation(eq(first.eq), t)) : null,
      h('p', { class: 'level__meta' }, h('span', { text: t('start.tasks', { count: level.tasks.length }) }), best ? stars(best, t('start.best', { stars: best })) : null),
      actions,
    );
  }

  function huntCard(level: HuntLevel): HTMLElement {
    const title = localize(level.title, ctx.lng);
    const best = progress.levels[level.id];
    const first = level.items[0]?.lines[0];
    return h(
      'li',
      { class: 'level heft level--hunt', attrs: { 'data-hunt': level.id } },
      h('p', { class: 'level__kicker' }, h('span', { class: 'level__grade', text: t(`start.grade${level.grade}`) })),
      h('h3', { class: 'level__title', text: title }),
      h('p', { class: 'level__blurb', text: localize(level.blurb, ctx.lng) }),
      first ? h('p', { class: 'level__sample' }, renderEquation(eq(first.eq), t)) : null,
      h('p', { class: 'level__meta' }, h('span', { text: t('start.huntItems', { count: level.items.length }) }), best ? stars(best, t('start.best', { stars: best })) : null),
      h(
        'div',
        { class: 'level__actions' },
        button({ variant: 'tonal', label: t('start.play'), icon: 'play_arrow', onClick: () => ctx.go({ name: 'hunt', run: startHunt(level) }), attrs: { 'aria-label': t('start.playLevel', { title }) } }),
      ),
    );
  }

  const custom = ctx.customSets();
  const shared = ctx.sharedSetId ? custom.find((s) => s.id === ctx.sharedSetId) : undefined;
  const sharedLevel = shared ? levelFromFile(shared.file, shared.id) : null;

  const mascot = createMascot();
  mascot.setMood('happy');

  const el = h(
    'div',
    { class: 'start' },
    h(
      'section',
      { class: 'hero' },
      h(
        'div',
        { class: 'hero__text' },
        h('p', { class: 'kicker', text: t('start.eyebrow') }),
        h('h1', { text: t('start.title'), attrs: { tabindex: -1 } }),
        h('p', { class: 'lead', text: t('start.pitch') }),
        h('p', { class: 'how' }, icon('keyboard'), h('span', { text: t('start.how') })),
      ),
      h(
        'div',
        { class: 'hero__demo', attrs: { 'aria-hidden': 'true' } },
        mascot.el,
        h(
          'div',
          { class: 'demo-sheet' },
          h('div', { class: 'demo-line' }, renderEquation(eq('2x + 3 = 11'), t), h('span', { class: 'm-opnote' }, h('span', { class: 'm-bar', text: '|' }), h('span', { text: '− 3' }))),
          h('div', { class: 'demo-line' }, renderEquation(eq('2x = 8'), t), h('span', { class: 'm-opnote' }, h('span', { class: 'm-bar', text: '|' }), h('span', { text: `${t('ops.divSymbol')} 2` }))),
          h('div', { class: 'demo-line demo-line--done' }, renderEquation(eq('x = 4'), t)),
        ),
      ),
    ),
    screen.notice ? noticeBanner(screen.notice) : null,
    sharedLevel
      ? h(
          'section',
          { class: 'shared heft', attrs: { 'aria-labelledby': 'shared-title' } },
          h('h2', { text: t('start.sharedTitle'), attrs: { id: 'shared-title' } }),
          h('p', { text: t('start.sharedLoaded', { title: levelTitle(sharedLevel, ctx.lng) }) }),
          button({ variant: 'play', label: t('start.play'), icon: 'play_arrow', onClick: () => play(sharedLevel), attrs: { 'aria-label': t('start.playLevel', { title: levelTitle(sharedLevel, ctx.lng) }) } }),
        )
      : null,
    progressCard(ctx, { input: true, headingId: 'progress-title' }),
    h(
      'section',
      { class: 'levels', attrs: { 'aria-labelledby': 'levels-title' } },
      h('h2', { text: t('start.levelsTitle'), attrs: { id: 'levels-title' } }),
      h('ol', { class: 'level-grid' }, ...STARTER_LEVELS.map((l, i) => levelCard(l, i + 1))),
    ),
    h(
      'section',
      { class: 'hunt-levels', attrs: { 'aria-labelledby': 'hunt-title' } },
      h('h2', { text: t('start.huntTitle'), attrs: { id: 'hunt-title' } }),
      h('p', { class: 'lead', text: t('start.huntText') }),
      h('ul', { class: 'level-grid' }, ...HUNT_LEVELS.map(huntCard)),
    ),
    h(
      'section',
      { class: 'endless heft', attrs: { 'aria-labelledby': 'endless-title' } },
      h('h2', { text: t('start.endlessTitle'), attrs: { id: 'endless-title' } }),
      h('p', { text: t('start.endlessText') }),
      h(
        'div',
        { class: 'row' },
        button({ variant: 'tonal', label: t('start.endlessEquations'), icon: 'all_inclusive', onClick: () => ctx.go({ name: 'play', run: startEndless(1) }) }),
        button({ variant: 'tonal', label: t('start.endlessFormulas'), icon: 'all_inclusive', onClick: () => ctx.go({ name: 'play', run: startEndless(7) }) }),
      ),
    ),
    h(
      'section',
      { class: 'custom', attrs: { 'aria-labelledby': 'custom-title' } },
      h('h2', { text: t('start.customTitle'), attrs: { id: 'custom-title' } }),
      custom.length > 0
        ? h(
            'ul',
            { class: 'level-grid' },
            ...custom.map((s) =>
              levelCard(
                levelFromFile(s.file, s.id),
                null,
                () => {
                  ctx.removeCustomSet(s.id);
                  ctx.go({ name: 'start' });
                },
                () => ctx.go({ name: 'editor', setId: s.id }),
              ),
            ),
          )
        : h('p', { class: 'muted', text: t('start.customEmpty') }),
      h('div', { class: 'row' }, button({ variant: 'outlined', label: t('start.create'), icon: 'school', onClick: () => ctx.go({ name: 'editor', setId: null }) })),
      h('p', { class: 'muted small', text: t('start.teacherHint') }),
    ),
    h('p', { class: 'muted small session-note', text: t('start.sessionNote') }),
    // Impressum and Datenschutz live on the portal, two folders up (dist/games/<id>/ → dist/).
    createLegalLinks({ lng: ctx.lng, depth: 2, labels: { nav: t('chrome.legal'), imprint: t('chrome.imprint'), privacy: t('chrome.privacy') } }),
  );

  return { el, title: t('start.title') };
}
