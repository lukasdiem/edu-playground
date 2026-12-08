/** Title screen: pitch, tempo, starter levels, the student's loaded sets and the teacher entry. */
import { sitePageHref } from '@edu/game-sdk';
import type { Tempo } from '../logic/engine.ts';
import { STARTER_LEVELS } from '../logic/levels.ts';
import type { StoredSet } from '../logic/progress.ts';
import { parseSetJson, setFromFile, type SentenceSet } from '../logic/sets.ts';
import type { Ctx, Notice, Screen, View } from './context.ts';
import { button, h, icon } from './dom.ts';
import { categoryLabel, setErrorText, setTitle } from './texts.ts';

const MAX_FILE_BYTES = 256 * 1024;

export function newSetId(): string {
  const random = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `custom-${random.toLowerCase()}`;
}

export function noticeBanner(notice: Notice): HTMLElement {
  const iconName = notice.kind === 'success' ? 'check_circle' : notice.kind === 'error' ? 'error' : 'info';
  return h('div', { class: `banner banner--${notice.kind}`, attrs: { role: notice.kind === 'error' ? 'alert' : 'status' } }, icon(iconName), h('p', { text: notice.text }));
}

function stars(count: number, label: string): HTMLElement {
  return h(
    'span',
    { class: 'stars', attrs: { role: 'img', 'aria-label': label } },
    ...[1, 2, 3].map((n) => icon(n <= count ? 'star_fill' : 'star', n <= count ? 'is-on' : '')),
  );
}

export function renderStart(ctx: Ctx, screen: Extract<Screen, { name: 'start' }>): View {
  const { t } = ctx;
  const progress = ctx.progress();
  const custom = ctx.customSets();
  const recommended = STARTER_LEVELS.find((l) => !progress[l.id])?.id ?? null;

  const play = (set: SentenceSet): void => ctx.go({ name: 'play', set });

  function levelCard(set: SentenceSet, extra?: { stored: StoredSet }): HTMLElement {
    const title = setTitle(set, ctx.lng);
    const best = progress[set.id];
    const isNext = set.id === recommended;
    const actions = h('div', { class: 'level__actions' });
    if (extra) {
      actions.append(
        h(
          'button',
          { class: 'icon-btn', attrs: { type: 'button', 'aria-label': t('start.edit', { title }), title: t('start.edit', { title }) }, on: { click: () => ctx.go({ name: 'editor', setId: extra.stored.id }) } },
          icon('edit'),
        ),
        h(
          'button',
          {
            class: 'icon-btn',
            attrs: { type: 'button', 'aria-label': t('start.remove', { title }), title: t('start.remove', { title }) },
            on: {
              click: () => {
                ctx.removeCustomSet(extra.stored.id);
                ctx.go({ name: 'start' });
              },
            },
          },
          icon('delete'),
        ),
      );
    }
    actions.append(
      button({
        variant: isNext ? 'play' : 'tonal',
        label: t('start.play'),
        icon: 'play_arrow',
        onClick: () => play(set),
        attrs: { 'aria-label': t('start.playLevel', { title }) },
      }),
    );
    return h(
      'li',
      { class: `level heft ${isNext ? 'level--next' : ''}`.trim(), attrs: { 'data-level': set.id } },
      h('span', { class: 'level__cat', text: categoryLabel(t, set) }),
      h('h3', { class: 'level__title', text: title, attrs: { lang: set.source === 'starter' ? ctx.lng : null } }),
      h(
        'p',
        { class: 'level__meta' },
        h('span', { text: t('start.sentences', { count: set.items.length }) }),
        best ? stars(best.stars, t('start.best', { stars: best.stars })) : null,
      ),
      actions,
    );
  }

  // Tempo: a radio group styled as a segmented control.
  const tempos: Tempo[] = ['calm', 'normal', 'fast'];
  const tempoLabels: Record<Tempo, string> = { calm: t('start.tempoCalm'), normal: t('start.tempoNormal'), fast: t('start.tempoFast') };
  const tempo = h(
    'fieldset',
    { class: 'tempo' },
    h('legend', { text: t('start.tempo') }),
    h(
      'div',
      { class: 'seg seg--radio' },
      ...tempos.map((value) => {
        const input = h('input', {
          attrs: { type: 'radio', name: 'tempo', value, id: `tempo-${value}`, checked: value === ctx.tempo },
          on: { change: () => ctx.setTempo(value) },
        });
        input.checked = value === ctx.tempo;
        return h('label', { attrs: { for: `tempo-${value}` } }, input, h('span', { text: tempoLabels[value] }));
      }),
    ),
  );

  // File import (teacher sets).
  const fileInput = h('input', { class: 'visually-hidden', attrs: { type: 'file', accept: '.json,application/json', tabindex: -1, 'aria-hidden': 'true' } });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      ctx.go({ name: 'start', notice: { kind: 'error', text: t('import.notJson') } });
      return;
    }
    const result = parseSetJson(await file.text());
    if (!result.ok) {
      ctx.go({ name: 'start', notice: { kind: 'error', text: setErrorText(t, result.error) } });
      return;
    }
    ctx.saveCustomSet({ id: newSetId(), file: result.value });
    ctx.go({ name: 'start', notice: { kind: 'success', text: t('import.loaded', { title: result.value.title }) } });
  });

  const shared = ctx.sharedSetId ? custom.find((s) => s.id === ctx.sharedSetId) : undefined;
  const sharedSet = shared ? setFromFile(shared.file, shared.id) : null;

  const customList = custom.map((s) => levelCard(setFromFile(s.file, s.id), { stored: s }));

  const el = h(
    'div',
    { class: 'start' },
    h(
      'section',
      { class: 'hero' },
      h(
        'div',
        { class: 'hero__text' },
        h('p', { class: 'kicker', text: t('start.eyebrow') }),
        h('h1', { text: t('start.title'), attrs: { tabindex: -1 } }),
        h('p', { class: 'lead', text: t('start.pitch') }),
        h('p', { class: 'how' }, icon('keyboard'), h('span', { text: t('start.how') })),
      ),
      demoBoard(),
    ),
    screen.notice ? noticeBanner(screen.notice) : null,
    sharedSet
      ? h(
          'section',
          { class: 'shared heft', attrs: { 'aria-labelledby': 'shared-title' } },
          h('h2', { text: t('start.sharedTitle'), attrs: { id: 'shared-title' } }),
          h('p', { text: t('start.sharedLoaded', { title: setTitle(sharedSet, ctx.lng) }) }),
          button({ variant: 'play', label: t('start.play'), icon: 'play_arrow', onClick: () => play(sharedSet), attrs: { 'aria-label': t('start.playLevel', { title: setTitle(sharedSet, ctx.lng) }) } }),
        )
      : null,
    tempo,
    h(
      'section',
      { class: 'levels', attrs: { 'aria-labelledby': 'levels-title' } },
      h('h2', { text: t('start.levelsTitle'), attrs: { id: 'levels-title' } }),
      h('ol', { class: 'level-grid' }, ...STARTER_LEVELS.map((l) => levelCard(l))),
    ),
    h(
      'section',
      { class: 'custom', attrs: { 'aria-labelledby': 'custom-title' } },
      h('h2', { text: t('start.customTitle'), attrs: { id: 'custom-title' } }),
      customList.length > 0 ? h('ul', { class: 'level-grid' }, ...customList) : h('p', { class: 'muted', text: t('start.customEmpty') }),
      h(
        'div',
        { class: 'row' },
        button({ variant: 'outlined', label: t('start.openFile'), icon: 'upload', onClick: () => fileInput.click() }),
        button({ variant: 'text', label: t('start.create'), icon: 'school', onClick: () => ctx.go({ name: 'editor', setId: null }) }),
        fileInput,
      ),
      h('p', { class: 'muted small', text: t('start.teacherHint') }),
    ),
    h('p', { class: 'muted small session-note', text: t('start.sessionNote') }),
    legalLinks(ctx),
  );

  return { el, title: t('start.title') };
}

/** Impressum and Datenschutz live on the portal, two folders up (dist/games/<id>/ → dist/). */
function legalLinks(ctx: Ctx): HTMLElement {
  const { t, lng } = ctx;
  return h(
    'nav',
    { class: 'legal', attrs: { 'aria-label': t('chrome.legal') } },
    h('a', { attrs: { href: sitePageHref('imprint', lng, 2) }, text: t('chrome.imprint') }),
    h('a', { attrs: { href: sitePageHref('privacy', lng, 2) }, text: t('chrome.privacy') }),
  );
}

/** A small, static picture of the game: a falling sentence with the wrong word struck out. */
function demoBoard(): HTMLElement {
  return h(
    'div',
    { class: 'demo', attrs: { 'aria-hidden': 'true' } },
    h(
      'div',
      { class: 'demo__card heft', attrs: { lang: 'es' } },
      h('span', { text: 'Yo' }),
      h('span', { class: 'demo__hit' }, h('s', { text: 'soy' }), h('b', { text: 'estoy' })),
      h('span', { text: 'cansado.' }),
    ),
    h('div', { class: 'demo__card demo__card--far heft', attrs: { lang: 'es' } }, h('span', { text: 'Me gusto las tapas.' })),
    h('div', { class: 'demo__chalk' }),
  );
}
