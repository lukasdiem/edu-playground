/** What a train carries and how its answer is explained. All Spanish; the UI adds German/English text. */
import type { Rng } from '../rng.ts';

export type Person = 'yo' | 'tu' | 'el' | 'nosotros' | 'vosotros' | 'ellos';
export const PERSONS: readonly Person[] = ['yo', 'tu', 'el', 'nosotros', 'vosotros', 'ellos'];

export type SerEstarCategory = 'identity' | 'origin' | 'trait' | 'time' | 'event' | 'location' | 'state' | 'existence';
export type OrderCategory = 'svo' | 'adjective' | 'negation' | 'question' | 'irA' | 'time' | 'gustar' | 'pronoun' | 'reflexive' | 'double';
export type ArticleCategory = 'masc-o' | 'fem-a' | 'plural-m' | 'plural-f' | 'fem-suffix' | 'masc-ma' | 'exception-fem' | 'exception-masc' | 'ending-e';

/** Why an answer is right; the UI turns it into a sentence in the UI language. */
export type Rule =
  | { kind: 'ending'; person: Person; infinitive: string; ending: string; form: string }
  | { kind: 'stem'; person: Person; infinitive: string; change: string; form: string }
  | { kind: 'irregular'; person: Person; infinitive: string; form: string }
  | { kind: 'serEstar'; category: SerEstarCategory; form: string }
  | { kind: 'article'; category: ArticleCategory; noun: string; article: string }
  | { kind: 'order'; category: OrderCategory; sentence: string };

/** A scaffold shown on easy levels only. */
export type Hint = { kind: 'person'; person: Person } | { kind: 'number'; plural: boolean };

export interface Task {
  /** Stable id of the item, e.g. `presente:comer:nosotros`; used for repeats and the summary. */
  key: string;
  /** Text on the train, in Spanish. `___` marks the gap. */
  cue: string;
  /** The station label that is right. */
  answer: string;
  rule: Rule;
  hint: Hint | null;
}

/** A few trains that share the same station signs. */
export interface Group {
  /** What the group practises (e.g. one verb); recent families are avoided so trains vary. */
  family: string;
  labels: string[];
  tasks: Task[];
}

export type TopicId = 'presente' | 'ser-estar-hay' | 'articulos' | 'satzbau';

export interface Topic {
  id: TopicId;
  /** Most stations this topic can fill with sensible signs. */
  maxStations: number;
  /** A group for the given language level (1–5) and number of stations. `avoid` lists keys used recently. */
  group(level: number, stations: number, rng: Rng, avoid: ReadonlySet<string>): Group;
}
