/**
 * Build-time discovery: every `games/<id>/game.manifest.ts` and every `apps/<id>/app.manifest.json`
 * becomes a catalog entry. Adding a game or app never needs a change here.
 */
import type { GameManifest } from '@edu/game-sdk';
import { appEntry, gameEntry } from './catalog.ts';
import type { AppManifest, CatalogEntry } from './types.ts';

const games = import.meta.glob<{ default: GameManifest }>('../../../../games/*/game.manifest.ts', { eager: true });
const apps = import.meta.glob<{ default: AppManifest }>('../../../*/app.manifest.json', { eager: true });

/** The folder name must equal the id, because the site serves each build from its folder name. */
function checkFolder(path: string, id: string): void {
  const folder = path.split('/').at(-2);
  if (folder !== id) throw new Error(`${path}: id "${id}" must match its folder name "${folder}"`);
}

export const GAMES: CatalogEntry[] = Object.entries(games).map(([path, m]) => {
  checkFolder(path, m.default.id);
  return gameEntry(m.default);
});
export const APPS: CatalogEntry[] = Object.entries(apps).map(([path, m]) => {
  checkFolder(path, m.default.id);
  return appEntry(m.default);
});
