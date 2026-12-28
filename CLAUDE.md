# Sprout

Single-user learning app for the iPhone Home Screen. `BUILD_PLAN.md` is the full plan.
Build only the current phase, then stop for the owner's check on the phone.

**Current phase: 1 (lesson player), waiting for the owner to approve the look and lesson style.**

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Local development server (no offline support). Every diagram is at `#/gallery` |
| `npm test` | Logic tests (Vitest) |
| `npm run validate` | Check all lessons. The build runs this first |
| `npm run register-ids` | Add new lesson and question IDs to `content/id-registry.json` |
| `npm run build` | Validate lessons, type check, and build into `dist/` |
| `npm run test:e2e` | iPhone-size WebKit tests of `dist/` (run the build first) and of the diagram gallery |
| `npm run icons` | Redraw the PNG icons after changing `public/icons/icon.svg` |

On the owner's Mac, Node is in `~/.local/node/bin` and is not on the PATH. Start with
`export PATH="$HOME/.local/node/bin:$PATH"`.

## Folder layout

- `src/config.ts`: app name, fixed storage prefix, theme colors
- `src/app/`: routes, tabs, navigation
- `src/offline/`: service worker registration and cache cleanup
- `src/sw.ts`: the service worker (type checked by `tsconfig.sw.json`)
- `content/`: topics, lessons and the ID registry
- `src/db/`: Dexie database `sprout-db`. Never edit a shipped version; add a new one
- `src/lessons/`: lesson format (`schema.ts`), player and card types
- `src/diagrams/`: the ten templates, their text limits (`schema.ts`) and gallery samples
- `src/learn/`: Learn tab, topic pages and saved cards
- `src/dev/`: the gallery, left out of production builds
- `src/styles/`: `tokens.css` for design tokens, `base.css` for the rest
- `tests/e2e/`: Playwright tests, with a small server that behaves like GitHub Pages
- `tests/gallery/`: layout checks for every diagram at three text sizes
- `scripts/`: lesson validator and icon maker
- Later phases add `src/review/` and `src/games/`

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
- `npm run validate` fails if an ID in `content/id-registry.json` disappears. Never remove an entry from that file.

## Decisions made while building

- Diagram shapes are SVG and CSS, but their words are ordinary text. SVG text cannot wrap or grow with the iPhone text size.
- Lessons can use `single` and `truefalse` questions. Phase 2 adds `order` and `match` to the schema and the player.
- Lesson answers are not stored yet. Phase 2 adds review.
- Card IDs are used by saved cards and saved places. Do not reuse or renumber them in a published lesson.
