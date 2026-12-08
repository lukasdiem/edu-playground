/**
 * Vite plugin: after the build, write `sw.js` next to `index.html` with the list of every emitted
 * file. The cache name contains a hash of those files, so a new build replaces the old cache.
 * A few dozen lines instead of Workbox: we only need precaching of static files.
 */
import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';
import { serviceWorkerSource } from './sw-template.ts';

export interface EduPwaOptions {
  /** Game or app id, used to name the cache. */
  id: string;
}

export function eduPwa(options: EduPwaOptions): Plugin {
  return {
    name: 'edu-pwa',
    apply: 'build',
    enforce: 'post',
    generateBundle(_out, bundle) {
      const files = Object.keys(bundle)
        .filter((f) => f !== 'sw.js' && !f.endsWith('.map'))
        .sort();
      const contentHash = createHash('sha256');
      for (const name of files) {
        const chunk = bundle[name];
        if (!chunk) continue;
        contentHash.update(name);
        contentHash.update(chunk.type === 'chunk' ? chunk.code : chunk.source);
      }
      const prefix = `edu-${options.id}-`;
      const cacheName = `${prefix}${contentHash.digest('hex').slice(0, 12)}`;
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: serviceWorkerSource(cacheName, prefix, files.map((f) => `./${f}`)),
      });
    },
  };
}
