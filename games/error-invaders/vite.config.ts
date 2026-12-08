import { eduPwa } from '@edu/pwa/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative base: works under the Pages base path (/edu-playground/games/error-invaders/) and locally.
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0 },
  plugins: [eduPwa({ id: 'error-invaders' })],
  test: { include: ['tests/unit/**/*.test.ts'] },
});
