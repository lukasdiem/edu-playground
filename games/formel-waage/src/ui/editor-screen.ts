/**
 * Teacher mode: type equations or formulas, pick the variable to solve for, see them rendered and
 * checked, then play the set or share it as a link. The set stays in this tab; the link is how a
 * teacher keeps and shares it.
 */
import { shareLink, shareUrl } from '@edu/share';
import { openQrDialog } from '@edu/share/qr';
import type { TaskDef } from '../logic/levels.ts';
import { eq } from '../logic/parse.ts';
import { startLevel } from '../logic/runs.ts';
import { MAX_TASKS, checkTask, defaultTarget, levelFromFile, toSetFile, variablesOf } from '../logic/sets.ts';
import { encodeSet } from '../logic/share.ts';
import type { Ctx, EditorDraft, Screen, View } from './context.ts';
import { button, h, icon } from './dom.ts';
import { renderEquation } from './math.ts';
import { taskErrorText } from './texts.ts';

export function newSetId(): string {
  const random = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `custom-${random.toLowerCase()}`;
}

export function renderEditor(ctx: Ctx, screen: Extract<Screen, { name: 'editor' }>): View {
  const { t } = ctx;
  const stored = screen.setId ? ctx.customSets().find((s) => s.id === screen.setId) : undefined;
  const draft: EditorDraft = (screen.draft ??= stored
    ? { id: stored.id, title: stored.file.title, tasks: [...stored.file.tasks] }
    : { id: newSetId(), title: '', tasks: [] });

  const titleInput = h('input', { class: 'field__input', attrs: { id: 'set-title', type: 'text', maxlength: 80, autocomplete: 'off', value: draft.title } });
  titleInput.value = draft.title;
  titleInput.addEventListener('input', () => (draft.title = titleInput.value));

  const eqInput = h('input', { class: 'field__input field__input--math', attrs: { id: 'task-eq', type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: '2(x + 3) = 14', 'aria-describedby': 'task-problem' } });
  const targetSelect = h('select', { class: 'field__input', attrs: { id: 'task-target' } });
  const preview = h('div', { class: 'preview', attrs: { 'aria-live': 'polite' } });
  const problem = h('p', { class: 'field__problem', attrs: { id: 'task-problem' } });
  const list = h('ol', { class: 'items' });
  const setProblem = h('p', { class: 'field__problem', attrs: { role: 'alert' } });
  const linkOut = h('div', { class: 'linkout' });

  function refreshTargets(): void {
    const vars = variablesOf(eqInput.value);
    const keep = targetSelect.value;
    const fallback = defaultTarget(eqInput.value);
    targetSelect.replaceChildren(...vars.map((v) => h('option', { attrs: { value: v }, text: v })));
    targetSelect.value = vars.includes(keep) ? keep : (fallback ?? '');
    targetSelect.disabled = vars.length === 0;
  }

  function check(): { ok: true; task: TaskDef; par: number } | { ok: false; text: string } | null {
    if (eqInput.value.trim() === '') return null;
    const task = { eq: eqInput.value.trim(), target: targetSelect.value };
    const r = checkTask(task);
    return r.ok ? { ok: true, task, par: r.value.par } : { ok: false, text: taskErrorText(t, r.error) };
  }

  function refreshPreview(): void {
    const r = check();
    problem.textContent = r && !r.ok ? r.text : '';
    if (r?.ok) preview.replaceChildren(renderEquation(eq(r.task.eq), t), h('span', { class: 'muted small', text: t('editor.par', { count: r.par, target: r.task.target }) }));
    else preview.replaceChildren(h('span', { class: 'muted small', text: t('editor.previewEmpty') }));
  }

  eqInput.addEventListener('input', () => {
    refreshTargets();
    refreshPreview();
  });
  targetSelect.addEventListener('change', refreshPreview);

  function add(e?: Event): void {
    e?.preventDefault();
    const r = check();
    if (!r) {
      problem.textContent = t('editor.errors.parse.empty');
      eqInput.focus();
      return;
    }
    if (!r.ok) {
      eqInput.focus();
      return;
    }
    if (draft.tasks.length >= MAX_TASKS) {
      problem.textContent = t('editor.tooMany', { max: MAX_TASKS });
      return;
    }
    draft.tasks.push(r.task);
    eqInput.value = '';
    refreshTargets();
    refreshPreview();
    renderList();
    ctx.announce(t('editor.added', { count: draft.tasks.length }));
    eqInput.focus();
  }

  function renderList(): void {
    list.replaceChildren(
      ...(draft.tasks.length === 0
        ? [h('li', { class: 'muted', text: t('editor.empty') })]
        : draft.tasks.map((task, i) =>
            h(
              'li',
              { class: 'item' },
              h('div', { class: 'item__text' }, renderEquation(eq(task.eq), t), h('span', { class: 'muted small', text: t('editor.solveFor', { target: task.target }) })),
              h(
                'button',
                {
                  class: 'icon-btn',
                  attrs: { type: 'button', 'aria-label': t('editor.removeTask', { n: i + 1 }), title: t('editor.removeTask', { n: i + 1 }) },
                  on: {
                    click: () => {
                      draft.tasks.splice(i, 1);
                      renderList();
                    },
                  },
                },
                icon('delete'),
              ),
            ),
          )),
    );
  }

  function validDraft(): boolean {
    if (draft.title.trim() === '') {
      setProblem.textContent = t('editor.needTitle');
      titleInput.focus();
      return false;
    }
    if (draft.tasks.length === 0) {
      setProblem.textContent = t('editor.needTasks');
      eqInput.focus();
      return false;
    }
    setProblem.textContent = '';
    return true;
  }

  function save(): ReturnType<typeof toSetFile> {
    const file = toSetFile(draft.title, draft.tasks);
    ctx.saveCustomSet({ id: draft.id, file });
    return file;
  }

  const qrTexts = (title: string) => ({
    title,
    hint: t('editor.qrHint'),
    codeLabel: t('editor.qrLabel', { title }),
    dense: t('editor.qrDense'),
    tooLong: t('editor.qrTooLong'),
    close: t('editor.qrClose'),
  });

  async function makeLink(): Promise<void> {
    if (!validDraft()) return;
    const file = save();
    const url = shareUrl(window.location.href, await encodeSet(file));
    const field = h('input', { class: 'field__input', attrs: { type: 'text', readonly: true, id: 'share-link', value: url } });
    field.value = url;
    const status = h('span', { class: 'muted small', attrs: { role: 'status' } });
    linkOut.replaceChildren(
      h('label', { class: 'field__label', attrs: { for: 'share-link' }, text: t('editor.linkLabel') }),
      field,
      h(
        'div',
        { class: 'row' },
        button({
          variant: 'filled',
          label: t('editor.share'),
          icon: 'share',
          onClick: () => {
            // The text says what is shared: the preview card only knows the game, not the set.
            const text = t('editor.shareText', { title: file.title, count: file.tasks.length });
            void shareLink({ title: file.title, text, url }).then((r) => {
              status.textContent = r === 'shared' ? t('editor.shared') : r === 'copied' ? t('editor.shareCopied') : r === 'failed' ? t('editor.shareFailed') : '';
            });
          },
        }),
        button({
          variant: 'tonal',
          label: t('editor.qr'),
          icon: 'qr_code',
          onClick: () => void openQrDialog(url, qrTexts(file.title)),
        }),
        button({
          variant: 'tonal',
          label: t('editor.copy'),
          icon: 'content_copy',
          onClick: () => {
            field.select();
            void navigator.clipboard?.writeText(url).then(
              () => (status.textContent = t('editor.copied')),
              () => (status.textContent = t('editor.copyManually')),
            );
          },
        }),
        status,
      ),
      h('p', { class: 'muted small', text: t('editor.linkHint') }),
    );
    field.focus();
    field.select();
  }

  const el = h(
    'div',
    { class: 'editor' },
    button({ variant: 'text', label: t('editor.back'), icon: 'arrow_back', class: 'editor__back', onClick: () => ctx.go({ name: 'start' }) }),
    h('h1', { text: t('editor.title'), attrs: { tabindex: -1 } }),
    h('p', { class: 'lead', text: t('editor.intro') }),
    h('div', { class: 'field' }, h('label', { class: 'field__label', attrs: { for: 'set-title' }, text: t('editor.setTitle') }), titleInput),
    h(
      'form',
      { class: 'editor__form heft', on: { submit: add } },
      h('h2', { text: t('editor.newTask') }),
      h(
        'div',
        { class: 'field-row' },
        h('div', { class: 'field' }, h('label', { class: 'field__label', attrs: { for: 'task-eq' }, text: t('editor.equation') }), eqInput),
        h('div', { class: 'field field--target' }, h('label', { class: 'field__label', attrs: { for: 'task-target' }, text: t('editor.target') }), targetSelect),
      ),
      preview,
      problem,
      h(
        'details',
        { class: 'syntax' },
        h('summary', { text: t('editor.syntaxTitle') }),
        h('ul', {}, ...(['mul', 'frac', 'power', 'root', 'index'] as const).map((k) => h('li', { text: t(`editor.syntax.${k}`) }))),
      ),
      h('div', { class: 'row' }, h('button', { class: 'btn btn--filled', attrs: { type: 'submit' } }, icon('add'), h('span', { text: t('editor.add') }))),
    ),
    h('section', { class: 'tasklist', attrs: { 'aria-labelledby': 'tasks-title' } }, h('h2', { text: t('editor.tasksTitle'), attrs: { id: 'tasks-title' } }), list),
    setProblem,
    h(
      'div',
      { class: 'row' },
      button({
        variant: 'play',
        label: t('editor.savePlay'),
        icon: 'play_arrow',
        onClick: () => {
          if (!validDraft()) return;
          const file = save();
          ctx.go({ name: 'play', run: startLevel(levelFromFile(file, draft.id)) });
        },
      }),
      button({ variant: 'outlined', label: t('editor.makeLink'), icon: 'link', onClick: () => void makeLink() }),
    ),
    linkOut,
  );

  refreshTargets();
  refreshPreview();
  renderList();
  return { el, title: t('editor.title') };
}
