# The pupil's own figure (3D avatar)

David 2026-12-22: each pupil designs a figure with a whole body, and that figure travels between the islands. Olle is the default.
This is step 1: the figure and free clothes. Points in lessons, the shop with brands, and friends on the islands come later and are not built.

- **Where:** Min figur (grades 2-6, `kids.tsx`) and Min profil (grades 7-9, `hz.tsx`) open `app/src/avatar/Studio.tsx`.
- **Saved as** `S.hz.fig` (a `Look3` record, `look.ts`) with `S.hz.avatar = "fig3d"`. `clean()` repairs old or unknown values.
- **Code:** `figure.ts` = skeleton, clothes, colours, poses (idle, walk, cheer, wave), lights, pictures. `index.ts` = loading, 3D check, picture cache (`localStorage "horisont-figpics"`, newest 4 looks). three.js is imported only when it is needed.
- **On the islands** the figure is pictures made on the device: one standing and a strip of 12 steps (`Figure.walk` in `path.tsx`). A friend's figure can be shown the same way from their `Look3`.
- **Without 3D** (claude.ai artifact build, no WebGL) the design page is not offered and the ready figures remain.

## The meshes
Everything is sculpted by our own scripts in `tools/avatar/`, so there is no outside licence. `body.py` holds the body and skeleton, `wear.py` hair and clothes.
`python3 tools/avatar/build.py` writes `app/public/body/avatar.bin` (about 20 s; needs numpy, scipy, scikit-image, fast-simplification).

**A new garment:** add its shape to `wear.py`, build, then add its id and Swedish name to the list in `look.ts`.
**Look at it:** `node tools/avatar/preview.mjs out.png '[{"look":{"top":"knit"},"view":"full"}]'`.

## Story characters
`tools/avatar/cutout.py` cuts the 12 story characters out of their full-length pictures on white (`fig-*.webp`), so they stand on the islands with their whole body.

## Test
`PW=… node tests/t40.js` (after `bash build.sh`). `ONLY=kid,old,walk,older,phone,flat` picks parts, `SHOTS=folder` saves screenshots.
