import { expect, test } from '@playwright/test';
import { expectLinkPreview, expectNoA11yViolations, expectOnlyDeclaredStorage, trackForeignRequests, waitForServiceWorker } from '@edu/test-utils/e2e';
import { STORAGE_PREFIX, openLevel, step } from './helpers.ts';

test.describe('accessibility (WCAG 2.2 AA)', () => {
  test('start screen', async ({ page }) => {
    await page.goto('./');
    await expectNoA11yViolations(page);
  });

  test('in-game screen with feedback and a solved task', async ({ page }) => {
    await page.goto('./');
    await openLevel(page, 'Formeln aus Geometrie und Physik');
    await step(page, '−', '2 mal b');
    await expectNoA11yViolations(page);
    await step(page, ':', '2');
    await expect(page.locator('.stamp')).toBeVisible();
    // Let the stamp finish pressing in: axe measures contrast mid-animation otherwise.
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
    await expectNoA11yViolations(page);
  });

  test('spot-the-mistake screen while choosing and after the fix', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Fehlersuche: Formeln spielen' }).click();
    await page.locator('[data-line="1"] button').click();
    await expect(page.locator('.bubble--warning')).toBeVisible();
    await page.locator('[data-line="2"] button').click();
    await expectNoA11yViolations(page);
    await page.locator('.hunt-option').first().click();
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
    await expectNoA11yViolations(page);
  });

  test('editor', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Aufgaben erstellen' }).click();
    await page.getByLabel('Gleichung oder Formel').fill('v = s/t');
    await expectNoA11yViolations(page);
  });

  test('English game screen in dark mode', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('./?lang=en');
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Play Times and divided by' }).click();
    await page.getByRole('button', { name: 'Divide both sides (÷)' }).click();
    await page.locator('.operands').getByRole('button', { name: 'x', exact: true }).click();
    await expect(page.locator('.bubble--warning')).toBeVisible();
    await expectNoA11yViolations(page);
  });
});

test('privacy: no foreign requests, no cookies, only declared session keys', async ({ page, context, baseURL }) => {
  const foreign = trackForeignRequests(page, new URL(baseURL ?? '').origin);
  await page.goto('./');
  await openLevel(page, 'Plus und Minus');
  await step(page, '−', '5');
  await page.getByRole('button', { name: 'Beenden' }).click();
  await page.getByRole('button', { name: 'Aufgaben erstellen' }).click();
  await page.getByLabel('Titel').fill('Test');
  await page.getByLabel('Gleichung oder Formel').fill('2x = 8');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await page.getByRole('button', { name: 'Speichern und spielen' }).click();
  await step(page, ':', '2');
  await page.getByRole('button', { name: 'Zum Ergebnis' }).click();
  expect(foreign).toEqual([]);
  await expectOnlyDeclaredStorage(page, context, [STORAGE_PREFIX]);
  const keys = await page.evaluate(() => Object.keys(sessionStorage).sort());
  expect(keys).toEqual([`${STORAGE_PREFIX}progress`, `${STORAGE_PREFIX}teacher-sets`]);
});

test('offline: after one visit the game reloads and plays without network', async ({ page, context }) => {
  await page.goto('./');
  await waitForServiceWorker(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Formel-Waage' })).toBeVisible();
  expect(await page.evaluate(async () => (await document.fonts.ready, document.fonts.check('700 16px "Lexend"')))).toBe(true);
  await openLevel(page, 'Plus und Minus');
  await step(page, '−', '5');
  await expect(page.locator('.stamp')).toBeVisible();
  await context.setOffline(false);
});

test('fullscreen toggle has a name and the layout fits the screen width', async ({ page, isMobile }) => {
  await page.goto('./');
  if (!isMobile) await expect(page.getByRole('button', { name: 'Vollbild' })).toBeVisible();
  for (const level of ['Formeln mit mehreren Schritten', 'Herausheben']) {
    await page.goto('./');
    await openLevel(page, level);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  }
});

test('link preview: title, text and a 1200×630 card for chats and Moodle', async ({ page }) => {
  await page.goto('./');
  await expectLinkPreview(page, 'Formel-Waage');
});

test('links the Impressum and Datenschutz pages of the site, in the chosen language', async ({ page }) => {
  await page.goto('./');
  const legal = page.getByRole('navigation', { name: 'Rechtliches' });
  // Relative to the game's folder (games/<id>/), so the Pages base path is never hard-coded.
  await expect(legal.getByRole('link', { name: 'Impressum' })).toHaveAttribute('href', '../../impressum/');
  await expect(legal.getByRole('link', { name: 'Datenschutz' })).toHaveAttribute('href', '../../datenschutz/');
  await page.getByRole('button', { name: /EN/ }).click();
  const en = page.getByRole('navigation', { name: 'Legal' });
  await expect(en.getByRole('link', { name: 'Imprint' })).toHaveAttribute('href', '../../en/imprint/');
  await expect(en.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '../../en/privacy/');
});
