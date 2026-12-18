/** Screen switching, shared state (session storage) and the language switch. */
import { createI18n, type I18n, type Locale } from '@edu/i18n';
import { createStore, type Store } from '@edu/storage';
import manifest from '../../game.manifest.ts';
import de from '../i18n/de.json';
import en from '../i18n/en.json';
import { TEMPOS, type Summary, type Tempo } from '../logic/engine.ts';
import { isProgressMap, isStoredSets, recordResult, upsertSet, type ProgressMap, type StoredSet } from '../logic/progress.ts';
import { renderChrome } from './chrome.ts';
import type { Ctx, Notice, Screen, View } from './context.ts';
import { h } from './dom.ts';
import { renderEditor } from './editor-screen.ts';
import { renderPlay } from './play-screen.ts';
import { renderResults } from './results-screen.ts';
import { renderStart } from './start-screen.ts';

const isTempo = (v: unknown): v is Tempo => (TEMPOS as readonly unknown[]).includes(v);

export interface AppOptions {
  root: HTMLElement;
  lng: Locale;
  /** A set that arrived through a shared link, already validated and stored. */
  sharedSetId?: string | null;
  /** Shown on the start screen, e.g. when a shared link could not be read. */
  notice?: Notice;
  store?: Store;
}

export async function startApp(o: AppOptions): Promise<{ ctx: Ctx; i18n: I18n }> {
  const i18n = await createI18n({ de, en }, { lng: o.lng });
  const store = o.store ?? createStore(manifest.id, { version: 1 });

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
    tempo: store.get('settings', (v): v is { tempo: Tempo } => typeof v === 'object' && v !== null && isTempo((v as { tempo?: unknown }).tempo))?.tempo ?? 'normal',
    setTempo(tempo) {
      ctx.tempo = tempo;
      store.set('settings', { tempo });
    },
    progress: () => store.get('progress', isProgressMap) ?? {},
    saveResult(levelId: string, summary: Summary) {
      const next: ProgressMap = recordResult(ctx.progress(), levelId, summary);
      store.set('progress', next);
    },
    customSets: () => store.get('teacher-sets', isStoredSets) ?? [],
    saveCustomSet(set: StoredSet) {
      store.set('teacher-sets', upsertSet(ctx.customSets(), set));
    },
    removeCustomSet(id: string) {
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
        // Move focus to the new screen's heading so screen readers follow the change.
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
      case 'editor':
        return renderEditor(ctx, screen);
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
