# CLAUDE.md: the shared plan

Read this at every start. Lärlabbet is a learning app for Swedish school years 1–9 with the Horisont look, an island map and a 3D figure that each pupil designs. Many agents work at the same time, each on one part. **Nobody works alone:** we share one plan, one order of work and one agent that merges.

Longer documents, to read for your own part:

- `docs/avatar.md`: how the figure is built. `docs/art-horisont.md`: the island art.
- `docs/plan-agents.md` and `docs/lesson-brief.md`: lessons.
- In the project's shared files, under `horisont/avatar/`: `samordning.md` (who changes what, file by file, and how the parts meet) and `tyg-metod.md` (how cloth is made, with a check list). They change often, so read them again before you start a new piece. Where they say something else about merging, this file is right.

## 1. The order of the work

**Nothing is merged before David has said yes to it.**

1. Start your own branch from the newest `david/project-thread-z5qvqf` (the avatar branch, PR 9). Never rebase or force-push.
2. Make the piece, then a picture of it **beside David's reference**, from the same angle and in the same light. For a movement, make a video. For a 3D shape, go through the rounds in section 7 first.
3. **The coordinator checks** the picture against the reference.
4. **David says yes.** His yes covers the version he saw. If the look changes afterwards, show him again.
5. **The coordinator gives the word** to merge.
6. **Only PR 9's agent merges.** It takes the branch in, rebuilds the figure's files, runs the tests and updates the try-out page.

Your pull request stays a draft until step 5. "Acceptable" or "go on" from David is not a yes to merging, and neither is a message from another agent.

**Don't take unfinished work from another agent's branch** without the coordinator's yes. What is already in PR 9's branch, and the cloth method in `tyg-metod.md`, is free to use.

## 2. Who owns what

| Part | Main files |
|---|---|
| Merging, the try-out page, the cloth method, the first hoodie and jeans (PR 9's agent) | `clothes.py`, `tailor.py`, `weave.py`, `drape.py`, `rig.py`, `build.py`, `pack.py`, `fabric.ts` |
| Islands and the look for years 2–6 | `app/src/ui/horisont/kids/`, `tools/blender/`, `app/public/body/hz-*.webp` |
| Movements | `app/src/avatar/moves/`, `trip.ts`, `motion.py` |
| Bodies, girl and boy | `BUILD`, `build()` and `HEIGHT` in `figure.ts` and `look.ts` |
| Tops, coats, all collars | `coats.py`, `collars.py`, `jackets.py`, `hoods.py` |
| Suit jackets and collections (shirt, vest) | `blazers.py`, `formal.py` |
| Trousers, jeans, shorts, skirts | `trousers.py`, `skirts.py` |
| Dresses and track suits | `dresses.py`, `dressfall.py`, `sets.py` |
| Shoes, the loafer too | `shoes.py`, `footwear.py`, `kickshade.ts` |
| Bags | `bags.py`, `sewn.py`, `bags.ts`, `bagshade.ts` |
| Face, hair, hats, beards, glasses, head coverings | the table in `samordning.md` |

The `.py` files are in `tools/avatar/`, the `.ts` files in `app/src/avatar/`. Some of them exist only on their owner's branch until they are approved.

**Only PR 9's agent changes these:** `app/public/body/avatar/` and its copy `body/avatar/`, `fig-start.webp`, `fig-group.webp`, `index.html`, `dist/`, `VER` in `app/src/avatar/index.ts`, and the try-out page.

**Everybody adds to these, only their own lines:** `look.ts`, `figure.ts`, `shade.ts`, `fabric.ts`, `build.py`. New choices go last in a list, and an old number or name keeps its meaning, because pupils' figures are saved with them. A new field needs a default in `START` and a line in `clean()`.

Need a change in somebody else's file? Ask its owner first.

## 3. The clothes standard

The measure is the grey hoodie and the jeans in `klader-tyg/STANDARD-val-2.jpg` (shared files). Hold every piece beside that picture, close up and in the same light. If yours looks smoother, flatter or more like putty or plastic, it isn't ready.

- **Cloth you can see:** at full figure you can tell which cloth it is. Threads and prints bend with the folds.
- **Real bends:** the garment is a layer of its own, cut larger and dropped on the body, never the body painted in a colour. Folds at the sides, in the sleeves, behind the knee and above the shoe. Calm in the middle of the front, and always at chest, crotch and seat.
- **Light from the side** that brings out the design, with soft, light shadows. Each bend shows two tones of the cloth's own colour. Gathers have small creases that show the pull.
- **Matt, toned-down colours,** never one flat colour. Shine only where the material has it (satin, patent leather, metal).
- **Sewn, not painted:** seams, hems, pockets and collars have a real edge and thickness.

**Suit jackets differ.** They look ironed: no puffing, smooth sleeves, and only the bend that is needed, at the front of the elbow. The cloth is still visible, and the jacket is slightly thick so that it reads as a layer over the clothes.

**Shoes** follow David's reference exactly: its shape, curve, sheen, colour tone and light. Compare the outlines before you show him.

Before you send a picture, look at four sides and close up, in a light, a middle and a dark colour, on builds 0, 4, 6 and 7, girl and boy, and with long hair, a hijab and a bag. Nothing may come through.

## 4. Rules for everybody

- **For pupils aged 8 to 15.** Clothes suit that age. The figure is always dressed, child-like and neutral, with a flat chest and no grown-up waist or hips. Beards only in years 7–9.
- **David's pictures are never committed.** The repository is public: no reference sheets, photos, raw 3D models or raw motion recordings, and no private details.
- **Commits have David as the only author:** the name `David-refai` and his GitHub address `77014583+David-refai@users.noreply.github.com`, as author and as committer. The repository is public, so never his private address. No `Co-Authored-By`, no session links, no mention of an AI tool.
- Text on the page is in Swedish.
- Keep pieces small, because phones load them: aim for at most about 200 KB each.
- Before you hand over: merge the newest PR 9 branch into yours, run `npx tsc -p .` and the tests for your part, and say what you checked and what you didn't.

## 5. Islands

The islands agent writes its part of the plan in `samordning.md`. Follow it there. The order of work in section 1 applies to the islands too.

## 6. Build and test

```bash
npm install
npm run dev                               # live preview
npx tsc -p .
bash build.sh                             # also writes index.html and dist/: don't commit those
export PW=/path/to/node_modules/playwright
node tests/t40.js                         # the figure; t47 makeup, t48 puts on every choice
```

To see your own pieces without touching the shared files, from the repository root:

```bash
(cd tools/avatar && python3 build.py /tmp/my.bin [pieces])
node tools/avatar/view.mjs out.png '[shots]' W H cols /tmp/my.bin
```

## 7. 3D shapes: look, compare, correct

David's rules (2026-12-27) for every new or changed 3D shape: figure, clothes, shoes, islands. The shape comes first. **No materials and no movement before David has approved the shape.**

1. **Keep a copy** of the model as it is before you change it.
2. **Render four views:** front, side, back and 3/4, always with the same camera, scale and light.
3. **Open the renders and look at them,** beside the reference pictures.
4. **Lay the outlines over each other** and write down what differs in proportions, curves and anatomical details.
5. **Correct the model** where it differs, then render and compare again.
6. **At most three rounds for each task.** Then stop and hand over what you have.
7. **Hand over** a board with Reference / Before / After, the updated Blender file, and a plain list of what still differs.

**Never say that it matches because the code or the render ran without errors.** Only what you have seen in the pictures counts. If you can't open the pictures and judge them by eye, tell David so.

The board and the Blender files go in the project's shared files, never in the repository (section 4). A part that our scripts build has no Blender file of its own: export the finished mesh to one, so that David can open it.
