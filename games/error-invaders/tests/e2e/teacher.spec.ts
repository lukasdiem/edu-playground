import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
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
