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
SHOE = {**FALL, "long": .034, "lift": .036, "hem": .062, "start": .110, "sit": (.098, .056)}      # the hem lies in one clean line on the shoe, and the leg is cut a little longer: that lies in folds above it, as in the jeans David approved
WIDER = {"sit": (.080, .038), "hem": .044}      # a wide hem reaches further out on the shoe, where it is lower
CUTS = {
    "wide": lambda: tailor.trousers(width=(.090, .094, .098), crook=(.030, .010), thigh=.70, seams=.005, **{**DENIM, **SHOE, **WIDER, "long": .004, "bend": (30., 68.)}),       # 4: straight from the hip to the shoe, with a soft break on it
    "baggy": lambda: tailor.trousers(width=(.098, .102, .088), crook=(.046, .020), thigh=.70, seams=.006, **{**DENIM, **SHOE, "long": .060, "bend": (26., 58.)}),      # roomier still, cut long: the extra length gathers over the shoe
    "flare": lambda: tailor.trousers(width=(.066, .058, .110), crook=(.026, .006), seams=.005, **{**DENIM, **SHOE, **WIDER, "sit": (.068, .030), "long": .002, "bend": (26., 60.)}),                    # 5: close over the thigh and the knee, wide from the knee down
    "barrel": lambda: tailor.trousers(width=(.098, .114, .064), long=.004, crook=(.020, .004), thigh=.72, hem=.130, start=.136, lift=.020, **{**DENIM, "bend": (9., 20.)}),        # curved like a barrel: widest at the knee, narrow at the ankle, stiff denim
    "chino": lambda: tailor.trousers(width=(.075, .067, .063), crook=(.026, .010), seams=.006, **{**CRISP, **SHOE, "long": .006, "bend": (26., 60.)}),                                              # 13: calm and slim, a few folds above the shoe
    "cargo": lambda: tailor.trousers(width=(.090, .088, .080), start=.128, cuff=.047, gather=1., long=.050, crook=(.050, .030), thigh=.70, full=.08, seams=.03, patch=(.468, .602, .050), **{**WASHED, "bend": (30., 68.)}),             # roomy, cut long, so that it falls in folds over the knee and the ankle, where a cord draws it in
    "linen": lambda: tailor.trousers(width=(.092, .096, .100), crook=(.036, .012), thigh=.72, seams=.004, **{**LINEN, **SHOE, **WIDER, "long": .012, "bend": (34., 80.)}),                 # 20: light and airy
    "para": lambda: tailor.trousers(width=(.094, .098, .088), start=.128, cuff=.046, gather=1., long=.072, crook=(.060, .040), thigh=.70, full=.12, seams=.03, patch=(.468, .602, .050), **CHUTE),                                   # parachute trousers: a lot of thin cloth, drawn in at the ankle
    "shorts": lambda: tailor.trousers(width=(.086, .092, .090), start=.480, hem=.480, long=.0, crook=(.0, .0), lift=.0, thigh=.72, **WASHED),
    # added for David's sheet of twenty trousers (2026-12-24); his numbers. They end on the shoe with hardly a break, as on the sheet
    "straight": lambda: tailor.trousers(width=(.079, .070, .066), crook=(.030, .010), seams=.006, **{**DENIM, **SHOE, "long": .004, "bend": (26., 60.)}),                                           # 1, 3, 10: a plain straight leg down to the shoe
    "carpenter": lambda: tailor.trousers(width=(.085, .080, .073), crook=(.028, .010), thigh=.68, seams=.006, **{**DENIM, **SHOE, "long": .002, "bend": (22., 50.)}),                          # 2: work jeans, stiffer, with a double knee
    "pleated": lambda: tailor.trousers(width=(.090, .080, .068), crook=(.030, .010), thigh=.70, full=.06, seams=.005, **{**WASHED, **SHOE, "long": .004, "bend": (30., 68.)}),                                    # 7, 9: full over the thigh and narrower towards the shoe
    "suit": lambda: tailor.trousers(width=(.082, .072, .065), crook=(.014, .004), thigh=.68, kneel=.35, seams=.004, **{**CRISP, "bend": (9., 20.), **SHOE, "long": -.010}),         # 11, 12: calm and pressed
    "palazzo": lambda: tailor.trousers(width=(.092, .100, .108), crook=(.012, .0), thigh=.72, kneel=.35, full=.14, **{**CRISP, "bend": (26., 60.), **SHOE, "hem": .036, "lift": .034, "sit": None, "long": -.006}),       # 14: very wide from the hip, soft folds from the pleats down
    "crop": lambda: tailor.trousers(width=(.076, .064, .056), long=.002, crook=(.024, .006), lift=.0, hem=.172, start=.172, seams=.005, **CRISP),              # 15: slim, ends above the ankle
    "track": lambda: tailor.trousers(width=(.084, .079, .074), crook=(.036, .014), thigh=.68, seams=.006, **{**WASHED, **SHOE, "long": .012, "bend": (32., 74.)}),    # 16: smooth and light, straight to the shoe
    "leggings": lambda: tailor.trousers(width=(.030, .030, .030), lift=.0, ease=.010, hem=.140, start=.140, close=True),                                   # 18: close to the leg, plain at the top
    "widejog": lambda: tailor.trousers(width=(.096, .096, .092), crook=(.036, .012), thigh=.70, full=.06, seams=.006, **{**FLEECE, **SHOE, **WIDER, "long": .010, "bend": (20., 46.)}),              # 19: thick and soft, wide to the floor
    "jog": lambda: tailor.trousers(width=(.081, .069, .060), start=.128, cuff=.045, long=.044, crook=(.036, .016), seams=.012, **{**FLEECE, "bend": (18., 40.)}),        # 17
}
def shell(n):
    """a garment from the cache, with the waist where every top expects it"""
    c = Shell(n if n == "jog" else "tr-" + n); c.cut(c.v[:, 2] < .866); c.v = waisted(c.v); return c

def own(p):
    """each leg goes with its own bone: a fold on the inside of a wide leg lies as near to the other leg, and would be pulled along by it in a step"""
    F, a = p["flat"], p.get("at", p["V"]).copy(); s = np.where(F[:, 0] >= 0, 1., -1.); a[:, 0] = np.maximum(a[:, 0] * s, .045 * (1 - ss(.56, .66, F[:, 2]))) * s; return p | dict(at=a)

def hemin(p, L, deep=.024):
    """the inside of a plain hem"""
    return lining(p, np.asarray(L), deep)
def hemmed(c, deep=.022):
    """a plain sewn hem at the end of each leg: the cloth turns in, and its edge reads as one clean line"""
    p = own(c.p()); out = [p]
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
    c = shell(n); p = own(c.p()); w = c.rim(lambda q: q[:, 2] > .8)[0]; legs_ = [c.rim(LEGSIDE(s))[0] for s in (1, -1)]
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
def onside(r, s, y, z, R=.092, flat=False):
    """the cloth on the outside of a leg: y = how far round it to go, as a length on a leg of the radius R. Met by rays towards the middle of the leg, so that something wide lies round it (flat = straight from the side, for a skirt): places and the way out from there"""
    if flat: P, N, _ = r.hit(np.c_[np.full(y.size, .5 * s), y.ravel(), z.ravel()], np.tile([-s, 0, 0.], (y.size, 1))); return P, N
    hs, C = tailor.legline(); y, z = y.ravel(), z.ravel(); m = np.c_[np.interp(z, hs, C[:, 0]) * s, np.interp(z, hs, C[:, 1])]; a = y / R; d = np.c_[np.cos(a) * s, np.sin(a), 0 * a]; o = np.c_[m, z] + d * .4; P, N, ok = r.hit(o, -d); far = ((P - np.c_[m, z]) * d).sum(1); ok = ok & (far > .03)
    if not ok.all(): j = np.where(ok)[0][cKDTree(np.c_[y, z][ok]).query(np.c_[y, z][~ok])[1]]; N[~ok] = N[j]; P[~ok] = np.c_[m, z][~ok] + d[~ok] * far[j][:, None]
    return P, N
def side_pocket(sh, s, z0=.468, z1=.602, y0=-.064, y1=.030, flap=.036, flat=False):
    """a cargo pocket on the outside of the thigh: a bag with steep sides and a pleat down its middle that lets it open, and over it a flap with cut corners and two buttons"""
    r = Rays((sh["V"], sh["T"])); near = np.r_[0, .0012, .0030, .0060]; out = []; m = (y0 + y1) / 2
    for kind, a, b, lift, wide in (("bag", z0, z1 - .004, .0075, 0.), ("flap", z1 - flap, z1 + .004, .0115, .0030)):
        w = (y1 - y0) / 2 + wide; us = np.r_[-w + near, np.linspace(-w + .010, w - .010, 26), w - near[::-1]]; vs = np.r_[a + near, np.linspace(a + .010, b - .008, 24 if kind == "bag" else 8), b - near[::-1]]; nu, nv = len(us), len(vs); u, v = np.meshgrid(us, vs, indexing="ij"); E = edges_of(grid(nu, nv))
        if kind == "flap": cut = .012 * np.clip((np.abs(u) - (w - .014)) / .014, 0, 1); v = np.maximum(v, a + cut + (v - a) * (1 - cut / (b - a)))
        P, N = onside(r, s, m + u, v, flat=flat); q = lap(P, E, 1., 60); N = unit(lap(N, E, 1., 60)); P = q + N * np.percentile(((P - q) * N).sum(1), 85); e = np.minimum(np.minimum(u + w, w - u), np.minimum(v - a, b - v) if kind == "bag" else np.where(v > b - .02, b - v, v - a - (cut if kind == "flap" else 0))).ravel(); e = np.maximum(e, 0)
        up = -.0012 + (lift + .0012) * np.minimum(ss(-.0002, .0030, e) + 0, 1); U = u.ravel()
        if kind == "bag": up = up - .0045 * ss(.0085, .0060, np.abs(np.abs(U) - .011) + .0040) * ss(0, .006, e)      # the pleat: two folds beside the middle
        else: up = up - (1 - ss(b - .010, b - .001, v.ravel())) * 0
        V = P + N * up[:, None]; T = grid(nu, nv); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f[:, 0] * s).sum() > 0 else T[:, ::-1]; q = piece(V, T, uv=np.c_[np.minimum(e, .06) / .06, np.zeros(len(V))], ao=1.)
        if kind == "bag": q["ao"] = np.where(v.ravel() > z1 - flap - .004, -.60, 1.)        # under the flap
        out.append(q)
        if kind == "flap":
            for x in (-.030, .030): k = np.argmin(np.hypot(U - x, v.ravel() - (a + .012))); out.append(button(V[k], N[k], r=.0052, h=.0018, seg=18))
    return glue(*out)
def toggle(P, s):
    """the cord of a tunnel at the ankle: a loop that hangs out on the outer side and a round stopper on it"""
    k = np.argmax(P[:, 0] * s - P[:, 1] * .4); a = P[k]; d = unit((a - P.mean(0)) * [1, 1, 0]); t = np.cross(d, [0, 0, 1.]); u = np.linspace(0, 1, 26); L = .052
    loop = a + d * (.0068 + .004 * np.sin(np.pi * u))[:, None] + t * (.0085 * np.sin(2 * np.pi * u) * np.sin(np.pi * u) ** .5)[:, None] + np.array([0, 0, -1.]) * (L * np.sin(np.pi * u) + .012)[:, None]; q = tube(loop, .0016, seg=6, c=1.)
    h = np.linspace(0, .013, 6); st = tube(a + d * .0085 + np.array([0, 0, -1.]) * (.026 + h)[:, None], np.array([.0040, .0052, .0056, .0056, .0052, .0040]), seg=12, c=1.); return glue(q, st)
def drawn(n, room=.0):
    """trousers that are drawn in with a cord at the ankle, with a cargo pocket on each thigh and pockets behind"""
    c = shell(n); p = own(c.p()); w = c.rim(lambda q: q[:, 2] > .8)[0]; rims = [c.v[c.rim(LEGSIDE(s))[0]] for s in (1, -1)]
    return glue(p, waistup(p, w), *[side_pocket(p, s) for s in (1, -1)], *pockets(p), *[band(r, [0, 0, 1], .026, out=.0005 + room, tight=.97, n=84, ribs=56, prof=CUFF) for r in rims], *[toggle(around(r, 72, 8), s) for r, s in zip(rims, (1, -1))])
def bot_para(): return drawn("para")
def bot_cargo(): return drawn("cargo")
def loop(sh, s, y=-.004, z0=.520, z1=.622, w=.0125, t=.0030):
    """a hammer loop on the side of the thigh: a doubled strip of denim, sewn on at both ends, that stands a little off the leg between them"""
    r = Rays((sh["V"], sh["T"])); z = np.linspace(z1, z0, 26); k = np.linspace(0, 1, 26); P, N = onside(r, s, np.full(26, y), z); N = unit(lap(N, np.c_[np.arange(25), np.arange(1, 26)], 1., 30)); lift = .0006 + .0125 * np.sin(np.pi * np.clip((k - .08) / .84, 0, 1)) ** .8; sd = unit(np.cross(N, np.gradient(P, axis=0)))
    ring = [(-w, 0), (-w * .96, t * .8), (-w * .80, t), (0, t * 1.05), (w * .80, t), (w * .96, t * .8), (w, 0), (w * .8, -.0004), (-w * .8, -.0004)]; V = np.stack([P + sd * a + N * (lift + b)[:, None] for a, b in ring], 1).reshape(-1, 3); T = grid(26, len(ring), False); n = len(ring); i = np.arange(25); T = np.r_[T, np.c_[i * n + n - 1, (i + 1) * n + n - 1, (i + 1) * n], np.c_[i * n + n - 1, (i + 1) * n, i * n]]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); o = (P + N * lift[:, None])[np.minimum(T[:, 0] // n, 25)]; T = T if (f * (V[T].mean(1) - o)).sum() > 0 else T[:, ::-1]
    return piece(V, T, uv=np.ones((len(V), 2)) * [1., 0.])
def bot_carpenter(): p = denimlegs("carpenter"); return glue(p, loop(p, 1))
def simple(n): return lambda: plain(n)

OVER, ANKLE = ["legs", "shaft", "sock", "bow"], []        # an ankle-length leg hides nothing: skin shows between it and a low shoe
PIECES = [
    ("bot-wide", bot_wide, "denim", OVER, dict(seam=[1, 0, 0])),
    ("bot-baggy", bot_baggy, "denim", OVER, dict(seam=[1, 0, 0])),
    ("bot-flare", bot_flare, "denim", OVER, dict(seam=[1, 0, 0])),
    ("bot-chino", bot_chino, "cloth", OVER, dict(seam=[.016, 0, 1], stuff="twill")),
    ("bot-cargo", bot_cargo, "cloth", ["legs", "tongue", "bow"], dict(seam=[0, 0, 6], stuff="canvas")),                      # 8
    ("bot-barrel", bot_barrel, "denim", ANKLE, dict(seam=[1, 0, 3])),
    ("bot-para", bot_para, "cloth", ["legs", "tongue", "bow"], dict(seam=[0, 0, 6], stuff="chute")),                         # 6
    ("bot-linen", bot_linen, "cloth", OVER, dict(seam=[.024, 0, 1], stuff="linen")),
    # added for David's sheet of twenty (2026-12-24), with his numbers. The rest of them: 4 bot-wide, 5 bot-flare, 13 bot-chino, 17 bot-jog (build.py), 20 bot-linen
    ("bot-straight", lambda: denimlegs("straight"), "denim", OVER, dict(seam=[1, 0, 0])),                                          # 1
    ("bot-carpenter", bot_carpenter, "denim", OVER, dict(seam=[1, 0, 7])),                                                        # 2
    ("bot-corduroy", simple("pleated"), "cord", OVER, dict(seam=[.020, 0, 1])),                                                   # 7
    ("bot-leather", None, "cloth", OVER, dict(of="bot-straight", seam=[.014, 0, 7], stuff="leather")),                            # 10
    ("bot-suit", simple("suit"), "cloth", OVER, dict(seam=[0, 0, 8], stuff="suiting")),                                           # 11
    ("bot-flannel", None, "cloth", OVER, dict(of="bot-suit", seam=[0, 0, 5], stuff="flannel")),                                   # 12
    ("bot-palazzo", simple("palazzo"), "cloth", OVER, dict(seam=[0, 0, 8], stuff="suiting")),                                     # 14
    ("bot-crop", simple("crop"), "cloth", ANKLE, dict(seam=[.016, 0, 1], stuff="suiting")),                                       # 15
    ("bot-trackwide", simple("track"), "track", OVER, dict(seam=[0, 0, 6], stuff="tricot")),                                       # 16
    ("bot-leggings", lambda: glue(*hemmed(shell("leggings"), .012)), "cloth", ANKLE, dict(seam=[.008, 0, 9], stuff="stretch")),    # 18
    ("bot-widejog", simple("widejog"), "cloth", OVER, dict(seam=[.022, 0, 2], stuff="fleece")),                                   # 19
    # the same shapes, only drawn differently: of = whose mesh it borrows.
    # seam for denim: x 1 = stitches along the hem (not where it is turned up); z 1 = worn at the knees, 2 = a skirt, 3 = curved panels, 4 = patchwork, 5 = embroidered planets and stars, 6 = splashes of paint, 7 = work jeans; for print: y = which print, z 2 = a skirt
    ("bot-ripped", None, "denim", OVER, dict(of="bot-straight", seam=[1, 0, 1])),                                             # 3
    ("bot-ripbaggy", bot_baggy, "denim", OVER, dict(of="bot-baggy", seam=[1, 0, 1])),
    ("bot-jshorts", bot_shorts, "denim", [], dict(of="bot-shorts", seam=[1, 0, 0])),
    ("bot-patch", bot_wide, "denim", OVER, dict(of="bot-wide", seam=[1, 0, 4])),
    ("bot-space", bot_baggy, "denim", OVER, dict(of="bot-baggy", seam=[1, 0, 5])),
    ("bot-paint", bot_wide, "denim", OVER, dict(of="bot-wide", seam=[1, 0, 6])),
    ("bot-flarepant", bot_flare, "cloth", OVER, dict(of="bot-flare", seam=[.018, 0, 5], stuff="twill")),
    ("bot-stripes", bot_linen, "print", OVER, dict(of="bot-linen", seam=[0, 1, 0], stuff="linen")),
    ("bot-winter", bot_jog, "print", ["legs", "tongue", "bow"], dict(of="bot-jog", seam=[0, 4, 0], stuff="fleece")),
    ("bot-leopard", bot_baggy, "print", OVER, dict(of="bot-baggy", seam=[0, 3, 0], stuff="twill")),
    ("bot-check", None, "print", OVER, dict(of="bot-corduroy", seam=[0, 9, 0], stuff="flannel")),                              # 9
]

if __name__ == "__main__":
    for n in sys.argv[1:] or CUTS: c = CUTS[n](); tailor.keep(n if n == "jog" else "tr-" + n, c); print(n, len(c.v), "points", c.v.min(0).round(3), c.v.max(0).round(3), flush=True)
