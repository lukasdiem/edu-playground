import { expect, type Page } from '@playwright/test';
import { NOUNS } from '../../src/logic/content/articulos.ts';

export const STORAGE_PREFIX = 'edu:weichen-express:v1:';

/** Start screen → calm mode on → play a topic. Calm mode makes every train wait for "Abfahrt". */
export async function playCalm(page: Page, topic: RegExp = /Artikel: el, la, los, las: losfahren/): Promise<void> {
  await page.getByText('Ruhiger Modus').click();
  await page.getByRole('button', { name: topic }).click();
  await expect(page.locator('.stage')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Abfahrt' })).toBeEnabled();
}

/** The cargo text of the waiting train, without the hidden word for the gap. */
async function cue(page: Page): Promise<string> {
  return page.locator('.console__cue .cue').evaluate((el) =>
    [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent ?? '').join('').trim(),
  );
}

/** The right article for the waiting train (topic "Artikel"). */
export async function answer(page: Page): Promise<string> {
  const noun = await cue(page);
  const hit = NOUNS.find((n) => n.noun === noun);
  if (!hit) throw new Error(`unknown noun: ${noun}`);
  return hit.article;
}

async function heading(page: Page): Promise<string> {
  return ((await page.locator('.console__heading b').textContent()) ?? '').trim();
}

/** Set the switches until the route leads to `target` (Gray code over all switch states). */
export async function routeTo(page: Page, target: string, useKeyboard = false): Promise<void> {
  const levers = page.locator('.lever');
  const n = await levers.count();
  for (let i = 1; i <= 2 ** n && (await heading(page)) !== target; i++) {
    const bit = Math.log2(i & -i);
    const lever = levers.nth(bit);
    if (useKeyboard) {
      await lever.focus();
      await page.keyboard.press('Space');
    } else await lever.click();
  }
  await expect(page.locator('.console__heading b')).toHaveText(target);
}

/** Send the waiting train to `target` and let the fake clock run until it has arrived. */
export async function deliver(page: Page, target: string): Promise<void> {
  await routeTo(page, target);
  await page.getByRole('button', { name: 'Abfahrt' }).click();
  await page.clock.runFor(20_000);
}

export async function solveNext(page: Page): Promise<void> {
  await deliver(page, await answer(page));
}

/** A label on the board that is not the answer. */
export async function wrongLabel(page: Page): Promise<string> {
  const right = await answer(page);
  const labels = await page.locator('.plaque').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.label ?? ''));
  const wrong = labels.find((l) => l && l !== right);
  if (!wrong) throw new Error('no wrong label');
  return wrong;
}
