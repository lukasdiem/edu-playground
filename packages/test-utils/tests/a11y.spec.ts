import { expect, test, type Page } from '@playwright/test';
import { expectCalmMotion, expectKeyboardOperable, expectNoA11yViolations, expectReflow } from '../src/a11y.ts';

// Each check must catch a page with a known problem and pass the same page once it is fixed.
// The statement for these pages is tests/fixtures/statement.md.

const base = `<style>
  body { font: 16px/1.4 sans-serif; margin: 0; padding: 16px; background: #fff; color: #111; }
  :focus-visible { outline: 3px solid #a04000; outline-offset: 2px; }
  button { min-width: 44px; min-height: 44px; }
</style>`;

async function show(page: Page, body: string): Promise<void> {
  await page.setContent(`<!doctype html><html lang="en"><head><title>Fixture</title>${base}</head><body><main><h1>Fixture</h1>${body}</main></body></html>`);
}

test('axe: a missing alt text fails, unless the statement accepts that element', async ({ page }) => {
  const img = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2210%22 height=%2210%22/%3E';
  await show(page, `<img src="${img}">`);
  await expect(expectNoA11yViolations(page)).rejects.toThrow(/image-alt/);
  await show(page, `<img class="accepted" src="${img}">`);
  await expectNoA11yViolations(page);
});

test('keyboard: every button is reached and shows its focus', async ({ page }) => {
  await show(page, '<button>One</button> <a href="#x">Two</a> <input aria-label="Three">');
  await expectKeyboardOperable(page);
});

test('keyboard: a button without a focus indicator fails', async ({ page }) => {
  await show(page, '<style>.bare:focus-visible { outline: none; }</style><button>One</button> <button class="bare">Two</button>');
  await expect(expectKeyboardOperable(page)).rejects.toThrow(/focus-visible: .*button:nth-child\(4\)/);
});

test('keyboard: a focus ring with too little contrast fails', async ({ page }) => {
  await show(page, '<style>.pale:focus-visible { outline-color: #eee; }</style><button class="pale">One</button>');
  await expect(expectKeyboardOperable(page)).rejects.toThrow(/focus-contrast/);
});

test('keyboard: a field that swallows Tab is a trap', async ({ page }) => {
  await show(page, `<button>Before</button> <input id="trap" aria-label="Trap"> <button>After</button>
    <script>document.getElementById('trap').addEventListener('keydown', (e) => e.key === 'Tab' && e.preventDefault());</script>`);
  await expect(expectKeyboardOperable(page)).rejects.toThrow(/keyboard-trap: #trap/);
});

test('keyboard: a focused button under a fixed bar is obscured', async ({ page }) => {
  await show(page, `<div style="position: fixed; inset: 0 0 auto 0; height: 200px; background: #ddd; z-index: 1">Bar</div>
    <button style="position: fixed; top: 20px; left: 20px">Hidden</button>`);
  await expect(expectKeyboardOperable(page)).rejects.toThrow(/focus-obscured/);
});

test('reflow: a 600 px wide box makes the page scroll sideways at 320 px', async ({ page }) => {
  await show(page, '<div style="width: 600px">Wide</div>');
  await expect(expectReflow(page)).rejects.toThrow(/reflow: .*runs past the right edge/);
  await show(page, '<div style="max-width: 600px">Narrow enough</div>');
  await expectReflow(page);
});

test('text spacing: a fixed-height box that clips its text fails', async ({ page }) => {
  await show(page, '<p style="height: 1.4em; overflow: hidden; width: 200px">Some words that need two lines once the spacing grows</p>');
  await expect(expectReflow(page)).rejects.toThrow(/text-spacing/);
});

test('motion: an endless animation that ignores reduced motion fails', async ({ page }) => {
  await show(page, `<style>@keyframes spin { to { transform: rotate(1turn); } } .spin { animation: spin 1s linear infinite; }
    @media (prefers-reduced-motion: reduce) { .calm { animation: none; } }</style><div class="spin">Spin</div>`);
  await expect(expectCalmMotion(page)).rejects.toThrow(/motion/);
  await show(page, `<style>@keyframes spin { to { transform: rotate(1turn); } } .spin { animation: spin 1s linear infinite; }
    @media (prefers-reduced-motion: reduce) { .spin { animation: none; } }</style><div class="spin">Spin</div>`);
  await expectCalmMotion(page);
});
