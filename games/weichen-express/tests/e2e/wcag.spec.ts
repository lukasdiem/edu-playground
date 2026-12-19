import { expect, test } from '@playwright/test';
import { expectAccessibleScreen } from '@edu/test-utils/e2e';
import { playCalm, playCrossing, solveNext } from './helpers.ts';

// Every screen against WCAG 2.2 AA: axe (light, dark and high contrast), keyboard, reflow, text spacing and
// reduced motion. Findings fail unless docs/accessibility/weichen-express.md accepts them.

test('start screen', async ({ page }) => {
  await page.goto('./');
  await expectAccessibleScreen(page);
});

test('start screen in English', async ({ page }) => {
  await page.goto('./?lang=en');
  await expectAccessibleScreen(page);
});

test('in game, calm mode, train waiting at the signal', async ({ page }) => {
  await page.clock.install();
  await page.goto('./');
  await playCalm(page);
  await expectAccessibleScreen(page);
});

test('in game, after an arrival', async ({ page }) => {
  await page.clock.install();
  await page.goto('./');
  await playCalm(page);
  await solveNext(page);
  await expect(page.locator('.feedback')).toContainText('Richtig zugestellt!');
  await expectAccessibleScreen(page);
});

test('in game, line with a crossing, a train held', async ({ page }) => {
  await page.clock.install();
  await page.goto('./');
  await playCrossing(page);
  await page.clock.runFor(4_000);
  await page.getByRole('button', { name: /^Zug 1 anhalten:/ }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: /^Zug 1 weiterfahren lassen:/ })).toBeVisible();
  await expectAccessibleScreen(page);
});

test('shunting yard, two wagons coupled', async ({ page }) => {
  await page.goto('./');
  await page.getByText('Kenne die Basics').click();
  await page.getByRole('button', { name: /Satzbau.*losfahren/ }).click();
  const wagons = page.locator('button.wagon:not(.is-coupled)');
  await wagons.first().click();
  await wagons.first().click();
  await page.waitForTimeout(600);
  await expectAccessibleScreen(page);
});

test('pause dialog', async ({ page }) => {
  await page.goto('./');
  await playCalm(page);
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('heading', { name: 'Pause' })).toBeVisible();
  await expectAccessibleScreen(page);
});

test('results', async ({ page }) => {
  test.setTimeout(120_000);
  await page.clock.install();
  await page.goto('./');
  await playCalm(page);
  for (let i = 0; i < 10; i++) await solveNext(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Fahrplan geschafft!' })).toBeVisible();
  await expectAccessibleScreen(page);
});

test('2.1.4: the P shortcut only pauses while the focus is inside the game', async ({ page }) => {
  await page.goto('./');
  await playCalm(page);
  await page.getByRole('link', { name: 'Alle Spiele' }).focus();
  await page.keyboard.press('p');
  await expect(page.getByRole('heading', { name: 'Pause' })).toBeHidden();
  await page.locator('button.station').first().focus();
  await page.keyboard.press('p');
  await expect(page.getByRole('heading', { name: 'Pause' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Pause' })).toBeHidden();
});

test('2.2.1: in calm mode a train waits at the signal as long as needed', async ({ page }) => {
  await page.clock.install();
  await page.goto('./');
  await playCalm(page);
  // Far longer than the slowest automatic departure (6 s).
  await page.clock.runFor(30_000);
  await expect(page.getByRole('button', { name: 'Abfahrt' })).toBeEnabled();
  await expect(page.locator('.game__status')).toContainText('Zug 1 von 10');
});
