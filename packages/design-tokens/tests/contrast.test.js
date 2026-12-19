// Every role pair in tokens.css must meet WCAG 2.2 AA contrast, in light and in dark.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8');
const declarations = (block) => Object.fromEntries([...block.matchAll(/(--kr-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const block = (selector) => {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start >= 0, `missing block ${selector}`);
  return css.slice(start, css.indexOf('\n}', start));
};
// The base block holds light and dark; the high-contrast block overrides some roles on top of it.
const vars = declarations(block(':root'));
const contrastVars = { ...vars, ...declarations(block(":root[data-theme='contrast']")) };

function resolve(value, theme) {
  const ld = value.match(/^light-dark\((.+),\s*(.+)\)$/);
  // High contrast is built on the light scheme (color-scheme: light).
  if (ld) return resolve(theme === 'dark' ? ld[2].trim() : ld[1].trim(), theme);
  const v = value.match(/^var\((--kr-[\w-]+)\)$/);
  if (v) return resolve((theme === 'contrast' ? contrastVars : vars)[v[1]], theme);
  assert.match(value, /^#[0-9a-f]{6}$/i, `unresolvable color ${value}`);
  return value;
}
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const TEXT_PAIRS = [
  ['primary', 'on-primary'], ['primary-container', 'on-primary-container'],
  ['secondary', 'on-secondary'], ['secondary-container', 'on-secondary-container'],
  ['accent', 'on-accent'], ['accent-container', 'on-accent-container'],
  ['success-container', 'on-success-container'], ['warning-container', 'on-warning-container'],
  ['error-container', 'on-error-container'], ['info-container', 'on-info-container'],
  ['surface', 'on-surface'], ['surface', 'on-surface-variant'], ['surface', 'primary'], ['surface', 'accent-strong'],
  ['surface-container-lowest', 'on-surface'], ['surface-container-highest', 'on-surface'],
  ...['math', 'language', 'science', 'society', 'arts', 'logic'].map((s) => [s, `on-${s}`]),
];
const UI_PAIRS = [['surface', 'outline'], ['surface', 'focus-ring'], ['surface-container-lowest', 'success']];

for (const theme of ['light', 'dark']) {
  for (const [bg, fg] of TEXT_PAIRS) {
    test(`${theme}: ${fg} on ${bg} ≥ 4.5:1`, () => {
      const r = ratio(resolve(vars[`--kr-${bg}`], theme), resolve(vars[`--kr-${fg}`], theme));
      assert.ok(r >= 4.5, `${r.toFixed(2)}:1`);
    });
  }
  for (const [bg, fg] of UI_PAIRS) {
    test(`${theme}: ${fg} on ${bg} ≥ 3:1 (UI)`, () => {
      const r = ratio(resolve(vars[`--kr-${bg}`], theme), resolve(vars[`--kr-${fg}`], theme));
      assert.ok(r >= 3, `${r.toFixed(2)}:1`);
    });
  }
}

// High contrast: every text pair reaches AAA (7:1), every UI pair at least 4.5:1.
for (const [bg, fg] of TEXT_PAIRS) {
  test(`contrast: ${fg} on ${bg} ≥ 7:1`, () => {
    const r = ratio(resolve(contrastVars[`--kr-${bg}`], 'contrast'), resolve(contrastVars[`--kr-${fg}`], 'contrast'));
    assert.ok(r >= 7, `${r.toFixed(2)}:1`);
  });
}
for (const [bg, fg] of [...UI_PAIRS, ['surface', 'outline-variant'], ...['math', 'language', 'science', 'society', 'arts', 'logic'].map((s) => ['surface', `${s}-strong`])]) {
  test(`contrast: ${fg} on ${bg} ≥ 4.5:1 (UI)`, () => {
    const r = ratio(resolve(contrastVars[`--kr-${bg}`], 'contrast'), resolve(contrastVars[`--kr-${fg}`], 'contrast'));
    assert.ok(r >= 4.5, `${r.toFixed(2)}:1`);
  });
}
