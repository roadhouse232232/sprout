/** Registers the service worker, limited to this app's own path. */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const scope = import.meta.env.BASE_URL;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${scope}sw.js`, { scope, updateViaCache: 'none' })
      .catch((error: unknown) => console.error('Offline support could not start', error));
  });
}
