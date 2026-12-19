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
  return page.locator('.game__cue .cue').evaluate((el) =>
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

/** The station button whose sign shows `label`. */
export function station(page: Page, label: string) {
  return page.locator(`button.station[data-label="${label}"]`);
}

/** Tap the station `target`: all switches on the way are set at once. */
export async function routeTo(page: Page, target: string, useKeyboard = false): Promise<void> {
  const btn = station(page, target);
  if (useKeyboard) {
    await btn.focus();
    await page.keyboard.press('Space');
  } else await btn.click();
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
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
  const labels = await page.locator('button.station').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.label ?? ''));
  const wrong = labels.find((l) => l && l !== right);
  if (!wrong) throw new Error('no wrong label');
  return wrong;
}

/** Loads a progress code with the track dial at 3, so the next "Artikel" timetable runs on a line with a crossing. */
export async function playCrossing(page: Page): Promise<void> {
  const { encodeProgress } = await import('../../src/logic/progress-code.ts');
  await page.getByLabel('Schon einmal gespielt? Gib deinen Fortschrittscode ein:').fill(encodeProgress({ articulos: { lang: 3, track: 3, timetables: 2 } }));
  await page.getByRole('button', { name: 'Laden' }).click();
  await page.getByRole('button', { name: /Artikel: el, la, los, las: losfahren/ }).click();
  await expect(page.locator('.feedback')).toContainText('Achtung, Kreuzung!');
}

/** The right wagons, in order, for the sentence whose German meaning is shown in the yard. */
export async function yardAnswer(page: Page): Promise<string[]> {
  const { SENTENCES } = await import('../../src/logic/content/satzbau.ts');
  const de = (await import('../../src/i18n/de.json', { with: { type: 'json' } })).default as { satzbau: Record<string, string> };
  const meaning = ((await page.locator('.game__cue span').last().textContent()) ?? '').trim();
  const hit = SENTENCES.find((x) => de.satzbau[x.id] === meaning);
  if (!hit) throw new Error(`unknown sentence: ${meaning}`);
  return [...hit.words];
}

export async function coupleWagons(page: Page, words: readonly string[]): Promise<void> {
  for (const w of words) await page.locator(`button.wagon[data-word="${w}"]`).click();
}
