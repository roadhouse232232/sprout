import type { Page } from '@playwright/test';

export const tables = ['lessonProgress', 'savedCards', 'reviewCards', 'reviewLog', 'settings', 'gameState', 'gameRounds'];

/** Reads every row of a table straight from the phone's storage. */
export const rows = (page: Page, table: string) =>
  page.evaluate(
    (name) =>
      new Promise<any[]>((resolve, reject) => {
        const open = indexedDB.open('sprout-db');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const request = open.result.transaction(name).objectStore(name).getAll();
          request.onsuccess = () => {
            open.result.close();
            resolve(request.result);
          };
        };
      }),
    table,
  );

export async function everything(page: Page) {
  return Object.fromEntries(await Promise.all(tables.map(async (name) => [name, await rows(page, name)] as const)));
}

/** Puts one row straight into the phone's storage. */
export const putRow = (page: Page, table: string, row: unknown) =>
  page.evaluate(
    ([table, row]) =>
      new Promise<void>((resolve) => {
        const open = indexedDB.open('sprout-db');
        open.onsuccess = () => {
          const change = open.result.transaction(table, 'readwrite');
          change.objectStore(table).put(row);
          change.oncomplete = () => {
            open.result.close();
            resolve();
          };
        };
      }),
    [table, row] as const,
  );

export const saveSetting = (page: Page, key: string, value: unknown) => putRow(page, 'settings', { key, value });
