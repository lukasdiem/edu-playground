/** Vite plugin: adds the link-preview tags (see meta.ts) to a game's index.html at build time. */
import { shareMetaTags, type ShareMeta } from './meta.ts';

interface HtmlPlugin {
  name: string;
  transformIndexHtml(html: string): string;
}

export function eduShareMeta(meta: ShareMeta): HtmlPlugin {
  return {
    name: 'edu-share-meta',
    transformIndexHtml: (html) => html.replace('</head>', `  ${shareMetaTags(meta)}\n  </head>`),
  };
}
