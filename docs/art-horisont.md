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

## The climbing islands (grade 7 first)

Lektioner in a grade that has an island (`ISLES` in `app/src/ui/horisont/isle/course.ts`) shows the island from outside; a tap goes in. Inside, one road climbs from the gate at the bottom through a terrace for each subject to the grade's own building on top. Every base lesson and every test is a station. The list is one tap away ("Lista") and is remembered (`S.hzLesView`).

| Part | Where |
| --- | --- |
| What lies on the island: subjects, chapters, lessons, tests, colours and landmarks per chapter | `isle/course.ts`, read from the course registry |
| Where it lies: which pieces of ground, the road, the stations | `isle/plan.ts`, in metres |
| Stations, names, signs, stars, the pupil's figure | live HTML in `isle/Isle.tsx` |
| Ground, plants, landmarks | `body/isle/` (shared by all grades), `body/isle7/` (grade 7's own) |
| Measures of the pictures | `isle/pieces.json`, written by `cut.py`, never by hand |

**The ground is a kit.** It is drawn in pieces that fit each other in any order: the gate at the bottom, a step up to a new terrace (ramp, waterfall, first row of lessons), one more row, the back of a terrace, and the top with the building. The road crosses every seam at the same place, and the upper edge of each piece fades into the next one. So a new lesson or chapter needs no new picture, only a line in `LOOK` if it should have a landmark of its own. There are two sets: `w` for computers (four stations in a row) and `n` for phones (three).

**The look** is `toon.py`: clean, saturated colours with a lighter top and a cool shadow, thick rounded shapes, soft edges, one warm sun from the upper left. All shapes are made here in code; nothing is taken from a game or another model.

**The camera** has no perspective and looks from 38 degrees above inside (30 outside). One metre is 96 px in the pictures, about 57 px on a computer and 35 px on a phone. A station is a raised button, 0.28 m high in these metres (`UP` in `inside.py`; in `Isle.tsx` `HIGH` is the same, `UP` as it is seen from above, and `WIDE` from its middle to its edge). The road has kerb stones on both sides.

**The pupil's figure** (`Walker()` in `Isle.tsx`). `begins()` in `plan.ts` says at which station it begins (the one where it stood last, or the farthest one within 18 m of the next lesson), `between()` gives the road from there and the stations on it. The points of the road say how much of their height on the screen is height (`up`, on the ramps), so the figure knows a slope from a road that goes into the picture. The pupil's own figure walks and runs there live in 3D (`docs/avatar.md`, On a climbing island); the owl and the others hop. The page goes along with it until the pupil moves the page. When there is no 3D, or it isn't ready within 8 seconds, the figure fades out and in again at the next station.

**Light instead of shadow at the stations** (David 2026-12-24). The stations, the cup and the star lie in a sheet of their own (`stations`), drawn without a shadow. The page puts a light in the chapter's colour under each one (`.iglow`), a golden one under the next station.

**The clouds** (`clouds.py`, needs numpy and scipy) are mist that the light goes through: two are full and white with thin edges, one is torn, two are only a pale veil. `Sky()` mixes them.

**The way in and out** is a flight of the camera (`Isle()` in `Isle.tsx`): it zooms in on the gate, the page changes in the middle of the clouds (`Mist()`), and the inside comes closer until the pupil's station stands in the middle. Out is the same way back. 1.65 seconds; whoever has asked the device for less motion gets the page at once.

```sh
cd tools/blender/isle
# baloo.ttf (the letters of the gate): see font.py
BLENDER=/path/to/blender-4.2/blender sh run.sh /tmp/isle7                       # everything, about 35 minutes on 4 cores
SAMPLES=16 $BLENDER -b --python inside.py -- /tmp/isle7 w row-grass-l           # one piece: 20 to 130 seconds
python3 clouds.py ../../../app/public/body                                      # the clouds, about a minute
python3 cut.py /tmp/isle7 ../../../app/public/body ../../../app/src/ui/horisont/isle/pieces.json   # then the pictures of the page
```

`inside.py` has the pieces and the sheet with everything that stands on the ground, `landmarks.py` the landmarks, `g7.py` the island from outside and the school. The next grade needs its own `gN.py` (outside and building), its landmarks and its line in `course.ts`; the ground is shared.
