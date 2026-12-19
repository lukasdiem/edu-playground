/** Screen switching, shared state (session storage) and the language switch. */
import { createI18n, type I18n, type Locale } from '@edu/i18n';
import { createStore, type Store } from '@edu/storage';
import manifest from '../../game.manifest.ts';
import de from '../i18n/de.json';
import en from '../i18n/en.json';
import { DEFAULT_SETTINGS, isProgressMap, readSettings, type ProgressMap } from '../logic/progress.ts';
import { renderChrome } from './chrome.ts';
import type { Ctx, Screen, View } from './context.ts';
import { h } from './dom.ts';
import { renderPlay } from './play-screen.ts';
import { renderCoupling } from './coupling-screen.ts';
import { isCouplingTopic, type Group } from '../logic/content/index.ts';
import type { CouplingSession } from '../logic/coupling.ts';
import { renderResults } from './results-screen.ts';
import { renderStart } from './start-screen.ts';

export interface AppOptions {
  root: HTMLElement;
  lng: Locale;
  store?: Store;
}

export async function startApp(o: AppOptions): Promise<{ ctx: Ctx; i18n: I18n }> {
  const i18n = await createI18n({ de, en }, { lng: o.lng });
  const store = o.store ?? createStore(manifest.id, { version: 1 });

  const header = h('div');
  const main = h('main', { class: 'main', attrs: { id: 'main', tabindex: -1 } });
  const live = h('div', { class: 'visually-hidden', attrs: { 'aria-live': 'polite', 'aria-atomic': 'true' } });
  o.root.replaceChildren(header, main, live);

  let current: Screen = { name: 'start' };
  let view: View | null = null;
  let chrome: { el: HTMLElement; destroy(): void } | null = null;

  const ctx: Ctx = {
    t: i18n.t.bind(i18n),
    lng: o.lng,
    settings: readSettings(store.get('settings', (v): v is unknown => true)) ?? { ...DEFAULT_SETTINGS },
    saveSettings(s) {
      ctx.settings = s;
      store.set('settings', s);
    },
    progress: () => store.get('progress', isProgressMap) ?? {},
    saveProgress(topic, p) {
      const next: ProgressMap = { ...ctx.progress(), [topic]: p };
      store.set('progress', next);
    },
    replaceProgress(p) {
      store.set('progress', p);
    },
    go(screen) {
      const sameScreen = screen.name === current.name;
      view?.destroy?.();
      current = screen;
      view = render(screen);
      main.replaceChildren(view.el);
      main.dataset.screen = screen.name;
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
        return renderStart(ctx, screen.notice);
      case 'play':
        if (isCouplingTopic(screen.topic)) {
          // The yard keeps its session on the screen object, so a language switch rebuilds around it.
          const holder: { session?: CouplingSession; carry?: readonly Group[] } = { ...(screen.yard ? { session: screen.yard } : {}), ...(screen.carry ? { carry: screen.carry } : {}) };
          const view = renderCoupling(ctx, holder);
          if (holder.session) screen.yard = holder.session;
          return view;
        }
        return renderPlay(ctx, screen);
      case 'results':
        return renderResults(ctx, screen);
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
    // A running timetable keeps going: the play screen is rebuilt around the same session.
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
