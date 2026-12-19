/**
 * The game, in one frame that fills the screen: the cargo of the waiting train on top, the pixel-art
 * line in the middle (stacked canvases with real buttons laid over it) and feedback plus departure at
 * the bottom. Tapping a station sets every switch on the way there.
 */
import { createSkill, type Change } from '../logic/adaptive.ts';
import { isLocked, poseOf, headingTo, type Train } from '../logic/engine.ts';
import { stationsOf, switchesOf, type Orientation } from '../logic/network.ts';
import { buildScenery, type Scenery } from '../logic/scenery.ts';
import { createSession, departNow, holdTrain, labelOf, routeTo, tick, totalTrains, type Cargo, type Session, type SessionEvent } from '../logic/session.ts';
import { createAmbient } from '../render/ambient.ts';
import { createMotionView } from '../render/motion.ts';
import { createHerd, stepHerd, tapHerd } from '../logic/critters.ts';
import { createCritterView } from '../render/critters.ts';
import { PALETTES } from '../render/palette.ts';
import { createTrainView, type TrainView } from '../render/trains.ts';
import { lookFor } from '../render/seasons.ts';
import { renderWorld } from '../render/world.ts';
import { currentSeason } from './season.ts';
import type { Ctx, Screen, View } from './context.ts';
import { button, h, icon, keepTextInside, prefersReducedMotion, replayClass } from './dom.ts';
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
      ...(screen.carry ? { carry: screen.carry } : {}),
      season: currentSeason(),
    });
  }
  const s: Session = screen.session;
  const layout = s.layout;
  const scenery: Scenery = buildScenery(layout, s.region, s.seed);
  const vertical = layout.orientation === 'portrait';
  const reduced = prefersReducedMotion();

  // ---------- Top bar of the game: cargo, train count, speed and pause ----------
  const statusText = h('p', { class: 'game__status' });
  const cueBox = h('p', { class: 'game__cue' });
  const hintChip = h('span', { class: 'hint-chip' });
  const fmt = new Intl.NumberFormat(ctx.lng, { maximumFractionDigits: 1 });
  let speed: Speed = ctx.settings.speed;
  const speedText = h('span', { class: 'game-btn__text' });
  const speedBtn = h('button', { class: 'game-btn game-btn--speed', attrs: { type: 'button' }, on: { click: () => cycleSpeed() } }, icon('fast_forward'), speedText);
  const pauseBtn = h('button', { class: 'game-btn', attrs: { type: 'button', 'aria-label': t('play.pause'), title: t('play.pause') }, on: { click: () => pause() } }, icon('pause'));
  const cargoBox = h('div', { class: 'game__cargo' }, statusText, h('div', { class: 'game__cueline' }, cueBox, hintChip));
  const top = h(
    'div',
    { class: 'game__top' },
    h('h1', { class: 'visually-hidden', text: t(`topic.${s.topic}.title`), attrs: { tabindex: -1 } }),
    cargoBox,
    h('div', { class: 'game__buttons' }, speedBtn, pauseBtn),
  );

  function showSpeed(): void {
    const v = `${fmt.format(speed)}×`;
    speedText.textContent = v;
    speedBtn.setAttribute('aria-label', t('play.speedButton', { speed: v }));
    speedBtn.title = t('play.speedButton', { speed: v });
    speedBtn.dataset.speed = String(speed);
  }
  function cycleSpeed(): void {
    const i = SPEEDS.indexOf(speed);
    speed = SPEEDS[(i + 1) % SPEEDS.length] ?? 1;
    ctx.saveSettings({ ...ctx.settings, speed });
    showSpeed();
  }
  showSpeed();

  // ---------- Stage ----------
  const worldCanvas = h('canvas', { class: 'pixel stage__layer' });
  const ambientCanvas = h('canvas', { class: 'pixel stage__layer' });
  const motionCanvas = h('canvas', { class: 'pixel stage__layer' });
  const critterCanvas = h('canvas', { class: 'pixel stage__layer' });
  const trainCanvas = h('canvas', { class: 'pixel stage__layer' });
  renderWorld(layout, scenery, worldCanvas, s.season);
  const motion = createMotionView(motionCanvas, scenery);
  const herd = createHerd(scenery);
  const critterView = createCritterView(critterCanvas, layout.width, layout.height);
  // Water and wind by colour cycling; still with reduced motion.
  const ambient = reduced ? null : createAmbient(worldCanvas, ambientCanvas, PALETTES[s.region], lookFor(s.season, s.region).fall);
  const trainView: TrainView = createTrainView(trainCanvas, layout, scenery);
  const pct = (v: number, of: number): string => `${(v / of) * 100}%`;

  // Every station is a button: tapping it sets all switches on the way there.
  const stations = stationsOf(layout);
  const stationButtons = new Map<string, HTMLButtonElement>();
  const plaques = new Map<string, HTMLElement>();
  const stationList = h('div', { class: 'stations', attrs: { role: 'group', 'aria-label': t('play.stations') } });
  stations.forEach((st, i) => {
    const spot = scenery.stations.find((x) => x.id === st.id);
    if (!spot) return;
    const b = spot.building;
    const plaque = h('span', { class: 'plaque', attrs: { lang: 'es' } });
    // In portrait the stations sit side by side: stagger the signs so long words never touch.
    if (vertical) plaque.style.top = i % 2 === 0 ? '30%' : '62%';
    const btn = h(
      'button',
      {
        class: 'station',
        style: { left: pct(b.x0, layout.width), top: pct(b.y0, layout.height), width: pct(b.x1 - b.x0, layout.width), height: pct(b.y1 - b.y0, layout.height) },
        attrs: { type: 'button', 'data-station': st.id, 'aria-pressed': 'false' },
        on: { click: () => chooseStation(st.id) },
      },
      plaque,
    );
    stationButtons.set(st.id, btn);
    plaques.set(st.id, plaque);
    stationList.append(btn);
  });
  const switchList = switchesOf(layout);

  // On a line with a crossing every train's bubble is a button: tap it to stop the train, tap again to go on.
  const crossing = s.engine.crossings.length > 0;
  const bubbles = new Map<number, HTMLElement>();
  const bubbleLayer = crossing
    ? h('div', { class: 'bubbles', attrs: { role: 'group', 'aria-label': t('play.trains') } })
    : h('div', { class: 'bubbles', attrs: { 'aria-hidden': 'true' } });

  const overlay = h('div', { class: 'overlay' }, bubbleLayer, stationList);
  const stage = h(
    'div',
    { class: `stage stage--${layout.orientation} region-${s.region}`, attrs: { 'data-orientation': layout.orientation } },
    worldCanvas,
    motionCanvas,
    ambientCanvas,
    critterCanvas,
    trainCanvas,
    overlay,
  );
  // Easter eggs: tapping an animal makes it react. Station buttons keep their clicks.
  overlay.addEventListener('click', (e) => {
    if (paused || (e.target as HTMLElement).closest('button')) return;
    const r = stage.getBoundingClientRect();
    tapHerd(herd, ((e.clientX - r.left) / r.width) * layout.width, ((e.clientY - r.top) / r.height) * layout.height);
  });
  const stageWrap = h('section', { class: 'stage-wrap', attrs: { 'aria-label': t('play.board') } }, stage);

  // ---------- Bottom bar: feedback and departure ----------
  const feedback = h('div', { class: 'feedback', attrs: { 'data-kind': 'info' } });
  const departBtn = button({ variant: 'play', label: t('play.depart'), icon: 'arrow_forward', onClick: () => leave(), class: 'depart' });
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

  const el = h('div', { class: 'play', attrs: { 'data-topic': s.topic, 'data-calm': String(s.calm) } }, game, dialog);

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
    const cargo = cargoOf(current);
    const n = cargo?.number ?? Math.max(1, Math.min(s.started, totalTrains(s)));
    const parts = [t('play.train', { n, total: totalTrains(s) }), t('play.level', { level: s.skill.lang }), t(`region.${s.region}`)];
    if (s.season.festival) parts.push(t(`festival.${s.season.festival}`));
    if (cargo?.attempt === 2) parts.push(t('play.again'));
    statusText.textContent = parts.join(' · ');
  }

  function updatePlaques(): void {
    for (const st of stations) {
      const p = plaques.get(st.id);
      const btn = stationButtons.get(st.id);
      if (!p || !btn) continue;
      const label = labelOf(s, st.id);
      if (btn.dataset.label !== label) {
        btn.dataset.label = label;
        btn.title = t('play.routeTo', { label });
        p.replaceChildren(h('span', { class: 'plaque__text', text: label }));
      }
    }
  }

  function updateSwitches(): void {
    lockedNow = new Set(switchList.filter((sw) => isLocked(s.engine, sw)).map((sw) => sw.id));
  }
  let lockedNow = new Set<string>();

  function updateConsole(): void {
    const train = focusTrain();
    const cargo = cargoOf(train);
    if (train !== current) {
      current = train;
      if (train && cargo) {
        cueBox.replaceChildren(cueNode(cargo.task.cue, t('play.gap')));
        const hint = hintText(t, cargo.task.hint);
        hintChip.hidden = !hint;
        hintChip.textContent = hint ?? '';
      } else {
        cueBox.replaceChildren(h('span', { class: 'game__wait', text: t('play.noTrain') }));
        hintChip.hidden = true;
      }
      updateHud();
    }
    departBtn.disabled = train?.state !== 'waiting';
    const dest = train ? headingTo(s.engine, train) : '';
    const label = dest ? labelOf(s, dest) : '';
    if (label !== lastHeading) {
      lastHeading = label;
      for (const [id, btn] of stationButtons) btn.setAttribute('aria-pressed', String(id === dest && label !== ''));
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
        const parts = [h('span', { class: 'bubble__n', text: String(cargo.number) }), cueNode(cargo.task.cue, ''), h('span', { class: 'bubble__halt', text: t('play.halt'), attrs: { lang: ctx.lng } })];
        if (crossing) {
          const id = train.id;
          // The action comes first in the name, then the visible text (WCAG 2.5.3 Label in Name).
          const action = h('span', { class: 'visually-hidden bubble__action', attrs: { lang: ctx.lng } });
          b = h('button', { class: 'bubble bubble--button', attrs: { type: 'button', lang: 'es', 'aria-pressed': 'false' }, on: { click: () => toggleHold(id) } }, action, ...parts);
        } else b = h('div', { class: 'bubble', attrs: { lang: 'es' } }, ...parts);
        bubbles.set(train.id, b);
        bubbleLayer.append(b);
      }
      placeBubble(b, poseOf(train, 30));
      b.classList.toggle('is-focus', train === current);
      b.classList.toggle('is-arrived', train.state === 'arrived');
      b.classList.toggle('is-held', train.held);
      b.classList.toggle('is-crashed', train.state === 'crashed');
      if (b instanceof HTMLButtonElement) {
        const label = `${t(train.held ? 'play.go' : 'play.hold', { n: cargo.number })}:`;
        const action = b.querySelector('.bubble__action');
        if (action && action.textContent !== label) action.textContent = label;
        b.setAttribute('aria-pressed', String(train.held));
        b.disabled = train.state !== 'running';
      }
    }
    for (const [id, b] of bubbles) {
      if (seen.has(id)) continue;
      b.remove();
      bubbles.delete(id);
    }
  }

  /** Next to the train, on the side with room, and always fully inside the picture. */
  function placeBubble(b: HTMLElement, p: { x: number; y: number }): void {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const k = W / layout.width || 1;
    const x = p.x * k;
    const y = p.y * k;
    const bw = b.offsetWidth;
    const bh = b.offsetHeight;
    const gap = 6 * k;
    let left: number;
    let topY: number;
    if (vertical) {
      left = x < W / 2 ? x + gap : x - gap - bw;
      topY = y - bh / 2;
    } else {
      left = x - bw / 2;
      topY = y - gap - bh;
      if (topY < 4) topY = y + gap;
    }
    left = Math.min(Math.max(left, 4), W - bw - 4);
    topY = Math.min(Math.max(topY, 4), H - bh - 4);
    b.style.left = `${Math.round(left)}px`;
    b.style.top = `${Math.round(topY)}px`;
  }

  function showFeedback(kind: 'success' | 'warning' | 'info', parts: string[]): void {
    feedback.dataset.kind = kind;
    feedback.replaceChildren(
      icon(kind === 'success' ? 'check_circle' : kind === 'warning' ? 'error' : 'info'),
      h('p', { class: 'feedback__body' }, ...parts.flatMap((p, i) => [i > 0 ? ' ' : '', h('span', { text: p, class: i === 0 ? 'feedback__title' : '' })])),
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
        case 'crash':
          showFeedback('info', [t('feedback.crash'), t('feedback.crashHint'), ...e.changes.map(changeText)]);
          updateHud();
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
    motion.draw(paused ? 0 : dt, reduced);
    if (!paused) stepHerd(herd, dt, reduced);
    critterView.draw(herd);
    trainView.draw(s.engine, { highlight: current, reducedMotion: reduced, dt: paused ? 0 : dt * speed, locked: lockedNow });
    flush();
    raf = requestAnimationFrame(frame);
  }

  function chooseStation(id: string): void {
    if (paused) return;
    const r = routeTo(s, id);
    updateSwitches();
    updateConsole();
    if (r === 'locked') {
      ctx.announce(t('play.routeLocked'));
      const btn = stationButtons.get(id);
      if (btn && !reduced) replayClass(btn, 'is-refused');
      return;
    }
    if (lastHeading) ctx.announce(`${t('play.heading')} ${lastHeading}`);
  }

  function toggleHold(trainId: number): void {
    if (paused) return;
    const train = s.engine.trains.find((tr) => tr.id === trainId);
    const cargo = cargoOf(train ?? null);
    if (!train || !cargo || !holdTrain(s, trainId, !train.held)) return;
    ctx.announce(t(train.held ? 'play.holding' : 'play.going', { n: cargo.number }));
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

  if (s.started === 0) showFeedback('info', crossing ? [t('feedback.ready'), t('feedback.readyCrossing')] : [t(s.calm ? 'feedback.readyCalm' : 'feedback.ready')]);
  updatePlaques();
  updateHud();
  raf = requestAnimationFrame(frame);

  return {
    el,
    title: t(`topic.${s.topic}.title`),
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

