import { expect, test } from '@playwright/test';
import { expectLinkPreview, expectOnlyDeclaredStorage, trackForeignRequests, waitForServiceWorker } from '@edu/test-utils/e2e';
import { STORAGE_PREFIX, playCalm, solveNext } from './helpers.ts';

test('privacy: no foreign requests, no cookies, only declared session keys', async ({ page, context, baseURL }) => {
  await page.clock.install();
  const foreign = trackForeignRequests(page, new URL(baseURL ?? '').origin);
  await page.goto('./');
  await playCalm(page);
  await solveNext(page);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Fahrplan beenden' }).click();
  expect(foreign).toEqual([]);
  await expectOnlyDeclaredStorage(page, context, [STORAGE_PREFIX]);
  const keys = await page.evaluate(() => Object.keys(sessionStorage).sort());
  expect(keys).toEqual([`${STORAGE_PREFIX}settings`]);
});

test('offline: after one visit the game reloads and plays without network', async ({ page, context }) => {
  await page.goto('./');
  await waitForServiceWorker(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Weichen-Express' })).toBeVisible();
  expect(await page.evaluate(async () => (await document.fonts.ready, document.fonts.check('700 16px "Lexend"')))).toBe(true);
  await playCalm(page);
  const first = page.locator('button.station').first();
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await context.setOffline(false);
});

test('fullscreen toggle has a name and the line fits the screen', async ({ page, isMobile }) => {
  await page.goto('./');
  if (!isMobile) await expect(page.getByRole('button', { name: 'Vollbild' })).toBeVisible();
  await playCalm(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const stage = await page.locator('.stage').boundingBox();
  const viewport = page.viewportSize();
  expect(stage && viewport && stage.y + stage.height).toBeLessThanOrEqual(viewport?.height ?? 0);
  await expect(page.locator('.stage')).toHaveAttribute('data-orientation', isMobile ? 'portrait' : 'landscape');
  // Every station button is at least 44 × 44 px.
  for (const box of await page.locator('button.station').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))) {
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

test('link preview: title, text and a 1200×630 card for chats and Moodle', async ({ page }) => {
  await page.goto('./');
  await expectLinkPreview(page, 'Weichen-Express');
});
