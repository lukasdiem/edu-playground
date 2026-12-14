import { expect, test, type Page } from '@playwright/test';
import { expectAccessibleScreen } from '@edu/test-utils/e2e';
import { parseSentence } from '../../src/logic/sentence.ts';
import { activeCard, playLevel, solveNext } from './helpers.ts';

const parsed = parseSentence('Yo [soy|estoy] cansado.');
if (!parsed.ok) throw new Error('test sentence');
const mine = [parsed.value];

// Every screen of the game against WCAG 2.2 AA: axe (light and dark), keyboard, reflow, text spacing
// and reduced motion. Findings fail unless docs/accessibility/error-invaders.md accepts them.

async function openEditor(page: Page): Promise<void> {
  await page.goto('./');
  await page.getByRole('button', { name: 'Sätze erstellen' }).click();
  await page.getByLabel('Titel').fill('ser oder estar – 3B');
  await page.getByLabel('Satz auf Spanisch').fill('Yo soy cansado.');
  await page.getByRole('button', { name: 'soy', exact: true }).click();
  await page.getByLabel('Richtige Form').fill('estoy');
  await page.getByLabel('Erklärung (eine Zeile)').fill('Zustände → estar.');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(page.locator('.item')).toHaveCount(1);
}

test('start screen', async ({ page }) => {
  await page.goto('./');
  await expectAccessibleScreen(page);
});

test('start screen in English', async ({ page }) => {
  await page.goto('./?lang=en');
  await expectAccessibleScreen(page);
});

test('in game, after a hit', async ({ page }) => {
  await page.goto('./');
  await page.getByText('Ruhig').click();
  await playLevel(page, /Mix: Fehler oder nicht\? spielen/);
  await solveNext(page);
  await expect(page.locator('.feedback .banner')).toBeVisible();
  // The sentences keep falling, so Tab order changes while we walk it; the keyboard flow of the
  // board (arrows, Space, P) is covered in game.spec.ts.
  await expectAccessibleScreen(page, { keyboard: false });
});

test('pause dialog', async ({ page }) => {
  await page.goto('./');
  await playLevel(page, /ser oder estar\? spielen/);
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('heading', { name: 'Pause' })).toBeVisible();
  await expectAccessibleScreen(page);
});

test('results', async ({ page }) => {
  // A one-sentence teacher set is the shortest way to the results screen.
  await openEditor(page);
  await page.getByRole('button', { name: 'Ausprobieren' }).click();
  await solveNext(page, mine);
  await expect(page.locator('.review__item').first()).toBeVisible();
  await expectAccessibleScreen(page);
});

test('teacher editor with a sentence', async ({ page }) => {
  await openEditor(page);
  await expectAccessibleScreen(page);
});

test('teacher editor, QR code dialog', async ({ page }) => {
  await openEditor(page);
  await page.getByRole('button', { name: 'QR-Code' }).click();
  await expect(page.getByRole('dialog', { name: 'ser oder estar – 3B' })).toBeVisible();
  await expectAccessibleScreen(page);
});

test('2.1.4: the P shortcut only pauses while the focus is inside the game', async ({ page }) => {
  await page.goto('./');
  await playLevel(page, /ser oder estar\? spielen/);
  await page.getByRole('link', { name: 'Alle Spiele' }).focus();
  await page.keyboard.press('p');
  await expect(page.getByRole('heading', { name: 'Pause' })).toBeHidden();
  await activeCard(page).locator('.word').first().focus();
  await page.keyboard.press('p');
  await expect(page.getByRole('heading', { name: 'Pause' })).toBeVisible();
});
