/**
 * Color mode for the portal and every game: follow the system, light, dark or high contrast.
 *
 * The choice is a pure UI preference. It is kept in `sessionStorage` through `@edu/storage` under
 * `edu:ui:v1:theme`, so it carries over from the catalog into a game in the same tab and is gone when
 * the tab closes. It is applied as `data-theme` on <html>; `@edu/design-tokens/tokens.css` does the rest.
 * Pages run `themeBootScript()` inline in <head>, so the chosen mode is there before the first paint.
 */
import { createStore, type StorageBackend, type Store } from '@edu/storage';

export const THEME_MODES = ['auto', 'light', 'dark', 'contrast'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

/** Storage namespace shared by the portal and every game (not a game id: the choice is site-wide). */
export const THEME_STORE_ID = 'ui';
export const THEME_STORE_VERSION = 1;
export const THEME_KEY = 'theme';

export function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (THEME_MODES as readonly string[]).includes(value);
}

function store(backend?: StorageBackend): Store {
  return createStore(THEME_STORE_ID, backend ? { version: THEME_STORE_VERSION, backend } : { version: THEME_STORE_VERSION });
}

/** The stored mode, or `auto` when nothing (or something unknown) is stored. */
export function readThemeMode(backend?: StorageBackend): ThemeMode {
  return store(backend).get(THEME_KEY, isThemeMode) ?? 'auto';
}

/** Keeps the mode for this tab. `auto` removes the key: nothing is stored unless the user chose. */
export function writeThemeMode(mode: ThemeMode, backend?: StorageBackend): void {
  const s = store(backend);
  if (mode === 'auto') s.remove(THEME_KEY);
  else s.set(THEME_KEY, mode);
}

/** The part of <html> that the mode is written to; an interface so tests need no DOM. */
export interface ThemeRoot {
  dataset: DOMStringMap;
}

/** Sets `data-theme` on the root (none for `auto`, so the tokens follow `prefers-color-scheme`). */
export function applyThemeMode(mode: ThemeMode, root: ThemeRoot = document.documentElement): void {
  if (mode === 'auto') delete root.dataset['theme'];
  else root.dataset['theme'] = mode;
}

/** The mode currently applied to the root. */
export function currentThemeMode(root: ThemeRoot = document.documentElement): ThemeMode {
  const value = root.dataset['theme'];
  return isThemeMode(value) ? value : 'auto';
}

/** Store and apply in one step; what the switch calls. */
export function setThemeMode(mode: ThemeMode, root: ThemeRoot = document.documentElement, backend?: StorageBackend): void {
  writeThemeMode(mode, backend);
  applyThemeMode(mode, root);
}

/**
 * A tiny classic script for an inline <script> in <head>: applies the stored mode before the first
 * paint, so a dark or high-contrast page never flashes light. Same key and format as `@edu/storage`.
 */
export function themeBootScript(): string {
  const key = `edu:${THEME_STORE_ID}:v${THEME_STORE_VERSION}:${THEME_KEY}`;
  const modes = JSON.stringify(THEME_MODES.filter((m) => m !== 'auto'));
  return `try{var m=JSON.parse(sessionStorage.getItem(${JSON.stringify(key)}));if(${modes}.indexOf(m)>=0)document.documentElement.dataset.theme=m}catch(e){}`;
}
