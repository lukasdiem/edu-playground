import '@edu/design-tokens/fonts.css';
import '@edu/design-tokens/tokens.css';
import 'katex/dist/katex.min.css';
import '@edu/share/qr-dialog.css';
import '@edu/theme/switch.css';
import './styles.css';
import favicon from '@edu/design-tokens/brand/favicon.svg?url';
import { detectLocale } from '@edu/i18n';
import { registerServiceWorker } from '@edu/pwa/register';
import { paramFromHash } from '@edu/share';
import { createStore } from '@edu/storage';
import manifest from '../game.manifest.ts';
import { isStoredSets, upsertSet } from './logic/progress.ts';
import type { SetError } from './logic/sets.ts';
import { decodeSet } from './logic/share.ts';
import { startApp } from './ui/app.ts';
import { setErrorText } from './ui/texts.ts';

/** Stable id for a shared link, so reloading the link does not add the set twice. */
function idForLink(encoded: string): string {
  let hash = 0;
  for (const ch of encoded) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0;
  return `custom-link-${hash.toString(36)}`;
}

async function boot(): Promise<void> {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (link) link.href = favicon;

  const lng = detectLocale({ search: window.location.search, languages: navigator.languages });
  const store = createStore(manifest.id, { version: 1 });

  let sharedSetId: string | null = null;
  let linkError: SetError | null = null;
  const encoded = paramFromHash(window.location.hash);
  if (encoded) {
    const result = await decodeSet(encoded);
    if (result.ok) {
      sharedSetId = idForLink(encoded);
      const sets = store.get('teacher-sets', isStoredSets) ?? [];
      store.set('teacher-sets', upsertSet(sets, { id: sharedSetId, file: result.value }));
    } else {
      linkError = result.error;
    }
  }

  const root = document.getElementById('app');
  if (!root) throw new Error('#app missing');
  const { ctx } = await startApp({ root, lng, sharedSetId, store });
  if (linkError) ctx.go({ name: 'start', notice: { kind: 'error', text: setErrorText(ctx.t, linkError) } });
  if (import.meta.env.PROD) registerServiceWorker();
}

void boot();
