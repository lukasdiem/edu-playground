// Renders the link-preview card (share-card.png, 1200 × 630) for the portal, every app and every game.
//
//   node scripts/share-cards.mjs
//
// The card is a Kreide "Heft" card with the dog-ear in the subject color: the Edu Playground logo,
// the title and a short tagline from the manifest on the right, and on the left the game's own picture
// (`share-art.png` next to its manifest) or the logo in a tinted panel, clear of the dog-ear. Cards are committed, so the
// build needs no browser; re-run this after changing a title, tagline or picture. A node test checks
// that every game and app has a card and that it is the right size.
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const tokens = join(root, 'packages/design-tokens');

/** Everything that gets a card: { out, title, tagline, subject?, art? }. */
export async function cardList() {
  const list = [];
  const portal = JSON.parse(readFileSync(join(root, 'apps/portal/src/i18n/de.json'), 'utf8'));
  list.push({ out: 'apps/portal/public/share-card.png', title: 'Edu Playground', tagline: portal.meta.tagline, brand: false });
  for (const id of readdirSync(join(root, 'apps'))) {
    const file = join(root, 'apps', id, 'app.manifest.json');
    if (!existsSync(file)) continue;
    const m = JSON.parse(readFileSync(file, 'utf8'));
    list.push({ out: `apps/${id}/public/share-card.png`, title: m.title.de, tagline: m.tagline.de, art: artOf(`apps/${id}`) });
  }
  for (const id of readdirSync(join(root, 'games'))) {
    const file = join(root, 'games', id, 'game.manifest.ts');
    if (!existsSync(file)) continue;
    const m = (await import(pathToFileURL(file).href)).default;
    list.push({ out: `games/${id}/public/share-card.png`, title: m.title.de, tagline: m.tagline.de, subject: m.subjects[0], art: artOf(`games/${id}`) });
  }
  return list;
}

function artOf(dir) {
  const file = join(root, dir, 'share-art.png');
  return existsSync(file) ? file : undefined;
}

const logo = readFileSync(join(tokens, 'brand/logo.svg'), 'base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function page(card) {
  const strong = card.subject ? `var(--kr-${card.subject}-strong)` : 'var(--kr-primary)';
  const tint = card.subject ? `var(--kr-${card.subject})` : 'var(--kr-primary-container)';
  const art = card.art
    ? `<img class="art" src="${pathToFileURL(card.art).href}" alt="">`
    : `<div class="art art--logo"><img src="data:image/svg+xml;base64,${logo}" alt=""></div>`;
  return `<!doctype html><html lang="de" style="color-scheme: light"><head><meta charset="utf-8">
<link rel="stylesheet" href="${pathToFileURL(join(tokens, 'fonts.css')).href}">
<link rel="stylesheet" href="${pathToFileURL(join(tokens, 'tokens.css')).href}">
<style>
  html, body { margin: 0; }
  .og { width: 1200px; height: 630px; box-sizing: border-box; padding: 16px; background: var(--kr-surface-container); }
  .card {
    position: relative; height: 100%; box-sizing: border-box; display: grid; grid-template-columns: auto minmax(0, 1fr);
    align-items: center; gap: 0 48px; padding: 48px 56px 48px 48px;
    border: 2px solid var(--kr-outline-variant); border-radius: 24px 0 24px 24px; background: var(--kr-surface-container-lowest);
    clip-path: polygon(0 0, calc(100% - 88px) 0, 100% 88px, 100% 100%, 0 100%);
  }
  .card::before {
    content: ''; position: absolute; top: -2px; right: -2px; width: 88px; height: 88px; background: ${strong};
    clip-path: polygon(0 0, 100% 100%, 0 100%); border-bottom-left-radius: 24px;
  }
  .brand { display: flex; gap: 18px; align-items: center; font: 700 40px/1 var(--kr-font-display); color: var(--kr-on-surface-variant); }
  .brand img { width: 72px; height: 72px; }
  h1 { margin: 40px 0 18px; font: 700 96px/1.02 var(--kr-font-display); letter-spacing: -0.02em; color: var(--kr-on-surface); white-space: nowrap; }
  p { margin: 0; font: 400 40px/1.25 var(--kr-font-body); color: var(--kr-on-surface-variant); }
  .art { display: block; width: auto; height: auto; max-width: 460px; max-height: 500px; border-radius: 28px; }
  .art--logo { display: grid; place-items: center; width: 440px; height: 480px; background: ${tint}; }
  .art--logo img { width: 280px; height: 280px; }
</style></head><body><div class="og"><div class="card">
  ${art}
  <div>${card.brand === false ? '' : `<div class="brand"><img src="data:image/svg+xml;base64,${logo}" alt="">Edu Playground</div>`}
    <h1>${esc(card.title)}</h1><p>${esc(card.tagline)}</p></div>
</div></div></body></html>`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Playwright comes with the e2e tests of every game; resolve it from one of them.
  const require = createRequire(join(root, 'games/formel-waage/package.json'));
  const { chromium } = require('@playwright/test');
  const browser = await chromium.launch();
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  // A file page, so it may load the local fonts, tokens and pictures.
  const dir = mkdtempSync(join(tmpdir(), 'share-cards-'));
  for (const card of await cardList()) {
    const file = join(dir, 'card.html');
    writeFileSync(file, page(card));
    await tab.goto(pathToFileURL(file).href, { waitUntil: 'load' });
    await tab.evaluate(async () => {
      await document.fonts.ready;
      // Shrink a long title until it fits its column.
      const h1 = document.querySelector('h1');
      let size = 96;
      while (h1.scrollWidth > h1.clientWidth && size > 48) h1.style.fontSize = `${(size -= 2)}px`;
    });
    await tab.screenshot({ path: join(root, card.out), clip: { x: 0, y: 0, width: 1200, height: 630 } });
    console.log('wrote', card.out);
  }
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
