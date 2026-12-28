import { STORAGE_PREFIX } from '../config';

/**
 * Deletes this app's outdated caches and nothing else.
 * Other apps can share this web address, so a cache without our prefix is never touched.
 */
export async function deleteOutdatedCaches(
  storage: Pick<CacheStorage, 'keys' | 'delete'>,
  currentCaches: readonly string[],
): Promise<string[]> {
  const names = await storage.keys();
  const outdated = names.filter(
    (name) => name.startsWith(STORAGE_PREFIX) && !currentCaches.includes(name),
  );
  await Promise.all(outdated.map((name) => storage.delete(name)));
  return outdated;
}
