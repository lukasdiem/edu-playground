/**
 * "Dein Fortschritt": stars so far, the progress code to write down, and a field to load a code
 * from last time. The code is the only way progress survives the tab; nothing else is stored.
 */
import { decodeProgress, encodeProgress, isEmptyProgress, mergeProgress, summarize } from '../logic/progress-code.ts';
import type { Ctx } from './context.ts';
import { button, h, icon } from './dom.ts';

export interface ProgressCardOptions {
  /** Show the field to load a code (start screen). */
  input: boolean;
  /** Heading level: h2 on every screen that has an h1. */
  headingId: string;
}

export function progressCard(ctx: Ctx, o: ProgressCardOptions): HTMLElement {
  const { t } = ctx;
  const progress = ctx.progress();
  const empty = isEmptyProgress(progress);
  const sum = summarize(progress);
  const code = encodeProgress(progress);

  const copyStatus = h('span', { class: 'muted small', attrs: { role: 'status' } });
  const copy = button({
    variant: 'text',
    label: t('progress.copy'),
    icon: 'content_copy',
    onClick: () => {
      const done = (): void => void (copyStatus.textContent = t('progress.copied'));
      const failed = (): void => void (copyStatus.textContent = t('progress.copyFailed'));
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, failed);
      else failed();
    },
  });

  const codeBlock = empty
    ? null
    : h(
        'div',
        { class: 'pcode' },
        h('p', { class: 'pcode__label', text: t('progress.codeLabel') }),
        // Each symbol is read out on its own; the dashes only group them visually.
        h('p', { class: 'pcode__value', attrs: { 'aria-label': t('progress.codeSpoken', { code: [...code.replace(/-/g, '')].join(' ') }) } }, h('code', { text: code })),
        h('div', { class: 'row' }, copy, copyStatus),
        h('p', { class: 'muted small', text: t('progress.codeHelp') }),
      );

  let remember: HTMLElement | null = null;
  if (o.input) {
    const switchId = `${o.headingId}-device`;
    const on = ctx.rememberOnDevice();
    const set = (value: boolean): void => {
      ctx.setRememberOnDevice(value);
      ctx.go({ name: 'start', notice: { kind: value ? 'success' : 'info', text: t(value ? 'progress.deviceOn' : 'progress.deviceOff') } });
      document.getElementById(switchId)?.focus();
    };
    const box = h('input', {
      class: 'switch__input',
      attrs: { id: switchId, type: 'checkbox', role: 'switch', checked: on, 'aria-describedby': `${switchId}-help` },
      on: { change: () => set(box.checked) },
    });
    remember = h(
      'div',
      { class: 'pcode__device' },
      h('label', { class: 'switch' }, box, h('span', { text: t('progress.device') })),
      h('p', { class: 'muted small', attrs: { id: `${switchId}-help` }, text: t('progress.deviceHelp') }),
      on ? button({ variant: 'text', label: t('progress.deviceDelete'), icon: 'delete', onClick: () => set(false) }) : null,
    );
  }

  let form: HTMLElement | null = null;
  if (o.input) {
    const inputId = `${o.headingId}-input`;
    const errorId = `${o.headingId}-error`;
    const error = h('p', { class: 'field__problem', attrs: { id: errorId, role: 'alert' } });
    const input = h('input', {
      class: 'pcode__input',
      attrs: { id: inputId, type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'XXXX-XXXX-XXXX', maxlength: 20, 'aria-describedby': errorId },
    });
    form = h(
      'form',
      {
        class: 'pcode__form',
        on: {
          submit: (e) => {
            e.preventDefault();
            const r = decodeProgress(input.value);
            if (!r.ok) {
              error.textContent = t(`progress.errors.${r.error}`);
              input.setAttribute('aria-invalid', 'true');
              input.focus();
              return;
            }
            const merged = mergeProgress(ctx.progress(), r.progress);
            ctx.saveProgress(merged);
            const s = summarize(merged);
            ctx.go({ name: 'start', notice: { kind: 'success', text: t('progress.loaded', { stars: s.stars, max: s.maxStars }) } });
          },
        },
      },
      h('label', { attrs: { for: inputId }, text: t(empty ? 'progress.loadFirst' : 'progress.load') }),
      h('div', { class: 'pcode__entry' }, input, button({ variant: 'tonal', label: t('progress.loadButton'), icon: 'upload', attrs: { type: 'submit' } })),
      error,
    );
  }

  return h(
    'section',
    { class: 'progress-card heft', attrs: { 'aria-labelledby': o.headingId } },
    h('h2', { attrs: { id: o.headingId }, text: t('progress.title') }),
    empty
      ? h('p', { text: t('progress.empty') })
      : h(
          'p',
          { class: 'progress-card__sum' },
          icon('star_fill', 'is-on'),
          h('span', { text: t('progress.summary', { stars: sum.stars, max: sum.maxStars, done: sum.levelsDone, levels: sum.levels }) }),
        ),
    !empty && progress.endlessBest > 0 ? h('p', { class: 'muted', text: t('progress.endless', { count: progress.endlessBest }) }) : null,
    codeBlock,
    form,
    remember,
  );
}
