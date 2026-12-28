# Build plan: personal learning app

Working name: Sprout. Change it in one place (`src/config.ts`) whenever you like.

## How to use this file

1. Create an empty GitHub repo and put this file in the root.
2. Open the repo in Claude Code and send the kickoff prompt at the end of this file.
3. Claude Code builds one phase at a time and stops after each for a check on the iPhone.

## Instructions for Claude Code

- Build only the current phase. Do not start the next one until the owner says to.
- At the end of each phase, run the tests and the production build, then list what to check on the phone.
- If a decision here turns out to be wrong or impossible, say so and propose a change. Do not quietly work around it.
- Use current stable versions of all packages, and read their docs before configuring them.
- In Phase 0, create a short `CLAUDE.md` with the commands, folder layout and the "Rules that must not break" section below.
- Do not copy names, artwork, text, game designs or layouts from Imprint, Impulse or any other app.

## 1. What we are building

A single-user learning app that runs from the iPhone Home Screen. It has short visual lessons, quizzes that come back on a spaced schedule, and brain games. Everything is unlocked.

Decisions already made:

| Decision | Choice |
|---|---|
| Device | iPhone, as a web app added to the Home Screen |
| User | One person, no accounts |
| Features | Visual lessons, brain games, quizzes with spaced review |
| Topics | Business and marketing; psychology and philosophy; science, history and general knowledge; book summaries |
| New lessons | Claude Code writes them in batches, on request or on a weekly schedule |

Not in version 1: streaks, badges, leaderboards, notifications, syncing, accounts, analytics, ads, payments, audio, in-app AI, or any server.

### What we take from each app

| Reference | Pattern worth using | What we do differently |
|---|---|---|
| Imprint | Tap-through visual cards, chapters of about two minutes, quizzes, saved insights | Diagrams come from reusable templates, and every question feeds spaced review |
| Impulse | Short games by skill area, a daily set sized to a time goal | No locked games, no "are you sure you want to quit" prompts, no claims about IQ |

Honest expectation for the games: research finds people improve at the tasks they practice, with little evidence that it carries over to general thinking ability. Treat games as fun warmups. Lessons and review are the core of the app, so they are built first.

## 2. Rules that must not break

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

## 3. Technical choices

| Part | Choice | Reason |
|---|---|---|
| App | Vite, React, TypeScript (strict) | Simple static build |
| Styling | Plain CSS with design tokens | Small, easy to restyle |
| Storage | IndexedDB through Dexie | Structured data with migrations |
| Review schedule | `ts-fsrs` | Maintained, MIT-licensed spaced repetition library |
| Offline | `vite-plugin-pwa` | Generates the manifest and service worker |
| Content | JSON files validated with Zod | Bad lessons fail the build |
| Tests | Vitest, plus Playwright with WebKit | Logic tests and an iPhone-size flow test |
| Hosting | GitHub Pages through GitHub Actions | Free, and the owner already uses it |

Privacy note: on a free GitHub account, Pages needs a public repo. Anyone who finds the link could open the app and read the lessons, but not the owner's progress. If the lessons should be private too, choose another host before Phase 0.

### Folder layout

```text
content/
  topics.json
  queue.md        lesson ideas for scheduled runs, in order
  lessons/<topic>/<lesson-id>.json
src/
  config.ts
  app/            routes, layout, navigation
  db/             Dexie schema, migrations, backup
  lessons/        player and card types
  diagrams/       SVG diagram templates
  review/         ts-fsrs wrapper and review session
  games/          shared engine plus one folder per game
  styles/         tokens and base styles
scripts/
  validate-content.ts
.claude/skills/new-lessons/SKILL.md
```

## 4. Screens

Bottom navigation with four tabs: Today, Learn, Review, Play. Settings opens from a gear icon on Today.

| Screen | Contents |
|---|---|
| Today | One suggested session: due reviews, next lesson, one game. Each can be skipped. Time choice of 5, 10 or 15 minutes |
| Learn | Four topics, then lessons grouped by course. Shows new, in progress or done. Search by title and tag. Saved cards |
| Lesson player | Full screen, progress bar, tap right for next and left for back, save button, close button. Resumes where it stopped |
| Review | Number due, start button, and what is coming in the next 7 days |
| Play | Games by area: memory, focus, math, logic. Shows best score and current level |
| Settings | Light, dark or system theme; review limit; backup, restore, reset; storage status; app version |

Design direction:

- Calm and editorial: one idea per card, large type, generous space, one accent color per topic.
- Body text at least 17px. Tap targets at least 44px. Respect iPhone safe areas.
- Honor the reduced motion setting. Card transitions stay under 250ms.
- Never use color as the only signal for right or wrong. Add an icon and text.
- Support VoiceOver labels and visible buttons as alternatives to tap zones.

## 5. Lessons

### Format

- 8 to 12 cards, about 2 to 4 minutes.
- Up to 45 words per card.
- At least 3 visual cards.
- 3 to 5 questions, with at least one in the middle of the lesson.
- Last card is a recap with the main takeaway and one way to use it.

### Card types

| Type | Purpose |
|---|---|
| `hook` | An opening question or surprising situation |
| `idea` | One concept in plain language |
| `diagram` | A visual from a template |
| `example` | The idea in a real situation |
| `question` | Refers to one question by ID |
| `recap` | Takeaway and one action |

### Diagram templates

Claude Code fills these with data. Lessons never include custom drawing code, so new batches stay consistent.

`steps`, `cycle`, `compare`, `matrix2x2`, `pyramid`, `timeline`, `scale`, `parts`, `bars`, `spotlight` (one icon and a short phrase)

Each template needs a text length limit, a text alternative for VoiceOver, and an optional step-by-step reveal.

### Question types

`single` (one right answer), `truefalse`, `order` (put items in sequence), `match` (pair items). Every question has an explanation of why the answer is right.

### Lesson example

```json
{
  "schemaVersion": 1,
  "id": "biz-anchoring-001",
  "topic": "business",
  "course": "Pricing basics",
  "title": "Why the first price sticks",
  "minutes": 3,
  "tags": ["pricing", "bias"],
  "cards": [
    { "id": "c1", "type": "hook", "text": "Why do menus often list one very expensive item?" },
    { "id": "c2", "type": "idea", "title": "Anchoring", "text": "The first number we see shapes how we judge the next one." },
    { "id": "c3", "type": "diagram", "template": "compare",
      "alt": "The same $30 item feels expensive next to $15 and reasonable next to $60.",
      "data": { "left": { "title": "Next to $15", "text": "$30 feels high" },
                "right": { "title": "Next to $60", "text": "$30 feels fair" } } },
    { "id": "c4", "type": "question", "questionId": "biz-anchoring-001-q1" }
  ],
  "questions": [
    { "id": "biz-anchoring-001-q1", "type": "single",
      "prompt": "What does an anchor change?",
      "options": [
        { "id": "a", "text": "How later numbers feel" },
        { "id": "b", "text": "What the item costs to make" },
        { "id": "c", "text": "How many items are in stock" }
      ],
      "answer": "a",
      "explanation": "An anchor changes the comparison, not the item itself.",
      "retired": false }
  ],
  "sources": [{ "title": "Source title", "url": "https://example.com" }]
}
```

This shows the data shape only. It is shorter than a real lesson and its source is a placeholder.

`npm run validate` must fail on duplicate IDs, missing sources, placeholder URLs, wrong answer references, unknown templates, text over the limits, or a deleted ID. To catch deletions, keep a committed `content/id-registry.json` listing every ID ever published.

### Book summaries

- Explain the main ideas in original wording and organization. Do not follow the book chapter by chapter.
- No copied passages, cover art or publisher images.
- Name the book and author. Where a claim is disputed or has not held up, say so.
- Do not present a summary as a full replacement for the book.

## 6. Quizzes and spaced review

- Finishing a lesson adds its active questions to review.
- Wrong answer: rate `Again`. Right answer: rate `Good`. After a right answer, an optional "I guessed" button changes it to `Hard`.
- Target retention starts at 90 percent.
- Default limit is 20 reviews a day. Extra due questions roll over with no penalty or guilt message.
- Shuffle answer options, except in `order` questions, where the starting order must not be the correct one.
- A missed question returns once more at the end of the same session. Only the first answer updates the long-term schedule.
- Save after each answer, so closing the app loses nothing.
- "Due today" uses the phone's local date. Test time zone and daylight saving changes.
- Retired questions leave the queue, but their history stays.

## 7. Brain games

Version 1 has eight games, two per area. Rounds take 60 to 90 seconds.

| Area | Game | How it works |
|---|---|---|
| Memory | Grid Recall | Tiles light up, then tap the same ones |
| Memory | Look Back | Does this symbol match the one shown N steps ago? |
| Focus | Color Clash | Pick the ink color, not the word |
| Focus | Odd One Out | Find the shape that differs |
| Math | Quick Sums | Answer as many as possible |
| Math | Make the Number | Combine given numbers to reach a target |
| Logic | Next in Line | Continue the pattern |
| Logic | Balance | Work out which item is heavier from the scales |

Shared engine:

- Every game uses the same interface: `generate(level, seed)`, `check(answer)`, `score(result)`.
- Difficulty goes up after 3 right answers in a row and down after 1 miss. Save the level per game.
- Rounds start with a short how-to the first time, then a 3-second countdown.
- Pause when the app goes to the background.
- Results show score, accuracy, best score and level. No IQ or "brain age" numbers.
- Color Clash needs a colorblind-friendly palette.

Test each generator with 1,000 seeds per level. Each puzzle must be solvable, and puzzles meant to have one answer must have exactly one.

## 8. Saved data

| Table | Key | Fields |
|---|---|---|
| `lessonProgress` | lessonId | status, lastCardId, startedAt, completedAt |
| `reviewCards` | questionId | FSRS state, due date |
| `reviewLog` | auto | questionId, rating, answeredAt |
| `savedCards` | lessonId + cardId | savedAt |
| `gameState` | gameId | level, bestScore |
| `gameRounds` | auto | gameId, score, accuracy, level, playedAt |
| `settings` | key | value |

### Protecting progress

- Ask for persistent storage with `navigator.storage.persist()` after the first finished lesson, and show the result in Settings. iOS may still say no, so this is not a backup.
- Backup creates one JSON file and opens the iPhone share sheet, so it can be saved to Files or iCloud Drive.
- Show a quiet reminder on Today if the last backup is over 14 days old and there is new progress.
- Restore checks the file, shows what it contains, asks for confirmation, then replaces everything in one transaction. If anything fails, the current data stays.
- Deleting the Home Screen icon can delete the data. Say this in Settings.

### Updates

When a new version is ready, show "Update available" on Today. Never reload during a lesson, review or game.

## 9. Adding lessons later

Create this project skill in Phase 5 at `.claude/skills/new-lessons/SKILL.md`:

```markdown
---
name: new-lessons
description: Write, check and add a batch of lessons. Use only when asked for new lessons or by the scheduled lesson task.
---

Create lessons for this request: $ARGUMENTS

If the request says "scheduled", nobody is there to answer. Follow the
scheduled steps wherever they differ.

1. Read content/topics.json and existing lesson titles. Avoid repeats.
2. Propose titles with a one-line takeaway for each. Wait for approval.
   Scheduled: take the next 3 unchecked items from content/queue.md. If there
   are fewer, fill in from the topic with the fewest lessons. Do not wait.
3. Research each lesson. Use at least two reliable sources, and open each one.
   Scheduled: if sources cannot be opened, skip that lesson and say so.
   Never write a lesson from memory alone.
4. Write original lessons that follow the format in BUILD_PLAN.md section 5.
5. In a second pass, check each factual claim and answer against the sources.
   Remove anything you cannot support. Label disputed findings as disputed.
6. Check that wrong options are plausible but clearly wrong.
7. Run npm run validate, npm test and npm run build.
8. Show a summary of the lessons and any uncertain claims.
   Wait for approval before you commit and push.
   Scheduled: check off the queue items, push a claude/ branch and open a pull
   request with the summary. Never push to main or merge.
```

Then a request looks like this:

`/new-lessons 5 lessons on negotiation, beginner level`

Keep batches to 10 lessons or fewer so each can be checked properly.

### Automatic weekly lessons

Use a cloud scheduled task in Claude Code (also called a routine). It runs with the computer off.

1. The task runs weekly and writes 3 lessons from `content/queue.md`.
2. It opens a pull request. GitHub Actions runs validation, tests and the build.
3. The owner skims the lessons on their phone and merges.
4. The merge deploys the site, and the app shows "Update available". Progress is not affected.

Setup, once Phase 5 is finished:

- Create it with `/schedule` in Claude Code or at claude.ai/code/routines. Select only this repo and remove every connector, since the task needs none.
- Check the environment's network access. The default setting is limited to common development sites, so opening research sources may need more domains or full access.
- Protect `main` on GitHub so changes need a pull request with passing checks.
- Use "Run now" once and read the whole transcript. A run can show as succeeded even if some requests were blocked.

Task prompt:

```text
If a lesson pull request is already open, stop and do nothing.
Otherwise use the new-lessons skill with this request: scheduled, 3 lessons.
Change only files in content/. Finish by opening one pull request.
```

Runs count toward normal Claude plan usage. Cloud scheduled tasks are a research preview, so check the current docs before setup: https://code.claude.com/docs/en/routines

### Optional: no review step

Consider this only after at least four weekly batches needed no corrections. Automated checks catch broken lessons, not wrong facts.

- Add a GitHub Action that merges the pull request only if every check passes, the branch starts with `claude/`, the author is the owner's account, and only files in `content/` changed.
- A merge made with the built-in GitHub Actions token does not trigger the normal deploy on push. Have the merge workflow start the deploy workflow directly.
- Mark these lessons "Not reviewed" in the app, with a "Report a problem" button that copies the lesson ID.

## 10. Build phases

### Phase 0: Setup and iPhone shell

Build the project, `CLAUDE.md`, design tokens, four empty tabs, icon, manifest, offline support, GitHub Actions deployment and correct GitHub Pages base path.

Done when:
- The app installs from Safari with Add to Home Screen and opens full screen.
- It opens in airplane mode after the first launch.
- Refreshing any screen does not show a 404. Use hash routing.
- Cache cleanup leaves a dummy cache without the `sprout-` prefix untouched, proven by a test.

### Phase 1: Lesson player

Build the content schema, validator, all card types, all ten diagram templates, the Learn tab, saved cards, and one full lesson.

Done when:
- One real lesson can be finished, closed partway and resumed.
- A gallery page, in development only, shows every template with short and maximum-length text.
- Nothing is cut off at 375px wide or with larger text.
- Broken sample lessons fail validation.

Stop here for the owner to approve the look and lesson style. Everything after this depends on it.

### Phase 2: Quizzes and review

Build the four question types, the `ts-fsrs` wrapper, the Review tab and daily limits.

Done when:
- Finishing a lesson creates review questions.
- Tests with a fake clock show right answers spacing out and wrong answers returning sooner.
- Closing the app mid-review loses no answers.

### Phase 3: Backup, restore and updates

Built before real use begins, so progress is never at risk.

Done when:
- Back up, reset, restore gives back identical data.
- A damaged or wrong file is refused and changes nothing.
- Installing an update keeps progress, tested with one database migration.

### Phase 4: Games

Build the shared engine and Grid Recall first. After the owner approves how it feels, build the other seven.

Done when:
- All eight work offline and save scores and levels.
- Generator tests pass.
- Leaving the app pauses the game.

### Phase 5: Starter library and lesson skill

Create the `new-lessons` skill and use it to write 12 lessons, 3 per topic. Do one topic first for approval.

Done when:
- All 12 pass validation and have sources that were opened and checked.
- The owner has read at least one lesson per topic on their phone.

### Phase 6: Today tab and polish

Build the suggested session, time choice, settings, empty states and accessibility checks.

Done when:
- A 5-minute session goes from opening the app to finished without visiting another tab.
- Light mode, dark mode, VoiceOver and reduced motion are all checked.
- The full flow passes in Playwright WebKit and on the real iPhone. WebKit on a computer does not replace the phone check.

### Phase 7: Weekly lesson schedule

Add `content/queue.md` with 20 starter ideas, pull request checks and branch protection. Then walk the owner through creating the scheduled task.

Done when:
- "Run now" opens a pull request that changes only `content/`, with sources that were opened.
- A deliberately broken lesson fails the checks and cannot be merged.
- After a merge, the new lessons reach the iPhone and existing progress is unchanged.

## 11. Ideas for later

Only after a few weeks of real use: lessons from the owner's own notes or PDFs, audio narration, streaks, syncing to a computer, on-demand AI lessons.

## Kickoff prompt

Paste this into Claude Code in plan mode:

```text
Read BUILD_PLAN.md in full. Tell me about any conflicts, outdated assumptions
or missing decisions before writing code. Then plan Phase 0 only and wait for
my approval. Stop when Phase 0 meets its "Done when" list and tell me what to
check on my iPhone.
```

For each later phase:

```text
Phase [N-1] looks good. Re-read BUILD_PLAN.md and plan Phase [N] only. Wait for
my approval, build it, verify every "Done when" item, then stop.
```
