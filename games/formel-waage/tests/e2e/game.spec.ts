import { expect, test } from '@playwright/test';
import { next, openLevel, step } from './helpers.ts';

test('start screen shows the levels, endless mode and the teacher entry', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'Formel-Waage' })).toBeVisible();
  await expect(page.locator('[data-level]')).toHaveCount(14);
  await expect(page.locator('[data-hunt]')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Mit Gleichungen starten' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aufgaben erstellen' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a whole level can be played to three stars', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Plus und Minus');
  await expect(page.getByRole('heading', { level: 1, name: 'Aufgabe 1 von 5' })).toBeVisible();

  await step(page, '−', '5'); // x + 5 = 12
  await expect(page.locator('.stamp')).toBeVisible();
  await expect(page.locator('.line--solved')).toHaveAttribute('class', /line--solved/);
  await expect(page.locator('.line').first().locator('.m-opnote')).toContainText('5');
  await next(page);
  await step(page, '+', '4'); // x − 4 = 9
  await next(page);
  await step(page, '−', '7'); // 7 + x = 15
  await next(page);
  await step(page, '+', '7'); // 20 = x − 7
  await next(page);
  await step(page, '−', '13'); // x + 13 = 6
  await next(page);

  await expect(page.getByRole('heading', { level: 1, name: 'Plus und Minus' })).toBeVisible();
  await expect(page.getByRole('img', { name: '3 von 3 Sternen' })).toBeVisible();
  await page.getByRole('button', { name: 'Zu den Levels' }).click();
  await expect(page.locator('[data-level="plus-minus"]').getByRole('img', { name: /3 von 3 Sternen/ })).toBeVisible();
});

test('any valid order is accepted: divide first, then subtract', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Zwei Schritte');
  await step(page, ':', '2'); // 2x + 3 = 11 → x + 3/2 = 11/2
  await expect(page.locator('.bubble')).toContainText('Gut gemacht');
  await step(page, '−', 'Bruch: 3 durch 2');
  await expect(page.locator('.bubble')).toContainText('Geschafft');
  await expect(page.locator('.line--current')).toHaveAttribute('class', /line--solved/);
});

test('a step that is not allowed is explained and changes nothing', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Mal und durch');
  await step(page, ':', 'x'); // 3x = 21 ÷ x
  await expect(page.locator('.bubble--warning')).toContainText('x könnte 0 sein');
  await expect(page.locator('.line')).toHaveCount(1);

  await page.getByRole('button', { name: 'Beide Seiten multiplizieren (·)' }).click();
  await page.getByLabel('Eigene Zahl', { exact: true }).fill('0');
  await page.getByRole('button', { name: 'Eigene Zahl verwenden' }).click();
  await expect(page.locator('.bubble--warning')).toContainText('Mal 0 ist nicht erlaubt');

  await page.locator('.operands').getByRole('button', { name: '3', exact: true }).click();
  await expect(page.locator('.bubble')).toContainText('Wähle zuerst eine Rechenart');
});

test('hints first explain, then name the step; undo takes a step back', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'x auf beiden Seiten');
  await page.getByRole('button', { name: 'Tipp' }).click();
  await expect(page.locator('.bubble')).toContainText('auf beiden Seiten');
  await page.getByRole('button', { name: 'Tipp' }).click();
  await expect(page.locator('.bubble')).toContainText('Probiere diesen Schritt');
  await expect(page.locator('.bubble .m-opnote')).toBeVisible();

  await step(page, '·', '2');
  await expect(page.locator('.line')).toHaveCount(2);
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.locator('.line')).toHaveCount(1);
});

test('fractions are written with a real fraction bar', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Brüche');
  const frac = page.locator('.line--current .m-frac').first();
  const num = await frac.locator('.m-num').boundingBox();
  const den = await frac.locator('.m-den').boundingBox();
  expect(num && den && num.y + num.height <= den.y + 1).toBe(true);
  await expect(page.locator('.line--current .m-eq')).toHaveAttribute('aria-label', 'Bruch: (x minus 1) durch 4 ist gleich 2');
  // (x − 1)/4 = 2: ·4, then +1.
  await step(page, '·', '4');
  await expect(page.locator('.line--current .m-frac')).toHaveCount(0);
  await step(page, '+', '1');
  await expect(page.locator('.stamp')).toBeVisible();
});

test('formulas: special moves such as the square root', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Quadrat und Wurzel');
  await expect(page.locator('.goal')).toContainText('Forme um nach');
  await page.getByRole('button', { name: 'Wurzel ziehen' }).click(); // A = a²
  await expect(page.locator('.line--current .m-root')).toBeVisible();
  await expect(page.locator('.stamp')).toBeVisible();
});

test('the keyboard can play: + − * / choose the operation, Tab reaches the chips', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Plus und Minus');
  await page.keyboard.press('-');
  await expect(page.getByRole('button', { name: 'Auf beiden Seiten subtrahieren (−)' })).toHaveAttribute('aria-pressed', 'true');
  const chip = page.locator('.operands').getByRole('button', { name: '5', exact: true });
  for (let i = 0; i < 12 && !(await chip.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(chip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.stamp')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nächste Aufgabe' })).toBeFocused();
});

test('endless mode starts at tier 1 and ends with a summary', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Mit Gleichungen starten' }).click();
  await expect(page.locator('.hud__kicker')).toHaveText('Endlos · Stufe 1');
  await page.getByRole('button', { name: 'Beenden' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Endlos-Runde beendet' })).toBeVisible();
});

test('switches to English and back', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: /EN/ }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1, name: 'Formula Balance' })).toBeVisible();
  await page.getByRole('button', { name: /DE/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Formel-Waage' })).toBeVisible();
});

test('dividing shows the whole fraction first, then the cancelled line', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Mal und durch');
  await step(page, ':', '3'); // 3x = 21
  const interim = page.locator('.line--interim');
  await expect(interim).toHaveCount(1);
  await expect(interim.locator('.m-frac')).toHaveCount(2);
  await expect(interim).toContainText('kürzen');
  await expect(page.locator('.line--current')).toHaveAttribute('class', /line--solved/);
  await expect(page.getByText('1 Schritt gemacht')).toBeVisible(); // in-between lines are no steps
});

test('the main fraction bar sits at the height of the equals sign', async ({ page }) => {
  await page.goto('./');
  await openLevel(page, 'Brüche');
  const line = page.locator('.line--current');
  const bar = await line.locator('.m-frac > .m-den').first().boundingBox();
  const equals = await line.locator('.m-op--eq').boundingBox();
  if (!bar || !equals) throw new Error('not rendered');
  const middle = equals.y + equals.height / 2;
  expect(Math.abs(bar.y - middle)).toBeLessThan(equals.height / 2);
});
