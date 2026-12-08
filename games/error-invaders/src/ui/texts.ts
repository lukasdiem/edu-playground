/** Translating logic codes (parse problems, set file errors, categories) into UI text. */
import type { TFunction } from 'i18next';
import type { SentenceError } from '../logic/sentence.ts';
import type { Category, SentenceSet, SetError, UiLocale } from '../logic/sets.ts';
import { localize } from '../logic/sets.ts';

export function problemText(t: TFunction, error: SentenceError): string {
  return t(`problem.${error}`);
}

export function setErrorText(t: TFunction, error: SetError): string {
  if (error.code === 'badSentence') return t('import.badSentence', { n: error.index + 1, problem: problemText(t, error.error) });
  return t(`import.${error.code}`);
}

export function categoryLabel(t: TFunction, set: SentenceSet): string {
  if (set.source === 'custom') return t('category.custom');
  const cats = new Set(set.items.map((i) => i.category));
  const only = cats.size === 1 ? [...cats][0] : undefined;
  return only ? t(`category.${only}`) : t('category.mixed');
}

export function hintFor(t: TFunction, category: Category | undefined): string {
  return category ? t(`feedback.hint.${category}`) : t('feedback.hint.generic');
}

export function setTitle(set: SentenceSet, lng: UiLocale): string {
  return localize(set.title, lng);
}
