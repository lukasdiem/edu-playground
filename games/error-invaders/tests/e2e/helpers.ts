import { expect, type Locator, type Page } from '@playwright/test';
import { STARTER_LEVELS } from '../../src/logic/levels.ts';
import { parseSentence, type Sentence } from '../../src/logic/sentence.ts';

export const STORAGE_PREFIX = 'edu:error-invaders:v1:';

const KNOWN: Sentence[] = STARTER_LEVELS.flatMap((l) =>
  l.items.map((i) => {
    const r = parseSentence(i.text);
    if (!r.ok) throw new Error(i.text);
    return r.value;
  }),
);

/** The live (not yet resolved) sentence card that is lowest on the board. */
export function activeCard(page: Page): Locator {
  return page.locator('.invader:not(.is-done)').first();
}

export async function cardTokens(card: Locator): Promise<string[]> {
  return card.locator('.word').evaluateAll((els) => els.map((e) => (e.textContent ?? '').trim()));
}

/** Index of the wrong word in a card, or null for a correct sentence. Sentences come from the given list or the starter levels. */
export async function wrongIndex(card: Locator, extra: Sentence[] = []): Promise<number | null> {
  const tokens = await cardTokens(card);
  const match = [...extra, ...KNOWN].find((s) => s.tokens.join(' ') === tokens.join(' '));
  if (!match) throw new Error(`Unknown sentence: ${tokens.join(' ')}`);
  return match.target?.index ?? null;
}

/** Solve the lowest card correctly: hit the wrong word or let a correct sentence pass. */
export async function solveNext(page: Page, extra: Sentence[] = []): Promise<void> {
  const card = activeCard(page);
  await expect(card).toBeVisible();
  const index = await wrongIndex(card, extra);
  // The card keeps falling, so a pointer click can land on the neighbouring word while it moves.
  // Dispatching the click on the element tests the rules without that timing; pointer clicks are covered elsewhere.
  if (index === null) await card.locator('.pass').dispatchEvent('click');
  else await card.locator('.word').nth(index).dispatchEvent('click');
}

export async function playLevel(page: Page, levelName: RegExp): Promise<void> {
  await page.getByRole('button', { name: levelName }).click();
  await expect(page.locator('.board')).toBeVisible();
}
