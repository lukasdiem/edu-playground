import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Kreide demo page', () => {
  test('loads in German without errors, external requests, cookies or storage', async ({ page, context, baseURL }) => {
    const errors = [];
    const foreign = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('request', (r) => { if (!r.url().startsWith(baseURL)) foreign.push(r.url()); });

    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kreide');
    await expect(page.locator('#cards .card')).toHaveCount(7);
    await page.waitForLoadState('networkidle');

    expect(errors).toEqual([]);
    expect(foreign).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  });

  test('uses the self-hosted fonts', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')));
    expect(loaded).toEqual(expect.arrayContaining(['Lexend', 'Atkinson Hyperlegible Next', 'Atkinson Hyperlegible Mono']));
  });

  test('never scrolls sideways', async ({ page }) => {
    await page.goto('/');
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(scroll).toBeLessThanOrEqual(inner);
  });

  test('switches to English and back', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#game-title')).toHaveText('Fraction Pizza');
    await page.getByRole('button', { name: 'DE', exact: true }).click();
    await expect(page.locator('#game-title')).toHaveText('Bruch-Pizza');
  });

  test('links the Impressum and Datenschutz pages of the site, in the chosen language', async ({ page }) => {
    await page.goto('/');
    const legal = page.getByRole('navigation', { name: 'Rechtliches' });
    await expect(legal.getByRole('link', { name: 'Impressum' })).toHaveAttribute('href', '../impressum/');
    await expect(legal.getByRole('link', { name: 'Datenschutz' })).toHaveAttribute('href', '../datenschutz/');
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    const en = page.getByRole('navigation', { name: 'Legal' });
    await expect(en.getByRole('link', { name: 'Imprint' })).toHaveAttribute('href', '../en/imprint/');
    await expect(en.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '../en/privacy/');
  });

  test('sample task gives a kind hint for a wrong answer and celebrates a right one', async ({ page }) => {
    await page.goto('/');
    // First task: 3 of 4 slices.
    const wrong = page.locator('#answers .answer:not([data-f="3/4"])').first();
    await wrong.click();
    await expect(page.locator('#feedback .banner--warning')).toBeVisible();
    await expect(page.locator('#feedback .banner--error')).toHaveCount(0);
    await page.locator('#answers .answer[data-f="3/4"]').click();
    await expect(page.locator('#feedback .banner--success')).toContainText('3/4');
    await expect(page.locator('#progress li.done')).toHaveCount(1);
  });

  test('catalog filters by subject and age', async ({ page }) => {
    await page.goto('/');
    await page.locator('#f-subject [data-subj="math"]').click();
    await expect(page.locator('#cards .card')).toHaveCount(2);
    await page.locator('#f-age [data-age="1"]').click(); // Volksschule 6–10
    await expect(page.locator('#cards .card')).toHaveCount(1);
    await page.locator('#f-subject [data-subj="logic"]').click();
    await expect(page.locator('#cards .card')).toHaveCount(1);
    await page.locator('#f-age [data-age="3"]').click(); // Sek II: no logic game yet
    await expect(page.locator('#cards .empty')).toBeVisible();
  });

  test('compact game card opens its details in a dialog', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Details zu Silbenzug' }).click();
    const sheet = page.getByRole('dialog', { name: 'Silbenzug' });
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('Koppel die Waggons');
    await expect(sheet).toContainText('Volksschule');
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
  });

  test('shows the winking logo and serves the favicon', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator('#logo-hero .logo')).toBeVisible();
    await page.locator('#logo-hero').click();
    await expect(page.locator('#logo-hero .logo')).toHaveClass(/is-winking/);
    const href = await page.locator('link[rel="icon"]').getAttribute('href');
    const res = await request.get(href);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('svg');
  });

  test('tuner recomputes palettes from a new seed', async ({ page }) => {
    await page.goto('/');
    const before = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--kr-donau-40').trim());
    await page.locator('#seed-donau').evaluate((el) => { el.value = '#8d1e6a'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    const after = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--kr-donau-40').trim());
    expect(after).not.toBe(before);
    await expect(page.locator('#tokens-out')).toContainText('donau: #8D1E6A');
  });

  for (const scheme of ['light', 'dark']) {
    test(`has no WCAG 2.2 AA violations (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    });
  }
});
