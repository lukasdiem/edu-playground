/** Browser side of the catalog: filter chips, the result count and the detail sheets. */
import type { Purpose, SchoolLevel, Subject } from '@edu/game-sdk';
import { matches, NO_FILTER, type CatalogFilter } from '../catalog/filter.ts';

type Key = keyof CatalogFilter;
const KEYS: readonly Key[] = ['subject', 'purpose', 'level'];
const isKey = (v: string | undefined): v is Key => (KEYS as readonly string[]).includes(v ?? '');
const words = (v: string | undefined): string[] => (v ? v.split(' ').filter(Boolean) : []);

export function initCatalog(doc: Document): void {
  const filter: CatalogFilter = { ...NO_FILTER };
  const cards = [...doc.querySelectorAll<HTMLElement>('#cards [data-entry]')];
  const chips = [...doc.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const count = doc.getElementById('catalog-count');
  const empty = doc.getElementById('catalog-empty');

  function apply(): void {
    let shown = 0;
    for (const card of cards) {
      const ok = matches(
        {
          subjects: words(card.dataset.subjects) as Subject[],
          purposes: words(card.dataset.purposes) as Purpose[],
          levels: words(card.dataset.levels) as SchoolLevel[],
        },
        filter,
      );
      card.hidden = !ok;
      if (ok) shown += 1;
    }
    for (const chip of chips) {
      const key = chip.dataset.filter;
      if (isKey(key)) chip.setAttribute('aria-pressed', String((filter[key] ?? '') === chip.dataset.value));
    }
    if (count) {
      const template = (shown === 1 ? count.dataset.one : count.dataset.other) ?? '';
      count.textContent = template.replace('{n}', String(shown));
    }
    if (empty) empty.hidden = shown > 0;
  }

  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const key = chip.dataset.filter;
      if (!isKey(key)) return;
      const value = chip.dataset.value || null;
      // The values come from our own markup, which is rendered from the same vocabularies.
      (filter as Record<Key, string | null>)[key] = value;
      apply();
    });
  }
  doc.getElementById('filter-reset')?.addEventListener('click', () => {
    Object.assign(filter, NO_FILTER);
    apply();
    chips[0]?.focus();
  });

  // Filters start open (works without JS); on a phone they fold away behind the "Filter" button.
  const details = doc.getElementById('filters');
  if (details instanceof HTMLDetailsElement && window.matchMedia('(max-width: 599px)').matches) details.open = false;

  // Detail sheets: tapping a card title opens its dialog; the close button and the backdrop close it.
  for (const button of doc.querySelectorAll<HTMLButtonElement>('[data-sheet]')) {
    button.addEventListener('click', () => {
      const dialog = doc.getElementById(button.dataset.sheet ?? '');
      if (dialog instanceof HTMLDialogElement) dialog.showModal();
    });
  }
  for (const dialog of doc.querySelectorAll<HTMLDialogElement>('dialog.sheet')) {
    dialog.addEventListener('click', (event) => {
      const target = event.target;
      if (target === dialog || (target instanceof Element && target.closest('[data-close]'))) dialog.close();
    });
  }
}
