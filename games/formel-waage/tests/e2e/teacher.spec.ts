import { expect, test } from '@playwright/test';
import { expectNoA11yViolations } from '@edu/test-utils/e2e';
import { step } from './helpers.ts';

test('a teacher builds a set, shares a link, and a student plays it', async ({ page, context }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Aufgaben erstellen' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Aufgaben erstellen' })).toBeVisible();

  await page.getByLabel('Titel').fill('Formeln 4B');
  await page.getByLabel('Gleichung oder Formel').fill('3x − 4 = 11');
  await expect(page.getByLabel('Gesucht')).toHaveValue('x');
  await expect(page.locator('.preview')).toContainText('kürzester Weg 2 Schritte');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(page.locator('.item')).toHaveCount(1);

  // A formula: the target defaults to the last variable on the right, and can be changed.
  await page.getByLabel('Gleichung oder Formel').fill('A = a*b');
  await expect(page.getByLabel('Gesucht')).toHaveValue('b');
  await page.getByLabel('Gesucht').selectOption('a');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(page.locator('.item')).toHaveCount(2);

  // A typo is explained and not added.
  await page.getByLabel('Gleichung oder Formel').fill('2x + = 5');
  await expect(page.locator('#task-problem')).toContainText('Das kann ich nicht lesen');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(page.locator('.item')).toHaveCount(2);

  await page.getByRole('button', { name: 'Link zum Teilen' }).click();
  const link = await page.getByLabel('Link für die Klasse').inputValue();
  expect(link).toMatch(/#set=[A-Za-z0-9_-]+$/);

  // A student opens the link in a fresh tab (new session storage).
  const student = await context.newPage();
  await student.goto(link);
  await expect(student.getByRole('heading', { name: 'Aufgaben von deiner Lehrkraft' })).toBeVisible();
  await student.locator('.shared').getByRole('button', { name: 'Formeln 4B spielen' }).click();
  await step(student, '+', '4');
  await step(student, ':', '3');
  await expect(student.locator('.stamp')).toBeVisible();
  await student.getByRole('button', { name: 'Nächste Aufgabe' }).click();
  await step(student, ':', 'b');
  await expect(student.locator('.stamp')).toBeVisible();
});

test('a broken link shows a kind error', async ({ page }) => {
  await page.goto('./#set=broken');
  await expect(page.getByRole('alert')).toContainText('Der Link ist beschädigt');
});

test('the share button sends a text that says what is shared, or copies text and link', async ({ page, context, browserName }) => {
  // A stand-in share sheet records what the game hands over.
  await page.addInitScript(() => {
    const w = window as unknown as { shared: ShareData[] };
    w.shared = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (d: ShareData) => void w.shared.push(d) });
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
  });
  await page.goto('./');
  await page.getByRole('button', { name: 'Aufgaben erstellen' }).click();
  await page.getByLabel('Titel').fill('Formeln 4B');
  await page.getByLabel('Gleichung oder Formel').fill('3x − 4 = 11');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await page.getByLabel('Gleichung oder Formel').fill('A = a*b');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(page.locator('.item')).toHaveCount(2);
  await page.getByRole('button', { name: 'Link zum Teilen' }).click();

  await page.getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect(page.getByText('Geteilt.')).toBeVisible();
  const [shared] = await page.evaluate(() => (window as unknown as { shared: ShareData[] }).shared);
  expect(shared?.title).toBe('Formeln 4B');
  expect(shared?.text).toBe('Formel-Waage: „Formeln 4B“ – 2 Aufgaben zum Umformen');
  expect(shared?.url).toBe(await page.getByLabel('Link für die Klasse').inputValue());

  // Without a share sheet (most desktops), text and link are copied together.
  if (browserName !== 'chromium') return;
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }));
  await page.getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect(page.getByText('Text und Link sind kopiert.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${shared?.text}\n${shared?.url}`);
});

test('the QR code opens big enough to photograph from the projector, and closes again', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Aufgaben erstellen' }).click();
  await page.getByLabel('Titel').fill('Formeln 4B');
  await page.getByLabel('Gleichung oder Formel').fill('3x − 4 = 11');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await page.getByRole('button', { name: 'Link zum Teilen' }).click();

  const open = page.getByRole('button', { name: 'QR-Code' });
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Formeln 4B' });
  await expect(dialog).toBeVisible();
  const code = dialog.getByRole('img', { name: 'QR-Code mit dem Link zu „Formeln 4B“' });
  const box = await code.boundingBox();
  const viewport = page.viewportSize();
  // At least half of the shorter screen side.
  expect(box && viewport && box.width >= Math.min(viewport.width, viewport.height) / 2).toBe(true);
  await expectNoA11yViolations(page);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
  await open.click();
  await page.getByRole('button', { name: 'Schließen' }).click();
  await expect(dialog).toHaveCount(0);
});
