# Horisont art (grades 2–6)

The 3D pictures in `app/public/body/hz-*.webp` (islands, clouds, stepping stones, trophy, lock, stars, numbers and signs, balloon, graduation cap, medals) were modelled and rendered for this project in Blender 4.0 from the scripts in `tools/blender/`. No third-party models, textures or images are used, so there is no outside licence to follow. Olle (`owl-olle-*.webp`) is the project's own picture, as before.

All pieces share one camera, one light and one palette, so they fit together:

- Camera: orthographic, about 28° above the horizon, looking straight ahead.
- Light: a warm, soft key light from the upper left, a peach rim, and a lilac sky that tints the shadows.
- Islands: a thick rounded slab with a coloured side and a lighter raised plate, on a wide, shallow, gently faceted rock; big soft cream clouds at the front.
- Renderer: Cycles on the CPU with adaptive sampling and a transparent background. Denoising is off, because the Ubuntu build has no OpenImageDenoise.

## Making a piece again

```sh
cd tools/blender
KIND=now OUT=/tmp/isle-now.png blender -b -P island.py          # done | now | todo | exam | perch (Olle's stone)
SEED=3 WIDE=4 OUT=/tmp/cloud-3.png blender -b -P cloud.py
OUTDIR=/tmp/out sh run.sh trophy lock star stone                 # props.py, four at a time
# islands: crop all four kinds to one shared box, scale to 480 wide and save as webp.
# island.py also writes <OUT>.json with where the slab centre falls; path.tsx uses it as ISLE_AX / ISLE_AY.
```

The live parts of the island path (cards, titles, buttons, the road and its layout) are HTML and SVG in `app/src/ui/horisont/kids/path.tsx`, so text stays sharp and translatable.

## Swapping a picture

Every piece is one file, so a new picture (for example one made in an image generator) goes in by saving it under the same name in `app/public/body/` and building. Use a transparent background, the same view (seen slightly from above, light from the upper left) and about the same proportions:

| File | What | Size now |
| --- | --- | --- |
| `hz-isle-done.webp`, `hz-isle-now.webp`, `hz-isle-todo.webp`, `hz-isle-exam.webp` | The island for a finished, current, coming lesson and the chapter test. Keep the middle of the top at about 50 % across and 26 % down (`ISLE_AX`, `ISLE_AY`, `ISLE_RATIO` in `path.tsx` if the shape changes). | 480 × 269 |
| `hz-perch.webp` | The small stone the figure stands on | 240 × 201 |
| `hz-stone.webp` | A stepping stone | 240 × 187 |
| `hz-cloud-1.webp` … `hz-cloud-3.webp` | Big clouds | about 850 × 430 |
| `hz-trophy`, `hz-lock`, `hz-star`, `hz-star-off`, `hz-cap`, `hz-balloon`, `hz-medal-*`, `hz-glyph-*` | Props | 200–240 wide |

## The figure on the path

The figure on the current island is the picture the pupil chose (`S.hz.avatar`: Min figur in grades 2–6, Min profil in 7–9); Olle is the default. Whole-body pictures (the animals) stand on the stone; the story characters are portraits, so they show as a round pin. `IslandPath` takes it as the `figure` prop (`{src, kind: "full" | "face"}`), so a designed avatar can take the same place later. After a finished lesson the figure walks along the road to the next island and the island lights up; with reduced motion it is simply there.
