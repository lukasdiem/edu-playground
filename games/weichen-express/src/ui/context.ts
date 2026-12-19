import type { Locale } from '@edu/i18n';
import type { TFunction } from 'i18next';
import type { Group, TopicId } from '../logic/content/index.ts';
import type { ProgressMap, Settings, TopicProgress } from '../logic/progress.ts';
import type { Summary } from '../logic/timetable.ts';
import type { Session } from '../logic/session.ts';
import type { CouplingSession } from '../logic/coupling.ts';

export type Screen =
  | { name: 'start'; notice?: string }
  | { name: 'play'; topic: TopicId; session?: Session; yard?: CouplingSession; carry?: readonly Group[] }
  | { name: 'results'; topic: TopicId; summary: Summary; progress: TopicProgress };

export interface Ctx {
  t: TFunction;
  lng: Locale;
  settings: Settings;
  saveSettings(s: Settings): void;
  progress(): ProgressMap;
  saveProgress(topic: TopicId, p: TopicProgress): void;
  /** Replace all progress, e.g. after loading a progress code. */
  replaceProgress(p: ProgressMap): void;
  go(screen: Screen): void;
  announce(text: string): void;
}

export interface View {
  el: HTMLElement;
  title: string;
  destroy?(): void;
}
