import { expect, test } from '@playwright/test';
import { expectColorModeSwitch } from '@edu/test-utils/e2e';
import { encodeProgress } from '../../src/logic/progress-code.ts';
import { answer, coupleWagons, deliver, playCalm, playCrossing, routeTo, solveNext, station, wrongLabel, yardAnswer } from './helpers.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.install();
});

test.describe('start screen', () => {
  test('renders in German by default with four topics', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('heading', { level: 1, name: 'Weichen-Express' })).toBeVisible();
    await expect(page.locator('.topic')).toHaveCount(4);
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

  test('a progress code from last time brings the levels back', async ({ page }) => {
    const code = encodeProgress({ articulos: { lang: 4, track: 2, timetables: 3 } });
    await page.goto('./');
    await expect(page.getByRole('heading', { name: 'Dein Fortschritt' })).toBeVisible();
    await page.getByLabel('Schon einmal gespielt? Gib deinen Fortschrittscode ein:').fill('1234');
    await page.getByRole('button', { name: 'Laden' }).click();
    await expect(page.getByRole('alert')).toContainText('12 Zeichen');
    await page.getByLabel('Schon einmal gespielt? Gib deinen Fortschrittscode ein:').fill(code.toLowerCase());
    await page.getByRole('button', { name: 'Laden' }).click();
    await expect(page.locator('.notice')).toContainText('Fortschritt geladen');
    await expect(page.locator('[data-topic="articulos"] .badge')).toHaveText('Stufe 4 von 5');
    await expect(page.locator('[data-topic="articulos"] .topic__meta')).toContainText('3 Fahrpläne gefahren');
    await expect(page.locator('.pcode__value code')).toHaveText(code);
  });

  test('color mode switch', async ({ page }) => {
    await page.goto('./');
    await expectColorModeSwitch(page);
  });
});

test.describe('playing', () => {
  test('tapping a station sets the route there and says so', async ({ page }) => {
    await page.goto('./');
    await playCalm(page);
    const target = await wrongLabel(page);
    await station(page, target).click();
    await expect(station(page, target)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('button.station[aria-pressed="true"]')).toHaveCount(1);
    await page.clock.runFor(100);
    await expect(page.locator('[aria-live="polite"]')).toHaveText(`Weg führt nach ${target}`);
  });

  test('right station: success, and the next train comes', async ({ page }) => {
    await page.goto('./');
    await playCalm(page);
    await expect(page.locator('.game__status')).toContainText('Zug 1 von 10');
    await solveNext(page);
    await expect(page.locator('.feedback')).toContainText('Richtig zugestellt!');
    await expect(page.locator('.game__status')).toContainText('Zug 2 von 10');
  });

  test('wrong station: the rule, and the same train comes back once more', async ({ page }) => {
    await page.goto('./');
    await playCalm(page);
    const right = await answer(page);
    const cue = await page.locator('.game__cue').textContent();
    await deliver(page, await wrongLabel(page));
    await expect(page.locator('.feedback')).toContainText('Falscher Bahnhof');
    await expect(page.locator('.feedback .feedback__body span').nth(1)).toContainText(right);
    await expect(page.locator('.game__status')).toContainText('zweiter Versuch');
    await expect(page.locator('.game__cue')).toHaveText(cue ?? '');
  });

  test('the picture keeps its size while the task and the feedback change', async ({ page }) => {
    await page.goto('./');
    await playCalm(page);
    const size = () => page.locator('.stage').evaluate((el) => `${el.clientWidth}x${el.clientHeight}`);
    const before = await size();
    await deliver(page, await wrongLabel(page));
    await expect(page.locator('.feedback')).toContainText('Falscher Bahnhof');
    expect(await size()).toBe(before);
    await solveNext(page);
    await expect(page.locator('.feedback')).not.toContainText('Falscher Bahnhof');
    expect(await size()).toBe(before);
  });

  test('keyboard: Tab to a station, Space sets the route, Enter departs', async ({ page }) => {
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
    await expect(page.locator('.results .pcode__value code')).toHaveText(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    await page.getByRole('button', { name: 'Weiterfahren' }).click();
    await expect(page.locator('.stage')).toBeVisible();
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.getByRole('button', { name: 'Fahrplan beenden' }).click();
    await expect(page.locator('[data-topic="articulos"] .topic__meta')).toContainText('1 Fahrplan gefahren');
  });

  test('the speed button makes the trains faster, and the choice is kept', async ({ page }) => {
    await page.goto('./');
    await playCalm(page);
    const speed = page.locator('.game-btn--speed');
    await expect(speed).toHaveAttribute('data-speed', '1');
    await speed.click();
    await expect(speed).toHaveAttribute('data-speed', '1.5');
    await speed.click();
    await speed.click();
    await expect(speed).toHaveAttribute('data-speed', '4');
    await expect(speed).toHaveAccessibleName('Tempo 4×, ändern');
    await routeTo(page, await answer(page));
    await page.getByRole('button', { name: 'Abfahrt' }).click();
    // At 1× the trip takes well over 5 s; at 4× the train is there.
    await page.clock.runFor(5_000);
    await expect(page.locator('.feedback')).toContainText('Richtig zugestellt!');
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.getByRole('button', { name: 'Fahrplan beenden' }).click();
    await page.getByRole('button', { name: /Präsens: losfahren/ }).click();
    await expect(page.locator('.game-btn--speed')).toHaveAttribute('data-speed', '4');
  });

  test('on a line with a crossing a moving train can be stopped and let go again', async ({ page }) => {
    await page.goto('./');
    await playCrossing(page);
    const bubble = page.getByRole('button', { name: /^Zug 1 anhalten:/ });
    await expect(bubble).toBeDisabled();
    await page.clock.runFor(4_000);
    await expect(bubble).toBeEnabled();
    // The train (and its bubble) is moving, so it is reached by keyboard here; a tap works the same way.
    await bubble.focus();
    await page.keyboard.press('Space');
    const held = page.getByRole('button', { name: /^Zug 1 weiterfahren lassen:/ });
    await expect(held).toHaveAttribute('aria-pressed', 'true');
    await expect(held).toContainText('Halt');
    await page.clock.runFor(100);
    await expect(page.locator('[aria-live="polite"]')).toHaveText('Zug 1 hält.');
    await held.press('Space');
    await expect(page.getByRole('button', { name: /^Zug 1 anhalten:/ })).toHaveAttribute('aria-pressed', 'false');
  });

  test('without calm mode the train leaves the signal by itself', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: /Präsens: losfahren/ }).click();
    await expect(page.getByRole('button', { name: 'Abfahrt' })).toBeEnabled();
    await page.clock.runFor(8_000);
    await expect(page.getByRole('button', { name: 'Abfahrt' })).toBeDisabled();
  });
});

test.describe('shunting yard (word order)', () => {
  test('is recommended from level 3, and beginners can still try it', async ({ page }) => {
    await page.goto('./');
    const card = page.locator('[data-topic="satzbau"]');
    await expect(card).toContainText('Empfohlen ab Stufe 3');
    await page.getByText('Kenne die Basics').click();
    await expect(page.locator('[data-topic="satzbau"]').getByRole('button', { name: 'Satzbau: Waggons koppeln: losfahren' })).toBeVisible();
    await page.getByText('Neu dabei').click();
    await page.locator('[data-topic="satzbau"]').getByRole('button', { name: 'Satzbau: Waggons koppeln: ausprobieren' }).click();
    await expect(page.locator('button.wagon').first()).toBeVisible();
  });

  test('coupling the wagons in the right order builds the sentence', async ({ page }) => {
    await page.goto('./');
    await page.getByText('Kenne die Basics').click();
    await page.getByRole('button', { name: /Satzbau.*losfahren/ }).click();
    await expect(page.getByRole('button', { name: 'Abfahrt' })).toBeDisabled();
    const words = await yardAnswer(page);
    await coupleWagons(page, words);
    await expect(page.locator('button.wagon.is-coupled')).toHaveCount(words.length);
    await page.getByRole('button', { name: 'Abfahrt' }).click();
    await expect(page.locator('.feedback')).toContainText('Richtig gebaut!');
    await expect(page.locator('.game__status')).toContainText('Satz 2 von 8');
  });

  test('a wrong order sends the wagons from the first wrong one back, with a second try', async ({ page }) => {
    await page.goto('./');
    await page.getByText('Kenne die Basics').click();
    await page.getByRole('button', { name: /Satzbau.*losfahren/ }).click();
    const words = await yardAnswer(page);
    await coupleWagons(page, [...words].reverse());
    await page.getByRole('button', { name: 'Abfahrt' }).click();
    await expect(page.locator('.feedback')).toContainText('Die Reihenfolge stimmt noch nicht');
    await expect(page.locator('.game__status')).toContainText('zweiter Versuch');
    await expect(page.locator('button.wagon.is-coupled')).toHaveCount(0);
    await coupleWagons(page, words);
    await page.getByRole('button', { name: 'Abfahrt' }).click();
    await expect(page.locator('.feedback')).toContainText('Beim zweiten Versuch geschafft!');
  });

  test('a coupled wagon can be tapped to uncouple it and the ones behind it', async ({ page }) => {
    await page.goto('./');
    await page.getByText('Kenne die Basics').click();
    await page.getByRole('button', { name: /Satzbau.*losfahren/ }).click();
    const words = await yardAnswer(page);
    await coupleWagons(page, words);
    await page.locator(`button.wagon[data-word="${words[0]}"]`).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('button.wagon.is-coupled')).toHaveCount(0);
  });
});
