/** Shared Playwright check for the color-mode switch of `@edu/theme` in a top bar. */
import { expect, type Page } from '@playwright/test';

export interface ColorModeNames {
  /** Accessible name of the button with the current mode, e.g. /^Farbmodus/. */
  button: RegExp;
  /** Names of the options. */
  light: string;
  dark: string;
  contrast: string;
  auto: string;
}

export const GERMAN_COLOR_MODES: ColorModeNames = { button: /^Farbmodus/, light: 'Hell', dark: 'Dunkel', contrast: 'Hoher Kontrast', auto: 'Wie am Gerät' };

const STORE_KEY = 'edu:ui:v1:theme';

/**
 * Picks every mode through the switch, with the mouse and with the keyboard, and checks that the choice
 * reaches <html data-theme>, survives a reload (no flash: it is set before the app's scripts run), and
 * that "same as device" stores nothing. Call on a freshly loaded page.
 */
export async function expectColorModeSwitch(page: Page, names: ColorModeNames = GERMAN_COLOR_MODES): Promise<void> {
  const html = page.locator('html');
  const button = page.getByRole('button', { name: names.button });
  const option = (name: string) => page.getByRole('button', { name, exact: true });

  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(option(names.auto)).toHaveAttribute('aria-pressed', 'true');
  await expect(option(names.auto)).toBeFocused();

  await option(names.contrast).click();
  await expect(html).toHaveAttribute('data-theme', 'contrast');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();
  await expect(button).toHaveAccessibleName(new RegExp(names.contrast));

  // Before any script of the page runs, the boot script has already applied the stored mode.
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => ((window as unknown as { __themeAtLoad: string | undefined }).__themeAtLoad = document.documentElement.dataset['theme']), { once: true }));
  await page.reload();
  expect(await page.evaluate(() => (window as unknown as { __themeAtLoad: string | undefined }).__themeAtLoad)).toBe('contrast');
  await expect(html).toHaveAttribute('data-theme', 'contrast');

  // Keyboard: Enter opens, arrows move, Enter picks; Escape closes and returns focus.
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(option(names.contrast)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(option(names.dark)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();

  // A tap outside closes the panel without a change.
  await button.click();
  await page.locator('main, #app').first().click({ position: { x: 1, y: 1 } });
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(html).toHaveAttribute('data-theme', 'dark');

  await button.click();
  await option(names.light).click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await button.click();
  await option(names.auto).click();
  await expect(html).not.toHaveAttribute('data-theme');
  expect(await page.evaluate((k) => sessionStorage.getItem(k), STORE_KEY)).toBeNull();
}
