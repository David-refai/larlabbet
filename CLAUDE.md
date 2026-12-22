# CLAUDE.md — Lärlabbet

Lärlabbet is a learning app for Swedish school years 1–9 (focus 4–9): Matte, Svenska, Engelska, Biologi, Fysik, Kemi. It is built for the owner's own children first and may become a public product. The main goal is that knowledge **sticks**. Read `README.md` for features and files, and `docs/plan-agents.md` for how the work is split.

## How we work

- **One agent per subject** (Matte, Svenska, Engelska, Biologi, Fysik, Kemi). Find your subject, owned files and tests in `docs/plan-agents.md` §2. Stay inside them.
- **Work from GitHub issues.** Only take issues with your subject label. Open new issues for anything you find (bugs, weak explanations, Lgr22 gaps) instead of fixing it on the side.
- **One branch per issue:** `<subject>/<issue-number>-<slug>`, from the latest `main`. Open a draft PR that says `Closes #N`. Never push to `main`; David merges.
- **Shared files** (`app/src/legacy/core.js`, registry code in `app/src/content/courses.ts`, `app/src/styles.css`, `app/src/main.tsx`, `app/src/ui/`, `tools/`, `build.sh`, `supabase/`, `dist/`, `index.html`) change only under a `shared` issue assigned to you. You may add your own subject's chapters to `courses.ts`.
- **You check your own subject.** Before a PR is ready: tests pass, screenshots at laptop/tablet/phone look right, each step explains how and why, Lgr22 point named. Use the PR checklist in `docs/plan-agents.md` §5.

## Commits

- Author: `David-refai <davidm.refai@gmail.com>` (`git -c user.name=David-refai -c user.email=davidm.refai@gmail.com commit …`).
- **No** `Co-Authored-By: Claude`, `Claude-Session` or other AI attribution lines in commits. The owner wants to be the only author.
- Short English commit subjects that say what changed for the pupil.

## Build and test

```bash
npm install
bash build.sh               # dist/larlabbet.html, index.html, build/test.html
npm run dev                 # live preview
npm run typecheck
export PW=$(pwd)/node_modules/playwright   # or the preinstalled playwright
node tests/t17.js           # a lesson fits one screen (always run)
node tests/t25.js           # structure, chapters, Prov tab (always run)
node tests/tNN.js           # your subject's tests (see the plan)
```

Every test must print `errors []`. Screenshots go to `build/`. Re-run only failing tests while fixing.

## Content rules (owner's decisions)

- **Language:** all lesson text and UI in **Swedish**. English and Arabic exist only as an optional translation (`t3(sv,en,ar)`, translation setting). English lessons are in English. Western digits everywhere.
- **Notation follows the language:** Swedish decimal comma, `·` for times, space as thousands separator. Use `dfmt`, `fmt`, `MUL()`, `DIVS()`, `SEP()`.
- **Visual over text.** The picture explains, Olle the owl supports in one or two short sentences per step. No text-heavy lessons.
- **Show how and why.** Each step says what is done and why it is allowed or useful. Never jump to the result (e.g. on a balance, don't just remove x's: show that the same thing is removed from both sides and why the balance stays level).
- **Fits one screen:** board + Olle + buttons, no scrolling, on laptop, tablet and phone. Nothing overlaps or leaves the 800×500 board; text ≥ ~22px on the board.
- **Professional look.** No childish examples for years 7–9 (use phones, sport, money, travel, gaming, science).
- **Practice:** fresh problems at three levels, hints that show the method but never the answer, one more try after a wrong answer, test-style Swedish wording, words-to-know (📖) for exam vocabulary.
- **Retention:** keep spaced review, mixed old questions and "🔁 Påminn mig" working when you change a lesson; don't change lesson ids (progress is stored by id).
- **Curriculum:** follow **Lgr22** *centralt innehåll* for the year.
- **Voice:** no robotic TTS and no pen sounds.
- **Images:** the owner makes AI images from prompts; ask for them in the issue with a prompt, don't use stock or hand-drawn substitutes. Years 4–6 3D cartoon style; from year 7 pencil-drawing style.

## Visual design: on hold

A new lesson look is coming from David (glass-like 3D, crisp on 4K, **no pen/hand**, moving numbers and arrows, how-and-why per step). **Don't restyle lessons or change the whiteboard engine's look until the design is approved and added to `docs/plan-agents.md` §7.** The existing whiteboard style stays until then. Work on content, explanations, practice, bugs and tests meanwhile.

## Writing lessons

- Read `docs/lesson-brief.md` (lesson object, helpers, checks) and `docs/words-brief.md` (words to know).
- Lessons are modules in `app/src/content/<subject>/`; `tools/fix-imports.mjs` writes their imports (run via `build.sh`).
- Wrap helpers inside the lesson file so they can't clash with other files.
- Register lessons in chapters in `app/src/content/courses.ts`; each chapter gets its chapter test (prov).

## When to stop and ask

Ask David in the issue (and leave it open) before: a new feature, a change visible across subjects, a curriculum change, removing content, or anything that touches accounts/data (`supabase/`, storage keys).
