import { expect, test } from '@playwright/test';
import { expectAccessibleScreen } from '@edu/test-utils/e2e';

// The Kreide demo against WCAG 2.2 AA: axe (light and dark), keyboard, reflow, text spacing and
// reduced motion. Findings fail unless docs/accessibility/kreide-demo.md accepts them.

test('demo page', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expectAccessibleScreen(page);
});

test('demo page in English after a wrong answer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await page.locator('#answers .answer:not([data-f="3/4"])').first().click();
  await expect(page.locator('#feedback .banner--warning')).toBeVisible();
  await expectAccessibleScreen(page);
});

test('details dialog of a game card', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Details zu Silbenzug' }).click();
  await expect(page.getByRole('dialog', { name: 'Silbenzug' })).toBeVisible();
  await expectAccessibleScreen(page);
});
