import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardList } from './share-cards.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

test('the portal, every app and every game have a link-preview card of 1200×630', async () => {
  const cards = await cardList();
  assert.ok(cards.some((c) => c.out.startsWith('apps/portal/')));
  assert.ok(cards.some((c) => c.out.startsWith('games/')));
  for (const card of cards) {
    assert.ok(card.tagline, `${card.out}: the manifest needs a tagline`);
    const file = join(root, card.out);
    assert.ok(existsSync(file), `${card.out} is missing: run node scripts/share-cards.mjs`);
    const png = readFileSync(file);
    assert.equal(png.subarray(1, 4).toString('latin1'), 'PNG', `${card.out} is not a PNG`);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630], `${card.out} has the wrong size`);
  }
});
