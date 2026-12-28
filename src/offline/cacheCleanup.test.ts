import { describe, expect, it } from 'vitest';
import { deleteOutdatedCaches } from './cacheCleanup';

function fakeStorage(names: string[]) {
  const caches = new Set(names);
  return {
    names: () => [...caches],
    keys: async () => [...caches],
    delete: async (name: string) => caches.delete(name),
  };
}

describe('deleteOutdatedCaches', () => {
  it('deletes only outdated caches with the sprout- prefix', async () => {
    const storage = fakeStorage([
      'other-app-precache-v2',
      'dummy',
      'my-sprout-cache',
      'sprout',
      'Sprout-old',
      'sprout-old',
      'sprout-precache-v2-v1',
    ]);
    const deleted = await deleteOutdatedCaches(storage, ['sprout-precache-v2-v1']);
    expect(deleted).toEqual(['sprout-old']);
    expect(storage.names()).toEqual([
      'other-app-precache-v2',
      'dummy',
      'my-sprout-cache',
      'sprout',
      'Sprout-old',
      'sprout-precache-v2-v1',
    ]);
  });
});
