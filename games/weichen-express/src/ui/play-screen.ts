/**
 * The game: the pixel-art line in two stacked canvases, with real buttons and signs laid over it.
 * Every switch is a button over its lever sign; the console below shows the waiting train's cargo,
 * where the route leads, and the departure button.
 */
import { createSkill, type Change } from '../logic/adaptive.ts';
import { isLocked, poseOf, headingTo, type Train } from '../logic/engine.ts';
import { branchSide, stationsOf, switchesOf, type Orientation } from '../logic/network.ts';
import { buildScenery, type Scenery } from '../logic/scenery.ts';
import { createSession, departNow, labelOf, tick, toggleSwitch, totalTrains, type Cargo, type Session, type SessionEvent } from '../logic/session.ts';
import { createAmbient } from '../render/ambient.ts';
import { createHerd, stepHerd, tapHerd } from '../logic/critters.ts';
import { createCritterView } from '../render/critters.ts';
import { PALETTES } from '../render/palette.ts';
import { createTrainView, type TrainView } from '../render/trains.ts';
import { renderWorld } from '../render/world.ts';
import type { Ctx, Screen, View } from './context.ts';
import { button, h, icon, prefersReducedMotion, replayClass } from './dom.ts';
import { SPEEDS, type Speed } from '../logic/progress.ts';
import { hintText, ruleText } from './texts.ts';

/** Largest step the simulation takes at once, so a slow frame never teleports a train past a switch. */
const MAX_DT = 0.1;

function newSeed(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] ?? 1;
}

function currentOrientation(): Orientation {
  return window.innerHeight > window.innerWidth * 1.1 ? 'portrait' : 'landscape';
}

/** The cue with its gap as a visible blank (and a word for screen readers). */
function cueNode(cue: string, gapText: string): HTMLElement {
  const el = h('span', { class: 'cue', attrs: { lang: 'es' } });
  cue.split('___').forEach((part, i) => {
    if (i > 0) el.append(h('span', { class: 'gap' }, h('span', { class: 'visually-hidden', text: gapText })));
    if (part) el.append(part);
  });
  return el;
}

const spoken = (cue: string): string => cue.replaceAll('___', '…');

export function renderPlay(ctx: Ctx, screen: Extract<Screen, { name: 'play' }>): View {
  const { t } = ctx;
  const progress = ctx.progress()[screen.topic];
  if (!screen.session) {
    screen.session = createSession({
      topic: screen.topic,
      skill: progress ? createSkill(progress.lang, progress.track) : createSkill(ctx.settings.startLevel, 1),
      calm: ctx.settings.calm,
      orientation: currentOrientation(),
      seed: newSeed(),
      variant: progress?.timetables ?? 0,
    });
  }
  const s: Session = screen.session;
  const layout = s.layout;
  const scenery: Scenery = buildScenery(layout, s.region, s.seed);
  const vertical = layout.orientation === 'portrait';
  const reduced = prefersReducedMotion();

  // ---------- HUD ----------
  const levelText = h('span', { class: 'badge' });
  const countText = h('span', { class: 'hud__count' });
  const pauseBtn = button({ variant: 'tonal', label: t('play.pause'), icon: 'pause', onClick: () => pause(), class: 'hud__pause' });
  const fmt = new Intl.NumberFormat(ctx.lng, { maximumFractionDigits: 1 });
  let speed: Speed = ctx.settings.speed;
  const speedEl = h(
    'fieldset',
    { class: 'speed' },
    h('legend', { class: 'visually-hidden', text: t('play.speed') }),
    h('span', { class: 'speed__label', text: t('play.speed'), attrs: { 'aria-hidden': 'true' } }),
    h(
      'div',
      { class: 'seg seg--radio seg--small' },
      ...SPEEDS.map((value) => {
        const id = `speed-${String(value).replace('.', '-')}`;
        const input = h('input', {
          attrs: { type: 'radio', name: 'speed', value, id, checked: value === speed },
          on: {
            change: () => {
              speed = value;
              ctx.saveSettings({ ...ctx.settings, speed: value });
            },
          },
        });
        input.checked = value === speed;
        return h('label', { attrs: { for: id } }, input, h('span', { text: `${fmt.format(value)}×` }));
      }),
    ),
  );
  const hud = h(
    'div',
    { class: 'hud' },
    h('h1', { class: 'hud__title', text: t(`topic.${s.topic}.title`), attrs: { tabindex: -1 } }),
    h('p', { class: 'hud__meta' }, levelText, h('span', { class: 'muted', text: t(`region.${s.region}`) })),
    countText,
    h('div', { class: 'hud__controls' }, speedEl, pauseBtn),
  );

  // ---------- Stage ----------
  const worldCanvas = h('canvas', { class: 'pixel stage__layer' });
  const ambientCanvas = h('canvas', { class: 'pixel stage__layer' });
  const critterCanvas = h('canvas', { class: 'pixel stage__layer' });
  const trainCanvas = h('canvas', { class: 'pixel stage__layer' });
  renderWorld(layout, scenery, worldCanvas);
  const herd = createHerd(scenery);
  const critterView = createCritterView(critterCanvas, layout.width, layout.height);
  // Water and wind by colour cycling; still with reduced motion.
  const ambient = reduced ? null : createAmbient(worldCanvas, ambientCanvas, PALETTES[s.region]);
  const trainView: TrainView = createTrainView(trainCanvas, layout, scenery);
  const pos = (x: number, y: number): Record<string, string> => ({ left: `${(x / layout.width) * 100}%`, top: `${(y / layout.height) * 100}%` });

  const stations = stationsOf(layout);
  const plaques = new Map<string, HTMLElement>();
  const plaqueList = h('ul', { class: 'plaques', attrs: { 'aria-label': t('play.stations') } });
  stations.forEach((st, i) => {
    const spot = scenery.stations.find((x) => x.id === st.id);
    if (!spot) return;
    const b = spot.building;
    const cx = (b.x0 + b.x1) / 2;
    // In portrait the stations sit side by side: stagger the signs so long words never touch.
    const cy = vertical ? b.y0 + (i % 2 === 0 ? 8 : 22) : b.y0 + 6;
    const el = h('li', { class: 'plaque', style: pos(cx, cy), attrs: { 'data-station': st.id, lang: 'es' } });
    plaques.set(st.id, el);
    plaqueList.append(el);
  });

  const switchList = switchesOf(layout);
  const switchButtons = new Map<string, HTMLButtonElement>();
  const switchesEl = h('div', { class: 'switches', attrs: { role: 'group', 'aria-label': t('play.switches') } });
  switchList.forEach((sw, i) => {
    const lever = scenery.levers.find((l) => l.switchId === sw.id);
    if (!lever) return;
    const btn = h('button', {
      class: 'lever',
      style: pos(lever.x, lever.y - 4),
      attrs: { type: 'button', 'data-switch': sw.id, 'data-n': i + 1 },
      on: { click: () => flip(sw.id) },
    });
    switchButtons.set(sw.id, btn);
    switchesEl.append(btn);
  });

  const bubbles = new Map<number, HTMLElement>();
  const bubbleLayer = h('div', { class: 'bubbles', attrs: { 'aria-hidden': 'true' } });

  const stage = h(
    'div',
    { class: `stage stage--${layout.orientation} region-${s.region}`, attrs: { 'data-orientation': layout.orientation } },
    worldCanvas,
    ambientCanvas,
    critterCanvas,
    trainCanvas,
    h('div', { class: 'overlay' }, plaqueList, bubbleLayer, switchesEl),
  );
  // Easter eggs: tapping an animal makes it react. Buttons (switches) sit above and keep their clicks.
  const overlayEl = stage.querySelector<HTMLElement>('.overlay');
  overlayEl?.addEventListener('click', (e) => {
    if (paused || (e.target as HTMLElement).closest('button')) return;
    const r = stage.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * layout.width;
    const y = ((e.clientY - r.top) / r.height) * layout.height;
    tapHerd(herd, x, y);
  });
  const stageWrap = h('section', { class: 'stage-wrap', attrs: { 'aria-label': t('play.board') } }, stage);

  // ---------- Console ----------
  const trainTitle = h('p', { class: 'console__label' });
  const cueBox = h('p', { class: 'console__cue' });
  const hintChip = h('span', { class: 'hint-chip' });
  const headingEl = h('p', { class: 'console__heading' });
  const departBtn = button({ variant: 'play', label: t('play.depart'), icon: 'arrow_forward', onClick: () => leave(), class: 'depart' });
  const consoleEl = h(
    'section',
    { class: 'console heft', attrs: { 'aria-label': t('play.cargo') } },
    h('div', { class: 'console__cargo' }, trainTitle, cueBox, hintChip),
    h('div', { class: 'console__route' }, headingEl, departBtn),
  );
  const feedback = h('div', { class: 'feedback', attrs: { 'data-kind': 'info' } });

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

  const el = h('div', { class: 'play', attrs: { 'data-topic': s.topic, 'data-calm': String(s.calm) } }, hud, stageWrap, consoleEl, feedback, dialog);

  // ---------- State shown in the DOM ----------
  let paused = false;
  let raf = 0;
  let last = 0;
  let destroyed = false;
  const say: string[] = [];
  let lastHeading = '';
  let current: Train | null = null;

  /** The train the console is about: the one at the signal, else the newest one on its way. */
  function focusTrain(): Train | null {
    const waiting = s.engine.trains.find((tr) => tr.state === 'waiting');
    if (waiting) return waiting;
    const running = s.engine.trains.filter((tr) => tr.state === 'running');
    return running.at(-1) ?? null;
  }

  function cargoOf(train: Train | null): Cargo | undefined {
    return train ? s.cargo.get(train.id) : undefined;
  }

  function updateHud(): void {
    levelText.textContent = t('play.level', { level: s.skill.lang });
    countText.textContent = t('play.train', { n: Math.max(1, Math.min(s.started, totalTrains(s))), total: totalTrains(s) });
  }

  function updatePlaques(): void {
    for (const st of stations) {
      const p = plaques.get(st.id);
      if (!p) continue;
      const label = labelOf(s, st.id);
      if (p.dataset.label !== label) {
        p.dataset.label = label;
        p.replaceChildren(h('span', { class: 'plaque__text', text: label }));
      }
    }
  }

  function updateSwitches(): void {
    const locked = new Set<string>();
    switchList.forEach((sw, i) => {
      const btn = switchButtons.get(sw.id);
      if (!btn) return;
      const isLock = isLocked(s.engine, sw);
      if (isLock) locked.add(sw.id);
      const side = branchSide(layout, sw, s.engine.switches[sw.id] ?? 0);
      const label = isLock ? t('play.switchLocked', { n: i + 1 }) : t('play.switch', { n: i + 1, dir: t(`play.dir.${layout.orientation}.${side}`) });
      if (btn.getAttribute('aria-label') !== label) {
        btn.setAttribute('aria-label', label);
        btn.title = label;
      }
      btn.setAttribute('aria-disabled', String(isLock));
    });
    lockedNow = locked;
  }
  let lockedNow = new Set<string>();

  function updateConsole(): void {
    const train = focusTrain();
    const cargo = cargoOf(train);
    if (train !== current) {
      current = train;
      if (train && cargo) {
        trainTitle.textContent = t('play.train', { n: cargo.number, total: totalTrains(s) }) + (cargo.attempt === 2 ? ` · ${t('play.again')}` : '');
        cueBox.replaceChildren(cueNode(cargo.task.cue, t('play.gap')));
        const hint = hintText(t, cargo.task.hint);
        hintChip.hidden = !hint;
        hintChip.textContent = hint ?? '';
      } else {
        trainTitle.textContent = t('play.cargo');
        cueBox.replaceChildren(h('span', { class: 'muted', text: t('play.noTrain') }));
        hintChip.hidden = true;
      }
    }
    const waiting = train?.state === 'waiting';
    departBtn.disabled = !waiting;
    const dest = train ? headingTo(s.engine, train) : '';
    const label = dest ? labelOf(s, dest) : '';
    const heading = label ? label : '';
    if (heading !== lastHeading) {
      lastHeading = heading;
      headingEl.replaceChildren(h('span', { text: `${t('play.heading')} ` }), label ? h('b', { text: label, attrs: { lang: 'es' } }) : h('span', { text: '–' }));
      for (const [id, p] of plaques) p.classList.toggle('is-target', id === dest);
    }
  }

  function updateBubbles(): void {
    const seen = new Set<number>();
    for (const train of s.engine.trains) {
      const cargo = s.cargo.get(train.id);
      if (!cargo) continue;
      seen.add(train.id);
      let b = bubbles.get(train.id);
      if (!b) {
        b = h('div', { class: 'bubble', attrs: { lang: 'es' } }, h('span', { class: 'bubble__n', text: String(cargo.number) }), cueNode(cargo.task.cue, ''));
        bubbles.set(train.id, b);
        bubbleLayer.append(b);
      }
      const p = poseOf(train, 30);
      // Keep the bubble inside the picture while the train comes out of the tunnel.
      const k = stage.clientWidth / layout.width || 1;
      const clamp = (v: number, half: number, max: number): number => Math.min(Math.max(v, half + 2), max - half - 2);
      const x = vertical ? p.x : clamp(p.x, b.offsetWidth / 2 / k, layout.width);
      const y = vertical ? clamp(p.y, b.offsetHeight / 2 / k, layout.height) : p.y;
      Object.assign(b.style, pos(x, y));
      b.classList.toggle('is-focus', train === current);
      b.classList.toggle('is-arrived', train.state === 'arrived');
    }
    for (const [id, b] of bubbles) {
      if (seen.has(id)) continue;
      b.remove();
      bubbles.delete(id);
    }
  }

  function showFeedback(kind: 'success' | 'warning' | 'info', parts: string[]): void {
    feedback.dataset.kind = kind;
    feedback.replaceChildren(
      icon(kind === 'success' ? 'check_circle' : kind === 'warning' ? 'error' : 'info'),
      h('div', { class: 'feedback__body' }, ...parts.map((p, i) => h('p', { text: p, class: i === 0 ? 'feedback__title' : '' }))),
    );
    if (!reduced) replayClass(feedback, 'is-new');
    say.push(parts.join(' '));
  }

  function changeText(c: Change): string {
    return t(`feedback.${c}`, { level: s.skill.lang });
  }

  function handle(events: SessionEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'labels':
          updatePlaques();
          say.push(t('play.signs', { labels: e.labels.join(', ') }));
          break;
        case 'train':
          if (e.train === focusTrain()) say.push(t('play.newTrain', { cue: spoken(e.cargo.task.cue) }));
          break;
        case 'arrived': {
          const plaque = plaques.get(e.stationId);
          if (plaque) {
            plaque.classList.remove('is-right', 'is-wrong');
            plaque.classList.add(e.correct ? 'is-right' : 'is-wrong');
            plaque.dataset.mark = e.correct ? '✓' : '✗';
            window.setTimeout(() => plaque.classList.remove('is-right', 'is-wrong'), 1600);
          }
          const task = e.cargo.task;
          const parts: string[] = [];
          if (e.correct) parts.push(`${t(e.cargo.attempt === 1 ? 'feedback.correct' : 'feedback.correctSecond')} ${spoken(task.cue).replace('…', task.answer)}`);
          else if (e.result === 'missed') parts.push(t('feedback.missed', { answer: task.answer }), ruleText(t, task.rule), t('feedback.comesBack'));
          else parts.push(t('feedback.wrong'), ruleText(t, task.rule));
          if (e.tooFast) parts.push(t('feedback.tooFast'));
          for (const c of e.changes) parts.push(changeText(c));
          showFeedback(e.correct ? 'success' : 'warning', parts);
          updateHud();
          break;
        }
        case 'done': {
          stop();
          const before = ctx.progress()[s.topic];
          const progressNow = { lang: s.skill.lang, track: s.skill.track, timetables: (before?.timetables ?? 0) + 1 };
          ctx.saveProgress(s.topic, progressNow);
          ctx.go({ name: 'results', topic: s.topic, summary: e.summary, progress: progressNow });
          return;
        }
        default:
          break;
      }
    }
  }

  function flush(): void {
    if (say.length === 0) return;
    ctx.announce(say.join(' '));
    say.length = 0;
  }

  function frame(now: number): void {
    if (destroyed) return;
    const dt = last === 0 ? 0 : Math.min(MAX_DT, (now - last) / 1000);
    last = now;
    if (!paused) {
      // Higher speeds run the simulation in several small steps, so nothing skips a switch.
      const total = dt * speed;
      const steps = Math.max(1, Math.ceil(total / MAX_DT));
      for (let i = 0; i < steps && !destroyed; i++) handle(tick(s, total / steps));
      if (destroyed) return;
    }
    updateSwitches();
    updateConsole();
    updateBubbles();
    ambient?.draw(paused ? 0 : dt);
    if (!paused) stepHerd(herd, dt, reduced);
    critterView.draw(herd);
    trainView.draw(s.engine, { highlight: current, reducedMotion: reduced, dt: paused ? 0 : dt * speed, locked: lockedNow });
    flush();
    raf = requestAnimationFrame(frame);
  }

  function flip(id: string): void {
    if (paused) return;
    const n = switchList.findIndex((sw) => sw.id === id) + 1;
    const r = toggleSwitch(s, id);
    if (r === 'locked') {
      ctx.announce(t('play.switchLocked', { n }));
      const btn = switchButtons.get(id);
      if (btn && !reduced) replayClass(btn, 'is-refused');
      return;
    }
    updateSwitches();
    updateConsole();
    if (lastHeading) ctx.announce(`${t('play.heading')} ${lastHeading}`);
  }

  function leave(): void {
    if (paused) return;
    if (departNow(s)) updateConsole();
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

  // ---------- Size: the biggest whole-pixel scale that fits ----------
  function fit(): void {
    const avail = stageWrap.clientWidth;
    // Leave room below the picture for the cargo console, so the task is visible without scrolling.
    const top = stageWrap.getBoundingClientRect().top + window.scrollY;
    const below = consoleEl.offsetHeight + 24;
    const maxH = Math.max(window.innerHeight * 0.45, window.innerHeight - top - below);
    let scale = Math.min(avail / layout.width, maxH / layout.height);
    if (scale >= 2) scale = Math.floor(scale);
    scale = Math.max(scale, 0.5);
    stage.style.width = `${Math.floor(layout.width * scale)}px`;
    stage.style.aspectRatio = `${layout.width} / ${layout.height}`;
    stage.style.setProperty('--s', String(scale));
  }
  const ro = new ResizeObserver(() => fit());
  ro.observe(stageWrap);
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

  if (s.started === 0) showFeedback('info', [t(s.calm ? 'feedback.readyCalm' : 'feedback.ready')]);
  updatePlaques();
  updateHud();
  raf = requestAnimationFrame(frame);

  return {
    el,
    title: t(`topic.${s.topic}.title`),
    destroy() {
      stop();
      ro.disconnect();
      window.removeEventListener('resize', fit);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}

