"""Cut the story characters out of their full-length pictures on white, for the island map and Min figur.
python3 tools/avatar/cutout.py <folder with sv-*.png> app/public/body"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
src, out = sys.argv[1:3]
for n in "amir sara elsa leo moa noah yasmin ibrahim karin tor idun loke".split():
    a = np.asarray(Image.open(f"{src}/sv-{n}.png").convert("RGB")).astype(np.float32); H = a.shape[0]
    lo, sat = a.min(2), a.max(2) - a.min(2)
    near = (lo > 238) & (sat < 10)
    rows = np.where((~near).any(1))[0]; floor = rows[-1] - .07 * (rows[-1] - rows[0])
    y = np.arange(H)[:, None]
    # the soft shadow on the floor is light and grey; shoes are kept because they have edges (large local contrast)
    flat = nd.gaussian_gradient_magnitude(lo, 1.5) < 5
    near |= (y > floor - .03 * H) & (lo > 185) & (sat < 16) & flat
    lab, _ = nd.label(near); e = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]); bg = np.isin(lab, e[e > 0])
    # white seen through gaps in the hair and between arm and body (big, pure white, above the shoes)
    pure = (a.min(2) > 251) & (y < floor); lb, k = nd.label(pure); size = nd.sum(pure, lb, range(k + 1)); bg |= np.isin(lb, np.where(size > 260)[0]) & pure & (nd.uniform_filter(sat, 9) < 3)
    fg = nd.binary_opening(~bg, iterations=2); lab, k = nd.label(fg); fg = lab == 1 + np.argmax(nd.sum(fg, lab, range(1, k + 1)))
    dist = nd.distance_transform_edt(fg)
    al = np.clip((dist - 1) / 2, 0, 1)
    # in a thin band along the edge the white behind fine hair is taken out of the colour and put in the alpha
    band = (dist < 14) & (y < floor) & (sat < 60); hair = np.clip((250 - lo) / 110, 0, 1); al = np.where(band, np.minimum(al, hair), al)
    k3 = np.where(band, np.clip(hair, .15, 1), 1)[..., None]; rgb = np.clip((a - 255 * (1 - k3)) / k3, 0, 255)
    ys, xs = np.where(al > .1)
    im = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8)).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); im.thumbnail((500, 480), Image.LANCZOS); im.save(f"{out}/fig-{n}.webp", quality=88)
