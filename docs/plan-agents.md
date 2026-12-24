# Work plan: one agent per subject

This is the plan for the **lessons**. The subject agents have not started yet. The rules in `CLAUDE.md` (order of work, who merges, commits) come first and also apply here.

Written 2026-12-22. Owner: David (David-refai). Changed 2026-12-24.

## 1. Goal

Lärlabbet grows by subject. Each subject gets its own agent that writes, fixes **and checks** that subject. Work is tracked in GitHub issues; each issue is done on its own branch and lands through a pull request that is merged only after David's yes and the coordinator's word.

## 2. The agents

| Agent | Subject (registry id) | Owns these files | Its tests |
|---|---|---|---|
| **Matte** | `math`, plus Snabbmatte | `app/src/content/matte/`, `app/src/content/snabb/`, maths chapters in `courses.ts` | t8, t9, t13, t14, t15, t35 |
| **Svenska** | `swedish` | `app/src/content/svenska/`, `story/`, Svenska chapters in `courses.ts` | t20, t29, t34 |
| **Engelska** | `english`, plus Grammatik | `app/src/content/gram/`, English chapters in `courses.ts` | add one when the subject opens |
| **Biologi** | `bio` | `app/src/content/no/no4*.js`, `no-0body.js`, `app/src/explorer/`, `body/` | t24, t26, t27, t28, heart-check |
| **Fysik** | `fys` | `app/src/content/no/fys*.js` | t30, t31, t32, t33 |
| **Kemi** | `kemi` | `app/src/content/no/kemi*.js` (new) | add one with the first chapter |

The project's main Claude (the coordinator) assigns issues, keeps this plan up to date and watches that two agents don't edit the same shared file at once. It is not a subject agent.

### What "checks its subject" means

Every subject agent is also its subject's reviewer. Before it calls a PR ready it must:

1. **Run the subject's tests** and the shared smoke tests (t17 fits-one-screen, t25 structure). All must print `errors []`.
2. **Look at screenshots** of every lesson step it changed: laptop (1440×900), tablet (1024×768) and phone (390×844). Nothing overlaps, nothing leaves the board, text is readable, no scrolling.
3. **Play it as a pupil** of that year: does each step say *how* and *why*, not just *what*? Is the Swedish natural school language? Are the practice questions answerable from what the lesson taught?
4. **Check Lgr22**: the lesson matches the year's *centralt innehåll*. Note gaps it finds as new issues (label `lgr22`).
5. Write what it checked in the PR (the checklist in section 5).

An agent may also open issues for problems it finds in its own subject at any time (label `bug` or `review`).

## 3. Issues

- One issue = one finished, testable piece: a lesson, a chapter, a chapter test, a bug, a review finding.
- Title: `[Matte åk7] Ekvationer: visa varför man gör samma sak på båda sidor`.
- Labels: one subject label `subj:matte`, `subj:svenska`, `subj:engelska`, `subj:biologi`, `subj:fysik`, `subj:kemi`, or `shared`; one type label `lesson`, `chapter`, `exam`, `bug`, `review`, `lgr22`, `design`.
- Body: what the pupil should be able to do afterwards, the year and Lgr22 point, the files expected to change, and "done when" bullets.
- An agent only works on issues with its own subject label. A `shared` issue is worked on by one agent at a time, the one it is assigned to.

## 4. Branches

- Name: `<subject>/<issue-number>-<short-slug>`, e.g. `matte/12-ekvationer-varfor`, `fysik/20-tryck-prov`.
- Always branch from the latest `main`. One issue per branch.
- Never push to `main` and never force-push. Nothing is merged before David's yes and the coordinator's word.
- Commits: see `CLAUDE.md`.

## 5. Pull requests

- Draft first; mark ready when the checks below are done. Link the issue (`Closes #12`).
- PR body checklist:
  - [ ] Subject tests + t17 + t25 pass (`errors []`)
  - [ ] Screenshots at laptop/tablet/phone attached or linked
  - [ ] Every step explains how and why
  - [ ] Swedish UI text; English/Arabic only as translation
  - [ ] Lgr22 point named
  - [ ] Only files from this subject changed (or the `shared` issue is linked)
- Keep PRs small: one lesson or one chapter. Rebuild `dist/` and `index.html` only in the PR that is merged next, to avoid conflicts on the built files.

## 6. Shared files

These are used by every subject. Change them only under a `shared` issue, one agent at a time, in a small PR of its own:

`app/src/legacy/core.js` (whiteboard engine, player, practice), `app/src/content/courses.ts` (only the registry types and functions; each agent may add its own chapters), `app/src/styles.css`, `app/src/main.tsx`, `app/src/ui/`, `tools/`, `build.sh`, `supabase/`, `tests/` helpers, `dist/`, `index.html`.

If a subject needs an engine change (a new board helper, a new step type), the agent opens a `shared` issue describing it and waits for it to merge, or builds a local helper inside its own lesson file.

## 7. How a lesson looks and teaches

- **Look:** the Horisont design. Playful with islands for years 2–6, calm glass for years 7–9.
- **Explanations for years 7–9:** written working on a whiteboard, where arrows move and numbers travel from line to line, with a short sentence in words beside each line. No pen or hand. The equation lesson (`eq7`, `app/src/legacy/writeboard.js`) is the example. Glass 3D tiles were tried and turned down as too childish.
- **How and why:** every step says what is done and why it is allowed. On a balance, don't just remove x's: show that the same thing leaves both sides, and why it stays level.
- **Language:** lesson text and UI in Swedish, English lessons in English. English and Arabic are optional translations (`t3(sv,en,ar)`). Swedish decimal comma, `·` for times, a space between thousands: use `dfmt`, `fmt`, `MUL()`, `DIVS()`, `SEP()`.
- **The picture explains, Olle supports** in one or two short sentences.
- **Fits one screen** on laptop, tablet and phone, with nothing overlapping.
- **Examples that fit the age:** nothing childish in years 7–9.
- **Practice:** three levels, hints that show the method but never the answer, one more try after a wrong answer, wording as in Swedish tests, 📖 words to know.
- **Retention:** spaced review, mixed-in older questions and "Påminn mig" must keep working. Never change a lesson's id, because progress is saved by it.
- **Curriculum:** Lgr22, *centralt innehåll* for the year.
- **Sound:** no robotic voice, no pen sound.

## 8. Order of work

1. This plan and `CLAUDE.md` merged; labels created.
2. Each agent opens issues for its subject: a short audit of what exists, what is wrong, and Lgr22 gaps (one `review` issue per year).
3. Content and explanation fixes.
4. David approves the reference lesson (`eq7`).
5. Each subject converts its lessons, one chapter per PR.
6. Later: Engelska and Kemi chapters, the rest of the restructure plan (grades 5–9 by chapter, grades 1–2).

## 9. Limits

- Run at most 4 agents at the same time (16 parallel workers hit rate limits before).
- An agent stops and asks (in its issue) when it needs a decision from David: a new feature, a change in the curriculum, anything visible across subjects.
