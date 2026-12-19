import { expect, test } from '@playwright/test';
import { localize } from '../../src/logic/levels.ts';
import { HUNT_LEVELS, huntOptions, startHunt, type HuntRun } from '../../src/logic/mistakes.ts';

test('spot the mistake: wrong taps are explained, the fix is chosen, Waagi explains the mistake', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Fehlersuche: KlaPuStri und Klammern spielen' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Rechenweg 1 von 6' })).toBeVisible();

  // 3 + 2(x − 1) = 15 → 5(x − 1) = 15 → x − 1 = 3 → x = 4; the mistake is line 1.
  await page.locator('[data-line="3"] button').click();
  await expect(page.locator('.bubble--warning')).toContainText('schon weiter oben');
  await expect(page.locator('[data-line="3"]')).toContainText('folgt richtig');

  await page.locator('[data-line="1"] button').click();
  await expect(page.locator('[data-line="1"]')).toContainText('Fehler');
  await expect(page.locator('.hunt-option')).toHaveCount(3);

  await page.locator('.hunt-option', { hasText: '5(x' }).click();
  await expect(page.locator('.bubble--warning')).toContainText('genau die falsche Zeile');
  await expect(page.locator('.hunt-option', { hasText: '5(x' })).toBeDisabled();

  await page.locator('.hunt-option', { hasText: '−2=15' }).click(); // 3 + 2x − 2 = 15
  await expect(page.locator('.bubble--success')).toContainText('Klammer vor Punkt vor Strich');
  await expect(page.locator('.line--fixed')).toBeVisible();
  await expect(page.getByRole('img', { name: '2 Sterne' })).toBeVisible(); // two misses
  await expect(page.getByRole('button', { name: 'Nächster Rechenweg' })).toBeFocused();
});

test('a whole hunt level ends with stars on the start screen', async ({ page }) => {
  const level = HUNT_LEVELS[0];
  if (!level) throw new Error('no hunt level');
  await page.goto('./');
  await page.getByRole('button', { name: `${localize(level.title, 'de')} spielen` }).click();
  let run: HuntRun = startHunt(level);
  for (let i = 0; i < level.items.length; i++) {
    const item = level.items[i];
    if (!item) throw new Error('missing item');
    run = { ...run, index: i, phase: 'fix' };
    await page.locator(`[data-line="${item.wrong}"] button`).click();
    await page.locator('.hunt-option').nth(huntOptions(run).indexOf(item.fix)).click();
    await page.getByRole('button', { name: i === level.items.length - 1 ? 'Zum Ergebnis' : 'Nächster Rechenweg' }).click();
  }
  await expect(page.getByRole('img', { name: '3 von 3 Sternen' })).toBeVisible();
  await expect(page.locator('.review__item')).toHaveCount(level.items.length);
  await page.getByRole('button', { name: 'Zu den Levels' }).click();
  await expect(page.locator(`[data-hunt="${level.id}"]`).getByRole('img', { name: /3 von 3 Sternen/ })).toBeVisible();
});
