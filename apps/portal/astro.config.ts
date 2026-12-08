import { defineConfig } from 'astro/config';
import { precache } from './integrations/precache.ts';

// GitHub Pages serves the site under /edu-playground/. Tests may override it with EDU_BASE.
const base = process.env.EDU_BASE ?? '/edu-playground/';

export default defineConfig({
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  integrations: [precache('portal')],
});
