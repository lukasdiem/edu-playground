/** Shared Playwright helpers. Import from `@edu/test-utils/e2e`. */
import AxeBuilder from '@axe-core/playwright';
import { expect, type BrowserContext, type Page } from '@playwright/test';

/** Records every request that leaves the page's origin. Call before navigating. */
export function trackForeignRequests(page: Page, origin: string): string[] {
  const foreign: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return;
    if (url.origin !== origin) foreign.push(req.url());
  });
  return foreign;
}

/** No cookies, and only `sessionStorage` keys with the allowed prefixes; `localStorage` is empty. */
export async function expectOnlyDeclaredStorage(page: Page, context: BrowserContext, allowedPrefixes: string[]): Promise<void> {
  expect(await context.cookies()).toEqual([]);
  const { local, session } = await page.evaluate(() => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
  }));
  expect(local).toEqual([]);
  for (const key of session) {
    expect(allowedPrefixes.some((p) => key.startsWith(p)), `undeclared sessionStorage key: ${key}`).toBe(true);
  }
}

/** Runs axe with WCAG 2.0–2.2 A and AA rules and fails on any violation. */
export async function expectNoA11yViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(summary).toEqual([]);
}

/** Waits until a service worker controls the page, so a reload can work offline. */
export async function waitForServiceWorker(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolve) => navigator.serviceWorker.addEventListener('controllerchange', () => resolve()));
    }
  });
}
