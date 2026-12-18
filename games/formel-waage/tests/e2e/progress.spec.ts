import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations } from '@edu/test-utils/e2e';
import { STORAGE_PREFIX, next, openLevel, step } from './helpers.ts';

async function playPlusMinus(page: Page): Promise<void> {
  await openLevel(page, 'Plus und Minus');
  await step(page, '−', '5');
  await next(page);
  await step(page, '+', '4');
  await next(page);
  await step(page, '−', '7');
  await next(page);
  await step(page, '+', '7');
  await next(page);
  await step(page, '−', '13');
  await next(page);
}

test('"Zurücksetzen" goes back to the original equation, and undo brings the way back', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Zwei Schritte');
  const reset = page.getByRole('button', { name: 'Zurücksetzen' });
  await expect(reset).toBeDisabled();
  await step(page, '+', '3'); // a detour
  await expect(page.locator('.line:not(.line--interim)')).toHaveCount(2);
  await reset.click();
  await expect(page.locator('.line')).toHaveCount(1);
  await expect(page.locator('.bubble')).toContainText('Ausgangsformel');
  await expect(page.getByText('0 Schritte gemacht')).toBeVisible();
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.locator('.line:not(.line--interim)')).toHaveCount(2);
});

test('all moves are always shown; one that does not fit is explained and changes nothing', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Plus und Minus');
  const moves = page.getByRole('group', { name: 'Umformungen' });
  for (const name of ['Zusammenfassen', 'Klammer auflösen', 'Herausheben', 'Wurzel ziehen', 'Quadrieren', 'Seiten tauschen']) {
    await expect(moves.getByRole('button', { name })).toBeVisible();
  }
  await moves.getByRole('button', { name: 'Herausheben' }).click();
  await expect(page.locator('.bubble--warning')).toContainText('in mindestens zwei Gliedern');
  await expect(page.locator('.line')).toHaveCount(1);
  await moves.getByRole('button', { name: 'Klammer auflösen' }).click();
  await expect(page.locator('.bubble--warning')).toContainText('keine Klammer');
});

test('a progress code brings the stars back in a new tab', async ({ page, browser }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Dein Fortschritt' })).toBeVisible();
  await playPlusMinus(page);
  const code = (await page.locator('.pcode__value code').textContent()) ?? '';
  expect(code).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
  await expect(page.getByText('3 von 51 Sternen · 1 von 17 Levels gespielt')).toBeVisible();
  await expectNoA11yViolations(page);

  // A fresh context is like closing the tab: sessionStorage is empty.
  const other = await browser.newContext({ locale: 'de-AT' });
  const fresh = await other.newPage();
  await fresh.goto(page.url().replace(/#.*$/, ''));
  await expect(fresh.getByText('Noch keine Sterne.')).toBeVisible();
  await fresh.getByLabel('Schon einmal gespielt? Gib deinen Fortschrittscode ein:').fill(code.toLowerCase());
  await fresh.getByRole('button', { name: 'Laden' }).click();
  await expect(fresh.getByRole('status').filter({ hasText: 'Fortschritt geladen: 3 von 51 Sternen.' })).toBeVisible();
  await expect(fresh.locator('[data-level="plus-minus"]').getByRole('img', { name: /3 von 3 Sternen/ })).toBeVisible();
  await expect(fresh.locator('.pcode__value code')).toHaveText(code);
  await other.close();
});

test('"Fortschritt auf diesem Gerät merken" is off by default, keeps only progress, and deletes it when turned off', async ({ page, context }) => {
  await page.goto('./');
  const remember = page.getByRole('switch', { name: 'Fortschritt auf diesem Gerät merken' });
  await expect(remember).not.toBeChecked();
  await playPlusMinus(page);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);

  await page.getByRole('button', { name: 'Zu den Levels' }).click();
  await remember.check();
  await expect(page.getByRole('status').filter({ hasText: 'auf diesem Gerät gemerkt' })).toBeVisible();
  await expect(remember).toBeFocused();
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([`${STORAGE_PREFIX}progress`]);
  await expectNoA11yViolations(page);

  // A new tab has an empty sessionStorage but the same device storage.
  const tab = await context.newPage();
  await tab.goto(page.url());
  await expect(tab.locator('[data-level="plus-minus"]').getByRole('img', { name: /3 von 3 Sternen/ })).toBeVisible();
  await expect(tab.getByRole('switch', { name: 'Fortschritt auf diesem Gerät merken' })).toBeChecked();
  await tab.getByRole('button', { name: 'Von diesem Gerät löschen' }).click();
  await expect(tab.getByRole('switch', { name: 'Fortschritt auf diesem Gerät merken' })).not.toBeChecked();
  expect(await tab.evaluate(() => Object.keys(localStorage))).toEqual([]);
  await tab.close();
});

test('a wrong progress code is explained', async ({ page }) => {
  await page.goto('./');
  const field = page.getByLabel('Schon einmal gespielt? Gib deinen Fortschrittscode ein:');
  await field.fill('ABCD-EFGH-JKMN');
  await page.getByRole('button', { name: 'Laden' }).click();
  await expect(page.getByRole('alert')).toContainText('Der Code stimmt nicht');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expectNoA11yViolations(page);
});
