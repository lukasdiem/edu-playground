import { eduPwa } from '@edu/pwa/vite';
import { manifestShareMeta } from '@edu/share/meta';
import { eduShareMeta } from '@edu/share/vite';
import { eduTheme } from '@edu/theme/vite';
import manifest from './game.manifest.ts';
import { defineConfig, type Plugin } from 'vitest/config';

/** KaTeX lists woff2, woff and ttf for every font. Evergreen browsers read woff2, so only those are
 * built and precached for offline use (about 300 kB instead of 1.6 MB). */
function katexWoff2Only(): Plugin {
  return {
    name: 'katex-woff2-only',
    enforce: 'pre',
    transform(code, id) {
      if (!/katex(\.min)?\.css$/.test(id)) return null;
      return code.replace(/,\s*url\([^)]*\.(?:woff|ttf)\)\s*format\("(?:woff|truetype)"\)/g, '');
    },
  };
}

export default defineConfig({
  // Relative base: works under the Pages base path (/edu-playground/games/formel-waage/) and locally.
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0 },
  plugins: [
    katexWoff2Only(),
    eduPwa({ id: 'formel-waage' }),
    eduShareMeta(manifestShareMeta(manifest)),
    eduTheme(),
  ],
  test: { include: ['tests/unit/**/*.test.ts'] },
});
