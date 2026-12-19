import '@edu/design-tokens/fonts.css';
import '@edu/design-tokens/tokens.css';
import '@edu/theme/switch.css';
import './styles.css';
import favicon from '@edu/design-tokens/brand/favicon.svg?url';
import { detectLocale } from '@edu/i18n';
import { registerServiceWorker } from '@edu/pwa/register';
import { startApp } from './ui/app.ts';

async function boot(): Promise<void> {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (link) link.href = favicon;
  const lng = detectLocale({ search: window.location.search, languages: navigator.languages });
  const root = document.getElementById('app');
  if (!root) throw new Error('#app missing');
  await startApp({ root, lng });
  if (import.meta.env.PROD) registerServiceWorker();
}

void boot();
