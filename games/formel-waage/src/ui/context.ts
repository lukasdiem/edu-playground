import type { Locale } from '@edu/i18n';
import type { TFunction } from 'i18next';
import type { Level, TaskDef } from '../logic/levels.ts';
import type { HuntLevel, HuntRun } from '../logic/mistakes.ts';
import type { Progress, Settings, StoredSet } from '../logic/progress.ts';
import type { Run } from '../logic/runs.ts';
import type { Stars, TaskState } from '../logic/session.ts';

export interface Notice {
  kind: 'success' | 'error' | 'info';
  text: string;
}

export type Screen =
  | { name: 'start'; notice?: Notice }
  | { name: 'play'; run: Run }
  | { name: 'results'; level: Level; stars: Stars[]; tasks: TaskState[] }
  | { name: 'endless-results'; solved: number; tier: number }
  | { name: 'hunt'; run: HuntRun }
  | { name: 'hunt-results'; level: HuntLevel; stars: Stars[] }
  | { name: 'editor'; setId: string | null; draft?: EditorDraft };

export interface EditorDraft {
  id: string;
  title: string;
  tasks: TaskDef[];
}

export interface Ctx {
  t: TFunction;
  lng: Locale;
  progress(): Progress;
  saveProgress(p: Progress): void;
  /** True when the student chose to keep progress on this device (localStorage). */
  rememberOnDevice(): boolean;
  /** Turn keeping progress on the device on (writes it) or off (deletes it from the device). */
  setRememberOnDevice(on: boolean): void;
  settings(): Settings;
  saveSettings(s: Settings): void;
  customSets(): StoredSet[];
  saveCustomSet(set: StoredSet): void;
  removeCustomSet(id: string): void;
  sharedSetId: string | null;
  go(screen: Screen): void;
  announce(text: string): void;
}

export interface View {
  el: HTMLElement;
  title: string;
  destroy?(): void;
}
