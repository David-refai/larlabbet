# The pupil's own figure (3D avatar)

David 2026-12-22: each pupil designs a figure with a whole body, and that figure travels between the islands. Olle is the default.
This is step 1: the figure and free clothes. Points in lessons, the shop with brands, and friends on the islands come later and are not built.
The look he asked for is Snapchat's and today's games, not a simple block figure. The first, code-sculpted figure was rejected; this is the second one.

- **Where:** Min figur (grades 2-6, `kids.tsx`) and Min profil (grades 7-9, `hz.tsx`) open `app/src/avatar/Studio.tsx`. Beards are offered in grades 7-9 only (`older`).
- **Saved as** `S.hz.fig` (a `Look3` record, `look.ts`) with `S.hz.avatar = "fig3d"`. Numbers in it are places in the lists, so **new choices go last**. `clean()` repairs old or unknown values.
- **Code:** `figure.ts` = unpacking, skeleton, faces, clothes, poses (idle, walk, cheer, wave), lights, camera, pictures. `shade.ts` = skin, hair and cloth (three.js' own materials with a few changed lines). `paint.ts` = brows, lips, freckles, iris. `index.ts` = loading, 3D check, picture cache (`localStorage "horisont-figpics"`, newest 4 looks; raise `VER` when the figure's look changes). three.js is imported only when it is needed.
- **On the islands** the figure is pictures made on the device: one standing and a strip of 12 steps (`Figure.walk` in `path.tsx`). A friend's figure can be shown the same way from their `Look3`.
- **Without 3D** (claude.ai artifact build, no WebGL) the design page is not offered and the ready figures remain. A device that can't keep up gets a coarser picture first, and then a figure that only moves when something is changed.

## The meshes (`tools/avatar`)
`python3 tools/avatar/build.py` writes `app/public/body/avatar.bin` (3.2 MB, about 20 s; needs numpy, scipy, embreex). Copy it to `body/` too, or run `build.sh`.

| File | What |
|---|---|
| `base.npz` | the points every face and body shares: Blender Studio's Human Base Meshes (CC0) |
| `scan.npz`, `cache/scan-clothes.npz` | the same points laid on three of David's own models (girl, child, young man), and the T-shirt, jeans and shoes cut out of the young man |
| `face.py`, `faces.py`, `marks.py` | the head, the eyes, and every face choice as a small move of the same points, so all choices can be mixed |
| `rig.py` | the skeleton and how skin and clothes follow it |
| `drape.py` | clothes that Blender's cloth simulation lets fall (hoodie, knits, joggers, skirts); results are kept in `cache/`. Needs the `bpy` package, only when a garment changes |
| `clothes.py` | hems, cuffs, pockets, laces, glasses, and which piece hides what |
| `hair.py`, `styles.py` | hair as combed sheets, loose locks and curls; one function per hairstyle, and the hijab |
| `pack.py` | the file format |
| `view.mjs` | pictures of any look: `PW=… node tools/avatar/view.mjs out.png '[{"look":{"top":"knit"},"yaw":20,"y":1.0,"see":1.2}]' 480 480 1` |

**A new garment or hairstyle:** write its function, add a `wearit(...)` line in `build.py` (or a line in `STYLES`), build, then add its id and Swedish name last in the list in `look.ts`.

**Rules that must stay:** the figure is a child or a young teenager and is always dressed. Torso and hips are not in the file at all, only head, neck, arms, hands, legs and feet; a short skirt comes with tights.

**Origin and licence:** the base mesh is CC0. David made the three models himself with an AI tool and gave them to this project on 2026-12-23. Before the app is sold or opened to the public, check that tool's licence. The original models and the scripts that fitted the base mesh to them are not in the repo; they are in the project's files (`horisont/avatar/ny3`).

## Hats (`tools/avatar/hats.py`, David 2026-12-23)
David's sheet of ten hats, in his order: `cap` Keps, `snap` Snapback, `visor` Skärm, `bucket` Buckethatt, `fedora` Fedora, `straw` Stråhatt, `fez` Fez, `beret` Basker, `flat` Sixpence, `cowboy` Cowboyhatt. Saved in the look as `hat`, `hatC` (a cloth colour) and `brand`.
- Every hat is one grid round the head (brim, band, crown), fitted to the skull, plus small pieces (button, tassel, chin cord). They follow the head bone like the glasses, about 10 KB each. Material `hat` in `shade.ts`: tint.a picks twill, mesh, felt, straw, tweed or leather.
- **Hair under a hat:** `underHat` in `figure.ts` pulls every hair point (hair-, cap- and tie- pieces) that lies where the hat sits to just inside it; below the band the hair keeps its shape, so it hangs out under the hat. Each hat's `fit` says where its band runs; the skull every 8 degrees is in the file's header (`skull`). Hairstyles need nothing of their own. A hijab hides the hat.
- **Brands:** `cap`, `snap`, `visor` and `bucket` have a patch on the front (`hatlogo-<hat>`) where a brand mark is laid as a picture (`brands.ts`). Only invented marks are in the repo (Norrsken, Blixt, Fjäll, Horisont): the repo is public and real brands are not decided. A real mark is a `BRANDS` entry with `src` pointing to a picture kept outside the repo.
- **Stars:** `HAT_STARS` and `Brand.stars` are suggestions only (plain hats 30-90, branded 100-150). The shop is not built.

## Story characters
`tools/avatar/cutout.py` cuts the 12 story characters out of their full-length pictures on white (`fig-*.webp`), so they stand on the islands with their whole body. `fig-start.webp` and `fig-group.webp` are pictures of the ready figures, made with `view.mjs`.

## Test
`PW=… node tests/t40.js` (after `bash build.sh`). `ONLY=kid,old,walk,older,phone,flat` picks parts, `SHOTS=folder` saves screenshots.
