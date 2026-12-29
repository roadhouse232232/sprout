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

// A new version waits until the app is fully closed or the person taps "Update" on
// Today. It never takes over by itself, so it can't interrupt a lesson.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});
