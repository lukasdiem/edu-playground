/**
 * The shunting yard ("Satzbau"): the meaning of a sentence on top, the yard in the middle with a
 * button on every wagon, feedback and departure at the bottom. Tap wagons in order to couple them
 * behind the engine; tap a coupled wagon to send it (and the ones behind it) back to its siding.
 */
import { createSkill } from '../logic/adaptive.ts';
import type { Group } from '../logic/content/index.ts';
import { rightOrders } from '../logic/content/satzbau.ts';
import {
  advance,
  canDepart,
  couple,
  createCoupling,
  departYard,
  enginePose,
  needed,
  nextSentence,
  textsOf,
  totalSentences,
  uncouple,
  wagonPose,
  yardLayout,
  type CouplingSession,
  type Wagon,
} from '../logic/coupling.ts';
import type { Pose } from '../logic/geometry.ts';
import type { Orientation } from '../logic/network.ts';
import { buildScenery } from '../logic/scenery.ts';
import { createHerd, stepHerd, tapHerd } from '../logic/critters.ts';
import { createAmbient } from '../render/ambient.ts';
import { createMotionView } from '../render/motion.ts';
import { createCritterView } from '../render/critters.ts';
import { PALETTES } from '../render/palette.ts';
import { lookFor } from '../render/seasons.ts';
import { renderWorld } from '../render/world.ts';
import { createYardView, type YardItem } from '../render/yard.ts';
import type { Ctx, View } from './context.ts';
import { button, h, icon, keepTextInside, prefersReducedMotion, replayClass } from './dom.ts';
import { currentSeason } from './season.ts';
import { ruleText } from './texts.ts';

/** Seconds a wagon takes to roll to its new place. */
const ROLL = 0.35;
/** World pixels per second when the finished train leaves. */
const LEAVE_SPEED = 70;

/**
 * The meaning of a sentence in the UI language. The key is built from the sentence id, which the typed
 * keys cannot see; tests/unit/coupling.test.ts checks that every sentence has it in German and English.
 */
function meaning(t: Ctx['t'], id: string): string {
  return t(`satzbau.${id}` as 'satzbau.ana-manzana');
}

function newSeed(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] ?? 1;
}

function currentOrientation(): Orientation {
  return window.innerHeight > window.innerWidth * 1.1 ? 'portrait' : 'landscape';
}

export interface CouplingScreen {
  session?: CouplingSession;
  carry?: readonly Group[];
}

export function renderCoupling(ctx: Ctx, screen: CouplingScreen): View {
  const { t } = ctx;
  const progress = ctx.progress().satzbau;
  if (!screen.session) {
    screen.session = createCoupling({
      skill: progress ? createSkill(progress.lang, 1) : createSkill(ctx.settings.startLevel, 1),
      seed: newSeed(),
      season: currentSeason(),
      timetables: progress?.timetables ?? 0,
      ...(screen.carry ? { carry: screen.carry } : {}),
    });
  }
  const s = screen.session;
  const layout = yardLayout(currentOrientation());
  const reduced = prefersReducedMotion();

  // ---------- Top bar: what the sentence means ----------
  const statusText = h('p', { class: 'game__status' });
  const cueBox = h('p', { class: 'game__cue' });
  const pauseBtn = h('button', { class: 'game-btn', attrs: { type: 'button', 'aria-label': t('play.pause'), title: t('play.pause') }, on: { click: () => pause() } }, icon('pause'));
  const cargoBox = h('div', { class: 'game__cargo' }, statusText, h('div', { class: 'game__cueline' }, cueBox));
  const top = h(
    'div',
    { class: 'game__top' },
    h('h1', { class: 'visually-hidden', text: t('topic.satzbau.title'), attrs: { tabindex: -1 } }),
    cargoBox,
    h('div', { class: 'game__buttons' }, pauseBtn),
  );

  // ---------- Stage ----------
  const scenery = buildScenery(layout, s.region, s.seed);
  const worldCanvas = h('canvas', { class: 'pixel stage__layer' });
  const ambientCanvas = h('canvas', { class: 'pixel stage__layer' });
  const motionCanvas = h('canvas', { class: 'pixel stage__layer' });
  const critterCanvas = h('canvas', { class: 'pixel stage__layer' });
  const yardCanvas = h('canvas', { class: 'pixel stage__layer' });
  renderWorld(layout, scenery, worldCanvas, s.season);
  const ambient = reduced ? null : createAmbient(worldCanvas, ambientCanvas, PALETTES[s.region], lookFor(s.season, s.region).fall);
  const motion = createMotionView(motionCanvas, scenery);
  const herd = createHerd(scenery);
  const critterView = createCritterView(critterCanvas, layout.width, layout.height);
  const yardView = createYardView(yardCanvas, layout, s.region);
  const wagonLayer = h('div', { class: 'wagons', attrs: { role: 'group', 'aria-label': t('coupling.yard') } });
  const overlay = h('div', { class: 'overlay' }, wagonLayer);
  const stage = h(
    'div',
    { class: `stage stage--${layout.orientation} stage--yard region-${s.region}`, attrs: { 'data-orientation': layout.orientation } },
    worldCanvas,
    motionCanvas,
    ambientCanvas,
    critterCanvas,
    yardCanvas,
    overlay,
  );
  overlay.addEventListener('click', (e) => {
    if (paused || (e.target as HTMLElement).closest('button')) return;
    const r = stage.getBoundingClientRect();
    tapHerd(herd, ((e.clientX - r.left) / r.width) * layout.width, ((e.clientY - r.top) / r.height) * layout.height);
  });
  const stageWrap = h('section', { class: 'stage-wrap', attrs: { 'aria-label': t('coupling.title') } }, stage);

  // ---------- Bottom bar ----------
  const feedback = h('div', { class: 'feedback', attrs: { 'data-kind': 'info' } });
  const departBtn = button({ variant: 'play', label: t('coupling.depart'), icon: 'arrow_forward', onClick: () => leave(), class: 'depart' });
  const bottom = h('div', { class: 'game__bottom' }, feedback, departBtn);
  const game = h('div', { class: 'game' }, top, stageWrap, bottom);

  // ---------- Pause dialog ----------
  const dialog = h(
    'dialog',
    { class: 'pause-dialog heft', attrs: { 'aria-labelledby': 'pause-title' } },
    h('h2', { text: t('play.paused'), attrs: { id: 'pause-title' } }),
    h('p', { text: t('play.pausedHint') }),
    h(
      'div',
      { class: 'row' },
      button({ variant: 'play', label: t('play.resume'), icon: 'play_arrow', onClick: () => resume() }),
      button({ variant: 'text', label: t('play.quit'), icon: 'arrow_back', onClick: () => quit() }),
    ),
  );
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    resume();
  });
  const el = h('div', { class: 'play play--yard', attrs: { 'data-topic': 'satzbau' } }, game, dialog);

  // ---------- State ----------
  let paused = false;
  let destroyed = false;
  let raf = 0;
  let last = 0;
  /** Set while the finished train rolls out or the right order is shown: input waits. */
  let leaving: { pushed: number; then: 'next' | 'wait' } | null = null;
  const shown = new Map<number, { from: Pose; to: Pose; t: number }>();
  const buttons = new Map<number, HTMLButtonElement>();
  let builtFor = -1;

  function showFeedback(kind: 'success' | 'warning' | 'info', parts: string[], spanish: number[] = []): void {
    feedback.dataset.kind = kind;
    feedback.replaceChildren(
      icon(kind === 'success' ? 'check_circle' : kind === 'warning' ? 'error' : 'info'),
      h(
        'p',
        { class: 'feedback__body' },
        ...parts.flatMap((p, i) => [i > 0 ? ' ' : '', h('span', { text: p, class: i === 0 ? 'feedback__title' : '', attrs: spanish.includes(i) ? { lang: 'es' } : {} })]),
      ),
    );
    if (!reduced) replayClass(feedback, 'is-new');
    ctx.announce(parts.join(' '));
  }

  function hud(): void {
    const y = s.yard;
    statusText.textContent = [t('coupling.status', { n: y?.number ?? s.started, total: totalSentences(s) }), t('play.level', { level: s.skill.lang }), t(`region.${s.region}`)]
      .concat(y?.attempt === 2 ? [t('play.again')] : [])
      .join(' · ');
    if (y) cueBox.replaceChildren(h('span', { class: 'game__task', text: t('coupling.task') }), ' ', h('span', { text: meaning(t, y.sentence.id) }));
  }

  /** New buttons for a new sentence. */
  function build(): void {
    const y = s.yard;
    if (!y || builtFor === y.number * 10 + y.attempt) return;
    builtFor = y.number * 10 + y.attempt;
    if (y.attempt === 2) return;
    buttons.clear();
    shown.clear();
    wagonLayer.replaceChildren(
      ...y.wagons.map((w) => {
        const action = h('span', { class: 'visually-hidden', attrs: { lang: ctx.lng } });
        const b = h('button', { class: 'wagon', attrs: { type: 'button', lang: 'es', 'data-word': w.text }, on: { click: () => tap(w) } }, h('span', { class: 'wagon__word', text: w.text }), action);
        buttons.set(w.id, b);
        return b;
      }),
    );
  }

  function place(): void {
    const y = s.yard;
    if (!y) return;
    const W = stage.clientWidth;
    const k = W / layout.width || 1;
    for (const w of y.wagons) {
      const b = buttons.get(w.id);
      if (!b) continue;
      const p = currentPose(w);
      const coupled = y.train.indexOf(w.id);
      b.style.left = `${Math.round(p.x * k)}px`;
      b.style.top = `${Math.round(p.y * k)}px`;
      b.classList.toggle('is-coupled', coupled >= 0);
      b.classList.toggle('is-wrong', y.wrongAt === w.id);
      const action = b.lastElementChild;
      const label = coupled >= 0 ? `, ${t('coupling.uncouple', { word: '' }).trim()} (${coupled + 1})` : `, ${t('coupling.couple', { word: '' }).trim()}`;
      if (action && action.textContent !== label) action.textContent = label;
      b.disabled = leaving !== null;
    }
    departBtn.disabled = leaving?.then === 'next' || (!leaving && !canDepart(y));
  }

  function targetPose(w: Wagon): Pose {
    const y = s.yard;
    return y ? wagonPose(layout, y, w, y.train.includes(w.id) ? (leaving?.pushed ?? 0) : 0) : { x: 0, y: 0, angle: 0 };
  }

  function currentPose(w: Wagon): Pose {
    const to = targetPose(w);
    const m = shown.get(w.id);
    if (!m || reduced) {
      shown.set(w.id, { from: to, to, t: 1 });
      return to;
    }
    if (m.to.x !== to.x || m.to.y !== to.y) {
      const now = lerp(m.from, m.to, ease(m.t));
      shown.set(w.id, { from: now, to, t: leaving ? 1 : 0 });
      return leaving ? to : now;
    }
    return lerp(m.from, m.to, ease(m.t));
  }

  function tap(w: Wagon): void {
    if (paused || leaving) return;
    const y = s.yard;
    if (!y) return;
    if (y.train.includes(w.id)) {
      const moved = uncouple(s, w.id);
      ctx.announce(t('coupling.uncoupled', { word: textsOf(y, moved).join(' · ') }));
    } else if (couple(s, w.id)) {
      const left = needed(y) - y.train.length;
      ctx.announce(`${t('coupling.coupled', { word: w.text, train: textsOf(y).join(' · ') })} ${left > 0 ? t('coupling.needed', { count: left }) : ''}`.trim());
    }
  }

  function leave(): void {
    if (paused) return;
    if (leaving?.then === 'wait') {
      leaving = null;
      next();
      return;
    }
    const y = s.yard;
    if (!y || leaving) return;
    const r = departYard(s);
    if (!r) return;
    const changes = r.changes.map((c) => t(`feedback.${c}`, { level: s.skill.lang }));
    if (r.type === 'right') {
      showFeedback('success', [t(r.result === 'first' ? 'coupling.correct' : 'coupling.correctSecond'), r.sentence, ...changes], [1]);
      leaving = { pushed: 0, then: 'next' };
    } else if (r.type === 'wrong') {
      showFeedback('warning', [t('coupling.wrong'), ...(r.decoy ? [t('coupling.decoy')] : []), ...changes]);
      hud();
    } else {
      // Second try wrong too: the wagons line up in the right order, and "Weiter" goes on.
      const order = rightOrders(y.sentence)[0] ?? [];
      y.train = order.map((text) => y.wagons.find((w) => w.text === text && !w.decoy)?.id ?? 0);
      showFeedback('warning', [t('coupling.missed'), r.sentence, ruleText(t, r.rule), ...changes], [1]);
      leaving = { pushed: 0, then: 'wait' };
      departBtn.querySelector('span')?.replaceChildren(t('play.next'));
    }
  }

  function next(): void {
    departBtn.querySelector('span')?.replaceChildren(t('coupling.depart'));
    const summary = nextSentence(s);
    if (summary) {
      stop();
      const before = ctx.progress().satzbau;
      const progressNow = { lang: s.skill.lang, track: 1, timetables: (before?.timetables ?? 0) + 1 };
      ctx.saveProgress('satzbau', progressNow);
      ctx.go({ name: 'results', topic: 'satzbau', summary, progress: progressNow });
      return;
    }
    build();
    hud();
    if (s.yard) ctx.announce(meaning(t, s.yard.sentence.id));
  }

  function frame(now: number): void {
    if (destroyed) return;
    const dt = last === 0 ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused) {
      advance(s, dt);
      for (const m of shown.values()) m.t = Math.min(1, m.t + dt / ROLL);
      if (leaving?.then === 'next') {
        leaving.pushed += dt * LEAVE_SPEED * (reduced ? 4 : 1);
        if (leaving.pushed > layout.width) {
          leaving = null;
          next();
          if (destroyed) return;
        }
      }
    }
    build();
    place();
    const y = s.yard;
    const items: YardItem[] = [{ kind: 'loco', pose: enginePose(layout, leaving?.then === 'next' ? leaving.pushed : 0) }];
    if (y) for (const w of y.wagons) items.push({ kind: 'wagon', pose: currentPose(w), wrong: y.wrongAt === w.id });
    yardView.draw(items);
    ambient?.draw(paused ? 0 : dt);
    motion.draw(paused ? 0 : dt, reduced);
    if (!paused) stepHerd(herd, dt, reduced);
    critterView.draw(herd);
    raf = requestAnimationFrame(frame);
  }

  function pause(): void {
    if (paused || destroyed) return;
    paused = true;
    if (!dialog.open) dialog.showModal();
  }

  function resume(): void {
    paused = false;
    last = 0;
    if (dialog.open) dialog.close();
    pauseBtn.focus();
  }

  function quit(): void {
    if (dialog.open) dialog.close();
    ctx.go({ name: 'start' });
  }

  function stop(): void {
    destroyed = true;
    cancelAnimationFrame(raf);
  }

  function fit(): void {
    // The frame depends on the window only: the cargo band and the feedback band have a fixed height
    // and their text shrinks to fit (keepTextInside), so the picture never changes size while playing.
    const topY = game.getBoundingClientRect().top + window.scrollY;
    game.style.height = `${Math.max(window.innerHeight - topY - 8, window.innerHeight * 0.6)}px`;
    const scale = Math.max(0.3, Math.min(stageWrap.clientWidth / layout.width, stageWrap.clientHeight / layout.height));
    stage.style.width = `${Math.floor(layout.width * scale)}px`;
    stage.style.aspectRatio = `${layout.width} / ${layout.height}`;
    stage.style.setProperty('--s', String(scale));
    topText.refit();
    bottomText.refit();
  }
  const topText = keepTextInside(cargoBox);
  const bottomText = keepTextInside(feedback);
  let lastW = 0;
  let lastH = 0;
  const ro = new ResizeObserver(() => {
    if (el.clientWidth !== lastW || window.innerHeight !== lastH) {
      lastW = el.clientWidth;
      lastH = window.innerHeight;
      fit();
    }
  });
  ro.observe(el);
  window.addEventListener('resize', fit);

  const onKey = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || dialog.open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      pause();
    } else if ((e.key === 'p' || e.key === 'P') && el.contains(document.activeElement) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      pause();
    }
  };
  document.addEventListener('keydown', onKey);
  const onVisibility = (): void => {
    if (document.hidden) pause();
  };
  document.addEventListener('visibilitychange', onVisibility);

  build();
  hud();
  showFeedback('info', [t(layout.orientation === 'portrait' ? 'coupling.readyPortrait' : 'coupling.ready')]);
  raf = requestAnimationFrame(frame);

  return {
    el,
    title: t('topic.satzbau.title'),
    destroy() {
      stop();
      ro.disconnect();
      topText.stop();
      bottomText.stop();
      window.removeEventListener('resize', fit);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}

function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function lerp(a: Pose, b: Pose, t: number): Pose {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: t < 0.5 ? a.angle : b.angle };
}
