import type { LocalizedText, Purpose, SchoolLevel, StorageDeclaration, Subject } from '@edu/game-sdk';
import type { IconName } from '../icons.ts';

/**
 * Manifest of a non-game app listed on the portal (e.g. the Kreide design demo).
 * Lives in `apps/<id>/app.manifest.json`; the portal picks it up at build time.
 */
export interface AppManifest {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  /** A few words for the link preview card (see GameManifest.tagline). */
  tagline?: LocalizedText;
  icon: IconName;
  offline: boolean;
  privacy: { stores: StorageDeclaration[] };
}

/** One card in the catalog: a game or an app, normalized for rendering and filtering. */
export interface CatalogEntry {
  kind: 'game' | 'app';
  id: string;
  /** Site-relative folder, e.g. `games/error-invaders/`. */
  path: string;
  title: LocalizedText;
  summary: LocalizedText;
  icon: IconName;
  subjects: Subject[];
  purposes: Purpose[];
  age: { min: number; max: number } | null;
  levels: SchoolLevel[];
  estimatedMinutes: number | null;
  contentLanguage: string | null;
  offline: boolean;
  stores: StorageDeclaration[];
}
