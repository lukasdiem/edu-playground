/**
 * WCAG 2.2 AA checks for Playwright. Every check fails on a finding unless the app's statement in
 * `docs/accessibility/<id>.md` accepts it with a reason (see docs/TESTING.md).
 */
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { parseStatement, statementProblems, type Exception, type Statement } from './wcag.ts';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** A finding: the rule that fired and a unique CSS selector of the element. */
export interface Finding {
  rule: string;
  target: string;
  detail?: string;
}

function repoRoot(from: string): string {
  let dir = from;
  while (!existsSync(join(dir, 'pnpm-workspace.yaml'))) {
    const up = dirname(dir);
    if (up === dir) throw new Error(`no pnpm-workspace.yaml above ${from}`);
    dir = up;
  }
  return dir;
}

/** Path of the statement for the app whose Playwright config is running (`games/<id>` or `apps/<id>`). */
export function statementPath(): string {
  const override = test.info().project.metadata?.['accessibilityStatement'];
  if (typeof override === 'string') return override;
  const config = test.info().config.configFile;
  if (!config) throw new Error('accessibility checks need a Playwright config file');
  const appDir = dirname(config);
  return join(repoRoot(appDir), 'docs', 'accessibility', `${basename(appDir)}.md`);
}

const cache = new Map<string, Statement>();

/** The app's statement. A missing or incomplete statement fails the test. */
export function loadStatement(): Statement {
  const path = statementPath();
  const cached = cache.get(path);
  if (cached) return cached;
  expect(existsSync(path), `accessibility statement missing: ${path} (copy docs/accessibility/TEMPLATE.md)`).toBe(true);
  const statement = parseStatement(readFileSync(path, 'utf8'));
  expect(statementProblems(statement), `problems in ${path}`).toEqual([]);
  cache.set(path, statement);
  return statement;
}

/** Findings that no exception in the statement covers. */
async function unexcused(page: Page, findings: Finding[], exceptions: Exception[]): Promise<Finding[]> {
  const open: Finding[] = [];
  for (const f of findings) {
    const candidates = exceptions.filter((e) => e.rule === f.rule).map((e) => e.selector);
    const covered =
      candidates.length > 0 &&
      (await page.evaluate(
        ([target, selectors]) => {
          const el = document.querySelector(target);
          return !!el && selectors.some((s) => el.matches(s) || !!el.closest(s));
        },
        [f.target, candidates] as const,
      ));
    if (!covered) open.push(f);
  }
  return open;
}

/** Fails with a readable list of findings that the statement does not accept. */
async function expectNoOpenFindings(page: Page, findings: Finding[], what: string): Promise<void> {
  const open = await unexcused(page, findings, loadStatement().exceptions);
  const lines = open.map((f) => `${f.rule}: ${f.target}${f.detail ? ` – ${f.detail}` : ''}`);
  expect(lines, `${what}: fix these or accept them with a reason in ${statementPath()}`).toEqual([]);
}

/** Runs axe with WCAG 2.0–2.2 A and AA rules; fails on any violation the statement does not accept. */
export async function expectNoA11yViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const findings = results.violations.flatMap((v) =>
    v.nodes.map((n) => ({ rule: v.id, target: n.target.map(String).join(' '), detail: v.help })),
  );
  await expectNoOpenFindings(page, findings, 'axe (WCAG 2.2 AA)');
}

interface Stop {
  target: string;
  /** Whether the style of the element or an ancestor changes between focused and blurred. */
  indicator: boolean;
  /** Contrast of the focus outline against the background behind it; null if no outline. */
  outlineContrast: number | null;
  obscured: boolean;
}

/**
 * Keyboard (2.1.1, 2.1.2, 2.4.7, 2.4.11, 1.4.11): tabs through the current screen and checks that
 * every tabbable element is reached, focus never gets stuck, each stop shows a visible indicator with
 * at least 3:1 contrast, and the focused element is not hidden behind other content. Inside an open
 * modal dialog only the dialog counts.
 */
export async function expectKeyboardOperable(page: Page): Promise<void> {
  // Start from the top of the document, as a keyboard user arriving on the screen would.
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.getSelection()?.removeAllRanges();
  });
  await page.evaluate(installSelector);
  const expected: string[] = await page.evaluate(tabbableTargets);
  const stops: Stop[] = [];
  const limit = expected.length + 5;
  let first: string | null = null;
  for (let i = 0; i < limit; i += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(inspectFocus);
    if (!stop) continue; // focus left the page (browser UI) between the last and first stop
    if (stop.target === first) break;
    first ??= stop.target;
    stops.push(stop);
  }
  const reached = new Set(stops.map((s) => s.target));
  const findings: Finding[] = [];
  for (const target of expected) if (!reached.has(target)) findings.push({ rule: 'keyboard', target, detail: 'not reachable with Tab' });
  // A trap: the same element keeps the focus although there is more to reach.
  const last = stops.at(-1);
  if (expected.length > 1 && stops.length >= 3 && stops.slice(-3).every((s) => s.target === last?.target)) {
    findings.push({ rule: 'keyboard-trap', target: last?.target ?? 'body', detail: 'Tab does not move the focus on' });
  }
  for (const s of new Map(stops.map((x) => [x.target, x])).values()) {
    if (!s.indicator) findings.push({ rule: 'focus-visible', target: s.target, detail: 'no visible focus indicator' });
    else if (s.outlineContrast !== null && s.outlineContrast < 3) {
      findings.push({ rule: 'focus-contrast', target: s.target, detail: `focus outline contrast ${s.outlineContrast.toFixed(2)}:1 < 3:1` });
    }
    if (s.obscured) findings.push({ rule: 'focus-obscured', target: s.target, detail: 'focused element is hidden by other content' });
  }
  await expectNoOpenFindings(page, findings, 'keyboard');
}

/**
 * Reflow and text spacing (1.4.10, 1.4.12, 1.4.4): at 320 CSS pixels wide the screen does not scroll
 * sideways, and with WCAG's text spacing applied no text is cut off. Restores the viewport after.
 */
export async function expectReflow(page: Page): Promise<void> {
  const before = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 640 });
  const findings: Finding[] = [];
  try {
    await settle(page);
    await page.evaluate(installSelector);
    findings.push(...(await page.evaluate(sidewaysOverflow, 'reflow')));
    await page.addStyleTag({
      content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
        p { margin-bottom: 2em !important; }`,
    });
    await settle(page);
    findings.push(...(await page.evaluate(sidewaysOverflow, 'text-spacing')));
    findings.push(...(await page.evaluate(clippedText)));
    await expectNoOpenFindings(page, findings, 'reflow and text spacing');
  } finally {
    await page.evaluate(() => document.querySelectorAll('style').forEach((s) => s.textContent?.includes('word-spacing: 0.16em') && s.remove()));
    if (before) await page.setViewportSize(before);
  }
}

/**
 * Reduced motion (style guide §7): with `prefers-reduced-motion: reduce`, no CSS animation or
 * transition that moves something runs longer than 150 ms or loops forever.
 */
export async function expectCalmMotion(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(installSelector);
  try {
    const findings = await page.evaluate(() => {
      const out: { rule: string; target: string; detail: string }[] = [];
      for (const a of document.getAnimations()) {
        const timing = a.effect?.getComputedTiming();
        const target = (a.effect as KeyframeEffect | null)?.target;
        if (!timing || !(target instanceof Element)) continue;
        const duration = Number(timing.duration) || 0;
        // Only movement counts: fading and colour changes are the calm replacement the style guide asks for.
        const moving = /^(transform|translate|rotate|scale|top|left|right|bottom|inset|offset|margin)/;
        const props = a instanceof CSSTransition ? [a.transitionProperty] : ((a.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k)));
        if (!props.some((p) => moving.test(p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)))) continue;
        if (timing.iterations === Infinity || duration > 150) {
          const selectorOf = (window as unknown as { __a11ySelector: (e: Element) => string }).__a11ySelector;
          out.push({ rule: 'motion', target: selectorOf(target), detail: `${a.constructor.name} ${duration} ms × ${timing.iterations}` });
        }
      }
      return out;
    });
    const unique = [...new Map(findings.map((f) => [`${f.rule} ${f.target}`, f])).values()];
    await expectNoOpenFindings(page, unique, 'reduced motion');
  } finally {
    await page.emulateMedia({ reducedMotion: null });
  }
}

/** Waits until no CSS animation is running, so contrast and layout are measured at rest. */
export async function settle(page: Page): Promise<void> {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity));
}

/**
 * Every automated WCAG check on the current screen: axe in light, dark and high-contrast mode, keyboard, reflow and
 * text spacing, reduced motion. Use it once for each state of a game (menu, dialog, play, results, …).
 */
export async function expectAccessibleScreen(page: Page, options: { keyboard?: boolean; reflow?: boolean } = {}): Promise<void> {
  await settle(page);
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await settle(page);
    await expectNoA11yViolations(page);
  }
  await page.emulateMedia({ colorScheme: null });
  // High-contrast mode (data-theme="contrast", set by @edu/theme's switch), then back to what it was.
  const before = await page.evaluate(() => {
    const was = document.documentElement.dataset['theme'] ?? null;
    document.documentElement.dataset['theme'] = 'contrast';
    return was;
  });
  try {
    await settle(page);
    await expectNoA11yViolations(page);
  } finally {
    await page.evaluate((was) => {
      if (was === null) delete document.documentElement.dataset['theme'];
      else document.documentElement.dataset['theme'] = was;
    }, before);
  }
  await expectCalmMotion(page);
  if (options.keyboard !== false) await expectKeyboardOperable(page);
  if (options.reflow !== false) await expectReflow(page);
}

// ---------- Functions that run in the page (serialised by Playwright, so self-contained) ----------

function installSelector(): void {
  const selectorOf = (el: Element): string => {
    if (el.id) return `#${CSS.escape(el.id)}`;
    const parts: string[] = [];
    for (let e: Element | null = el; e && e !== document.documentElement; e = e.parentElement) {
      if (e.id) {
        parts.unshift(`#${CSS.escape(e.id)}`);
        break;
      }
      const parent: Element | null = e.parentElement;
      const index = parent ? [...parent.children].indexOf(e) + 1 : 1;
      parts.unshift(`${e.tagName.toLowerCase()}:nth-child(${index})`);
    }
    return parts.join(' > ');
  };
  (window as unknown as { __a11ySelector: typeof selectorOf }).__a11ySelector = selectorOf;
}

function tabbableTargets(): string[] {
  const selectorOf = (window as unknown as { __a11ySelector: (e: Element) => string }).__a11ySelector;
  const modal = document.querySelector('dialog:modal');
  const scope: ParentNode = modal ?? document;
  const candidates = scope.querySelectorAll<HTMLElement>(
    'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"], audio[controls], video[controls]',
  );
  const radioGroups = new Set<string>();
  const out: string[] = [];
  for (const el of candidates) {
    if (el.tabIndex < 0 || (el as HTMLButtonElement).disabled || el.closest('[inert], [hidden], [aria-hidden="true"]')) continue;
    if (el instanceof HTMLInputElement && el.type === 'hidden') continue;
    if (!el.checkVisibility({ visibilityProperty: true })) continue;
    if (el.closest('details:not([open])') && el.tagName !== 'SUMMARY') continue;
    // Only one radio button per group is in the tab order; the arrows move within the group.
    if (el instanceof HTMLInputElement && el.type === 'radio' && el.name) {
      if (radioGroups.has(el.name)) continue;
      radioGroups.add(el.name);
      const group = [...(el.form ?? document).querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(el.name)}"]`)];
      out.push(`radio-group:${el.name}:${group.map(selectorOf).join('|')}`);
      continue;
    }
    out.push(selectorOf(el));
  }
  return out;
}

function inspectFocus(): Stop | null {
  const el = document.activeElement as HTMLElement | null;
  if (!el || el === document.body || el === document.documentElement) return null;
  const selectorOf = (window as unknown as { __a11ySelector: (e: Element) => string }).__a11ySelector;
  let target = selectorOf(el);
  if (el instanceof HTMLInputElement && el.type === 'radio' && el.name) {
    const group = [...(el.form ?? document).querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(el.name)}"]`)];
    target = `radio-group:${el.name}:${group.map(selectorOf).join('|')}`;
  }

  const props = ['outline-style', 'outline-width', 'outline-color', 'box-shadow', 'border-color', 'background-color', 'text-decoration-line', 'color'];
  // The indicator may sit on an ancestor, e.g. a card that highlights when its button has focus.
  const chain: HTMLElement[] = [];
  for (let e: HTMLElement | null = el; e && e !== document.body; e = e.parentElement) chain.push(e);
  const snapshot = (): string[] => chain.map((e) => {
    const cs = getComputedStyle(e);
    return props.map((p) => cs.getPropertyValue(p)).join(';');
  });
  const focused = snapshot();
  const cs = getComputedStyle(el);
  const outlined = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 ? el : chain.find((e) => {
    const s = getComputedStyle(e);
    return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2;
  }) ?? null;

  const parse = (c: string): [number, number, number, number] | null => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m?.[1]) return null;
    const [r = 0, g = 0, b = 0, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return [r, g, b, a];
  };
  const luminance = ([r, g, b]: [number, number, number, number]): number => {
    const lin = (v: number): number => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const backgroundBehind = (start: Element | null): [number, number, number, number] => {
    for (let e = start; e; e = e.parentElement) {
      const bg = parse(getComputedStyle(e).backgroundColor);
      if (bg && bg[3] > 0.5) return bg;
    }
    const root = parse(getComputedStyle(document.body).backgroundColor);
    return root && root[3] > 0 ? root : [255, 255, 255, 1];
  };
  let outlineContrast: number | null = null;
  if (outlined) {
    const color = parse(getComputedStyle(outlined).outlineColor);
    // An inset outline (negative offset) is drawn on the element itself, otherwise on what surrounds it.
    const inset = parseFloat(getComputedStyle(outlined).outlineOffset) < 0;
    const bg = backgroundBehind(inset ? outlined : outlined.parentElement);
    if (color) {
      const [l1, l2] = [luminance(color), luminance(bg)].sort((a, b) => b - a) as [number, number];
      outlineContrast = (l1 + 0.05) / (l2 + 0.05);
    }
  }

  // Focus Not Obscured: some part of the element is the topmost content at its position.
  const box = el.getBoundingClientRect();
  // A custom control hides its native input (opacity 0, no pointer events) and shows the label instead.
  const hiddenInput = el instanceof HTMLInputElement && (box.width < 4 || box.height < 4 || getComputedStyle(el).opacity === '0' || getComputedStyle(el).pointerEvents === 'none');
  const probe = hiddenInput ? (el as HTMLInputElement).labels?.[0] ?? el.closest('label') ?? el : el;
  const r = probe.getBoundingClientRect();
  const points: [number, number][] = [
    [r.left + r.width / 2, r.top + r.height / 2],
    [r.left + 2, r.top + 2],
    [r.right - 2, r.top + 2],
    [r.left + 2, r.bottom - 2],
    [r.right - 2, r.bottom - 2],
  ];
  const visible = points.some(([x, y]) => {
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    const top = document.elementFromPoint(x, y);
    return !!top && (probe.contains(top) || top.contains(probe));
  });

  el.blur();
  const blurred = snapshot();
  el.focus({ preventScroll: true });
  const indicator = focused.some((s, i) => s !== blurred[i]);
  return { target, indicator, outlineContrast, obscured: !visible };
}

function sidewaysOverflow(rule: string): { rule: string; target: string; detail: string }[] {
  const width = document.documentElement.clientWidth;
  const overflow = document.documentElement.scrollWidth - width;
  if (overflow <= 1) return [];
  // Name the culprits: text that runs past the edge (e.g. a long word) or boxes that are too wide.
  const selectorOf = (window as unknown as { __a11ySelector: (e: Element) => string }).__a11ySelector;
  const culprits = new Map<Element, string>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(n);
    const parent = n.parentElement;
    if (parent && range.getBoundingClientRect().right > width + 1 && parent.checkVisibility()) culprits.set(parent, `"${(n.textContent ?? '').trim().slice(0, 30)}"`);
  }
  if (culprits.size === 0) {
    for (const el of document.querySelectorAll('body *')) {
      if (el.getBoundingClientRect().right > width + 1 && el.checkVisibility() && ![...culprits.keys()].some((c) => c.contains(el))) culprits.set(el, 'box');
    }
  }
  const named = [...culprits].slice(0, 5).map(([el, what]) => ({ rule, target: selectorOf(el), detail: `${what} runs past the right edge at ${width} px width` }));
  return named.length > 0 ? named : [{ rule, target: 'html', detail: `scrolls sideways by ${overflow} px at ${width} px width` }];
}

function clippedText(): { rule: string; target: string; detail: string }[] {
  const out: { rule: string; target: string; detail: string }[] = [];
  for (const el of document.querySelectorAll<HTMLElement>('body *')) {
    if (!el.checkVisibility() || el.closest('[aria-hidden="true"]')) continue;
    const cs = getComputedStyle(el);
    const clipsX = cs.overflowX === 'hidden' || cs.overflowX === 'clip';
    const clipsY = cs.overflowY === 'hidden' || cs.overflowY === 'clip';
    if (!clipsX && !clipsY) continue;
    const hasText = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '');
    if (!hasText) continue;
    // Visually hidden text for screen readers is clipped on purpose.
    if (el.getBoundingClientRect().width <= 1 || el.getBoundingClientRect().height <= 1) continue;
    const cutX = clipsX && el.scrollWidth > el.clientWidth + 1;
    const cutY = clipsY && el.scrollHeight > el.clientHeight + 1;
    if (cutX || cutY) {
      const selectorOf = (window as unknown as { __a11ySelector: (e: Element) => string }).__a11ySelector;
      out.push({ rule: 'text-spacing', target: selectorOf(el), detail: `text is cut off (${(el.textContent ?? '').trim().slice(0, 40)})` });
    }
  }
  return out;
}
