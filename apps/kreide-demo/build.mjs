// Assembles a self-contained static copy of the demo in dist/ (page + shared design tokens and fonts).
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'vendor'), { recursive: true });
for (const f of ['index.html', 'demo.css', 'demo.js', 'icons.js', 'vendor/hct.js']) cpSync(join(here, f), join(dist, f));
const tokens = join(here, '../../packages/design-tokens');
for (const f of ['tokens.css', 'fonts.css', 'fonts', 'brand']) cpSync(join(tokens, f), join(dist, 'design-tokens', f), { recursive: true });
console.log('Built', dist);
