import { expect, type Page } from '@playwright/test';

export const STORAGE_PREFIX = 'edu:formel-waage:v1:';

const OPS = { '+': 'Auf beiden Seiten addieren (+)', '−': 'Auf beiden Seiten subtrahieren (−)', '·': 'Beide Seiten multiplizieren (·)', ':': 'Beide Seiten dividieren (:)' } as const;

export async function openLevel(page: Page, title: string): Promise<void> {
  await page.getByRole('button', { name: `${title} spielen` }).click();
  await expect(page.locator('.sheet')).toBeVisible();
}

/** Choose an operation and an operand chip by its spoken name, e.g. step(page, '−', '5'). */
export async function step(page: Page, op: keyof typeof OPS, operand: string): Promise<void> {
  await page.getByRole('button', { name: OPS[op], exact: true }).click();
  await page.locator('.operands').getByRole('button', { name: operand, exact: true }).click();
}

export async function next(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Nächste Aufgabe|Zum Ergebnis/ }).click();
}
