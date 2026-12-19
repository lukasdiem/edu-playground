/**
 * Progress code: the level per topic and how many timetables were finished, packed into a short code
 * such as "1A2B-3C4D-5E6F" (see "Progress codes" in docs/COMPLIANCE.md). Students write it down and
 * type it in next time; nothing about the person is in it.
 *
 * Layout (version 1, most significant first): 4 bits version, then per topic in CODE_TOPIC_IDS
 * 3 bits language level (0 = not played), 2 bits track level − 1, 5 bits timetables (capped at 31);
 * the rest of the 55 bits is zero.
 */
import { bitsOf, bitsToCode, codeToBits, type CodeError } from '@edu/progress-code';
import { LANG_MAX, LANG_MIN, TRACK_MAX, TRACK_MIN } from './adaptive.ts';
import type { TopicId } from './content/index.ts';
import type { ProgressMap, TopicProgress } from './progress.ts';

const VERSION = 1;
const VERSION_BITS = 4;
const TOPIC_BITS = 10;
export const TIMETABLES_MAX = 31;

/** Fixed order of the topics in a code. Never reorder or remove; new topics go at the end. */
export const CODE_TOPIC_IDS: readonly TopicId[] = ['presente', 'ser-estar-hay', 'articulos', 'satzbau'];

export function encodeProgress(p: ProgressMap): string {
  let bits = bitsOf(VERSION, VERSION_BITS);
  for (const id of CODE_TOPIC_IDS) {
    const t = p[id];
    bits += t ? bitsOf(t.lang, 3) + bitsOf(t.track - 1, 2) + bitsOf(t.timetables, 5) : '0'.repeat(TOPIC_BITS);
  }
  return bitsToCode(bits);
}

export type DecodeError = CodeError | 'version';
export type DecodeResult = { ok: true; progress: ProgressMap } | { ok: false; error: DecodeError };

export function decodeProgress(input: string): DecodeResult {
  const r = codeToBits(input);
  if (!r.ok) return r;
  const bits = r.bits;
  if (parseInt(bits.slice(0, VERSION_BITS), 2) !== VERSION) return { ok: false, error: 'version' };
  const progress: ProgressMap = {};
  let at = VERSION_BITS;
  for (const id of CODE_TOPIC_IDS) {
    const lang = parseInt(bits.slice(at, at + 3), 2);
    const track = parseInt(bits.slice(at + 3, at + 5), 2) + 1;
    const timetables = parseInt(bits.slice(at + 5, at + 10), 2);
    at += TOPIC_BITS;
    if (lang === 0) {
      if (track !== 1 || timetables !== 0) return { ok: false, error: 'check' };
      continue;
    }
    if (lang < LANG_MIN || lang > LANG_MAX || track < TRACK_MIN || track > TRACK_MAX) return { ok: false, error: 'check' };
    progress[id] = { lang, track, timetables };
  }
  if (bits.slice(at).includes('1')) return { ok: false, error: 'check' };
  return { ok: true, progress };
}

/** A loaded code never lowers progress: per topic the higher level and the larger count win. */
export function mergeProgress(a: ProgressMap, b: ProgressMap): ProgressMap {
  const out: ProgressMap = { ...a };
  for (const id of CODE_TOPIC_IDS) {
    const x = a[id];
    const y = b[id];
    if (!y) continue;
    out[id] = x ? mergeTopic(x, y) : { ...y };
  }
  return out;
}

function mergeTopic(x: TopicProgress, y: TopicProgress): TopicProgress {
  return { lang: Math.max(x.lang, y.lang), track: Math.max(x.track, y.track), timetables: Math.max(x.timetables, y.timetables) };
}

export function isEmptyProgress(p: ProgressMap): boolean {
  return CODE_TOPIC_IDS.every((id) => !p[id]);
}
