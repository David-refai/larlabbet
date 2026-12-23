"""Jeans and trousers beyond the first pair (David 2026-12-23: many more clothes, sorted in sections). Skirts are in skirts.py.
Our own designs; David's Snapchat photos were only a guide to the kinds and the cut.
    python3 trousers.py wide baggy ...     cuts these and lets them fall again (tailor.py, half a minute each); results in cache/tr-<name>.npz
build.py reads PIECES at the end: (name, function, material, what it hides, {more}), the arguments of wearit()."""
import sys
from clothes import *

# ---------- the cuts: every shape falls in the cloth simulation (tailor.py) on a body that wears its shoes ----------
import tailor
from tailor import DENIM, FLEECE
WASHED = dict(bend=(20., 44.), rub=2., damp=4., still=8, calm=30)         # softer than denim: canvas, washed cotton
CRISP = dict(bend=(12., 28.), rub=2., damp=4., still=8, calm=30)          # pressed cotton: few, calm folds
LINEN = dict(bend=(28., 60.), thick=.0034, rub=2., damp=4., still=8, calm=30)
CHUTE = dict(bend=(34., 80.), thick=.0040, rub=1.6, damp=3.5, still=8, calm=34)      # thin nylon: many small folds
GROUND = .004
FALL = dict(floor=GROUND, last=True, rub=(2., 2., .1, .1, .6))          # long legs slide down over the shoe (the parts of tailor.hang: the legs, the shoes, the ground), so the hem lies on it in one clean line
CUTS = {
    "wide": lambda: tailor.trousers(width=(.090, .094, .098), long=.0, crook=(.020, .0), lift=.034, thigh=.70, hem=.034, start=.110, **{**DENIM, "bend": (22., 48.), **FALL}),       # straight from the hip to the shoe, with a soft break on it
    "baggy": lambda: tailor.trousers(width=(.098, .102, .086), long=.045, crook=(.040, .010), lift=.034, thigh=.70, hem=.034, start=.110, **{**DENIM, "bend": (20., 44.), **FALL}),      # roomier still, cut long: the extra length gathers above the shoe
    "flare": lambda: tailor.trousers(width=(.066, .058, .112), long=-.012, crook=(.020, .0), lift=.030, hem=.034, start=.110, **{**DENIM, **FALL}),                                        # close over the thigh and the knee, wide from the knee down
    "barrel": lambda: tailor.trousers(width=(.098, .114, .064), long=.004, crook=(.020, .004), thigh=.72, hem=.130, start=.136, lift=.020, **{**DENIM, "bend": (9., 20.)}),        # curved like a barrel: widest at the knee, narrow at the ankle, stiff denim
    "chino": lambda: tailor.trousers(width=(.074, .066, .063), long=.004, crook=(.020, .004), hem=.130, start=.136, lift=.006, **CRISP),                                           # calm and straight, ends at the ankle
    "cargo": lambda: tailor.trousers(width=(.088, .086, .072), long=.012, crook=(.030, .006), lift=.034, thigh=.70, hem=.034, start=.110, **{**WASHED, **FALL}),
    "linen": lambda: tailor.trousers(width=(.092, .098, .106), long=-.012, crook=(.030, .004), lift=.034, thigh=.72, hem=.040, start=.110, **{**LINEN, **FALL}),                             # light and airy
    "para": lambda: tailor.trousers(width=(.100, .106, .092), start=.140, cuff=.044, gather=1., long=.022, crook=(.044, .026), thigh=.70, **CHUTE),                                           # parachute trousers: a lot of thin cloth, drawn in at the ankle
    "shorts": lambda: tailor.trousers(width=(.086, .092, .090), start=.480, hem=.480, long=.0, crook=(.0, .0), lift=.0, thigh=.72, **WASHED),
    "jog": lambda: tailor.trousers(width=(.080, .067, .058), start=.128, cuff=.045, long=.060, crook=(.030, .010), **FLEECE),
}
def shell(n):
    """a garment from the cache, with the waist where every top expects it"""
    c = Shell(n if n == "jog" else "tr-" + n); c.cut(c.v[:, 2] < .866); c.v = waisted(c.v); return c

def hemin(p, L, deep=.024):
    """the inside of a plain hem"""
    return lining(p, np.asarray(L), deep)
def hemmed(c, deep=.022):
    """a plain sewn hem at the end of each leg: the cloth turns in, and its edge reads as one clean line"""
    p = c.p(); out = [p]
    for s in (1, -1):
        out.append(hemin(p, c.rim(LEGSIDE(s))[0], deep))
    return out

def back_pocket(sh, s, lift=.0026):
    """a patch pocket on the seat, sewn on: the same five-sided shape the denim draws its stitches round (shade.ts), raised from the cloth with a soft edge, so it throws a little shadow"""
    r = Rays((sh["V"], sh["T"])); g = .0020; xs = np.arange(.030, .114, g); zs = np.arange(.698, .788, g); X, Z = np.meshgrid(xs, zs, indexing="ij"); nu, nv = X.shape
    bx = np.abs(X - .071); e = np.minimum.reduce([np.interp(Z, [.71, .78], [.034, .040]) - bx, (Z - .703 - bx * .50) * .894, .784 - Z])
    o = np.c_[s * X.ravel(), np.full(nu * nv, .6), Z.ravel()]; P, N, ok = r.hit(o, np.tile([0, -1., 0], (nu * nv, 1))); E = edges_of(grid(nu, nv)); P = lap(P, E, 1., 8); N = unit(lap(N, E, 1., 12))
    e = e.ravel(); t = np.clip(e / .0030, 0, 1); V = P + N * (-.0008 + (lift + .0008) * np.sqrt(t * (2 - t)))[:, None]; T = grid(nu, nv); T = T[(e[T] > -1e-9).all(1) & ok[T].all(1)]
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() > 0 else T[:, ::-1]; u = np.unique(T); m = -np.ones(len(V), int); m[u] = np.arange(len(u))
    return piece(V[u], m[T], uv=np.c_[np.minimum(np.maximum(e[u], 0), .06) / .06, np.zeros(len(u))])
def pockets(sh): return [back_pocket(sh, s) for s in (1, -1)]
def denimlegs(n, up=0):
    """jeans from a shell: the waist goes on up under the top, and the legs end in a hem (or are turned up)"""
    c = shell(n); p = c.p(); w = c.rim(lambda q: q[:, 2] > .8)[0]; legs_ = [c.rim(LEGSIDE(s))[0] for s in (1, -1)]
    D = np.stack([edgedist(c.v, quads2tris(c.v, c.q), l) for l in legs_], 1).min(1); p["uv"] = np.c_[np.minimum(D, .06) / .06, np.zeros(len(c.v))]
    out = [p, waistup(p, w), *pockets(p)]; t = quads2tris(c.v, c.q)
    for l in legs_: out += [turnup(c.v, t, l, h=up)] if up else [hemin(p, l)]
    return glue(*out)
def bot_wide(): return denimlegs("wide")
def bot_baggy(): return denimlegs("baggy")
def bot_flare(): return denimlegs("flare")

def bot_barrel(): return denimlegs("barrel")
def plain(n):
    """trousers of another cloth than denim, with back pockets"""
    c = shell(n); w = c.rim(lambda q: q[:, 2] > .8)[0]; out = hemmed(c); return glue(*out, waistup(out[0], w), *pockets(out[0]))
def bot_chino(): return plain("chino")
def bot_linen(): return plain("linen")
def onside(r, s, y, z):
    """the cloth on the outside of a leg, met by rays from the side: places and the way out from there"""
    o = np.c_[np.full(y.size, .5 * s), y.ravel(), z.ravel()]; P, N, ok = r.hit(o, np.tile([-s, 0, 0.], (y.size, 1))); return P, N
def side_pocket(sh, s, z0=.455, z1=.592, y0=-.050, y1=.044, flap=.036):
    """a cargo pocket on the outside of the thigh: a bag with steep sides and a pleat down its middle that lets it open, and over it a flap with cut corners and two buttons"""
    r = Rays((sh["V"], sh["T"])); near = np.r_[0, .0012, .0030, .0060]; out = []; m = (y0 + y1) / 2
    for kind, a, b, lift, wide in (("bag", z0, z1 - .004, .0075, 0.), ("flap", z1 - flap, z1 + .004, .0115, .0030)):
        w = (y1 - y0) / 2 + wide; us = np.r_[-w + near, np.linspace(-w + .010, w - .010, 26), w - near[::-1]]; vs = np.r_[a + near, np.linspace(a + .010, b - .008, 24 if kind == "bag" else 8), b - near[::-1]]; nu, nv = len(us), len(vs); u, v = np.meshgrid(us, vs, indexing="ij"); E = edges_of(grid(nu, nv))
        if kind == "flap": cut = .012 * np.clip((np.abs(u) - (w - .014)) / .014, 0, 1); v = np.maximum(v, a + cut + (v - a) * (1 - cut / (b - a)))
        P, N = onside(r, s, m + u, v); q = lap(P, E, 1., 26); N = unit(lap(N, E, 1., 30)); P = P + N * np.maximum(((q - P) * N).sum(1), 0)[:, None]; e = np.minimum(np.minimum(u + w, w - u), np.minimum(v - a, b - v) if kind == "bag" else np.where(v > b - .02, b - v, v - a - (cut if kind == "flap" else 0))).ravel(); e = np.maximum(e, 0)
        up = -.0012 + (lift + .0012) * np.minimum(ss(-.0002, .0030, e) + 0, 1); U = u.ravel()
        if kind == "bag": up = up - .0045 * ss(.0085, .0060, np.abs(np.abs(U) - .011) + .0040) * ss(0, .006, e)      # the pleat: two folds beside the middle
        else: up = up - (1 - ss(b - .010, b - .001, v.ravel())) * 0
        V = P + N * up[:, None]; T = grid(nu, nv); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f[:, 0] * s).sum() > 0 else T[:, ::-1]; q = piece(V, T, uv=np.c_[np.minimum(e, .06) / .06, np.zeros(len(V))], ao=1.)
        if kind == "bag": q["ao"] = np.where(v.ravel() > z1 - flap - .004, -.60, 1.)        # under the flap
        out.append(q)
        if kind == "flap":
            for x in (-.030, .030): k = np.argmin(np.hypot(U - x, v.ravel() - (a + .012))); out.append(button(V[k], N[k], r=.0052, h=.0018, seg=18))
    return glue(*out)
def bot_cargo():
    c = shell("cargo"); w = c.rim(lambda q: q[:, 2] > .8)[0]; out = hemmed(c); sh = out[0]; return glue(*out, waistup(sh, w), *[side_pocket(sh, s) for s in (1, -1)], *pockets(sh))
def toggle(P, s):
    """the cord of a tunnel at the ankle: a loop that hangs out on the outer side and a round stopper on it"""
    k = np.argmax(P[:, 0] * s - P[:, 1] * .4); a = P[k]; d = unit((a - P.mean(0)) * [1, 1, 0]); t = np.cross(d, [0, 0, 1.]); u = np.linspace(0, 1, 26); L = .052
    loop = a + d * (.0068 + .004 * np.sin(np.pi * u))[:, None] + t * (.0085 * np.sin(2 * np.pi * u) * np.sin(np.pi * u) ** .5)[:, None] + np.array([0, 0, -1.]) * (L * np.sin(np.pi * u) + .012)[:, None]; q = tube(loop, .0016, seg=6, c=1.)
    h = np.linspace(0, .013, 6); st = tube(a + d * .0085 + np.array([0, 0, -1.]) * (.026 + h)[:, None], np.array([.0040, .0052, .0056, .0056, .0052, .0040]), seg=12, c=1.); return glue(q, st)
def bot_para():
    c = shell("para"); p = c.p(); w = c.rim(lambda q: q[:, 2] > .8)[0]; rims = [c.v[c.rim(LEGSIDE(s))[0]] for s in (1, -1)]
    return glue(p, waistup(p, w), *[band(r, [0, 0, 1], .026, out=.0005, tight=.97, n=84, ribs=56, prof=CUFF) for r in rims], *[toggle(around(r, 72, 8), s) for r, s in zip(rims, (1, -1))])

OVER, ANKLE = ["legs", "shaft", "sock", "bow"], []        # an ankle-length leg hides nothing: skin shows between it and a low shoe
PIECES = [
    ("bot-wide", bot_wide, "denim", OVER, dict(seam=[1, 0, 0])),
    ("bot-baggy", bot_baggy, "denim", OVER, dict(seam=[1, 0, 0])),
    ("bot-flare", bot_flare, "denim", OVER, dict(seam=[1, 0, 0])),
    ("bot-chino", bot_chino, "cloth", ANKLE, dict(seam=[.016, 0, 1], stuff="twill")),
    ("bot-cargo", bot_cargo, "cloth", OVER, dict(seam=[.005, 0, 1], stuff="canvas")),
    ("bot-barrel", bot_barrel, "denim", ANKLE, dict(seam=[1, 0, 3])),
    ("bot-para", bot_para, "cloth", ["legs", "tongue", "bow"], dict(seam=[0, 0, 3], stuff="chute")),
    ("bot-linen", bot_linen, "cloth", OVER, dict(seam=[.024, 0, 1], stuff="linen")),
    # the same shapes, only drawn differently: of = whose mesh it borrows.
    # seam for denim: x 1 = stitches along the hem (not where it is turned up); z 1 = worn at the knees, 2 = a skirt, 3 = curved panels, 4 = patchwork, 5 = embroidered planets and stars, 6 = splashes of paint; for print: y = which print, z 2 = a skirt
    ("bot-ripped", jeans, "denim", ["legs", "shaft", "sock", "tongue", "bow"], dict(of="bot-jeans", seam=[0, 0, 1])),
    ("bot-ripbaggy", bot_baggy, "denim", OVER, dict(of="bot-baggy", seam=[1, 0, 1])),
    ("bot-jshorts", bot_shorts, "denim", [], dict(of="bot-shorts", seam=[1, 0, 0])),
    ("bot-patch", bot_wide, "denim", OVER, dict(of="bot-wide", seam=[1, 0, 4])),
    ("bot-space", bot_baggy, "denim", OVER, dict(of="bot-baggy", seam=[1, 0, 5])),
    ("bot-paint", bot_wide, "denim", OVER, dict(of="bot-wide", seam=[1, 0, 6])),
    ("bot-corduroy", bot_flare, "cord", OVER, dict(of="bot-flare", seam=[0, 0, 1])),
    ("bot-flarepant", bot_flare, "cloth", OVER, dict(of="bot-flare", seam=[.018, 0, 5], stuff="twill")),
    ("bot-stripes", bot_linen, "print", OVER, dict(of="bot-linen", seam=[0, 1, 0], stuff="linen")),
    ("bot-winter", bot_jog, "print", ["legs", "tongue", "bow"], dict(of="bot-jog", seam=[0, 4, 0], stuff="fleece")),
    ("bot-leopard", bot_baggy, "print", OVER, dict(of="bot-baggy", seam=[0, 3, 0], stuff="twill")),
    ("bot-check", bot_chino, "print", ANKLE, dict(of="bot-chino", seam=[0, 5, 0], stuff="wool")),
]

if __name__ == "__main__":
    for n in sys.argv[1:] or CUTS: c = CUTS[n](); tailor.keep(n if n == "jog" else "tr-" + n, c); print(n, len(c.v), "points", c.v.min(0).round(3), c.v.max(0).round(3), flush=True)
