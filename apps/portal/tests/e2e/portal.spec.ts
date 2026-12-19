import { expect, test, type Page } from '@playwright/test';
import { expectColorModeSwitch, expectLinkPreview, expectNoA11yViolations, expectOnlyDeclaredStorage, trackForeignRequests, waitForServiceWorker } from '@edu/test-utils/e2e';

const card = (page: Page, id: string) => page.locator(`[data-entry="${id}"]`);

/** On a phone the filters fold away behind the "Filter" button. */
async function showFilters(page: Page): Promise<void> {
  const filters = page.locator('#filters');
  if (!(await filters.evaluate((el) => (el as HTMLDetailsElement).open))) await page.getByText('Filter', { exact: true }).click();
}

test.describe('portal', () => {
  test('lists the games and apps in German without errors, foreign requests, cookies or storage', async ({ page, context, baseURL }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const foreign = trackForeignRequests(page, new URL(baseURL ?? '').origin);

    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Such dir ein Spiel aus.');
    await expect(card(page, 'error-invaders')).toContainText('Error Invaders');
    await expect(card(page, 'error-invaders')).toContainText('11–18');
    await expect(page.locator('#apps [data-entry="kreide-demo"]')).toContainText('Kreide');
    await page.waitForLoadState('networkidle');

    expect(errors).toEqual([]);
    expect(foreign).toEqual([]);
    await expectOnlyDeclaredStorage(page, context, []);
  });

  test('never scrolls sideways', async ({ page }) => {
    await page.goto('./');
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(scroll).toBeLessThanOrEqual(inner);
  });

  test('a card opens its details, which close with the button and with Escape', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Details zu Error Invaders' }).click();
    const sheet = page.getByRole('dialog', { name: 'Error Invaders' });
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('Sek I · Sek II');
    await expect(sheet).toContainText('Spanisch');
    await expect(sheet).toContainText('Nur in diesem Tab');
    await expectNoA11yViolations(page);
    await sheet.getByRole('button', { name: 'Schließen' }).click();
    await expect(sheet).toBeHidden();

    await page.getByRole('button', { name: 'Details zu Kreide' }).click();
    await expect(page.getByRole('dialog', { name: 'Kreide' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Kreide' })).toBeHidden();
  });

  test('filters by subject, purpose and school level, and can reset', async ({ page }) => {
    await page.goto('./');
    await showFilters(page);
    const count = page.locator('#catalog-count');

    await page.getByRole('button', { name: 'Sprachen' }).click();
    await expect(page.getByRole('button', { name: 'Sprachen' })).toHaveAttribute('aria-pressed', 'true');
    await expect(card(page, 'error-invaders')).toBeVisible();

    await page.getByRole('button', { name: 'Knobeln' }).click();
    await expect(card(page, 'error-invaders')).toBeVisible();
    await expect(count).toHaveText('1 Spiel');

    await page.getByRole('button', { name: 'Volksschule · 6–10' }).click();
    await expect(card(page, 'error-invaders')).toBeHidden();
    await expect(count).toHaveText('0 Spiele');
    await expect(page.locator('#catalog-empty')).toBeVisible();

    await page.getByRole('button', { name: 'Alle Filter zurücksetzen' }).click();
    await expect(card(page, 'error-invaders')).toBeVisible();
    await expect(page.locator('#catalog-empty')).toBeHidden();
    await expect(page.locator('[data-filter][data-value=""]').first()).toHaveAttribute('aria-pressed', 'true');
  });

  test('the play button opens the game, and the app button opens the Kreide demo', async ({ page }) => {
    await page.goto('./');
    const play = page.getByRole('link', { name: 'Error Invaders spielen' });
    await expect(play).toHaveAttribute('href', '/edu-playground/games/error-invaders/?lang=de');
    await expect(page.getByRole('link', { name: 'Kreide öffnen' })).toHaveAttribute('href', '/edu-playground/kreide-demo/?lang=de');

    // The portal's service worker sits at the site root; it must let navigations into games through.
    await waitForServiceWorker(page);
    await play.click();
    await expect(page).toHaveURL(/\/edu-playground\/games\/error-invaders\/\?lang=de$/);
    await expect(page.locator('#hero-title')).toHaveCount(0);
  });

  test('works with the keyboard: focus a card and open its details', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Details zu Error Invaders' }).focus();
    await page.keyboard.press('Enter');
    const sheet = page.getByRole('dialog', { name: 'Error Invaders' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Schließen' })).toBeFocused();
  });

  test('switches to English and back', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('link', { name: 'EN', exact: true }).click();
    await expect(page).toHaveURL(/\/edu-playground\/en\//);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pick a game.');
    await expect(page.getByRole('link', { name: 'Play Error Invaders' })).toHaveAttribute('href', '/edu-playground/games/error-invaders/?lang=en');
    await page.getByRole('link', { name: 'DE', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Such dir ein Spiel aus.');
  });

  test('the games\' "All games" link (?lang=en) lands on the English page', async ({ page }) => {
    await page.goto('./?lang=en');
    await expect(page).toHaveURL(/\/edu-playground\/en\/\?lang=en$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pick a game.');
  });

  test('the color mode switch offers system, light, dark and high contrast, kept for the tab', async ({ page }) => {
    await page.goto('./');
    await expectColorModeSwitch(page);
  });

  test('the color mode switch is in English on the English page', async ({ page }) => {
    await page.goto('./en/');
    await expectColorModeSwitch(page, { button: /^Colour mode/, light: 'Light', dark: 'Dark', contrast: 'High contrast', auto: 'Same as device' });
  });

  test('privacy page lists what each game stores, generated from the manifests', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Datenschutz' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Datenschutz');
    const stores = page.locator('#stores');
    await expect(stores.locator('div', { hasText: 'Error Invaders' })).toContainText('Fortschritt, Aufgaben von Lehrkräften, Einstellungen');
    await expect(stores.locator('div', { hasText: 'Kreide' })).toContainText('speichert nichts');
    await expectNoA11yViolations(page);
    await page.getByRole('link', { name: 'EN', exact: true }).click();
    await expect(page).toHaveURL(/\/edu-playground\/en\/privacy\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy');
  });

  test('privacy page names the host, its server logs, the controller and the complaint authority', async ({ page }) => {
    await page.goto('./datenschutz/');
    await expect(page.getByRole('heading', { name: 'Hosting bei GitHub' })).toBeVisible();
    await expect(page.getByRole('main')).toContainText('GitHub, Inc.');
    await expect(page.getByRole('main')).toContainText('IP-Adresse');
    await expect(page.locator('#controller')).toContainText('Lukas Diem');
    await expect(page.getByRole('main')).toContainText('Datenschutzbehörde');
  });

  test('imprint page shows the small disclosure (kleine Offenlegung) in German and English', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Impressum' }).click();
    await expect(page).toHaveURL(/\/edu-playground\/impressum\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Impressum');
    await expect(page.getByRole('main')).toContainText('§ 25 Mediengesetz');
    const owner = page.locator('#owner');
    await expect(owner).toContainText('Lukas Diem');
    await expect(owner).toContainText('Dornbirn');
    await expect(page.getByRole('heading', { name: 'Grundlegende Richtung' })).toBeVisible();
    await expect(page.getByRole('main')).toContainText('Sekundarstufe II');
    await expect(page.getByRole('heading', { name: 'Haftungsausschluss' })).toBeVisible();
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Impressum' })).toHaveAttribute('aria-current', 'page');
    await expectNoA11yViolations(page);
    await page.getByRole('link', { name: 'EN', exact: true }).click();
    await expect(page).toHaveURL(/\/edu-playground\/en\/imprint\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Imprint');
  });

  test('has no accessibility violations on the start page', async ({ page }) => {
    await page.goto('./');
    await expectNoA11yViolations(page);
  });

  test('reloads and works offline after the first visit', async ({ page, context }) => {
    await page.goto('./');
    await waitForServiceWorker(page);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Such dir ein Spiel aus.');
    await page.goto('./en/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pick a game.');
    await page.goto('./datenschutz/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Datenschutz');
    await page.goto('./impressum/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Impressum');
    await context.setOffline(false);
  });
});

test.describe('portal for an English browser', () => {
  test.use({ locale: 'en-GB' });

  test('opens in English without a ?lang parameter', async ({ page }) => {
    await page.goto('./');
    await expect(page).toHaveURL(/\/edu-playground\/en\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test('link preview: both languages show the portal card in chats and Moodle', async ({ page }) => {
  await page.goto('./');
  await expectLinkPreview(page, 'Edu Playground – Lernspiele für die Schule');
  await page.goto('./en/');
  await expectLinkPreview(page, 'Edu Playground – learning games for school', '../share-card.png');
});
