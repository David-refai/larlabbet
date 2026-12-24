"""Is it cloth yet? Measures a garment against the hoodie David chose as the standard for all clothes (option 2, 2026-12-23): threads that can be seen, bends, light from the side.
python3 cloth_check.py <part.bin or folder with one file for each piece> top-tee bot-jeans dress-fest ...      (needs PW and NODE_PATH as view.mjs does)
Every piece is drawn in grey from the front and from behind, one millimetre to a pixel, and once more in red, which tells what in the picture is the garment. Stripes and checks count as texture, so look at those yourself.
The numbers find what is too smooth. They don't tell what is beautiful: put the picture beside the hoodie's as well."""
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion, gaussian_filter
HERE = os.path.dirname(os.path.abspath(__file__)); SLOT = {"top": ("top", "topC"), "bot": ("bottom", "botC"), "dress": ("dress", "dressC")}; VIEW = {"top": (1.0, .66), "bot": (.42, .86), "dress": (.80, 1.0)}
STANDARD = (.72, 10.6, 10.6, 5.9)      # the hoodie at f11bed5, measured with this file
def shots(name):
    s, i = name.split("-", 1); y, see = VIEW[s]; look = dict(hair="none", top="tee", topC="white", bottom="jeans", botC="denim", shoes="sneak"); return [dict(yaw=a, y=y, see=see, look={**look, SLOT[s][0]: i, SLOT[s][1]: c}) for a in (-22, 158) for c in ("grey", "red")], round(see * 1000)
def drawn(src, name):
    spec, px = shots(name); out = os.path.join(tempfile.mkdtemp(), "x.png"); subprocess.run(["node", os.path.join(HERE, "view.mjs"), out, json.dumps(spec), str(px), str(px), "4", src], check=True); im = np.asarray(Image.open(out).convert("RGB")) / 255.; return [(im[:, k * px:(k + 1) * px], im[:, (k + 1) * px:(k + 2) * px]) for k in (0, 2)]
def measured(grey, red):
    """-> how bright the dark side is beside the light one, how strong the bends are, how strong the threads are (both in per cent of the light)"""
    lin = np.where(grey <= .04045, grey / 12.92, ((grey + .055) / 1.055) ** 2.4); L = lin @ [.2126, .7152, .0722]; m = binary_erosion(np.abs(grey - red).max(-1) > .16, iterations=2); inner = binary_erosion(m, iterations=9)
    soft = lambda s: gaussian_filter(L * m, s) / np.maximum(gaussian_filter(m * 1., s), 1e-3); band = lambda a, b: ((soft(a) - soft(b)) / np.maximum(soft(b), 1e-3))[inner]; rms = lambda x: 100 * np.sqrt((np.clip(x, -.25, .25) ** 2).mean()); side = []
    for row in range(0, len(m), 4):
        x = np.where(m[row])[0]
        if len(x) > 90: q = np.quantile(x, [.10, .35, .65, .90]); side.append((L[row, x[(x >= q[2]) & (x <= q[3])]].mean(), L[row, x[(x >= q[0]) & (x <= q[1])]].mean()))
    side = np.array(side); return side[:, 0].mean() / side[:, 1].mean(), rms(band(4, 14)), rms(band(.6, 2.2))
if __name__ == "__main__":
    src, names = os.path.abspath(sys.argv[1]), sys.argv[2:]; print(f"{'':18s}   dark side   bends: front  back   threads\n{'the standard':18s} {STANDARD[0]:9.2f} {STANDARD[1]:14.1f} {STANDARD[2]:5.1f} {STANDARD[3]:9.1f}")
    for n in names: f, b = (measured(*p) for p in drawn(src, n)); print(f"{n:18s} {(f[0] + b[0]) / 2:9.2f} {f[1]:14.1f} {b[1]:5.1f} {(f[2] + b[2]) / 2:9.1f}", flush=True)
