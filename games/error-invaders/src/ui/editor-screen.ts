/**
 * Teacher editor: build a set sentence by sentence (type, tap the wrong word, give the fix and a
 * one-line rule) or paste many lines in the text format. Share as a file or a link. Nothing leaves
 * the browser unless the teacher sends the file or link themselves.
 */
import { shareLink } from '@edu/share';
import { openQrDialog } from '@edu/share/qr';
import { MAX_RULE_CHARS, markError, parseSentence, plainWords, type Line } from '../logic/sentence.ts';
import { fileNameFor, formatSetText, parseSetText, setFromFile, toSetFile, validateSetFile, type SetFile } from '../logic/sets.ts';
import { encodeSet, shareUrl } from '../logic/share.ts';
import type { Ctx, EditorDraft, Notice, Screen, View } from './context.ts';
import { button, h, icon, iconButton } from './dom.ts';
import { newSetId, noticeBanner } from './start-screen.ts';
import { problemText } from './texts.ts';

/** Links longer than this may break in some messengers and mail programs. */
const LONG_LINK = 2000;

const stripPunctuation = (w: string): string => w.replace(/^[¿¡"'«“„(]+|[.,;:!?"'»”“)…]+$/gu, '') || w;

export function renderEditor(ctx: Ctx, screen: Extract<Screen, { name: 'editor' }>): View {
  const { t } = ctx;
  const draft: EditorDraft = (screen.draft ??= loadDraft(ctx, screen.setId));

  // ---------- Guided form state ----------
  /** Selected wrong word; null = "the sentence is correct"; undefined = nothing chosen yet. */
  let selected: number | null | undefined;
  let editing: number | null = null;

  const status = h('div', { class: 'editor__status', attrs: { role: 'status' } });
  const setStatus = (notice: Notice | null): void => void status.replaceChildren(...(notice ? [noticeBanner({ ...notice })] : []));

  const titleInput = h('input', {
    class: 'field__input',
    attrs: { id: 'set-title', type: 'text', maxlength: 80, placeholder: t('editor.setTitlePlaceholder'), autocomplete: 'off' },
    on: {
      input: () => {
        draft.title = titleInput.value;
        persist();
      },
    },
  });
  titleInput.value = draft.title;

  const sentenceInput = h('input', {
    class: 'field__input',
    attrs: { id: 'sentence', type: 'text', lang: 'es', maxlength: 160, placeholder: t('editor.sentencePlaceholder'), autocomplete: 'off', spellcheck: 'false' },
    on: { input: () => renderChips() },
  });
  const fixInput = h('input', { class: 'field__input', attrs: { id: 'fix', type: 'text', lang: 'es', maxlength: 60, autocomplete: 'off', spellcheck: 'false' } });
  const ruleInput = h('input', {
    class: 'field__input',
    attrs: { id: 'rule', type: 'text', maxlength: MAX_RULE_CHARS, placeholder: t('editor.rulePlaceholder'), autocomplete: 'off' },
  });
  const chips = h('div', { class: 'chips', attrs: { role: 'group', 'aria-labelledby': 'pick-label' } });
  const formProblem = h('p', { class: 'field__problem', attrs: { id: 'form-problem', 'aria-live': 'polite' } });
  const formTitle = h('h2', { text: t('editor.addTitle'), attrs: { id: 'form-title' } });
  const submit = button({ variant: 'filled', label: t('editor.add'), icon: 'add', onClick: () => submitForm() });
  const cancel = button({ variant: 'text', label: t('editor.cancel'), onClick: () => resetForm() });
  cancel.hidden = true;

  function words(): string[] {
    return plainWords(sentenceInput.value.replace(/[[\]|]/g, ''));
  }

  function renderChips(): void {
    const list = words();
    if (typeof selected === 'number' && selected >= list.length) selected = undefined;
    chips.replaceChildren(
      ...list.map((w, i) =>
        h('button', {
          class: 'chip chip--word',
          text: w,
          attrs: { type: 'button', 'aria-pressed': String(selected === i), lang: 'es' },
          on: {
            click: () => {
              const before = typeof selected === 'number' ? stripPunctuation(list[selected] ?? '') : '';
              selected = i;
              if (fixInput.value === '' || fixInput.value === before) fixInput.value = stripPunctuation(w);
              fixInput.disabled = false;
              renderChips();
              fixInput.focus();
              fixInput.select();
            },
          },
        }),
      ),
      h(
        'button',
        {
          class: 'chip',
          attrs: { type: 'button', 'aria-pressed': String(selected === null) },
          on: {
            click: () => {
              selected = null;
              fixInput.value = '';
              fixInput.disabled = true;
              renderChips();
            },
          },
        },
        icon('check'),
        h('span', { text: t('editor.noneWrong') }),
      ),
    );
  }

  function resetForm(): void {
    editing = null;
    selected = undefined;
    sentenceInput.value = '';
    fixInput.value = '';
    fixInput.disabled = false;
    ruleInput.value = '';
    formProblem.textContent = '';
    formTitle.textContent = t('editor.addTitle');
    submit.querySelector('span')?.replaceChildren(t('editor.add'));
    cancel.hidden = true;
    renderChips();
  }

  function submitForm(): void {
    const plain = sentenceInput.value.replace(/::/g, ':');
    if (words().length === 0) return showProblem(problemText(t, 'empty'), sentenceInput);
    if (selected === undefined) return showProblem(t('problem.pickWord'), chips.querySelector('button') ?? sentenceInput);
    if (selected !== null && fixInput.value.trim() === '') return showProblem(problemText(t, 'noFix'), fixInput);
    const parsed = parseSentence(markError(plain, selected, fixInput.value.replace(/[[\]|]/g, '')));
    if (!parsed.ok) return showProblem(problemText(t, parsed.error), sentenceInput);
    const line: Line = { sentence: parsed.value, rule: ruleInput.value.replace(/\s+/g, ' ').trim().slice(0, MAX_RULE_CHARS) };
    if (editing !== null) draft.lines[editing] = line;
    else draft.lines.push(line);
    const wasEditing = editing;
    resetForm();
    renderList();
    persist();
    if (wasEditing === null) sentenceInput.focus();
    else list.querySelectorAll<HTMLElement>('.item')[wasEditing]?.querySelector<HTMLElement>('.item__edit')?.focus();
  }

  function showProblem(text: string, focus: HTMLElement): void {
    formProblem.textContent = text;
    focus.focus();
  }

  function startEdit(index: number): void {
    const line = draft.lines[index];
    if (!line) return;
    const target = line.sentence.target;
    if (target && /\s/.test(target.wrong)) {
      // Several words marked as one error: only the text mode can show that faithfully.
      textDetails.open = true;
      textArea.value = formatSetText(draft.lines);
      textArea.focus();
      return;
    }
    editing = index;
    sentenceInput.value = line.sentence.tokens.join(' ');
    selected = target ? target.index : null;
    fixInput.value = target?.fix ?? '';
    fixInput.disabled = target === null;
    ruleInput.value = line.rule;
    formProblem.textContent = '';
    formTitle.textContent = t('editor.editTitle');
    submit.querySelector('span')?.replaceChildren(t('editor.save'));
    cancel.hidden = false;
    renderChips();
    form.scrollIntoView({ block: 'start', behavior: 'smooth' });
    sentenceInput.focus({ preventScroll: true });
  }

  // ---------- Sentence list ----------
  const list = h('ol', { class: 'items' });

  function preview(line: Line): HTMLElement {
    const p = h('p', { class: 'correction', attrs: { lang: 'es' } });
    const target = line.sentence.target;
    line.sentence.tokens.forEach((tok, i) => {
      if (i > 0) p.append(' ');
      if (target && i === target.index) p.append(h('s', { text: tok }), ' ', h('mark', { text: target.prefix + target.fix + target.suffix }));
      else p.append(tok);
    });
    if (!target) p.append(' ', h('span', { class: 'badge', text: t('editor.correctSentence'), attrs: { lang: ctx.lng } }));
    return p;
  }

  function renderList(): void {
    if (draft.lines.length === 0) {
      list.replaceChildren(h('li', { class: 'muted', text: t('editor.listEmpty') }));
      return;
    }
    list.replaceChildren(
      ...draft.lines.map((line, i) => {
        const n = i + 1;
        const edit = iconButton('edit', t('editor.editItem', { n }), () => startEdit(i));
        edit.classList.add('item__edit');
        return h(
          'li',
          { class: 'item' },
          h('div', { class: 'item__text' }, preview(line), line.rule ? h('p', { class: 'rule', text: line.rule }) : null),
          h(
            'div',
            { class: 'item__actions' },
            i > 0
              ? iconButton('arrow_upward', t('editor.moveUp', { n }), () => {
                  const [moved] = draft.lines.splice(i, 1);
                  if (moved) draft.lines.splice(i - 1, 0, moved);
                  renderList();
                  persist();
                  list.querySelectorAll<HTMLElement>('.item')[i - 1]?.querySelector<HTMLElement>('.item__edit')?.focus();
                })
              : null,
            edit,
            iconButton('delete', t('editor.deleteItem', { n }), () => {
              draft.lines.splice(i, 1);
              if (editing === i) resetForm();
              renderList();
              persist();
              (list.querySelector<HTMLElement>('.item__edit') ?? sentenceInput).focus();
            }),
          ),
        );
      }),
    );
  }

  // ---------- Text mode ----------
  const textArea = h('textarea', { class: 'field__input field__input--area', attrs: { id: 'set-text', rows: 10, lang: 'es', spellcheck: 'false' } });
  const textProblems = h('ul', { class: 'problems', attrs: { 'aria-live': 'polite' } });
  const textDetails = h(
    'details',
    { class: 'textmode' },
    h('summary', { text: t('editor.textMode') }),
    h('p', { class: 'muted', text: t('editor.textHelp') }),
    h('pre', { class: 'example', attrs: { lang: 'es' }, text: 'Yo [soy|estoy] cansado. :: Zustände → estar.\nEl agua está fría. :: Richtig!' }),
    h('label', { class: 'field__label', text: t('editor.textLabel'), attrs: { for: 'set-text' } }),
    textArea,
    textProblems,
    button({
      variant: 'tonal',
      label: t('editor.applyText'),
      icon: 'check',
      onClick: () => {
        const { lines, problems } = parseSetText(textArea.value);
        textProblems.replaceChildren(...problems.map((p) => h('li', { text: t('editor.lineProblem', { line: p.line, problem: problemText(t, p.error) }) })));
        if (problems.length > 0) return;
        draft.lines = lines;
        resetForm();
        renderList();
        persist();
        setStatus({ kind: 'success', text: t('editor.textApplied', { count: lines.length }) });
      },
    }),
  );
  textDetails.addEventListener('toggle', () => {
    if (textDetails.open) textArea.value = formatSetText(draft.lines);
  });

  // ---------- Saving and sharing ----------
  function currentFile(): SetFile | null {
    if (draft.title.trim() === '') {
      setStatus({ kind: 'error', text: t('editor.needTitle') });
      titleInput.focus();
      return null;
    }
    if (draft.lines.length === 0) {
      setStatus({ kind: 'error', text: t('editor.needSentence') });
      sentenceInput.focus();
      return null;
    }
    return toSetFile(draft.title, draft.lines);
  }

  function persist(): void {
    if (draft.title.trim() === '' || draft.lines.length === 0) return;
    const file = toSetFile(draft.title, draft.lines);
    if (validateSetFile(file).ok) ctx.saveCustomSet({ id: draft.id, file });
  }

  const linkOut = h('div', { class: 'linkout' });

  const actions = h(
    'div',
    { class: 'row editor__actions' },
    button({
      variant: 'play',
      label: t('editor.playTest'),
      icon: 'play_arrow',
      onClick: () => {
        const file = currentFile();
        if (file) ctx.go({ name: 'play', set: setFromFile(file, draft.id) });
      },
    }),
    button({
      variant: 'outlined',
      label: t('editor.download'),
      icon: 'download',
      onClick: () => {
        const file = currentFile();
        if (!file) return;
        const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }));
        const a = h('a', { attrs: { href: url, download: fileNameFor(file.title) } });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus({ kind: 'success', text: t('editor.saved') });
      },
    }),
    button({
      variant: 'outlined',
      label: t('editor.copyLink'),
      icon: 'link',
      onClick: async () => {
        const file = currentFile();
        if (!file) return;
        const url = shareUrl(window.location.href, await encodeSet(file));
        const field = h('input', { class: 'field__input', attrs: { id: 'share-link', type: 'text', readonly: true, value: url } });
        linkOut.replaceChildren(h('label', { class: 'field__label', text: t('editor.linkReady'), attrs: { for: 'share-link' } }), field);
        let copied = false;
        try {
          await navigator.clipboard.writeText(url);
          copied = true;
        } catch {
          field.focus();
          field.select();
        }
        const messages = [copied ? t('editor.linkCopied') : t('editor.linkReady')];
        if (url.length > LONG_LINK) messages.push(t('editor.linkLong'));
        setStatus({ kind: url.length > LONG_LINK ? 'info' : 'success', text: messages.join(' ') });
      },
    }),
    button({
      variant: 'outlined',
      label: t('editor.share'),
      icon: 'share',
      onClick: async () => {
        const file = currentFile();
        if (!file) return;
        const url = shareUrl(window.location.href, await encodeSet(file));
        // The text says what is shared: the preview card only knows the game, not the set.
        const text = t('editor.shareText', { title: file.title, count: file.sentences.length });
        const result = await shareLink({ title: file.title, text, url });
        if (result === 'shared') setStatus({ kind: 'success', text: t('editor.shared') });
        else if (result === 'copied') setStatus({ kind: 'success', text: t('editor.shareCopied') });
        else if (result === 'failed') setStatus({ kind: 'info', text: t('editor.shareFailed') });
      },
    }),
    button({
      variant: 'outlined',
      label: t('editor.qr'),
      icon: 'qr_code',
      onClick: async () => {
        const file = currentFile();
        if (!file) return;
        const url = shareUrl(window.location.href, await encodeSet(file));
        await openQrDialog(url, {
          title: file.title,
          hint: t('editor.qrHint'),
          codeLabel: t('editor.qrLabel', { title: file.title }),
          dense: t('editor.qrDense'),
          tooLong: t('editor.qrTooLong'),
          close: t('editor.qrClose'),
        });
      },
    }),
  );

  // ---------- Layout ----------
  const field = (id: string, label: string, input: HTMLElement): HTMLElement =>
    h('div', { class: 'field' }, h('label', { class: 'field__label', text: label, attrs: { for: id } }), input);

  const form = h(
    'section',
    { class: 'editor__form heft', attrs: { 'aria-labelledby': 'form-title' } },
    formTitle,
    field('sentence', t('editor.sentence'), sentenceInput),
    h('div', { class: 'field' }, h('p', { class: 'field__label', text: t('editor.pickWrong'), attrs: { id: 'pick-label' } }), chips),
    h('div', { class: 'field-row' }, field('fix', t('editor.fix'), fixInput), field('rule', t('editor.rule'), ruleInput)),
    formProblem,
    h('div', { class: 'row' }, submit, cancel),
  );
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.target as HTMLElement).matches('input')) {
      e.preventDefault();
      submitForm();
    }
  });

  const el = h(
    'div',
    { class: 'editor' },
    button({ variant: 'text', label: t('results.levels'), icon: 'arrow_back', onClick: () => ctx.go({ name: 'start' }), class: 'editor__back' }),
    h('h1', { text: t('editor.title'), attrs: { tabindex: -1 } }),
    h('p', { class: 'lead', text: t('editor.intro') }),
    noticeBanner({ kind: 'info', text: t('editor.sessionWarning') }),
    field('set-title', t('editor.setTitle'), titleInput),
    form,
    h('section', { class: 'editor__list', attrs: { 'aria-labelledby': 'list-title' } }, h('h2', { text: t('editor.listTitle'), attrs: { id: 'list-title' } }), list),
    textDetails,
    actions,
    linkOut,
    status,
  );

  renderChips();
  renderList();
  return { el, title: t('editor.title') };
}

function loadDraft(ctx: Ctx, setId: string | null): EditorDraft {
  const stored = setId ? ctx.customSets().find((s) => s.id === setId) : undefined;
  if (!stored) return { id: newSetId(), title: '', lines: [] };
  const lines: Line[] = [];
  for (const s of stored.file.sentences) {
    const r = parseSentence(s.text);
    if (r.ok) lines.push({ sentence: r.value, rule: s.rule });
  }
  return { id: stored.id, title: stored.file.title, lines };
}

