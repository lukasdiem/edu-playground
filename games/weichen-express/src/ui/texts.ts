/** Turning logic codes into UI text. */
import type { TFunction } from 'i18next';
import { PRONOUN } from '../logic/content/presente.ts';
import type { Hint, Rule } from '../logic/content/types.ts';

export function ruleText(t: TFunction, rule: Rule): string {
  switch (rule.kind) {
    case 'ending':
      return t('rule.ending', { pronoun: PRONOUN[rule.person], infinitive: rule.infinitive, ending: rule.ending, form: rule.form });
    case 'stem':
      return rule.person === 'nosotros' || rule.person === 'vosotros'
        ? t('rule.stemKeep', { infinitive: rule.infinitive, form: rule.form })
        : t('rule.stem', { infinitive: rule.infinitive, change: rule.change, pronoun: PRONOUN[rule.person], form: rule.form });
    case 'irregular':
      return t('rule.irregular', { infinitive: rule.infinitive, pronoun: PRONOUN[rule.person], form: rule.form });
    case 'serEstar':
      return t(`rule.serEstar.${rule.category}`);
    case 'article':
      return t(`rule.article.${rule.category}`, { noun: rule.noun, article: rule.article });
    case 'order':
      return t(`rule.order.${rule.category}`, { sentence: rule.sentence });
  }
}

export function hintText(t: TFunction, hint: Hint | null): string | null {
  if (!hint) return null;
  return hint.kind === 'person' ? t(`person.${hint.person}`) : hint.plural ? t('hint.plural') : t('hint.singular');
}
