import { fileURLToPath } from 'node:url';
import { writeServiceWorkerForDir } from '@edu/pwa/dir';
import type { AstroIntegration } from 'astro';

/** After the build, writes the precache service worker (application files only) into dist/. */
export function precache(id: string): AstroIntegration {
  return {
    name: 'edu-precache',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const { pages, files } = writeServiceWorkerForDir(fileURLToPath(dir), id);
        logger.info(`sw.js precaches ${pages.length} pages and ${files.length} files`);
      },
    },
  };
}
