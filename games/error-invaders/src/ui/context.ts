import type { Locale } from '@edu/i18n';
import type { TFunction } from 'i18next';
import type { GameState, Summary, Tempo } from '../logic/engine.ts';
import type { ProgressMap, StoredSet } from '../logic/progress.ts';
import type { Line } from '../logic/sentence.ts';
import type { SentenceSet } from '../logic/sets.ts';

export interface Notice {
  kind: 'success' | 'error' | 'info';
  text: string;
}

export type Screen =
  | { name: 'start'; notice?: Notice }
  | { name: 'play'; set: SentenceSet; game?: GameState }
  | { name: 'results'; set: SentenceSet; game: GameState }
  | { name: 'editor'; setId: string | null; draft?: EditorDraft };

/** The editor's working copy; kept on the screen object so a language switch does not lose it. */
export interface EditorDraft {
  id: string;
  title: string;
  lines: Line[];
}

export interface Ctx {
  t: TFunction;
  lng: Locale;
  tempo: Tempo;
  setTempo(tempo: Tempo): void;
  progress(): ProgressMap;
  saveResult(levelId: string, summary: Summary): void;
  customSets(): StoredSet[];
  saveCustomSet(set: StoredSet): void;
  removeCustomSet(id: string): void;
  /** Id of the set that came in through a shared link in this visit, if any. */
  sharedSetId: string | null;
  go(screen: Screen): void;
  /** Polite screen-reader announcement. */
  announce(text: string): void;
}

export interface View {
  el: HTMLElement;
  /** Document title for this screen. */
  title: string;
  destroy?(): void;
}
