/**
 * Register the generated service worker next to the page. No-op in dev and where unsupported.
 * Pages below the worker's folder (e.g. `en/`) pass the worker URL and its scope explicitly.
 */
export function registerServiceWorker(url = './sw.js', scope = './'): void {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(url, { scope }).catch(() => {
      // Offline support is a bonus; the game works without it.
    });
  });
}
