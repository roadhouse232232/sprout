import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';
import { normalizeBasePath } from '../../src/basePath.ts';

const base = normalizeBasePath(process.env.BASE_PATH);
const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};

/**
 * Serves dist/ the way GitHub Pages does: under the repo path, with a real 404 for
 * anything else. /other-app/ stands in for another app at the same web address.
 */
export async function startPagesServer() {
  const requests: string[] = [];
  let release: ((file: string, body: string) => string) | undefined;
  const server = createServer(async (request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    requests.push(path);
    if (path === '/other-app/') {
      response.writeHead(200, { 'content-type': 'text/html' }).end('<h1>Other app</h1>');
      return;
    }
    try {
      if (!path.startsWith(base)) throw new Error('outside the app');
      const file = normalize(path.slice(base.length) || 'index.html');
      const body = await readFile(join('dist', file));
      response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
      response.end(release && /\.(html|js)$/.test(file) ? release(file, body.toString()) : body);
    } catch {
      response.writeHead(404).end('Not found');
    }
  });
  await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve));
  const origin = `http://localhost:${(server.address() as AddressInfo).port}`;
  return {
    appUrl: origin + base,
    otherAppUrl: `${origin}/other-app/`,
    base,
    requests,
    /** Publishes a different version by changing the files as they are sent. */
    publish(change: typeof release) {
      release = change;
    },
    stop: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
}
