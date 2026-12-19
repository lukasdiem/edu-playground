/**
 * Game rules for Error Invaders. Pure and deterministic: the UI calls `step` every frame and
 * `shoot` / `letPass` on input, then renders the returned events. No DOM, no timers.
 *
 * - Sentences fall from y = 0 (top) to y = 1 (ground).
 * - Shoot the wrong word: hit. Shooting a correct word only costs the streak; the sentence keeps
 *   falling, so the student can try again (kind feedback, no lives).
 * - Correct sentences (no error) must be let through, with the "passt" action or by landing.
 * - A sentence with an error that lands shows its fix and comes back once at the end.
 * - A streak makes sentences fall faster and, from STREAK_FOR_TWO, two can be on screen.
 *   Two misses in a row switch on a calmer pace until the next success.
 * - Tempo "untimed" has no time limit (WCAG 2.2.1): sentences sink to HOLD_Y and wait there
 *   until they are answered; they never land.
 */
import type { Sentence } from './sentence.ts';

export type Tempo = 'untimed' | 'calm' | 'normal' | 'fast';
export const TEMPOS: readonly Tempo[] = ['untimed', 'calm', 'normal', 'fast'];

/** Seconds a sentence needs to fall the whole board at the base speed. */
export const FALL_SECONDS: Record<Tempo, number> = { untimed: 24, calm: 24, normal: 16, fast: 11 };
/** Without a time limit, sentences stop here, above the ledge, until they are answered. */
export const HOLD_Y = 0.8;
export const STREAK_SPEEDUP = 0.07;
export const MAX_STREAK_BONUS = 10;
export const CALM_FACTOR = 0.75;
export const STREAK_FOR_TWO = 4;
/** A second sentence may appear when the first has fallen this far. */
export const SECOND_SPAWN_Y = 0.4;
/** Pause after a sentence is resolved, so the student can read the correction. */
export const GAP_AFTER_RESOLVE = 1.4;
export const FIRST_SPAWN_DELAY = 0.6;
/** With a seed, a correct sentence (to let through) shows up among the first this many. */
export const EARLY_CORRECT = 3;
export const BASE_POINTS = 100;
export const STREAK_POINTS = 20;

export type Outcome = 'clean' | 'helped' | 'missed';

export interface Invader {
  id: number;
  /** Index into the game's sentences. */
  item: number;
  y: number;
  lane: 0 | 1;
  /** Token indices already tried (wrong), shown as checked. */
  tried: number[];
  /** True when this is the sentence's second fall after landing once. */
  secondChance: boolean;
}

export interface GameState {
  phase: 'playing' | 'paused' | 'over';
  tempo: Tempo;
  sentences: readonly Sentence[];
  queue: { item: number; secondChance: boolean }[];
  invaders: Invader[];
  /** Final outcome per sentence, null while open. */
  outcomes: (Outcome | null)[];
  /** Wrong attempts per sentence, summed over both falls. */
  wrongTries: number[];
  streak: number;
  bestStreak: number;
  score: number;
  missesInRow: number;
  calm: boolean;
  spawnIn: number;
  nextId: number;
  nextLane: 0 | 1;
}

export type WrongReason = 'correctWord' | 'sentenceIsCorrect' | 'hasError';

export type GameEvent =
  | { type: 'spawn'; invader: Invader }
  | { type: 'hit'; invader: Invader; points: number }
  | { type: 'letThrough'; invader: Invader; points: number; landed: boolean }
  | { type: 'wrong'; invader: Invader; token: number | null; reason: WrongReason; triesOnSentence: number }
  | { type: 'landed'; invader: Invader; willReturn: boolean }
  | { type: 'over' };

export interface GameOptions {
  tempo?: Tempo;
  /** Shuffle the order with this seed; omit to keep the set's order. */
  seed?: number;
}

/** Small seeded PRNG (mulberry32), so tests and replays are deterministic. */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], seed: number): T[] {
  const rnd = random(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export function createGame(sentences: readonly Sentence[], options: GameOptions = {}): GameState {
  if (sentences.length === 0) throw new Error('A game needs at least one sentence');
  const order = sentences.map((_, i) => i);
  const items = options.seed === undefined ? order : shuffled(order, options.seed);
  if (options.seed !== undefined) {
    // Show early that "Passt" matters: move a correct sentence into the first few if none is there.
    const isCorrect = (i: number): boolean => sentences[i]?.target === null;
    const first = items.findIndex(isCorrect);
    if (first >= EARLY_CORRECT) {
      const slot = Math.floor(random(options.seed + 1)() * EARLY_CORRECT);
      [items[slot], items[first]] = [items[first] as number, items[slot] as number];
    }
  }
  return {
    phase: 'playing',
    tempo: options.tempo ?? 'normal',
    sentences,
    queue: items.map((item) => ({ item, secondChance: false })),
    invaders: [],
    outcomes: sentences.map(() => null),
    wrongTries: sentences.map(() => 0),
    streak: 0,
    bestStreak: 0,
    score: 0,
    missesInRow: 0,
    calm: false,
    spawnIn: FIRST_SPAWN_DELAY,
    nextId: 1,
    nextLane: 0,
  };
}

/** Current speed relative to the tempo's base speed. */
export function speedFactor(state: GameState): number {
  const bonus = 1 + STREAK_SPEEDUP * Math.min(state.streak, MAX_STREAK_BONUS);
  return state.calm ? Math.min(bonus, 1) * CALM_FACTOR : bonus;
}

export function maxOnScreen(state: GameState): number {
  return state.streak >= STREAK_FOR_TWO ? 2 : 1;
}

export function hasError(state: GameState, item: number): boolean {
  return state.sentences[item]?.target != null;
}

function find(state: GameState, invaderId: number): Invader | undefined {
  return state.invaders.find((i) => i.id === invaderId);
}

function remove(state: GameState, invader: Invader): void {
  state.invaders = state.invaders.filter((i) => i !== invader);
  state.spawnIn = Math.max(state.spawnIn, GAP_AFTER_RESOLVE);
}

function finishIfDone(state: GameState, events: GameEvent[]): void {
  if (state.queue.length === 0 && state.invaders.length === 0 && state.phase !== 'over') {
    state.phase = 'over';
    events.push({ type: 'over' });
  }
}

function success(state: GameState, invader: Invader): number {
  const points = BASE_POINTS + STREAK_POINTS * Math.min(state.streak, MAX_STREAK_BONUS);
  state.score += points;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.missesInRow = 0;
  state.calm = false;
  state.outcomes[invader.item] = state.wrongTries[invader.item] === 0 && !invader.secondChance ? 'clean' : 'helped';
  remove(state, invader);
  return points;
}

function miss(state: GameState): void {
  state.streak = 0;
  state.missesInRow += 1;
  if (state.missesInRow >= 2) state.calm = true;
}

/** Advance the game by `dt` seconds. */
export function step(state: GameState, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  if (state.phase !== 'playing' || dt <= 0) return events;
  const dy = (speedFactor(state) / FALL_SECONDS[state.tempo]) * dt;
  // Count down first, so a gap started by a landing in this step is fully kept.
  state.spawnIn -= dt;

  const floor = state.tempo === 'untimed' ? HOLD_Y : 1;
  for (const invader of [...state.invaders]) {
    invader.y = Math.min(floor, invader.y + dy);
    if (invader.y < 1) continue;
    if (!hasError(state, invader.item)) {
      const points = success(state, invader);
      events.push({ type: 'letThrough', invader, points, landed: true });
      continue;
    }
    const willReturn = !invader.secondChance;
    miss(state);
    remove(state, invader);
    if (willReturn) state.queue.push({ item: invader.item, secondChance: true });
    else state.outcomes[invader.item] = 'missed';
    events.push({ type: 'landed', invader, willReturn });
  }

  const highest = Math.min(...state.invaders.map((i) => i.y), 1);
  const room = state.invaders.length === 0 || highest >= SECOND_SPAWN_Y;
  if (state.spawnIn <= 0 && state.queue.length > 0 && state.invaders.length < maxOnScreen(state) && room) {
    const next = state.queue.shift();
    if (next) {
      const invader: Invader = { id: state.nextId++, item: next.item, y: 0, lane: state.nextLane, tried: [], secondChance: next.secondChance };
      state.nextLane = state.nextLane === 0 ? 1 : 0;
      state.invaders.push(invader);
      state.spawnIn = 0;
      events.push({ type: 'spawn', invader });
    }
  }

  finishIfDone(state, events);
  return events;
}

/** The player shoots word `token` of an invader. */
export function shoot(state: GameState, invaderId: number, token: number): GameEvent[] {
  const events: GameEvent[] = [];
  const invader = find(state, invaderId);
  if (state.phase !== 'playing' || !invader) return events;
  const sentence = state.sentences[invader.item];
  if (!sentence || !Number.isInteger(token) || token < 0 || token >= sentence.tokens.length) return events;
  const target = sentence.target;
  if (target && target.index === token) {
    const points = success(state, invader);
    events.push({ type: 'hit', invader, points });
    finishIfDone(state, events);
    return events;
  }
  if (invader.tried.includes(token)) return events; // already marked, no double penalty
  invader.tried.push(token);
  state.wrongTries[invader.item] = (state.wrongTries[invader.item] ?? 0) + 1;
  miss(state);
  events.push({
    type: 'wrong',
    invader,
    token,
    reason: target ? 'correctWord' : 'sentenceIsCorrect',
    triesOnSentence: state.wrongTries[invader.item] ?? 0,
  });
  return events;
}

/** The player says "this sentence is correct" and lets it through. */
export function letPass(state: GameState, invaderId: number): GameEvent[] {
  const events: GameEvent[] = [];
  const invader = find(state, invaderId);
  if (state.phase !== 'playing' || !invader) return events;
  if (!hasError(state, invader.item)) {
    const points = success(state, invader);
    events.push({ type: 'letThrough', invader, points, landed: false });
    finishIfDone(state, events);
    return events;
  }
  state.wrongTries[invader.item] = (state.wrongTries[invader.item] ?? 0) + 1;
  miss(state);
  events.push({ type: 'wrong', invader, token: null, reason: 'hasError', triesOnSentence: state.wrongTries[invader.item] ?? 0 });
  return events;
}

export function pause(state: GameState): void {
  if (state.phase === 'playing') state.phase = 'paused';
}

export function resume(state: GameState): void {
  if (state.phase === 'paused') state.phase = 'playing';
}

export interface Summary {
  total: number;
  clean: number;
  helped: number;
  missed: number;
  bestStreak: number;
  score: number;
  stars: 1 | 2 | 3;
}

export function summarize(state: GameState): Summary {
  const count = (o: Outcome): number => state.outcomes.filter((x) => x === o).length;
  const total = state.sentences.length;
  const clean = count('clean');
  const ratio = clean / total;
  return {
    total,
    clean,
    helped: count('helped'),
    missed: count('missed'),
    bestStreak: state.bestStreak,
    score: state.score,
    stars: ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1,
  };
}
