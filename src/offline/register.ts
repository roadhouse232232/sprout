const CHECK_EVERY = 60 * 60 * 1000;

let registration: ServiceWorkerRegistration | undefined;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** True when a newer version is downloaded and waiting. False during the very first install. */
export const isUpdateReady = () => !!(registration?.waiting && registration.active);

export function onUpdateChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Switches to the waiting version. Runs only when the person taps Update, never by itself. */
export function applyUpdate(): void {
  const worker = registration?.waiting;
  if (!worker) return;
  // Nothing can be started in the moment before the reload, so no lesson is interrupted.
  document.body.inert = true;
  const reload = () => window.location.reload();
  worker.addEventListener('statechange', () => worker.state === 'activated' && reload());
  setTimeout(reload, 5000);
  worker.postMessage({ type: 'SKIP_WAITING' });
}

function watch(found: ServiceWorkerRegistration) {
  registration = found;
  notify();
  found.addEventListener('updatefound', () => {
    found.installing?.addEventListener('statechange', notify);
  });
  // iOS can keep the app open in the background for days, so also look when it returns.
  let checkedAt = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || Date.now() - checkedAt < CHECK_EVERY) return;
    checkedAt = Date.now();
    found.update().catch(() => {}); // Offline. The next check will do.
  });
}

/** Registers the service worker, limited to this app's own path. */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const scope = import.meta.env.BASE_URL;
  const register = () => {
    navigator.serviceWorker
      .register(`${scope}sw.js`, { scope, updateViaCache: 'none' })
      .then(watch)
      .catch((error: unknown) => console.error('Offline support could not start', error));
  };
  // The load event may already be over by the time this runs. Never wait for one that has passed.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}
