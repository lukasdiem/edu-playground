/** Vite plugin: puts the color-mode boot script (see index.ts) into a game's <head>. */
import { themeBootScript } from './index.ts';

interface HtmlPlugin {
  name: string;
  transformIndexHtml(html: string): string;
}

export function eduTheme(): HtmlPlugin {
  return {
    name: 'edu-theme',
    transformIndexHtml: (html) => html.replace('</head>', `  <script>${themeBootScript()}</script>\n  </head>`),
  };
}
