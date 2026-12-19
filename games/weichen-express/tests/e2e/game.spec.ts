import { expect, test } from '@playwright/test';
import { expectColorModeSwitch } from '@edu/test-utils/e2e';
import { answer, deliver, playCalm, routeTo, solveNext, wrongLabel } from './helpers.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.install();
});

test.describe('start screen', () => {
  test('renders in German by default with three topics', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('heading', { level: 1, name: 'Weichen-Express' })).toBeVisible();
    await expect(page.locator('.topic')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Präsens: losfahren' })).toBeVisible();
  });

  test('switches to English and back', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'EN English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1, name: 'Switch Express' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Present tense: let\'s go' })).toBeVisible();
    await page.getByRole('button', { name: 'DE Deutsch' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Weichen-Express' })).toBeVisible();
  });

  test('settings are kept for the session', async ({ page }) => {
    await page.goto('./');
    await page.getByText('Ruhiger Modus').click();
    await page.getByText('Profi').click();
    await expect(page.locator('.topic .badge').first()).toHaveText('Stufe 5 von 5');
    await page.reload();
    await expect(page.getByRole('switch', { name: 'Ruhiger Modus' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Profi' })).toBeChecked();
  });

  test('color mode switch', async ({ page }) => {
    await page.goto('./');
    await expectColorModeSwitch(page);
  });
});

test.describe('playing', () => {
  test('a switch changes where the route leads and says so', async ({ page }) => {
    await page.goto('./');
    await playCalm(page);
    const lever = page.locator('.lever').first();
    const before = await page.locator('.console__heading b').textContent();
    const name = await lever.getAttribute('aria-label');
    await lever.click();
    await expect(page.locator('.console__heading b')).not.toHaveText(before ?? '');
    await expect(lever).not.toHaveAttribute('aria-label', name ?? '');
    await expect(page.locator('.plaque.is-target')).toHaveCount(1);
  });

  test('right station: success, and the next train comes', async ({ page }) => {
    await page.goto('./');
    await playCalm(page);
    await expect(page.locator('.hud__count')).toHaveText('Zug 1 von 10');
    await solveNext(page);
    await expect(page.locator('.feedback')).toContainText('Richtig zugestellt!');
    await expect(page.locator('.console__label')).toHaveText('Zug 2 von 10');
  });

  test('wrong station: the rule, and the same train comes back once more', async ({ page }) => {
    await page.goto('./');
    await playCalm(page);
    const right = await answer(page);
    const cue = await page.locator('.console__cue').textContent();
    await deliver(page, await wrongLabel(page));
    await expect(page.locator('.feedback')).toContainText('Falscher Bahnhof');
    await expect(page.locator('.feedback .feedback__body p').nth(1)).toContainText(right);
    await expect(page.locator('.console__label')).toContainText('zweiter Versuch');
    await expect(page.locator('.console__cue')).toHaveText(cue ?? '');
  });

  test('keyboard: Tab to a switch, Space sets it, Enter departs', async ({ page }) => {
    await page.goto('./');
    await playCalm(page);
    await routeTo(page, await answer(page), true);
    await page.getByRole('button', { name: 'Abfahrt' }).focus();
    await page.keyboard.press('Enter');
    await page.clock.runFor(20_000);
    await expect(page.locator('.feedback')).toContainText('Richtig zugestellt!');
  });

  test('a whole timetable ends on the results screen, and "Weiterfahren" starts the next', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('./');
    await playCalm(page);
    for (let i = 0; i < 10; i++) await solveNext(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Fahrplan geschafft!' })).toBeVisible();
    await expect(page.locator('.results .lead')).toHaveText('10 von 10 Zügen beim ersten Versuch richtig');
    await page.getByRole('button', { name: 'Weiterfahren' }).click();
    await expect(page.locator('.stage')).toBeVisible();
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.getByRole('button', { name: 'Fahrplan beenden' }).click();
    await expect(page.locator('[data-topic="articulos"] .topic__meta')).toContainText('1 Fahrplan gefahren');
  });

  test('the speed switch makes the trains faster, and the choice is kept', async ({ page }) => {
    await page.goto('./');
    await playCalm(page);
    await page.getByText('4×').click();
    await expect(page.getByRole('radio', { name: '4×' })).toBeChecked();
    await routeTo(page, await answer(page));
    await page.getByRole('button', { name: 'Abfahrt' }).click();
    // At 1× the trip takes well over 5 s; at 4× the train is there.
    await page.clock.runFor(5_000);
    await expect(page.locator('.feedback')).toContainText('Richtig zugestellt!');
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.getByRole('button', { name: 'Fahrplan beenden' }).click();
    await page.getByRole('button', { name: /Präsens: losfahren/ }).click();
    await expect(page.getByRole('radio', { name: '4×' })).toBeChecked();
  });

  test('without calm mode the train leaves the signal by itself', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: /Präsens: losfahren/ }).click();
    await expect(page.getByRole('button', { name: 'Abfahrt' })).toBeEnabled();
    await page.clock.runFor(8_000);
    await expect(page.getByRole('button', { name: 'Abfahrt' })).toBeDisabled();
  });
});
