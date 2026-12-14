import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { expectNoA11yViolations } from '@edu/test-utils/e2e';
import { parseSentence } from '../../src/logic/sentence.ts';
import { activeCard, solveNext } from './helpers.ts';

const mine = ['Yo [soy|estoy] cansado.', 'El agua está fría.', 'Me [gusto|gustan] las tapas.'].map((t) => {
  const r = parseSentence(t);
  if (!r.ok) throw new Error(t);
  return r.value;
});

test('a teacher builds a set, saves a file and shares a link that a student can play', async ({ page, context, browserName }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Sätze erstellen' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Sätze erstellen' })).toBeVisible();

  await page.getByLabel('Titel').fill('ser oder estar – 3B');

  // Guided form: type, tap the wrong word, the fix is prefilled with the word, write the rule.
  await page.getByLabel('Satz auf Spanisch').fill('Yo soy cansado.');
  await page.getByRole('button', { name: 'soy', exact: true }).click();
  await expect(page.getByLabel('Richtige Form')).toHaveValue('soy');
  await page.getByLabel('Richtige Form').fill('estoy');
  await page.getByLabel('Erklärung (eine Zeile)').fill('Zustände → estar.');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(page.locator('.item')).toHaveCount(1);
  await expect(page.locator('.item mark')).toHaveText('estoy');

  // A correct sentence.
  await page.getByLabel('Satz auf Spanisch').fill('El agua está fría.');
  await page.getByRole('button', { name: 'Dieser Satz ist richtig' }).click();
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(page.locator('.item')).toHaveCount(2);

  // Nothing chosen: a helpful problem, nothing added.
  await page.getByLabel('Satz auf Spanisch').fill('Me gusto las tapas.');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(page.locator('.field__problem')).toContainText('Wähl das falsche Wort');
  await expect(page.locator('.item')).toHaveCount(2);

  // Text mode: add the third sentence as a line.
  await page.getByText('Als Text bearbeiten').click();
  const area = page.getByLabel('Sätze als Text');
  await expect(area).toHaveValue(/Yo \[soy\|estoy\] cansado\. :: Zustände → estar\./);
  await area.fill(`${await area.inputValue()}\nMe [gusto|gustan las tapas.`);
  await page.getByRole('button', { name: 'Text übernehmen' }).click();
  await expect(page.locator('.problems')).toContainText('Zeile 3');
  await area.fill((await area.inputValue()).replace('[gusto|gustan las', '[gusto|gustan] las'));
  await page.getByRole('button', { name: 'Text übernehmen' }).click();
  await expect(page.locator('.item')).toHaveCount(3);

  // Save as a file.
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Datei speichern' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('ser-oder-estar-3b.error-invaders.json');
  const file = JSON.parse(await readFile((await download.path()) ?? '', 'utf8'));
  expect(file).toMatchObject({ format: 'edu-playground/error-invaders-set', version: 1, title: 'ser oder estar – 3B' });
  expect(file.sentences).toHaveLength(3);

  // Share as a link.
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Link kopieren' }).click();
  const link = await page.getByLabel('Link für deine Klasse').inputValue();
  expect(link).toMatch(/#set=[A-Za-z0-9_-]+$/);
  expect(new URL(link).search).toBe('');

  // A student opens the link in a fresh session.
  const student = await context.browser()?.newContext({ locale: 'de-AT' });
  if (!student) throw new Error('no browser');
  const studentPage = await student.newPage();
  await studentPage.goto(link);
  await expect(studentPage.getByRole('heading', { name: 'Sätze von deiner Lehrkraft' })).toBeVisible();
  await expect(studentPage.getByText('„ser oder estar – 3B“ ist geladen.')).toBeVisible();
  await studentPage.locator('.shared').getByRole('button').click();
  await expect(activeCard(studentPage)).toBeVisible();
  await solveNext(studentPage, mine);
  await expect(studentPage.locator('.feedback .banner--success')).toBeVisible();
  await student.close();
});

test('a student opens a teacher file', async ({ page }) => {
  await page.goto('./');
  const file = {
    format: 'edu-playground/error-invaders-set',
    version: 1,
    title: 'Hausübung',
    sentences: [{ text: 'Yo [soy|estoy] cansado.', rule: 'estar' }],
  };
  await page.locator('input[type=file]').setInputFiles({ name: 'hue.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await expect(page.getByRole('status')).toContainText('„Hausübung“ ist geladen.');
  await page.getByRole('button', { name: 'Hausübung spielen' }).click();
  await solveNext(page, mine);
  await expect(page.locator('.feedback')).toContainText('estar');
});

test('a broken file or link shows what went wrong', async ({ page }) => {
  await page.goto('./');
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello": 1}') });
  await expect(page.getByRole('alert')).toContainText('keine Datei mit Sätzen');
  await page.goto('./#set=garbage');
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('keine Datei mit Sätzen');
});

test('a teacher set can be edited and removed again', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Sätze erstellen' }).click();
  await page.getByLabel('Titel').fill('Probe');
  await page.getByLabel('Satz auf Spanisch').fill('Hola amigos.');
  await page.getByRole('button', { name: 'Dieser Satz ist richtig' }).click();
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await page.getByRole('button', { name: 'Alle Level' }).click();
  await expect(page.locator('.custom .level')).toHaveCount(1);
  await page.getByRole('button', { name: 'Probe bearbeiten' }).click();
  await expect(page.getByLabel('Titel')).toHaveValue('Probe');
  await page.getByRole('button', { name: 'Alle Level' }).click();
  await page.getByRole('button', { name: 'Probe entfernen' }).click();
  await expect(page.locator('.custom .level')).toHaveCount(0);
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
  await page.getByRole('button', { name: 'Sätze erstellen' }).click();
  await page.getByLabel('Titel').fill('ser oder estar – 3B');
  // Opening the text mode fills the text area on the `toggle` event; wait for it before typing.
  const toggled = page.locator('details.textmode').evaluate((d) => new Promise((r) => d.addEventListener('toggle', r, { once: true })));
  await page.getByText('Als Text bearbeiten').click();
  await toggled;
  const area = page.getByLabel('Sätze als Text');
  const lines = 'Yo [soy|estoy] cansado.\nEl agua está fría.';
  await area.fill(lines);
  await expect(area).toHaveValue(lines);
  await page.getByRole('button', { name: 'Text übernehmen' }).click();
  await expect(page.locator('.item')).toHaveCount(2);

  await page.getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect(page.getByText('Geteilt.')).toBeVisible();
  const [shared] = await page.evaluate(() => (window as unknown as { shared: ShareData[] }).shared);
  expect(shared?.title).toBe('ser oder estar – 3B');
  expect(shared?.text).toBe('Error Invaders: „ser oder estar – 3B“ – 2 Sätze mit Fehlern zum Abschießen');
  expect(shared?.url).toMatch(/#set=[A-Za-z0-9_-]+$/);

  // Without a share sheet (most desktops), text and link are copied together.
  if (browserName !== 'chromium') return;
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }));
  await page.getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect(page.getByText('Text und Link sind kopiert.')).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(`${shared?.text}\n${shared?.url}`);
});

test('the QR code opens big enough to photograph from the projector, and closes again', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Sätze erstellen' }).click();
  await page.getByLabel('Titel').fill('ser oder estar – 3B');
  // Opening the text mode fills the text area on the `toggle` event; wait for it before typing.
  const toggled = page.locator('details.textmode').evaluate((d) => new Promise((r) => d.addEventListener('toggle', r, { once: true })));
  await page.getByText('Als Text bearbeiten').click();
  await toggled;
  const area = page.getByLabel('Sätze als Text');
  await area.fill('Yo [soy|estoy] cansado.');
  await expect(area).toHaveValue('Yo [soy|estoy] cansado.');
  await page.getByRole('button', { name: 'Text übernehmen' }).click();
  await expect(page.locator('.item')).toHaveCount(1);

  const open = page.getByRole('button', { name: 'QR-Code' });
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'ser oder estar – 3B' });
  await expect(dialog).toBeVisible();
  const code = dialog.getByRole('img', { name: 'QR-Code mit dem Link zu „ser oder estar – 3B“' });
  const box = await code.boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport && box.width >= Math.min(viewport.width, viewport.height) / 2).toBe(true);
  await expectNoA11yViolations(page);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
});
