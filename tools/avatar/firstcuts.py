"""The first baggy jeans (2026-12-23), as they were before the new trousers (trousers.py). They stay here until David has seen and approved the new ones.
build.py reads PIECES at the end: (name, function, material, what it hides, {more}), the arguments of wearit()."""
import sys
from clothes import *

# ---------- shapes that fall in the cloth simulation ----------
class _F(list):
    def tolist(s): return [list(map(int, f)) for f in s]
_SHOES = None
def shoes_(low=False):
    """both pairs of shoes at once: the legs of long trousers come to rest on them, never inside them. low = only the low one (trousers that end above the ankle lie over the high shoe's shaft, which they hide)"""
    global _SHOES
    if _SHOES is None:
        from shoes import sneaker, hightop
        a, b = sneaker(), hightop(); _SHOES = ((a["V"], a["T"]), (np.r_[a["V"], b["V"]], np.r_[a["T"], b["T"] + len(a["V"])]))
    return _SHOES[0 if low else 1]
def body_(low=False):
    v, t = shoes_(low); return np.r_[P0, v], _F([*Q.tolist(), *(t + len(P0)).tolist()])
def outof(c, gap=.0040, top=.20, low=False):
    """cloth that ended up inside a shoe is lifted onto it: a ray from above finds the shoe under each point"""
    v, t = shoes_(low); r = Rays((v, t)); m = np.where(c.v[:, 2] < top)[0]; o = np.c_[c.v[m, :2], np.full(len(m), .30)]; h = .30 - r.dist(o, np.tile([0, 0, -1.], (len(o), 1)), 1.)
    up = np.maximum(h + gap - c.v[m, 2], 0) * (h > .005); dz = np.zeros(len(c.v)); dz[m] = up
    for _ in range(3): dz = np.maximum(dz, lap(dz[:, None], edges_of(c.q), 1., 2)[:, 0] * .9)
    c.v[:, 2] += dz; return c
def wide_legs(c, r0, r1, shift, top=.60):
    """rounds the legs: r0 = radius under the knee, r1 = at the hem; shift = how far the middle of a leg moves outwards at the hem, so that the legs don't rub"""
    sg, z = np.sign(c.v[:, 0]), c.v[:, 2]; low = 1 - ss(.34, top, z); hs = np.linspace(.05, .6, 16); ce = np.array([[(np.abs(P0[:, 0]))[(np.abs(ZB - h) < .03) & (P0[:, 0] > 0) & TRUNK].mean(), P0[(np.abs(ZB - h) < .03) & (P0[:, 0] > 0) & TRUNK][:, 1].mean()] for h in np.maximum(hs, .12)]); cx, cy = np.interp(z, hs, ce[:, 0]), np.interp(z, hs, ce[:, 1])
    A = np.c_[np.abs(c.v[:, 0]) - cx, c.v[:, 1] - cy]; r = np.linalg.norm(A, axis=1) + 1e-6; want = np.interp(z, [.05, .30], [r1, r0]); A *= ((r + (np.maximum(r, want) * .35 + want * .65 - r) * low) / r)[:, None]; A[:, 0] += shift * low * ss(.55, .05, z); c.v[:, 0] = np.where(low > 0, sg * (A[:, 0] + cx), c.v[:, 0]); c.v[:, 1] = np.where(low > 0, A[:, 1] + cy, c.v[:, 1]); return c
def hemline(c, s, bottom, lift):
    """the hem of one leg at one height, but `lift` higher in front, where it lies on the shoe"""
    L = c.rim(lambda p: (p[:, 2] < .6) & (p[:, 0] * s > 0))[0]; m = c.v[L].mean(0); a = np.arctan2(c.v[:, 0] - m[0], -(c.v[:, 1] - m[1])); want = bottom + lift * np.maximum(np.cos(a), 0) ** 2
    k = (c.v[:, 0] * s > 0) & (c.v[:, 2] < .5); q = c.v[L]; aq = np.arctan2(q[:, 0] - m[0], -(q[:, 1] - m[1])); o = np.argsort(aq); h = np.interp(a, np.r_[aq[o] - 2 * np.pi, aq[o], aq[o] + 2 * np.pi], np.tile(q[o, 2], 3)); t = np.clip((c.v[:, 2] - h) / (.5 - h), 0, 1); c.v[:, 2] = np.where(k, want + t * (.5 - want), c.v[:, 2]); return c
def fall_trousers(off, r0, r1, bottom, grow, bend, shift=0., lift=0., grav=.8, pinhem=0., smooth=2, stiff=25, waist=.80, calm=0, more=0., frames=None, low=False):
    """long trousers, as trousers() in drape.py, on a body that wears its shoes"""
    k = inset(256, 257, 258, 288, 259) & (ZB < waist + .06) & (ZB > max(bottom - .02, .055)); o = off - .5 * off * ss(.66, .74, ZB); c = Cloth(k, o).smooth(10, .9); c.v[:, 2] -= .022 * (1 - ss(.06, .4, c.v[:, 2])) * (bottom < .11); wide_legs(c, r0, r1, shift); c.refine(); z = c.v[:, 2]
    for s in (1, -1): hemline(c, s, bottom + .02, lift)
    outof(c, .006, low=low); z = c.v[:, 2]; rest = np.c_[c.v[:, :2], z - more * (1 - ss(bottom, bottom + .30, z))] if more else None
    pin = np.maximum(ss(.72, .76, z), (1 - ss(bottom + .006, bottom + .025, z)) * pinhem); simulate(c, pin, grow, frames or (24 if not more else 34), bend, grav=grav, stiff=stiff, rest=rest, body=body_(low)); c.smooth(smooth)
    if calm: c.smooth(calm, 1 - ss(.30, .42, c.v[:, 2]) * .8)
    for s in (1, -1): hemline(c, s, bottom, lift)
    return outof(c, low=low)
def d_baggy(): return fall_trousers(.040, .100, .098, .032, .06, .35, shift=.016, lift=.032, calm=1, more=.130, grav=1.)          # roomier still, the extra length gathers in folds above the shoe
DRAPES = dict(baggy=d_baggy)
FOLDS = dict(wide=(.036, .011, .008, .003), baggy=(.032, .013, .010, .0), flare=(.040, .007, .008, .003), chino=(.100, .006, .0, .005))     # bottom, stacking rings, pipes, knee
def shell(n):
    """a garment from the cache (fine enough for the folds: on the coarser grid they were lost)"""
    c = Shell("tr-" + n); c.cut(c.v[:, 2] < .866); c.v = waisted(c.v)
    if n in FOLDS: b, *f = FOLDS[n]; wrinkle(c, b, *f)
    return c

def hemin(p, L, deep=.024):
    """the inside of a plain hem"""
    return lining(p, np.asarray(L), deep)
def gridhem(p, m, n, k=2):
    """the same for a skirt laid as rows of n points: the inside goes up behind the edge to the row k higher, column by column"""
    V, N = p["V"], p["N"]; L = np.arange((m - 1) * n, m * n); U = L - k * n; P, Q = V[L], V[U] - N[U] * .0042; R1 = P - N[L] * .0024 + unit(Q - P) * .002
    return inside(p, L, [(lambda q: R1, .30), (lambda q: (R1 + Q) / 2 - N[L] * .0006, .18), (lambda q: Q, .12)])
_CE = None
def legmid(z):
    """the middle of the left leg at a height (x, y)"""
    global _CE
    if _CE is None: hs = np.linspace(.05, .6, 16); _CE = (hs, np.array([[(np.abs(P0[:, 0]))[(np.abs(ZB - h) < .03) & (P0[:, 0] > 0) & TRUNK].mean(), P0[(np.abs(ZB - h) < .03) & (P0[:, 0] > 0) & TRUNK][:, 1].mean()] for h in np.maximum(hs, .12)]))
    hs, ce = _CE; return np.interp(z, hs, ce[:, 0]), np.interp(z, hs, ce[:, 1])
def wrinkle(c, bottom, stack=.005, pipes=.004, knee=.0, seed=3):
    """the folds of cloth that is worn: rings that stack and break above the hem, long pipes down a wide leg, a few bends over the knee. They move the cloth itself, so the outline shows them"""
    rng = np.random.default_rng(seed); sg, z = np.sign(c.v[:, 0]), c.v[:, 2]; cx, cy = legmid(z); A = np.c_[np.abs(c.v[:, 0]) - cx, c.v[:, 1] - cy]; r = np.linalg.norm(A, axis=1) + 1e-6; a = np.arctan2(A[:, 0], -A[:, 1]); ph = rng.uniform(0, 6.3, (8, 1)) + (sg > 0) * 1.7
    h = z - bottom; st = stack * ss(.13, .03, h) * ss(-.002, .012, h) * (np.sin(h / .026 * 6.283 + 2.2 * np.sin(2 * a + ph[0]) + 1.1 * np.sin(3 * a + ph[1])) * .5 + .5) ** 1.5
    pp = pipes * ss(.62, .30, z) * ss(-.01, .05, h) * (np.sin(5 * a + ph[2] + .8 * np.sin(2 * a + ph[3]) + z * 6) * .6 + .4 * np.sin(9 * a + ph[4]))
    kn = knee * np.exp(-((z - .47) / .035) ** 2) * np.maximum(np.cos(a), 0) ** 2 * (np.sin((z - .47) / .018 * 6.283 + np.sin(a * 3 + ph[5])) * .5 + .5)
    d = (st + pp + kn) * (z < .66); d = lap(d[:, None], edges_of(c.q), 1., 2)[:, 0]; A *= ((r + d) / r)[:, None]; m = z < .66; c.v[m, 0] = sg[m] * (A[m, 0] + cx[m]); c.v[m, 1] = A[m, 1] + cy[m]; return c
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
def bot_baggy(): return denimlegs("baggy")
PIECES = [
    ("bot-baggy", bot_baggy, "denim", ["legs", "shaft", "sock", "bow"], {}),
    ("bot-ripbaggy", bot_baggy, "denim", ["legs", "shaft", "sock", "bow"], dict(of="bot-baggy", seam=[0, 0, 1])),
    ("bot-jshorts", bot_shorts, "denim", [], dict(of="bot-shorts", seam=[0, 0, 0])),
    ("bot-leopard", bot_baggy, "print", ["legs", "shaft", "sock", "bow"], dict(of="bot-baggy", seam=[0, 3, 0])),
]
