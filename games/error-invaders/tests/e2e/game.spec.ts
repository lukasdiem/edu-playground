import { expect, test } from '@playwright/test';
import { expectColorModeSwitch } from '@edu/test-utils/e2e';
import { activeCard, playLevel, solveNext, wrongIndex } from './helpers.ts';

test.describe('start screen', () => {
  test('renders in German by default', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('heading', { level: 1, name: 'Error Invaders' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Level', exact: true })).toBeVisible();
    await expect(page.locator('.level')).toHaveCount(7);
    await expect(page.getByRole('button', { name: 'ser oder estar? spielen' })).toBeVisible();
  });

  test('switches to English and back', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'EN English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'Levels', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Play ser or estar?' })).toBeVisible();
    expect(new URL(page.url()).searchParams.get('lang')).toBe('en');
    await page.getByRole('button', { name: 'DE Deutsch' }).click();
    await expect(page.getByRole('heading', { name: 'Level', exact: true })).toBeVisible();
  });

  test('the tempo choice is kept for the session', async ({ page }) => {
    await page.goto('./');
    await page.getByText('Flott').click();
    await page.reload();
    await expect(page.getByRole('radio', { name: 'Flott' })).toBeChecked();
  });
});

test.describe('playing', () => {
  test('first success: hit the wrong word and see the fix', async ({ page }) => {
    await page.goto('./');
    await playLevel(page, /ser oder estar\? spielen/);
    await expect(activeCard(page)).toBeVisible();
    const wrong = await wrongIndex(activeCard(page));
    await solveNext(page);
    const feedback = page.locator('.feedback');
    // Each level mixes in correct sentences: those are let through with "Passt" instead.
    await expect(feedback).toContainText(wrong === null ? 'Richtig erkannt!' : 'Getroffen!');
    if (wrong !== null) await expect(feedback.locator('mark')).toBeVisible();
    await expect(page.locator('.hud__count')).toContainText('1/14');
  });

  test('a correct word gives a kind hint and the sentence stays', async ({ page }) => {
    await page.goto('./');
    await playLevel(page, /ser oder estar\? spielen/);
    const card = activeCard(page);
    await expect(card).toBeVisible();
    const wrong = await wrongIndex(card);
    const other = wrong === 0 ? 1 : 0;
    await card.locator('.word').nth(other).click();
    await expect(page.locator('.feedback .banner--warning')).toContainText(
      wrong === null ? 'vielleicht ist dieser Satz ganz richtig' : 'passt. Such weiter!',
    );
    await expect(card.locator('.word').nth(other)).toHaveClass(/is-ok/);
    await expect(card).not.toHaveClass(/is-done/);
  });

  test('a whole level ends with the results and every correction', async ({ page }) => {
    test.slow(); // fourteen sentences with a short reading pause after each
    await page.goto('./');
    await playLevel(page, /ser oder estar\? spielen/);
    for (let i = 0; i < 14; i++) {
      await solveNext(page);
      await expect(page.locator('.hud__count')).toContainText(`${i + 1}/14`);
    }
    await expect(page.getByRole('heading', { level: 1, name: 'ser oder estar? geschafft' })).toBeVisible();
    await expect(page.getByRole('img', { name: '3 von 3 Sternen' })).toBeVisible();
    await expect(page.locator('.review__item')).toHaveCount(14);
    await page.getByRole('button', { name: 'Alle Level' }).click();
    await expect(page.locator('[data-level="ser-estar"]').getByRole('img', { name: /3 von 3 Sternen/ })).toBeVisible();
  });

  test('correct sentences are let through with "Passt"', async ({ page }) => {
    await page.goto('./');
    await playLevel(page, /Mix: Fehler oder nicht\? spielen/);
    await expect(page.locator('.feedback')).toContainText('Passt');
    for (let i = 0; i < 3; i++) await solveNext(page);
    await expect(page.locator('.hud__count')).toContainText('3/12');
  });

  test('pause stops the game and hides the sentences', async ({ page }) => {
    await page.goto('./');
    await playLevel(page, /ser oder estar\? spielen/);
    await expect(activeCard(page)).toBeVisible();
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('heading', { name: 'Pause' })).toBeVisible();
    const before = await activeCard(page).evaluate((el) => getComputedStyle(el).transform);
    await page.waitForTimeout(600);
    expect(await activeCard(page).evaluate((el) => getComputedStyle(el).transform)).toBe(before);
    await page.getByRole('button', { name: 'Weiter' }).first().click();
    await expect(page.getByRole('heading', { name: 'Pause' })).toBeHidden();
  });

  test('the language can change during a game without losing it', async ({ page }) => {
    await page.goto('./');
    await playLevel(page, /ser oder estar\? spielen/);
    await solveNext(page);
    await expect(page.locator('.hud__count')).toContainText('1/14');
    await page.getByRole('button', { name: 'EN English' }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect(page.getByText('Streak')).toBeVisible();
    await expect(page.locator('.hud__count')).toContainText('1/14');
    await solveNext(page);
    await expect(page.locator('.hud__count')).toContainText('2/14');
  });
});

test.describe('keyboard', () => {
  test('start and play with the keyboard only', async ({ page }) => {
    await page.goto('./');
    const play = page.getByRole('button', { name: 'ser oder estar? spielen' });
    await play.focus();
    await page.keyboard.press('Enter');
    const card = activeCard(page);
    await expect(card).toBeVisible();
    await page.keyboard.press('ArrowDown'); // aims at the first word of the lowest sentence
    await expect(card.locator('.word').first()).toBeFocused();
    const wrong = await wrongIndex(card);
    if (wrong === null) {
      await page.keyboard.press('ArrowLeft'); // wraps around to "Passt"
      await expect(card.locator('.pass')).toBeFocused();
    } else {
      for (let i = 0; i < wrong; i++) await page.keyboard.press('ArrowRight');
      await expect(card.locator('.word').nth(wrong)).toBeFocused();
    }
    await page.keyboard.press('Space');
    await expect(page.locator('.feedback')).toContainText(wrong === null ? 'Richtig erkannt!' : 'Getroffen!');
    // The next sentence gets the focus by itself.
    await expect(page.locator('.invader:not(.is-done) .word').first()).toBeFocused();
    await page.keyboard.press('p');
    await expect(page.getByRole('heading', { name: 'Pause' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Weiter' }).last()).toBeFocused();
    await page.keyboard.press('p');
    await expect(page.getByRole('heading', { name: 'Pause' })).toBeHidden();
  });
});

test('the color mode switch offers system, light, dark and high contrast, kept for the tab', async ({ page }) => {
  await page.goto('./');
  await expectColorModeSwitch(page);
});

test('a color mode chosen in the catalog applies in the game from the first paint', async ({ page }) => {
  // The catalog and the games share the tab's sessionStorage (same origin), see @edu/theme.
  await page.addInitScript(() => sessionStorage.setItem('edu:ui:v1:theme', '"contrast"'));
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'contrast');
  await expect(page.getByRole('button', { name: 'Farbmodus: Hoher Kontrast' })).toBeVisible();
});
