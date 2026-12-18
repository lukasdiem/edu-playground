// Every game and app has a complete WCAG 2.2 AA statement in docs/accessibility/<id>.md, and its
// browser tests run the shared accessibility checks. See docs/accessibility/README.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseStatement, statementProblems } from '../packages/test-utils/src/wcag.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const docs = join(root, 'docs', 'accessibility');

const apps = ['games', 'apps'].flatMap((group) =>
  readdirSync(join(root, group), { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(root, group, d.name, 'package.json')))
    .map((d) => ({ id: d.name, dir: join(root, group, d.name) })),
);

/** All files below a directory. */
function files(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)]));
}

test('there are games and apps to check', () => {
  assert.ok(apps.some((a) => a.id === 'portal'));
  assert.ok(apps.length >= 3);
});

for (const app of apps) {
  test(`${app.id}: has a complete accessibility statement`, () => {
    const path = join(docs, `${app.id}.md`);
    assert.ok(existsSync(path), `missing ${path}; copy docs/accessibility/TEMPLATE.md`);
    assert.deepEqual(statementProblems(parseStatement(readFileSync(path, 'utf8'))), []);
  });

  test(`${app.id}: browser tests run expectAccessibleScreen`, () => {
    const specs = files(join(app.dir, 'tests', 'e2e')).filter((f) => /\.(spec)\.[jt]s$/.test(f));
    assert.ok(specs.some((f) => readFileSync(f, 'utf8').includes('expectAccessibleScreen(')), `no e2e test in ${app.id} calls expectAccessibleScreen`);
  });
}

test('every statement belongs to a game or app', () => {
  const ids = new Set(apps.map((a) => a.id));
  const orphans = readdirSync(docs)
    .filter((f) => f.endsWith('.md') && f !== 'README.md' && f !== 'TEMPLATE.md')
    .map((f) => f.replace(/\.md$/, ''))
    .filter((id) => !ids.has(id));
  assert.deepEqual(orphans, []);
});

test('the parser rejects an incomplete statement', () => {
  const problems = statementProblems(parseStatement('## Criteria\n\n| SC | Title | Status | Reason |\n|---|---|---|---|\n| 2.2.1 | Timing | partial | |\n'));
  assert.ok(problems.includes('2.2.1: "partial" needs a reason'));
  assert.ok(problems.some((p) => p.startsWith('criterion 1.1.1')));
});
