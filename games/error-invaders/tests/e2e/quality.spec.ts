import { expect, test } from '@playwright/test';
import { expectLinkPreview, expectNoA11yViolations, expectOnlyDeclaredStorage, trackForeignRequests, waitForServiceWorker } from '@edu/test-utils/e2e';
import { STORAGE_PREFIX, activeCard, playLevel, solveNext } from './helpers.ts';

test.describe('accessibility (WCAG 2.2 AA)', () => {
  test('start screen', async ({ page }) => {
    await page.goto('./');
    await expectNoA11yViolations(page);
  });

  test('in-game screen with feedback', async ({ page }) => {
    await page.goto('./');
    await playLevel(page, /Mix: Fehler oder nicht\? spielen/);
    await solveNext(page);
    await expect(activeCard(page)).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('editor and results', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Sätze erstellen' }).click();
    await page.getByLabel('Satz auf Spanisch').fill('Yo soy cansado.');
    await expectNoA11yViolations(page);
  });

  test('English start screen in dark mode', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('./?lang=en');
    await expectNoA11yViolations(page);
  });
});

test('privacy: no foreign requests, no cookies, only declared session keys', async ({ page, context, baseURL }) => {
  const foreign = trackForeignRequests(page, new URL(baseURL ?? '').origin);
  await page.goto('./');
  await page.getByText('Ruhig').click();
  await playLevel(page, /ser oder estar\? spielen/);
  await solveNext(page);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Level beenden' }).click();
  await page.getByRole('button', { name: 'Sätze erstellen' }).click();
  await page.getByLabel('Titel').fill('Test');
  await page.getByLabel('Satz auf Spanisch').fill('Hola.');
  await page.getByRole('button', { name: 'Dieser Satz ist richtig' }).click();
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  expect(foreign).toEqual([]);
  await expectOnlyDeclaredStorage(page, context, [STORAGE_PREFIX]);
  const keys = await page.evaluate(() => Object.keys(sessionStorage).sort());
  expect(keys).toEqual([`${STORAGE_PREFIX}settings`, `${STORAGE_PREFIX}teacher-sets`]);
});

test('offline: after one visit the game reloads and plays without network', async ({ page, context }) => {
  await page.goto('./');
  await waitForServiceWorker(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Error Invaders' })).toBeVisible();
  // Fonts come from the cache too.
  expect(await page.evaluate(async () => (await document.fonts.ready, document.fonts.check('700 16px "Lexend"')))).toBe(true);
  await playLevel(page, /Akzente spielen/);
  await solveNext(page);
  await expect(page.locator('.feedback .banner--success')).toBeVisible();
  await context.setOffline(false);
});

test('fullscreen toggle has a name and the layout fits the screen', async ({ page, isMobile }) => {
  await page.goto('./');
  if (!isMobile) await expect(page.getByRole('button', { name: 'Vollbild' })).toBeVisible();
  await playLevel(page, /ser oder estar\? spielen/);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const board = await page.locator('.board').boundingBox();
  const viewport = page.viewportSize();
  expect(board && viewport && board.y + board.height).toBeLessThanOrEqual((viewport?.height ?? 0) + 1);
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

test('link preview: title, text and a 1200×630 card for chats and Moodle', async ({ page }) => {
  await page.goto('./');
  await expectLinkPreview(page, 'Error Invaders');
});
