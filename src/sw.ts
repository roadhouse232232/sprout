import { cacheNames, setCacheNameDetails } from 'workbox-core';
import { createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { STORAGE_PREFIX } from './config';
import { deleteOutdatedCaches } from './offline/cacheCleanup';

declare const self: ServiceWorkerGlobalScope;

// Must run before anything is cached, so every cache name starts with "sprout-".
setCacheNameDetails({ prefix: STORAGE_PREFIX.replace(/-$/, ''), suffix: 'v1' });

precacheAndRoute(self.__WB_MANIFEST);
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));

// Workbox's own cleanupOutdatedCaches() matches by name pattern, not by our prefix,
// so this app uses its own cleanup. See rule 5 in CLAUDE.md.
self.addEventListener('activate', (event) => {
  event.waitUntil(deleteOutdatedCaches(self.caches, [cacheNames.precache]));
});

// No skipWaiting(): a new version waits until the app is fully closed, so it can
// never interrupt a lesson. Phase 3 adds the "Update available" button.
