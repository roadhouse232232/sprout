# Sprout

Single-user learning app for the iPhone Home Screen. `BUILD_PLAN.md` is the full plan.
Build only the current phase, then stop for the owner's check on the phone.

**Current phase: 0 (setup and iPhone shell), waiting for the owner's phone check.**

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Local development server (no offline support) |
| `npm test` | Logic tests (Vitest) |
| `npm run build` | Type check and production build into `dist/` |
| `npm run test:e2e` | iPhone-size WebKit tests. Run the build first: they test `dist/` |
| `npm run icons` | Redraw the PNG icons after changing `public/icons/icon.svg` |

On the owner's Mac, Node is in `~/.local/node/bin` and is not on the PATH. Start with
`export PATH="$HOME/.local/node/bin:$PATH"`.

## Folder layout

- `src/config.ts`: app name, fixed storage prefix, theme colors
- `src/app/`: routes, tabs, navigation
- `src/offline/`: service worker registration and cache cleanup
- `src/sw.ts`: the service worker (type checked by `tsconfig.sw.json`)
- `src/styles/`: `tokens.css` for design tokens, `base.css` for the rest
- `tests/e2e/`: Playwright tests, with a small server that behaves like GitHub Pages
- `scripts/`: one-off tools
- Later phases add `content/`, `src/db/`, `src/lessons/`, `src/diagrams/`, `src/review/`, `src/games/`

## Rules that must not break

1. No network calls after the app has loaded, except fetching the app's own files and updates.
2. No API keys, secrets or personal information in the repo.
3. Progress stays on the phone. An app update must never erase it.
4. Lesson and question IDs are permanent. Never reuse or rename one. If a question's meaning changes, give it a new ID and mark the old one `retired`.
5. This app may share a web address origin with the owner's other GitHub Pages apps. So:
   - Prefix every database, cache and localStorage key with `sprout-`. This prefix stays fixed even if the app is renamed.
   - Limit the service worker scope to this app's own path.
   - When cleaning up old caches, delete only `sprout-` caches. Never clear all caches or all storage.
   - "Reset app" deletes only this app's data.
6. Every lesson works offline.

Also: do not copy names, artwork, text, game designs or layouts from Imprint, Impulse or any other app.

## How those rules are enforced

- The build adds a Content Security Policy that blocks requests to other sites.
- `deleteOutdatedCaches` replaces Workbox's `cleanupOutdatedCaches`. Do not switch back.
- `BASE_PATH` sets the app's path. The deploy workflow fills it from the repo name; the local default is `/sprout/`.
