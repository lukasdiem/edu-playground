/**
 * Teacher sets: a title and a list of tasks, shared as a link. Everything coming in is untrusted
 * and checked here: each task must parse, contain its variable, and be solvable with the moves
 * the game offers.
 */
import { isIsolated, variables } from './expr.ts';
import type { Level, TaskDef } from './levels.ts';
import { kindOf } from './ops.ts';
import { parseEquation, type ParseError } from './parse.ts';
import { solve } from './solver.ts';

export const SET_FORMAT = 'edu-playground/formel-waage-set';
export const SET_VERSION = 1;
export const MAX_TITLE_CHARS = 80;
export const MAX_TASKS = 20;

export interface SetFile {
  format: typeof SET_FORMAT;
  version: typeof SET_VERSION;
  title: string;
  tasks: TaskDef[];
}

export type TaskError =
  | { code: 'parse'; error: ParseError }
  | { code: 'noTarget' | 'targetMissing' | 'alreadySolved' | 'unsolvable' };

export type SetError =
  | { code: 'notJson' | 'wrongFormat' | 'newerVersion' | 'noTasks' | 'tooMany' | 'noTitle' }
  | { code: 'badTask'; index: number; error: TaskError };

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Variables of a typed equation, or [] if it does not parse. Used for the target picker. */
export function variablesOf(src: string): string[] {
  const r = parseEquation(src);
  return r.ok ? variables(r.value) : [];
}

/** A sensible default variable to solve for: x if there is one, else the last one on the right. */
export function defaultTarget(src: string): string | null {
  const r = parseEquation(src);
  if (!r.ok) return null;
  const vars = variables(r.value);
  if (vars.includes('x')) return 'x';
  const right = variables({ left: [], right: r.value.right });
  return right[right.length - 1] ?? vars[vars.length - 1] ?? null;
}

export function checkTask(task: TaskDef): Result<{ par: number }, TaskError> {
  const r = parseEquation(task.eq);
  if (!r.ok) return { ok: false, error: { code: 'parse', error: r.error } };
  if (!task.target) return { ok: false, error: { code: 'noTarget' } };
  if (!variables(r.value).includes(task.target)) return { ok: false, error: { code: 'targetMissing' } };
  if (isIsolated(r.value, task.target)) return { ok: false, error: { code: 'alreadySolved' } };
  const plan = solve(r.value, { target: task.target, kind: kindOf(r.value, task.target) });
  if (!plan) return { ok: false, error: { code: 'unsolvable' } };
  return { ok: true, value: { par: plan.distance } };
}

export function toSetFile(title: string, tasks: TaskDef[]): SetFile {
  return { format: SET_FORMAT, version: SET_VERSION, title: title.trim().slice(0, MAX_TITLE_CHARS), tasks: tasks.map((t) => ({ eq: t.eq, target: t.target })) };
}

export function validateSetFile(data: unknown): Result<SetFile, SetError> {
  if (!isRecord(data) || data.format !== SET_FORMAT) return { ok: false, error: { code: 'wrongFormat' } };
  if (typeof data.version !== 'number') return { ok: false, error: { code: 'wrongFormat' } };
  if (data.version > SET_VERSION) return { ok: false, error: { code: 'newerVersion' } };
  if (typeof data.title !== 'string' || data.title.trim() === '') return { ok: false, error: { code: 'noTitle' } };
  if (!Array.isArray(data.tasks) || data.tasks.length === 0) return { ok: false, error: { code: 'noTasks' } };
  if (data.tasks.length > MAX_TASKS) return { ok: false, error: { code: 'tooMany' } };
  const tasks: TaskDef[] = [];
  for (const [index, raw] of data.tasks.entries()) {
    if (!isRecord(raw) || typeof raw.eq !== 'string' || typeof raw.target !== 'string') return { ok: false, error: { code: 'wrongFormat' } };
    const task = { eq: raw.eq, target: raw.target };
    const check = checkTask(task);
    if (!check.ok) return { ok: false, error: { code: 'badTask', index, error: check.error } };
    tasks.push(task);
  }
  return { ok: true, value: toSetFile(data.title, tasks) };
}

export function levelFromFile(file: SetFile, id: string): Level {
  return { id, title: file.title, blurb: '', tasks: file.tasks, source: 'custom' };
}
