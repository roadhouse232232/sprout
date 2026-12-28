/** Registers the service worker, limited to this app's own path. */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const scope = import.meta.env.BASE_URL;
  const register = () => {
    navigator.serviceWorker
      .register(`${scope}sw.js`, { scope, updateViaCache: 'none' })
      .catch((error: unknown) => console.error('Offline support could not start', error));
  };
  // The load event may already be over by the time this runs. Never wait for one that has passed.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}
