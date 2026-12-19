import { describe, expect, it } from 'vitest';
import {
  FALL_SECONDS,
  FIRST_SPAWN_DELAY,
  GAP_AFTER_RESOLVE,
  HOLD_Y,
  createGame,
  letPass,
  maxOnScreen,
  pause,
  resume,
  shoot,
  shuffled,
  speedFactor,
  step,
  summarize,
  type GameEvent,
  type GameState,
} from '../../src/logic/engine.ts';
import { parseSentence, type Sentence } from '../../src/logic/sentence.ts';

function sentences(...texts: string[]): Sentence[] {
  return texts.map((t) => {
    const r = parseSentence(t);
    if (!r.ok) throw new Error(t);
    return r.value;
  });
}

const WRONG = 'Yo [soy|estoy] cansado.';
const RIGHT = 'El agua está fría.';

/** Advance in small steps until the next spawn and return the new invader's id. */
function spawnNext(state: GameState): number {
  for (let i = 0; i < 1000; i++) {
    const spawn = step(state, 0.05).find((e): e is Extract<GameEvent, { type: 'spawn' }> => e.type === 'spawn');
    if (spawn) return spawn.invader.id;
  }
  throw new Error('no spawn');
}

describe('createGame', () => {
  it('queues every sentence in order without a seed', () => {
    const g = createGame(sentences(WRONG, RIGHT, WRONG));
    expect(g.queue.map((q) => q.item)).toEqual([0, 1, 2]);
    expect(g.phase).toBe('playing');
  });

  it('shuffles deterministically with a seed', () => {
    const list = sentences(WRONG, RIGHT, WRONG, RIGHT, WRONG);
    const a = createGame(list, { seed: 7 }).queue.map((q) => q.item);
    const b = createGame(list, { seed: 7 }).queue.map((q) => q.item);
    expect(a).toEqual(b);
    expect([...a].sort()).toEqual([0, 1, 2, 3, 4]);
    expect(shuffled([1, 2, 3], 1)).toHaveLength(3);
  });

  it('puts a correct sentence among the first three when shuffling', () => {
    const list = sentences(...Array(10).fill(WRONG), RIGHT, RIGHT);
    for (let seed = 1; seed <= 50; seed++) {
      const first = createGame(list, { seed }).queue.slice(0, 3).map((q) => q.item);
      expect(first.some((i) => i >= 10), `seed ${seed}`).toBe(true);
    }
    expect(createGame(sentences(WRONG, WRONG, WRONG, WRONG), { seed: 3 }).queue).toHaveLength(4);
  });

  it('refuses an empty set', () => {
    expect(() => createGame([])).toThrow();
  });
});

describe('falling and spawning', () => {
  it('spawns the first sentence after a short delay', () => {
    const g = createGame(sentences(WRONG));
    expect(step(g, FIRST_SPAWN_DELAY / 2)).toEqual([]);
    const events = step(g, FIRST_SPAWN_DELAY);
    expect(events.map((e) => e.type)).toEqual(['spawn']);
    expect(g.invaders).toHaveLength(1);
  });

  it('falls the whole board in FALL_SECONDS at base speed', () => {
    const g = createGame(sentences(WRONG, WRONG), { tempo: 'calm' });
    spawnNext(g);
    step(g, FALL_SECONDS.calm / 2);
    expect(g.invaders[0]?.y).toBeCloseTo(0.5, 5);
  });

  it('does nothing while paused', () => {
    const g = createGame(sentences(WRONG));
    spawnNext(g);
    pause(g);
    const y = g.invaders[0]?.y;
    expect(step(g, 5)).toEqual([]);
    expect(g.invaders[0]?.y).toBe(y);
    resume(g);
    step(g, 1);
    expect(g.invaders[0]?.y).toBeGreaterThan(y ?? 0);
  });
});

describe('shooting', () => {
  it('a hit scores, raises the streak and removes the sentence', () => {
    const g = createGame(sentences(WRONG, WRONG));
    const id = spawnNext(g);
    const events = shoot(g, id, 1);
    expect(events).toMatchObject([{ type: 'hit', points: 100 }]);
    expect(g.streak).toBe(1);
    expect(g.invaders).toHaveLength(0);
    expect(g.outcomes[0]).toBe('clean');
    expect(g.spawnIn).toBe(GAP_AFTER_RESOLVE);
  });

  it('a correct word only resets the streak; the sentence keeps falling', () => {
    const g = createGame(sentences(WRONG, WRONG, WRONG));
    shoot(g, spawnNext(g), 1);
    const id = spawnNext(g);
    expect(shoot(g, id, 0)).toMatchObject([{ type: 'wrong', token: 0, reason: 'correctWord', triesOnSentence: 1 }]);
    expect(g.streak).toBe(0);
    expect(g.invaders).toHaveLength(1);
    expect(shoot(g, id, 0)).toEqual([]); // same word again: no double penalty
    expect(shoot(g, id, 1)).toMatchObject([{ type: 'hit' }]);
    expect(g.outcomes[1]).toBe('helped');
  });

  it('ignores invalid token indices and unknown invaders', () => {
    const g = createGame(sentences(WRONG));
    const id = spawnNext(g);
    expect(shoot(g, id, 99)).toEqual([]);
    expect(shoot(g, id, -1)).toEqual([]);
    expect(shoot(g, 12345, 1)).toEqual([]);
  });

  it('streak bonus points grow with the streak', () => {
    const g = createGame(sentences(WRONG, WRONG, WRONG));
    shoot(g, spawnNext(g), 1);
    expect(shoot(g, spawnNext(g), 1)).toMatchObject([{ type: 'hit', points: 120 }]);
    expect(shoot(g, spawnNext(g), 1)).toMatchObject([{ type: 'hit', points: 140 }, { type: 'over' }]);
  });
});

describe('correct sentences', () => {
  it('"passt" on a correct sentence is a success', () => {
    const g = createGame(sentences(RIGHT));
    const id = spawnNext(g);
    expect(letPass(g, id)).toMatchObject([{ type: 'letThrough', landed: false }, { type: 'over' }]);
    expect(g.outcomes[0]).toBe('clean');
  });

  it('shooting a word in a correct sentence is a wrong try', () => {
    const g = createGame(sentences(RIGHT));
    const id = spawnNext(g);
    expect(shoot(g, id, 0)).toMatchObject([{ type: 'wrong', reason: 'sentenceIsCorrect' }]);
  });

  it('"passt" on a sentence with a mistake is a wrong try', () => {
    const g = createGame(sentences(WRONG));
    const id = spawnNext(g);
    expect(letPass(g, id)).toMatchObject([{ type: 'wrong', token: null, reason: 'hasError' }]);
    expect(g.invaders).toHaveLength(1);
  });

  it('a correct sentence that lands counts as let through', () => {
    const g = createGame(sentences(RIGHT));
    spawnNext(g);
    const events = step(g, FALL_SECONDS.normal + 1);
    expect(events).toMatchObject([{ type: 'letThrough', landed: true }, { type: 'over' }]);
  });
});

describe('landing', () => {
  it('a sentence with a mistake comes back once, then counts as missed', () => {
    const g = createGame(sentences(WRONG));
    spawnNext(g);
    expect(step(g, FALL_SECONDS.normal + 1)).toMatchObject([{ type: 'landed', willReturn: true }]);
    expect(g.queue).toEqual([{ item: 0, secondChance: true }]);
    spawnNext(g);
    expect(g.invaders[0]?.secondChance).toBe(true);
    expect(step(g, FALL_SECONDS.normal * 2)).toMatchObject([{ type: 'landed', willReturn: false }, { type: 'over' }]);
    expect(g.outcomes[0]).toBe('missed');
    expect(g.phase).toBe('over');
  });

  it('a hit on the second chance counts as helped', () => {
    const g = createGame(sentences(WRONG));
    spawnNext(g);
    step(g, FALL_SECONDS.normal + 1);
    shoot(g, spawnNext(g), 1);
    expect(g.outcomes[0]).toBe('helped');
  });
});

describe('adaptive pace', () => {
  it('speeds up with a streak and allows two sentences from a streak of 4', () => {
    const g = createGame(sentences(...Array(8).fill(WRONG)));
    expect(speedFactor(g)).toBe(1);
    for (let i = 0; i < 4; i++) shoot(g, spawnNext(g), 1);
    expect(speedFactor(g)).toBeCloseTo(1.28);
    expect(maxOnScreen(g)).toBe(2);
    spawnNext(g);
    const second = spawnNext(g);
    expect(g.invaders).toHaveLength(2);
    expect(g.invaders[0]?.y).toBeGreaterThanOrEqual(0.4);
    expect(second).toBeGreaterThan(0);
  });

  it('caps the speed-up', () => {
    const g = createGame(sentences(WRONG));
    g.streak = 50;
    expect(speedFactor(g)).toBeCloseTo(1.7);
  });

  it('two misses in a row slow the game down until the next success', () => {
    const g = createGame(sentences(WRONG, WRONG));
    const id = spawnNext(g);
    shoot(g, id, 0);
    expect(g.calm).toBe(false);
    shoot(g, id, 2);
    expect(g.calm).toBe(true);
    expect(speedFactor(g)).toBe(0.75);
    shoot(g, id, 1);
    expect(g.calm).toBe(false);
  });
});

describe('summary', () => {
  it('counts outcomes and gives stars by first-try accuracy', () => {
    const g = createGame(sentences(WRONG, WRONG, RIGHT));
    shoot(g, spawnNext(g), 1);
    const id = spawnNext(g);
    shoot(g, id, 0);
    shoot(g, id, 1);
    letPass(g, spawnNext(g));
    expect(g.phase).toBe('over');
    expect(summarize(g)).toEqual({ total: 3, clean: 2, helped: 1, missed: 0, bestStreak: 2, score: 320, stars: 2 });
  });

  it('gives three stars for a clean run and at least one for finishing', () => {
    const clean = createGame(sentences(WRONG));
    shoot(clean, spawnNext(clean), 1);
    expect(summarize(clean).stars).toBe(3);
    const rough = createGame(sentences(WRONG));
    spawnNext(rough);
    step(rough, 100);
    spawnNext(rough);
    step(rough, 100);
    expect(summarize(rough).stars).toBe(1);
  });
});

describe('tempo "untimed" (WCAG 2.2.1: no time limit)', () => {
  it('lets a sentence sink to HOLD_Y and wait there until it is answered', () => {
    const state = createGame(sentences(WRONG, RIGHT), { tempo: 'untimed' });
    const id = spawnNext(state);
    const events: GameEvent[] = [];
    for (let i = 0; i < 2000; i++) events.push(...step(state, 0.1)); // 200 s, far longer than a fall
    expect(events.some((e) => e.type === 'landed' || e.type === 'letThrough')).toBe(false);
    expect(state.invaders.find((i) => i.id === id)?.y).toBe(HOLD_Y);
    expect(state.missesInRow).toBe(0);
    expect(shoot(state, id, 1).map((e) => e.type)).toEqual(['hit']);
  });

  it('a correct sentence waits for "Passt" instead of landing', () => {
    const state = createGame(sentences(RIGHT), { tempo: 'untimed' });
    const id = spawnNext(state);
    for (let i = 0; i < 1000; i++) step(state, 0.1);
    expect(state.phase).toBe('playing');
    expect(letPass(state, id).map((e) => e.type)).toContain('letThrough');
  });
});
