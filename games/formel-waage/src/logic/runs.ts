/** A level played task by task, or endless mode with a tier that follows how the student does. */
import { MAX_TIER, createRng, generateTask } from './generator.ts';
import type { Level } from './levels.ts';
import { createTask, taskStars, type Stars, type TaskState } from './session.ts';

export interface LevelRun {
  mode: 'level';
  level: Level;
  index: number;
  stars: Stars[];
  done: TaskState[];
  task: TaskState;
}

export interface EndlessRun {
  mode: 'endless';
  tier: number;
  seed: number;
  /** How many tasks were generated so far (the next task uses seed + count). */
  count: number;
  solved: number;
  /** Stars of recent tasks, newest last; drives the tier. */
  recent: Stars[];
  task: TaskState;
}

export type Run = LevelRun | EndlessRun;

export function startLevel(level: Level): LevelRun {
  const first = level.tasks[0];
  if (!first) throw new Error(`Level ${level.id} has no tasks`);
  return { mode: 'level', level, index: 0, stars: [], done: [], task: createTask(first) };
}

function endlessTask(tier: number, seed: number, count: number): TaskState {
  const rng = createRng(seed + count * 7919);
  return createTask(generateTask(tier, rng));
}

export function startEndless(tier: number, seed = Math.floor(Math.random() * 2 ** 30)): EndlessRun {
  return { mode: 'endless', tier, seed, count: 1, solved: 0, recent: [], task: endlessTask(tier, seed, 0) };
}

/**
 * New tier after a task: two good tasks in a row (2+ stars) go up one tier, two weak ones
 * (1 star) go down one. Easier after repeated mistakes, harder after a streak.
 */
export function nextTier(tier: number, recent: Stars[]): { tier: number; recent: Stars[] } {
  const last2 = recent.slice(-2);
  if (last2.length === 2 && last2.every((s) => s >= 2)) return { tier: Math.min(MAX_TIER, tier + 1), recent: [] };
  if (last2.length === 2 && last2.every((s) => s === 1)) return { tier: Math.max(1, tier - 1), recent: [] };
  return { tier, recent };
}

/** After the current task is solved: the next run state, or null when a level is finished. */
export function advance(run: Run): Run | null {
  const stars = taskStars(run.task);
  if (run.mode === 'level') {
    const index = run.index + 1;
    const next = run.level.tasks[index];
    const done = [...run.done, run.task];
    if (!next) return null;
    return { ...run, index, stars: [...run.stars, stars], done, task: createTask(next) };
  }
  const { tier, recent } = nextTier(run.tier, [...run.recent, stars]);
  return { ...run, tier, recent, solved: run.solved + 1, count: run.count + 1, task: endlessTask(tier, run.seed, run.count) };
}
