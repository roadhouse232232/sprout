import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import packageJson from './package.json' with { type: 'json' };
import { normalizeBasePath } from './src/basePath.ts';
import { APP_DESCRIPTION, APP_NAME, THEME_COLOR } from './src/config.ts';

// The deploy workflow sets BASE_PATH from the repo name.
const base = normalizeBasePath(process.env.BASE_PATH);

/** Fills in names from config.ts. Builds also block requests to any other site. */
function htmlFromConfig(): Plugin {
  let isBuild = false;
  return {
    name: 'html-from-config',
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    transformIndexHtml(html) {
      const policy = "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'";
      return html
        .replaceAll('__APP_NAME__', APP_NAME)
        .replaceAll('__APP_DESCRIPTION__', APP_DESCRIPTION)
        .replaceAll('__THEME_LIGHT__', THEME_COLOR.light)
        .replaceAll('__THEME_DARK__', THEME_COLOR.dark)
        .replace(
          '<!-- security-policy -->',
          isBuild ? `<meta http-equiv="Content-Security-Policy" content="${policy}" />` : '',
        );
    },
  };
}

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(packageJson.version) },
  plugins: [
    htmlFromConfig(),
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: false,
      registerType: 'prompt',
      injectManifest: { globPatterns: ['**/*.{html,js,css,png,svg,json,webmanifest}'] },
      manifest: {
        id: base,
        name: APP_NAME,
        short_name: APP_NAME,
        description: APP_DESCRIPTION,
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: THEME_COLOR.light,
        theme_color: THEME_COLOR.light,
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['{src,scripts}/**/*.test.{ts,tsx}'] },
});
