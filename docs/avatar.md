# The pupil's own figure (3D avatar)

David 2026-12-22: each pupil designs a figure with a whole body, and that figure travels between the islands. Olle is the default.
This is step 1: the figure and free clothes. Points in lessons, the shop with brands, and friends on the islands come later and are not built.
The look he asked for is Snapchat's and today's games, not a simple block figure. The first, code-sculpted figure was rejected; this is the second one.

- **Where:** Min figur (grades 2-6, `kids.tsx`) and Min profil (grades 7-9, `hz.tsx`) open `app/src/avatar/Studio.tsx`. Beards are offered in grades 7-9 only (`older`).
- **Saved as** `S.hz.fig` (a `Look3` record, `look.ts`) with `S.hz.avatar = "fig3d"`. Numbers in it are places in the lists, so **new choices go last**. `clean()` repairs old or unknown values.
- **Code:** `figure.ts` = unpacking, skeleton, faces, clothes, poses (idle, walk, cheer, wave), lights, camera, pictures. `shade.ts` = skin, hair and cloth (three.js' own materials with a few changed lines). `paint.ts` = brows, lips, freckles, iris. The ten brows (David's sheet 2026-12-23) are rows of the `BROW` table in `paint.ts` (thickness, arch, peak, angle, tilt, start, tail, fluff, joined); the design page shows them in `BROW_ORDER` (his numbers 1-10). `index.ts` = loading, 3D check, picture cache (`localStorage "horisont-figpics"`, newest 4 looks; raise `VER` when the figure's look changes). three.js is imported only when it is needed.
- **On the islands** the figure is pictures made on the device: one standing and a strip of 12 steps (`Figure.walk` in `path.tsx`). A friend's figure can be shown the same way from their `Look3`.
- **Without 3D** (claude.ai artifact build, no WebGL) the design page is not offered and the ready figures remain. A device that can't keep up gets a coarser picture first, and then a figure that only moves when something is changed.

## The meshes (`tools/avatar`)
`python3 tools/avatar/build.py` writes `app/public/body/avatar.bin` (4.8 MB, about 25 s; needs numpy, scipy, embreex). Copy it to `body/` too, or run `build.sh`.

| File | What |
|---|---|
| `base.npz` | the points every face and body shares: Blender Studio's Human Base Meshes (CC0) |
| `scan.npz`, `cache/scan-clothes.npz` | the same points laid on three of David's own models (girl, child, young man), and the T-shirt, jeans and shoes cut out of the young man |
| `face.py`, `faces.py` | the head, and every face choice as a small move of the same points, so all choices can be mixed |
| `eyes.py` | the ten kinds of eyes, open and shut |
| `marks.py` | where the lids, lips and brows are on the face picture, and the lash line |
| `faces.py` `outline()` | the ten face shapes (David's picture of 10 heads, 2026-12-23): the edge of the face is moved out or in at each height, the chin made longer, the cheeks fuller; done after the head is joined to the neck. `worn()` lets a piece on the head (the head cloths) follow the face shape |
| `rig.py` | the skeleton and how skin and clothes follow it |
| `drape.py` | clothes that Blender's cloth simulation lets fall (hoodie, knits, joggers, skirts); results are kept in `cache/`. Needs the `bpy` package, only when a garment changes |
| `clothes.py` | hems, cuffs, pockets, laces, and which piece hides what |
| `hair.py`, `styles.py` | hair as combed sheets, loose locks and curls; one function per hairstyle. The styles follow David's sheet of 22 hairstyles (2026-12-23): thick, soft locks with volume, blunt ends; `fringe()` adds bangs. 24 styles (no adult balding style) |
| `beards.py` | beards and moustaches (grades 7-9): a shell over the skin; the file keeps only which skin triangles, their smoothed normals and 6 bytes per point; the outlines are drawn after David's sheet of ten, and `app/src/avatar/beard.ts` cuts the triangles the same way and lays the beard on the face that is shown, so it follows every face, chin, mouth and build. Stubble (1) is drawn by the skin shader |
| `specs.py` | glasses, sunglasses, headphones and earrings |
| `covers.py` | hijabs, turban, ghutra and shemagh, and the knitted beanie |
| `pack.py` | the file format |
| `view.mjs` | pictures of any look: `PW=… node tools/avatar/view.mjs out.png '[{"look":{"top":"knit"},"yaw":20,"y":1.0,"see":1.2}]' 480 480 1` |

**A new garment or hairstyle:** write its function, add a `wearit(...)` line in `build.py` (or a line in `STYLES`), build, then add its id and Swedish name last in the list in `look.ts`.

**The eyes** (David 2026-12-23: smaller, and ten kinds from his picture: almond as the base, round, monolid, hooded, upturned, downturned, deep-set, narrow, sleepy, large). `EYES` in `eyes.py` holds each kind as curves seen from the front, measured on his picture in steps of 1.1 mm: the edge of the upper and the lower lid, the fold, how thick the dark line is and where its tip ends. They are laid on the eyeball, and the skin around follows softly, so a kind looks the same on every face. What is painted for each kind (fold, shade round the eye, pale lid) is a row of `LIDS` in `paint.ts`. `shut0`-`shut9` are the same eyes closed; a blink shows open, half shut and shut. The eyeball is made in `figure.ts` from the opening between the lids. A new kind goes last in `EYES` (both places) and `LIDS`.

**Body builds:** `BUILD` in `figure.ts` (8 since 2026-12-23, from David's sheet of ten bodies): thin, average, broader, sporty, strong, chubby, round, heavy. `build()` moves skin, clothes and joints by the same sums, so every garment and the walk fit each build; `out` holds the arms further from a wider body. Names and the order on the page (thin to heavy) are `BODY_NAMES` and `BODY_ORDER` in `look.ts`. Builds stay child-like: no muscles drawn, no grown-up waist, hips or seat. The three chubby ones must look soft, not trained (David said so twice), and legs that are only made thicker look trained. They use `soft` (0 to 1) instead: the table `SOFT` says how far the outline of hips and legs moves at each height, so that the hips go on straight down from the shirt and the legs get narrower evenly to the ankles. After a change, look at them in shorts from the front and the side.

**Rules that must stay:** the figure is a child or a young teenager and is always dressed. Torso and hips are not in the file at all, only head, neck, arms, hands, legs and feet; a short skirt comes with tights.

**Origin and licence:** the base mesh is CC0. David made the three models himself with an AI tool and gave them to this project on 2026-12-23. Before the app is sold or opened to the public, check that tool's licence. The original models and the scripts that fitted the base mesh to them are not in the repo; they are in the project's files (`horisont/avatar/ny3`).

## Hats (`tools/avatar/hats.py`, David 2026-12-23)
David's sheet of ten hats, in his order: `cap` Keps, `snap` Snapback, `visor` Skärm, `bucket` Buckethatt, `fedora` Fedora, `straw` Stråhatt, `fez` Fez, `beret` Basker, `flat` Sixpence, `cowboy` Cowboyhatt. Saved in the look as `hat`, `hatC` (a cloth colour) and `brand`.
- Every hat is one grid round the head (brim, band, crown), fitted to the skull, plus small pieces (button, tassel, chin cord). They follow the head bone like the glasses, about 10 KB each. Material `hat` in `shade.ts`: tint.a picks twill, mesh, felt, straw, tweed or leather.
- **Hair under a hat:** `underHat` in `figure.ts` pulls every hair point (hair-, cap- and tie- pieces) that lies where the hat sits to just inside it; below the band the hair keeps its shape, so it hangs out under the hat. Each hat's `fit` says where its band runs; the skull every 8 degrees is in the file's header (`skull`). The dark inner layers of a hairstyle (groups with `inner`, `in` in the file) go in under the skin there, or they would show as dark patches in light hair. Two things a hairstyle can ask for in `styles.py`: `tuck=True` (short styles: the hair goes in under the hat and only the hair drawn on the skin shows below it) and `tail=.030` (hair further out than this many metres is a ponytail and hangs outside the band of a visor). With a visor, whose top is open, `fit[2]` says how many degrees up the band reaches, and the hair rises softly above it. `fit[5]` is for a hat pulled down to the brows (the beanie): so many degrees to each side of the middle a fringe is tucked in, or its ends would stick out as stumps. `fit[6]` is for a hat pulled over the ears (the beanie too): so many degrees further down the band goes there, and the inner layers of the hair come out later under its thick edge. A head covering takes the hat's place.
- **Brands:** `cap`, `snap`, `visor` and `bucket` have a patch on the front (`hatlogo-<hat>`) where a brand mark is laid as a picture (`brands.ts`): Nike, Adidas and Puma as simple drawings (David's choice 2026-12-23), next to the invented Norrsken, Blixt, Fjäll and Horisont. A better picture can replace a mark through `src`.
- **Stars:** `HAT_STARS` and `Brand.stars` are suggestions only (plain hats 30-90, invented brands 100-150, real brands 180-200). The shop is not built.

## Head coverings (`tools/avatar/covers.py`, David 2026-12-23)
David's sheet of ten head coverings, three hijabs first: `hijab` Hijab, `drape` Draperad hijab, `sport` Sporthijab, `turban` Turban, `wrap` Kort hijab, `ghutra` Ghutra, `shemagh` Shemagh, and `beanie` Mössa, which is a hat (`hat-beanie`); cap and bucket hat are in `hats.py`. Saved in the look as `cover` and `coverC` (a cloth colour; `COVER_START` is the colour on the sheet). A cover is worn **over** the hairstyle, which stays saved under it, and takes the hat's place. The hijab used to be a hairstyle: `clean()` turns `hair: "hijab"` into `cover: "hijab"` in the colour it had.
- **One question for everything else:** `covered(look)` (`look.ts`) is true when hair and ears are under a cloth: no hat, no earrings. `underChin(look)` is true for the hijabs, which close round the chin: a beard stays saved but is not shown.
- **Hijabs:** a grid from the edge round the face (`opening`), over the head and round the neck to a hem over the shoulders. It lies on the hoodie, the widest top, so it clears the others too. The long folds beside the face are rounded ridges between valley lines (`hoodfolds`), and under the cloth lies a cap (`under`) in a lighter or darker shade. The end of the cloth, wound round the neck, is a grid of its own on top of the rest (`windup`): its rows follow the folds, whose lines were traced on David's sheet and stand in `WOUND`, one table per hijab, as degrees round and up seen from a point between the shoulders (`HUB`). `placed` puts the stored rows where they are needed, and `evened` gives the cloth just under the wound part a soft shadow instead of dark teeth. Above the neck the cloth follows the head, below it the chest, and it has a move for every face shape and chin.
- **Turban:** broad bands with soft pleats laid one over the other (`BANDS`): each band is dropped on what already lies there, and triangles that nobody can see are taken away (`outside`). The pleats are close at the knots behind the ears and calm where the bands cross. It covers the ears, as on the sheet.
- **Beanie:** a wide turned-up edge that goes out over the upper half of the ears (it is measured on the real ears, not the flat ones that lie under a cloth) and a crown that narrows to a round top (`DOME`).
- **Ghutra and shemagh** are one piece (`COVER_PIECE`): a cap, a cloth that falls from the cord (`curtain`) and the double cord (`agal`). The red checks and the border along the hem are drawn in the shader, in the chosen colour on white.
- **Material** `scarf` in `shade.ts`: tint.a picks crêpe, jersey, cotton, cord or knit (`STUFF`); the shade in the folds is stored with the points and takes the colour of the cloth.
- **What the app has to know** stands in the piece's `items` row (`MORE`): `bare` = the cloth lies close round the face, so no short hair is drawn beside it and the arms of the glasses go in under it (`underCloth` in `phones.ts`); `hides` = the hood of a top; `cap` = how much lighter (+) or darker (-) the cap under the cloth is.
- **To check after a change:** all ten faces and chins with an open mouth, the eight builds in hoodie and T-shirt from the front, the side and the back, and walk, wave and cheer.

## Glasses, headphones and earrings (`tools/avatar/specs.py`, David 2026-12-23)
David's sheet of ten, in his order: `round` Runda, `square` Fyrkantiga, `bold` Kraftiga, `cat` Kattögon, `brow` Halvbågar, `aviator` Pilot, `sun` Solglasögon, `sport` Sport, the headphones (`phones: "over"`) and the earrings (`rings: "set"`, next to the plain `hoop` and `stud`). Saved in the look with a colour each (`glassC`, `phonesC`, `ringsC`: a name in `FRAME` or a cloth colour).
- **Glasses:** the front of each pair is drawn as two outlines (`lens`, `out`) in the sheet's own pixels and made into a plate with soft edges; thin metal rims are a wire along the lens. Every pair is built again for each face and nose and stored as moves, so it sits equally close on all of them. `glass-<kind>` is the frame (material `frame`), `lens-<kind>` the lenses (material `lens`: clear, or `tint` and `dark` for sunglasses). `GLASS_START` in `look.ts` is the colour a kind starts in; metal kinds (`WIRES`) get metal colours.
- **Headphones** (`app/src/avatar/phones.ts`): `seat()` measures whatever is on the head. Over a cap or a head cloth the band is widened and lifted until it clears it; hair lifts it a little and is pressed down under the band and the cups; with a hat that has a brim over the ears, or a very tall one, they hang round the neck. New hats and cloths need nothing of their own.
- **Earrings** sit on fixed points of the ear and follow every face. They are not shown when `covered(look)`.

## Story characters
`tools/avatar/cutout.py` cuts the 12 story characters out of their full-length pictures on white (`fig-*.webp`), so they stand on the islands with their whole body. `fig-start.webp` and `fig-group.webp` are pictures of the ready figures, made with `view.mjs`.

## Test
`PW=… node tests/t40.js` (after `bash build.sh`). `ONLY=kid,old,walk,older,specs,covers,phone,flat` picks parts, `SHOTS=folder` saves screenshots.
