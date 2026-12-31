# Sprout

Single-user learning app for the iPhone Home Screen. `BUILD_PLAN.md` is the full plan.
Build only the current phase, then stop for the owner's check on the phone.

**Current phase: 5 (starter library). The `new-lessons` skill and three business lessons are written. The other three topics wait until the owner approves these.**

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
- `.claude/skills/new-lessons/`: how to research, write and check lessons. Use it for every new lesson
- `src/db/`: Dexie database `sprout-db`. Never edit a shipped version; add a new one
- `src/db/backupFile.ts`: backup file format and checks. `src/db/backup.ts`: backup, restore and reset of the database
- `src/settings/`: Settings screen. `src/today/`: Today tab with the update and backup notices
- `src/lessons/`: lesson format (`schema.ts`), player and card types
- `src/diagrams/`: the ten templates, their text limits (`schema.ts`) and gallery samples
- `src/lessons/questions/`: the four question types
- `src/review/`: local dates (`day.ts`), the `ts-fsrs` wrapper (`schedule.ts`), daily plan (`queue.ts`), Review tab and session
- `src/learn/`: Learn tab, topic pages and saved cards
- `src/dev/`: the gallery, left out of production builds
- `src/styles/`: `tokens.css` for design tokens, `base.css` for the rest
- `tests/e2e/`: Playwright tests, with a small server that behaves like GitHub Pages
- `tests/gallery/`: layout checks for diagrams and question types at three text sizes
- `scripts/`: lesson validator and icon maker
- `src/games/`: shared engine (`engine.ts`), round screen (`GamePage.tsx`), Play tab, the game list (`games.ts`), shared shapes and buttons, and one folder per game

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
- Review counts whole local days, stored as text like `2027-03-14`. Do not store due times: clock changes and time zones would shift them.
- The FSRS model version is fixed at `FSRS-7`. Saved states do not work with another version.
- `ts-fsrs` loads its model in a separate file. Never use top-level `await` for it: that delays startup and once stopped offline setup. Call `loadSchedule()` before a database transaction, never inside one.
- Questions are first due on the day the lesson is finished. Answers inside a lesson do not count toward the schedule.
- The daily limit is the `reviewLimit` setting, 20 if unset. Phase 6 adds the control.
- Card IDs are used by saved cards and saved places. Do not reuse or renumber them in a published lesson.
- Backup files have a `format` number. When a table is added or changes shape, raise it and convert older files in `readBackup`. Old backups must always stay readable.
- Restore and reset run in one transaction over `db.tables`, so a failure changes nothing. Reset empties the tables and leaves the app's own files in place.
- The backup file is made before the tap on "Back up now", because iOS only opens the share sheet directly after a tap.
- An update never installs by itself. It waits until the app is fully closed or the owner taps Update on Today.
- Zod runs in the app for backup files, with `jitless` on because the Content Security Policy blocks generated code.
- Backup format 2 added games. `src/db/fixtures/backup-format-1.json` is a real older backup. Keep it, and add one for each later format.
- Game IDs are permanent, like lesson IDs: saved levels and scores use them.
- A round is 75 seconds of playing time. Countdowns and pauses don't count, and the last puzzle can always be finished. A round closed early isn't saved.
- Leaving the app pauses a game. Resuming always deals a new puzzle, so nobody can study a paused one.
- `check` takes the puzzle as well as the answer: `check(puzzle, answer)`. Puzzle logic stays in a file without React, tested with 1,000 seeds per level.
- A Look Back puzzle is a short run of symbols, and the whole run has to be right. That keeps one answer per puzzle, as the engine expects.
- Color Clash inks are always drawn on the same dark card. A test checks they stay apart for each kind of color blindness, so run it after changing one.
- Make the Number accepts every way to reach the target. A wrong total can be undone, so only Skip counts as a miss.
- Next in Line shows seven figures so that every pattern of up to four steps can be seen repeating. The test checks that every way to read it gives the same answer.
- Buttons that need fast tapping use `useFastTap`. Don't use it where the screen scrolls at the usual text size, because starting a scroll would count as a tap.
- Settings has only backup, restore, storage and reset so far. Phase 6 adds the theme and review limit controls.
