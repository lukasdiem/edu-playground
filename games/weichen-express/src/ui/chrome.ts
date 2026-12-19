/** Top app bar: back to the catalog, title, DE/EN switch, color mode, fullscreen toggle. */
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@edu/game-sdk';
import { LOCALES, type Locale } from '@edu/i18n';
import { createThemeSwitch } from '@edu/theme/switch';
import type { TFunction } from 'i18next';
import { h, icon } from './dom.ts';

export interface ChromeOptions {
  t: TFunction;
  lng: Locale;
  onLocale(lng: Locale): void;
}

export function renderChrome(o: ChromeOptions): { el: HTMLElement; destroy(): void } {
  const { t } = o;
  const langs = h(
    'div',
    { class: 'seg', attrs: { role: 'group', 'aria-label': t('chrome.language') } },
    ...LOCALES.map((l) =>
      h(
        'button',
        { attrs: { type: 'button', 'aria-pressed': String(l === o.lng), lang: l, title: l === 'de' ? 'Deutsch' : 'English' }, on: { click: () => l !== o.lng && o.onLocale(l) } },
        l.toUpperCase(),
        h('span', { class: 'visually-hidden', text: l === 'de' ? ' Deutsch' : ' English' }),
      ),
    ),
  );

  const fsLabel = (): string => (isFullscreen() ? t('chrome.fullscreenOff') : t('chrome.fullscreenOn'));
  const fsButton = h(
    'button',
    { class: 'icon-btn', attrs: { type: 'button', 'aria-label': fsLabel(), title: fsLabel() }, on: { click: () => void toggleFullscreen() } },
    icon(isFullscreen() ? 'fullscreen_exit' : 'fullscreen'),
  );
  const stop = onFullscreenChange((active) => {
    fsButton.replaceChildren(icon(active ? 'fullscreen_exit' : 'fullscreen'));
    fsButton.setAttribute('aria-label', fsLabel());
    fsButton.setAttribute('title', fsLabel());
  });

  const theme = createThemeSwitch({
    texts: {
      label: t('chrome.colorMode'),
      button: t('chrome.colorModeButton', { mode: '{mode}' }),
      modes: { auto: t('chrome.colorModes.auto'), light: t('chrome.colorModes.light'), dark: t('chrome.colorModes.dark'), contrast: t('chrome.colorModes.contrast') },
    },
  });

  const el = h(
    'header',
    { class: 'topbar' },
    h(
      'div',
      { class: 'topbar__inner' },
      // The catalog lives two levels up (dist/games/<id>/ → dist/). Relative, so the Pages base path works.
      h('a', { class: 'topbar__back', attrs: { href: `../../?lang=${o.lng}` } }, icon('arrow_back'), h('span', { text: t('chrome.back') })),
      h('span', { class: 'topbar__title', text: t('start.title') }),
      h('div', { class: 'topbar__actions' }, langs, theme.el, canFullscreen() ? fsButton : null),
    ),
  );
  return {
    el,
    destroy: () => {
      stop();
      theme.destroy();
    },
  };
}
