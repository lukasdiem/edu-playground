/** Register the generated service worker next to the page. No-op in dev and where unsupported. */
export function registerServiceWorker(url = './sw.js'): void {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(url, { scope: './' }).catch(() => {
      // Offline support is a bonus; the game works without it.
    });
  });
}
