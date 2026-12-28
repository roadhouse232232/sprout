/** Turns a value such as "sprout", "/sprout" or "" into the "/sprout/" form Vite needs. */
export function normalizeBasePath(value: string | undefined, fallback = '/sprout/'): string {
  if (value === undefined) return fallback;
  const trimmed = value.trim().replace(/^\/+|\/+$/g, '');
  return trimmed === '' ? '/' : `/${trimmed}/`;
}
