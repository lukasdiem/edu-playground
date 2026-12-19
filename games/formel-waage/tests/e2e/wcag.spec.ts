import { expect, test, type Page } from '@playwright/test';
import { expectAccessibleScreen } from '@edu/test-utils/e2e';
import { next, openLevel, step } from './helpers.ts';

// Every screen of the game against WCAG 2.2 AA: axe (light, dark and high contrast), keyboard, reflow, text spacing
// and reduced motion. Findings fail unless docs/accessibility/formel-waage.md accepts them.

async function openEditor(page: Page): Promise<void> {
  await page.goto('./');
  await page.getByRole('button', { name: 'Aufgaben erstellen' }).click();
  await page.getByLabel('Titel').fill('Formeln 4B');
  await page.getByLabel('Gleichung oder Formel').fill('3x − 4 = 11');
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

test('in game, after a step that is not allowed', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Mal und durch');
  await page.getByRole('button', { name: 'Beide Seiten dividieren (:)', exact: true }).click();
  await page.locator('.operands').getByRole('button', { name: 'x', exact: true }).click();
  await expect(page.locator('.bubble--warning')).toBeVisible();
  await expectAccessibleScreen(page);
});

test('in game, formula solved', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Formeln aus Geometrie und Physik');
  await step(page, '−', '2 mal b');
  await step(page, ':', '2');
  await expect(page.locator('.stamp')).toBeVisible();
  await expectAccessibleScreen(page);
});

test('spot the mistake', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Fehlersuche: Formeln spielen' }).click();
  await page.locator('[data-line="2"] button').click();
  await expect(page.locator('.hunt-option').first()).toBeVisible();
  await expectAccessibleScreen(page);
});

test('results', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Plus und Minus');
  for (const [op, n] of [['−', '5'], ['+', '4'], ['−', '7'], ['+', '7'], ['−', '13']] as const) {
    await step(page, op, n);
    await next(page);
  }
  await expect(page.getByRole('img', { name: '3 von 3 Sternen' })).toBeVisible();
  await expectAccessibleScreen(page);
});

test('teacher editor with a task', async ({ page }) => {
  await openEditor(page);
  await expectAccessibleScreen(page);
});

test('teacher editor, QR code dialog', async ({ page }) => {
  await openEditor(page);
  await page.getByRole('button', { name: 'Link zum Teilen' }).click();
  await page.getByRole('button', { name: 'QR-Code' }).click();
  await expect(page.getByRole('dialog', { name: 'Formeln 4B' })).toBeVisible();
  await expectAccessibleScreen(page);
});

test('2.1.4: the one-key shortcuts only work while the focus is inside the game', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Plus und Minus');
  const minus = page.getByRole('button', { name: 'Auf beiden Seiten subtrahieren (−)' });
  await page.getByRole('link', { name: 'Alle Spiele' }).focus();
  await page.keyboard.press('-');
  await expect(minus).toHaveAttribute('aria-pressed', 'false');
  await page.locator('.sheet').focus();
  await page.keyboard.press('-');
  await expect(minus).toHaveAttribute('aria-pressed', 'true');
});
