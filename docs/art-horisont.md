# Horisont art (grades 2–6)

The 3D pictures in `app/public/body/hz-*.webp` (islands, clouds, stepping stones, trophy, lock, stars, numbers and signs, balloon, graduation cap, medals) were modelled and rendered for this project in Blender 4.0 from the scripts in `tools/blender/`. No third-party models, textures or images are used, so there is no outside licence to follow. Olle (`owl-olle-*.webp`) is the project's own picture, as before.

All pieces share one camera, one light and one palette, so they fit together:

- Camera: orthographic, about 30° above the horizon, looking straight ahead.
- Light: a soft key light from the upper left, a cool fill, and a warm rim.
- Renderer: Cycles on the CPU with adaptive sampling and a transparent background. Denoising is off, because the Ubuntu build has no OpenImageDenoise.

## Making a piece again

```sh
cd tools/blender
KIND=now OUT=/tmp/isle-now.png blender -b -P island.py          # done | now | todo | exam
SEED=3 WIDE=4 OUT=/tmp/cloud-3.png blender -b -P cloud.py
OUTDIR=/tmp/out sh run.sh trophy lock star stone                 # props.py, four at a time
cwebp -q 88 -resize 480 0 /tmp/isle-now.png -o ../../app/public/body/hz-isle-now.webp
```

The live parts of the island path (cards, titles, buttons, the road and its layout) are HTML and SVG in `app/src/ui/horisont/kids/path.tsx`, so text stays sharp and translatable.
