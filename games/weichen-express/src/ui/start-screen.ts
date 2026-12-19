/** Title screen: pitch, a picture of the line, the three topics and the two settings. */
import { regionOnTrip } from '../logic/adaptive.ts';
import { isCouplingTopic, TOPIC_IDS, type TopicId } from '../logic/content/index.ts';
import { addTrain, createEngine, step } from '../logic/engine.ts';
import { layoutsWith } from '../logic/layouts.ts';
import { START_LEVELS } from '../logic/progress.ts';
import { buildScenery } from '../logic/scenery.ts';
import { createAmbient } from '../render/ambient.ts';
import { createMotionView } from '../render/motion.ts';
import { createHerd, stepHerd } from '../logic/critters.ts';
import { createCritterView } from '../render/critters.ts';
import { PALETTES } from '../render/palette.ts';
import { createTrainView } from '../render/trains.ts';
import { lookFor } from '../render/seasons.ts';
import { renderWorld } from '../render/world.ts';
import { currentSeason } from './season.ts';
import type { Ctx, View } from './context.ts';
import { button, h, icon, prefersReducedMotion } from './dom.ts';
import { progressCard } from './progress-card.ts';

export function renderStart(ctx: Ctx, notice?: string): View {
  const { t } = ctx;
  const progress = ctx.progress();

  const hero = heroPicture();
  const play = (topic: TopicId): void => ctx.go({ name: 'play', topic });

  const topicCard = (id: TopicId): HTMLElement => {
    const p = progress[id];
    const level = p?.lang ?? ctx.settings.startLevel;
    const title = t(`topic.${id}.title`);
    // Coupling wagons (word order) unlocks from level 3, as planned in the concept.
    const locked = isCouplingTopic(id) && !p && ctx.settings.startLevel < 3 && !Object.values(progress).some((x) => (x?.lang ?? 0) >= 3);
    return h(
      'li',
      { class: 'topic heft', attrs: { 'data-topic': id } },
      h('span', { class: 'topic__region', text: t(`region.${regionOnTrip(level, p?.timetables ?? 0)}`) }),
      h('h3', { class: 'topic__title', text: title }),
      h('p', { class: 'topic__example', text: t(`topic.${id}.example`), attrs: { lang: 'es' } }),
      h(
        'p',
        { class: 'topic__meta' },
        h('span', { class: 'badge', text: locked ? t('coupling.lockedBadge') : t('start.level', { level }) }),
        p ? h('span', { class: 'muted small', text: t('start.timetables', { count: p.timetables }) }) : null,
      ),
      locked
        ? h('p', { class: 'topic__locked muted small', attrs: { id: `locked-${id}` } }, icon('info'), h('span', { text: t('coupling.locked') }))
        : null,
      button({
        variant: 'play',
        label: locked ? t('coupling.tryAnyway') : t('start.play'),
        icon: 'play_arrow',
        // Recommended from level 3, but never blocked: a student who is curious may always try it.
        onClick: () => play(id),
        attrs: { 'aria-label': locked ? t('coupling.tryTopic', { title }) : t('start.playTopic', { title }), ...(locked ? { 'aria-describedby': `locked-${id}` } : {}) },
      }),
    );
  };

  const calm = h('input', {
    attrs: { type: 'checkbox', role: 'switch', id: 'calm', checked: ctx.settings.calm, 'aria-describedby': 'calm-hint' },
    on: { change: () => ctx.saveSettings({ ...ctx.settings, calm: calm.checked }) },
  });
  calm.checked = ctx.settings.calm;

  const startLevel = h(
    'fieldset',
    { class: 'field field--level' },
    h('legend', { class: 'visually-hidden', text: t('start.startLevel') }),
    h(
      'div',
      { class: 'seg seg--radio' },
      ...START_LEVELS.map((value) => {
        const input = h('input', {
          attrs: { type: 'radio', name: 'start-level', value, id: `start-${value}`, checked: value === ctx.settings.startLevel },
          on: {
            change: () => {
              ctx.saveSettings({ ...ctx.settings, startLevel: value });
              ctx.go({ name: 'start' });
              document.getElementById(`start-${value}`)?.focus();
            },
          },
        });
        input.checked = value === ctx.settings.startLevel;
        return h('label', { attrs: { for: `start-${value}` } }, input, h('span', { text: t(`start.startLevels.${value}`) }));
      }),
    ),
    h('p', { class: 'muted small', text: t('start.startLevelHint') }),
  );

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
      hero.el,
    ),
    notice ? h('p', { class: 'notice', attrs: { role: 'status' } }, icon('check_circle'), h('span', { text: notice })) : null,
    // First choice: where the student starts. Easy to miss further down, so it comes before the topics.
    h(
      'section',
      { class: 'level-choice', attrs: { 'aria-labelledby': 'level-title' } },
      h('h2', { text: t('start.startLevel'), attrs: { id: 'level-title' } }),
      startLevel,
    ),
    h(
      'section',
      { class: 'topics', attrs: { 'aria-labelledby': 'topics-title' } },
      h('h2', { text: t('start.topicsTitle'), attrs: { id: 'topics-title' } }),
      h('ul', { class: 'topic-grid' }, ...TOPIC_IDS.map(topicCard)),
    ),
    h(
      'section',
      { class: 'settings', attrs: { 'aria-labelledby': 'settings-title' } },
      h('h2', { text: t('start.settingsTitle'), attrs: { id: 'settings-title' } }),
      h(
        'div',
        { class: 'field' },
        h('label', { class: 'switch', attrs: { for: 'calm' } }, calm, h('span', { class: 'switch__track', attrs: { 'aria-hidden': 'true' } }), h('span', { text: t('start.calm') })),
        h('p', { class: 'muted small', text: t('start.calmHint'), attrs: { id: 'calm-hint' } }),
      ),
    ),
    progressCard(ctx, { input: true, headingId: 'progress-title' }),
    h('p', { class: 'muted small session-note', text: t('start.sessionNote') }),
  );

  return { el, title: t('start.title'), destroy: hero.stop };
}

/** A still from the game: a fork with a train about to reach the switch, in the colours of the season. */
function heroPicture(): { el: HTMLElement; stop(): void } {
  const layout = layoutsWith(3)[0];
  const wrap = h('div', { class: 'hero__art', attrs: { 'aria-hidden': 'true' } });
  let raf = 0;
  const result = { el: wrap, stop: () => cancelAnimationFrame(raf) };
  if (!layout) return result;
  const season = currentSeason();
  // In winter the hero shows the snowy meseta; the rest of the year the orange groves of Andalucía.
  const region = season.name === 'winter' ? 'castilla' : 'andalucia';
  const scenery = buildScenery(layout, region, 7);
  const world = h('canvas', { class: 'pixel' });
  const ambientCanvas = h('canvas', { class: 'pixel' });
  const motionCanvas = h('canvas', { class: 'pixel' });
  const critterCanvas = h('canvas', { class: 'pixel' });
  const trains = h('canvas', { class: 'pixel' });
  wrap.append(world, motionCanvas, ambientCanvas, critterCanvas, trains);
  try {
    renderWorld(layout, scenery, world, season);
    const engine = createEngine(layout, {});
    addTrain(engine, 0, 0);
    for (let i = 0; i < 20; i++) step(engine, 0.1, 30);
    createTrainView(trains, layout, scenery).draw(engine, { highlight: engine.trains[0] ?? null, reducedMotion: true, dt: 0, locked: new Set() });
    const motion = createMotionView(motionCanvas, scenery);
    motion.draw(0, true);
    const herd = createHerd(scenery);
    const critters = createCritterView(critterCanvas, layout.width, layout.height);
    critters.draw(herd);
    if (!prefersReducedMotion()) {
      const ambient = createAmbient(world, ambientCanvas, PALETTES[region], lookFor(season, region).fall);
      let last = 0;
      const loop = (now: number): void => {
        const dt = last === 0 ? 0 : Math.min(0.1, (now - last) / 1000);
        ambient.draw(dt);
        motion.draw(dt, false);
        stepHerd(herd, dt);
        critters.draw(herd);
        last = now;
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
  } catch {
    // Canvas not available (e.g. a very old browser): the picture is decoration only.
  }
  return result;
}
