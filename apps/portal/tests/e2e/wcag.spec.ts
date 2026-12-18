import { expect, test } from '@playwright/test';
import { expectAccessibleScreen } from '@edu/test-utils/e2e';

// Every page of the portal against WCAG 2.2 AA: axe (light, dark and high contrast), keyboard, reflow, text spacing
// and reduced motion. Findings fail unless docs/accessibility/portal.md accepts them.

test('start page', async ({ page }) => {
  await page.goto('./');
  await expectAccessibleScreen(page);
});

test('start page in English with the filters open', async ({ page }) => {
  await page.goto('./en/');
  const filters = page.locator('#filters');
  if (!(await filters.evaluate((el) => (el as HTMLDetailsElement).open))) await filters.locator('summary').click();
  await page.getByRole('button', { name: 'Languages' }).click();
  await expectAccessibleScreen(page);
});

test('details dialog of a game', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Details zu Error Invaders' }).click();
  await expect(page.getByRole('dialog', { name: 'Error Invaders' })).toBeVisible();
  await expectAccessibleScreen(page);
});

test('privacy page', async ({ page }) => {
  await page.goto('./datenschutz/');
  await expectAccessibleScreen(page);
});

test('privacy page in English', async ({ page }) => {
  await page.goto('./en/privacy/');
  await expectAccessibleScreen(page);
});
