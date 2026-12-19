import { eduPwa } from '@edu/pwa/vite';
import { manifestShareMeta } from '@edu/share/meta';
import { eduShareMeta } from '@edu/share/vite';
import { eduTheme } from '@edu/theme/vite';
import manifest from './game.manifest.ts';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative base: works under the Pages base path (/edu-playground/games/weichen-express/) and locally.
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0 },
  plugins: [
    eduPwa({ id: 'weichen-express' }),
    eduShareMeta(manifestShareMeta(manifest)),
    eduTheme(),
  ],
  test: { include: ['tests/unit/**/*.test.ts'] },
});
