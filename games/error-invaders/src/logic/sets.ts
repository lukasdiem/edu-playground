/**
 * Sentence sets: the starter levels and teacher-made sets share one shape. Teacher sets travel as a
 * small JSON file or inside a link; both are validated here, because they are untrusted input.
 */
import { MAX_RULE_CHARS, formatLine, formatSentence, parseLine, type Line, type SentenceError } from './sentence.ts';

export type UiLocale = 'de' | 'en';
export type LocalizedText = Record<UiLocale, string>;
/** Built-in content is translated; teacher content is written once, in whatever language the teacher uses. */
export type Text = string | LocalizedText;

export function localize(text: Text, lng: UiLocale): string {
  return typeof text === 'string' ? text : text[lng];
}

export const CATEGORIES = ['serEstar', 'gender', 'gustar', 'porPara', 'falseFriends', 'accents'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface SetItem {
  /** Bracket syntax without the rule, e.g. `Yo [soy|estoy] cansado.` */
  text: string;
  rule: Text;
  category?: Category;
}

export interface SentenceSet {
  id: string;
  title: Text;
  items: SetItem[];
  /** Built-in starter level or a teacher set. */
  source: 'starter' | 'custom';
}

export const SET_FORMAT = 'edu-playground/error-invaders-set';
export const SET_VERSION = 1;
export const MAX_TITLE_CHARS = 80;
export const MAX_ITEMS = 60;

/** What a teacher file or link contains. Plain strings only: no ids, no names, no metadata. */
export interface SetFile {
  format: typeof SET_FORMAT;
  version: typeof SET_VERSION;
  title: string;
  sentences: { text: string; rule: string }[];
}

export type SetError =
  | { code: 'notJson' | 'wrongFormat' | 'newerVersion' | 'noSentences' | 'tooMany' | 'noTitle' }
  | { code: 'badSentence'; index: number; error: SentenceError };

export type SetResult = { ok: true; value: SetFile } | { ok: false; error: SetError };

export function toSetFile(title: string, lines: Line[]): SetFile {
  return {
    format: SET_FORMAT,
    version: SET_VERSION,
    title: title.trim().slice(0, MAX_TITLE_CHARS),
    sentences: lines.map((l) => ({ text: formatSentence(l.sentence), rule: l.rule })),
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Validate anything that claims to be a set file. */
export function validateSetFile(data: unknown): SetResult {
  if (!isRecord(data) || data.format !== SET_FORMAT) return { ok: false, error: { code: 'wrongFormat' } };
  if (typeof data.version !== 'number') return { ok: false, error: { code: 'wrongFormat' } };
  if (data.version > SET_VERSION) return { ok: false, error: { code: 'newerVersion' } };
  const title = typeof data.title === 'string' ? data.title.trim().slice(0, MAX_TITLE_CHARS) : '';
  if (title === '') return { ok: false, error: { code: 'noTitle' } };
  if (!Array.isArray(data.sentences) || data.sentences.length === 0) return { ok: false, error: { code: 'noSentences' } };
  if (data.sentences.length > MAX_ITEMS) return { ok: false, error: { code: 'tooMany' } };
  const sentences: SetFile['sentences'] = [];
  for (const [index, s] of data.sentences.entries()) {
    const text = isRecord(s) && typeof s.text === 'string' ? s.text : '';
    const rule = isRecord(s) && typeof s.rule === 'string' ? s.rule.trim().slice(0, MAX_RULE_CHARS) : '';
    if (text.includes('::')) return { ok: false, error: { code: 'badSentence', index, error: 'unclosed' } };
    const parsed = parseLine(text);
    if (!parsed.ok) return { ok: false, error: { code: 'badSentence', index, error: parsed.error } };
    sentences.push({ text: formatSentence(parsed.value.sentence), rule });
  }
  return { ok: true, value: { format: SET_FORMAT, version: SET_VERSION, title, sentences } };
}

export function parseSetJson(json: string): SetResult {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, error: { code: 'notJson' } };
  }
  return validateSetFile(data);
}

export function setFromFile(file: SetFile, id: string): SentenceSet {
  return { id, title: file.title, source: 'custom', items: file.sentences.map((s) => ({ text: s.text, rule: s.rule })) };
}

export interface TextProblem {
  line: number;
  error: SentenceError;
}

/** The editor's text mode: one sentence per line, `#` starts a comment, blank lines are skipped. */
export function parseSetText(text: string): { lines: Line[]; problems: TextProblem[] } {
  const lines: Line[] = [];
  const problems: TextProblem[] = [];
  for (const [i, raw] of text.split(/\r?\n/).entries()) {
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const parsed = parseLine(trimmed);
    if (parsed.ok) lines.push(parsed.value);
    else problems.push({ line: i + 1, error: parsed.error });
  }
  return { lines, problems };
}

export function formatSetText(lines: Line[]): string {
  return lines.map(formatLine).join('\n');
}

/** File name for a download, e.g. `ser-estar-7b.error-invaders.json`. */
export function fileNameFor(title: string): string {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `${slug || 'saetze'}.error-invaders.json`;
}
