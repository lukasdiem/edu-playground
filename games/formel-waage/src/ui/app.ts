/** Screen switching, session state and the language switch. */
import { createI18n, type I18n, type Locale } from '@edu/i18n';
import { createStore, deviceBackend, type Store } from '@edu/storage';
import manifest from '../../game.manifest.ts';
import de from '../i18n/de.json';
import en from '../i18n/en.json';
import { mergeProgress } from '../logic/progress-code.ts';
import { DEFAULT_SETTINGS, EMPTY_PROGRESS, isProgress, isSettings, isStoredSets, upsertSet } from '../logic/progress.ts';
import { renderChrome } from './chrome.ts';
import type { Ctx, Notice, Screen, View } from './context.ts';
import { h } from './dom.ts';
import { renderEditor } from './editor-screen.ts';
import { renderHunt } from './hunt-screen.ts';
import { renderPlay } from './play-screen.ts';
import { renderEndlessResults, renderHuntResults, renderResults } from './results-screen.ts';
import { renderStart } from './start-screen.ts';

export interface AppOptions {
  root: HTMLElement;
  lng: Locale;
  sharedSetId?: string | null;
  notice?: Notice;
  store?: Store;
  /** Progress kept on the device; only used after the student turned on "Auf diesem Gerät merken". */
  deviceStore?: Store;
}

export async function startApp(o: AppOptions): Promise<{ ctx: Ctx; i18n: I18n }> {
  const i18n = await createI18n({ de, en }, { lng: o.lng });
  const store = o.store ?? createStore(manifest.id, { version: 1 });
  const device = o.deviceStore ?? createStore(manifest.id, { version: 1, backend: deviceBackend() });
  // The opt-in is the saved progress itself: if it is on the device, the student turned it on.
  const onDevice = (): boolean => device.get('progress', isProgress) !== undefined;
  const saved = device.get('progress', isProgress);
  if (saved) store.set('progress', mergeProgress(store.get('progress', isProgress) ?? EMPTY_PROGRESS, saved));

  const header = h('div');
  const main = h('main', { class: 'main', attrs: { id: 'main', tabindex: -1 } });
  const live = h('div', { class: 'visually-hidden', attrs: { 'aria-live': 'polite', 'aria-atomic': 'true' } });
  o.root.replaceChildren(header, main, live);

  let current: Screen = o.notice ? { name: 'start', notice: o.notice } : { name: 'start' };
  let view: View | null = null;
  let chrome: { el: HTMLElement; destroy(): void } | null = null;

  const ctx: Ctx = {
    t: i18n.t.bind(i18n),
    lng: o.lng,
    progress: () => store.get('progress', isProgress) ?? EMPTY_PROGRESS,
    saveProgress(p) {
      store.set('progress', p);
      if (onDevice()) device.set('progress', p);
    },
    rememberOnDevice: onDevice,
    setRememberOnDevice(on) {
      if (on) device.set('progress', ctx.progress());
      else device.clear();
    },
    settings: () => store.get('settings', isSettings) ?? DEFAULT_SETTINGS,
    saveSettings: (v) => store.set('settings', v),
    customSets: () => store.get('teacher-sets', isStoredSets) ?? [],
    saveCustomSet(set) {
      store.set('teacher-sets', upsertSet(ctx.customSets(), set));
    },
    removeCustomSet(id) {
      store.set('teacher-sets', ctx.customSets().filter((s) => s.id !== id));
    },
    sharedSetId: o.sharedSetId ?? null,
    go(screen) {
      const sameScreen = screen.name === current.name;
      view?.destroy?.();
      current = screen;
      view = render(screen);
      main.replaceChildren(view.el);
      document.title = `${view.title} · ${ctx.t('start.title')}`;
      if (!sameScreen) {
        window.scrollTo({ top: 0 });
        const heading = view.el.querySelector<HTMLElement>('h1, h2');
        (heading ?? main).focus({ preventScroll: true });
      }
    },
    announce(text) {
      live.textContent = '';
      requestAnimationFrame(() => (live.textContent = text));
    },
  };

  function render(screen: Screen): View {
    switch (screen.name) {
      case 'start':
        return renderStart(ctx, screen);
      case 'play':
        return renderPlay(ctx, screen);
      case 'results':
        return renderResults(ctx, screen);
      case 'endless-results':
        return renderEndlessResults(ctx, screen);
      case 'editor':
        return renderEditor(ctx, screen);
      case 'hunt':
        return renderHunt(ctx, screen);
      case 'hunt-results':
        return renderHuntResults(ctx, screen);
    }
  }

  function renderHeader(): void {
    chrome?.destroy();
    chrome = renderChrome({ t: ctx.t, lng: ctx.lng, onLocale: setLocale });
    header.replaceChildren(chrome.el);
  }

  async function setLocale(lng: Locale): Promise<void> {
    await i18n.changeLanguage(lng);
    ctx.lng = lng;
    ctx.t = i18n.t.bind(i18n);
    applyLocale(lng);
    renderHeader();
    ctx.go(current);
  }

  applyLocale(o.lng);
  renderHeader();
  ctx.go(current);
  return { ctx, i18n };
}

function applyLocale(lng: Locale): void {
  document.documentElement.lang = lng;
  const url = new URL(window.location.href);
  url.searchParams.set('lang', lng);
  window.history.replaceState(null, '', url);
}
