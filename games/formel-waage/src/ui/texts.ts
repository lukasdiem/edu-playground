/** Small shared pieces: error texts, star rows, banners. */
import type { TFunction } from 'i18next';
import { localize, type Level } from '../logic/levels.ts';
import type { SetError, TaskError } from '../logic/sets.ts';
import type { Notice } from './context.ts';
import { h, icon } from './dom.ts';

export function levelTitle(level: Level, lng: 'de' | 'en'): string {
  return localize(level.title, lng);
}

export function taskErrorText(t: TFunction, e: TaskError): string {
  if (e.code === 'parse') {
    const where = e.error.at === undefined ? '' : ` ${t('editor.errors.at', { n: e.error.at + 1 })}`;
    return t(`editor.errors.parse.${e.error.code}`) + where;
  }
  return t(`editor.errors.${e.code}`);
}

export function setErrorText(t: TFunction, e: SetError): string {
  if (e.code === 'badTask') return t('import.badTask', { n: e.index + 1, problem: taskErrorText(t, e.error) });
  return t(`import.${e.code}`);
}

export function stars(count: number, label: string, big = false): HTMLElement {
  return h(
    'span',
    { class: `stars ${big ? 'stars--big' : ''}`.trim(), attrs: { role: 'img', 'aria-label': label } },
    ...[1, 2, 3].map((n) => icon(n <= count ? 'star_fill' : 'star', n <= count ? 'is-on' : '')),
  );
}

export function noticeBanner(notice: Notice): HTMLElement {
  const iconName = notice.kind === 'success' ? 'check_circle' : notice.kind === 'error' ? 'error' : 'info';
  return h('div', { class: `banner banner--${notice.kind}`, attrs: { role: notice.kind === 'error' ? 'alert' : 'status' } }, icon(iconName), h('p', { text: notice.text }));
}
