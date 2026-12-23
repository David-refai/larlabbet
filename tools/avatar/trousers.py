"""Jeans, trousers and skirts beyond the first five (David 2026-12-23: many more clothes, sorted in sections).
Our own designs; David's Snapchat photos were only a guide to the kinds and the cut.
    python3 trousers.py wide baggy ...     lets these fall in Blender's cloth simulation again (needs bpy); results in cache/tr-<name>.npz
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
def d_wide(): return fall_trousers(.030, .094, .100, .036, .05, .45, shift=.010, lift=.030, calm=1, more=.065, grav=1.)            # wide, straight legs to the shoe, with a soft break on it
def d_baggy(): return fall_trousers(.040, .100, .098, .032, .06, .35, shift=.016, lift=.032, calm=1, more=.130, grav=1.)          # roomier still, the extra length gathers in folds above the shoe
def d_flare(): return fall_trousers(.008, .054, .118, .040, .04, .6, shift=.012, lift=.026, calm=2, more=.035, grav=1.)                       # close over the thigh and the knee, wide from the knee down
def d_chino(): return fall_trousers(.016, .064, .060, .100, .04, .7, pinhem=.3, calm=2, more=.040, grav=1., low=True)                    # straight and calm, ends at the ankle
DRAPES = dict(wide=d_wide, baggy=d_baggy, flare=d_flare, chino=d_chino)
FOLDS = dict(wide=(.036, .011, .008, .003), baggy=(.032, .013, .010, .0), flare=(.040, .007, .008, .003), chino=(.100, .006, .0, .005))     # bottom, stacking rings, pipes, knee
def shell(n):
    """a garment from the cache (fine enough for the folds: on the coarser grid they were lost)"""
    c = Shell.__new__(Shell); z = np.load(os.path.join(CACHE, "tr-" + n + ".npz")); c.v, c.q, c.arm = z["v"].astype(float), z["q"].astype(int), z["arm"].astype(bool); c.cut(c.v[:, 2] < .866); c.v = waisted(c.v)
    if n in FOLDS: b, *f = FOLDS[n]; wrinkle(c, b, *f)
    return c

def hemin(p, L, deep=.022):
    """the inside of a plain hem: the cloth turns in at the edge and goes up behind it, following the cloth (straight up it would come out through a fold)"""
    V, N = p["V"], p["N"]; D = edgedist(V, p["T"], L); up = np.where(np.abs(D - deep) < .004)[0]; P = V[L]
    if not len(up): up = np.argsort(np.abs(D - deep))[:50]
    j = up[cKDTree(V[up]).query(P + [0, 0, deep])[1]]; Q = V[j] - N[j] * .0042; R1 = P - N[L] * .0024 + unit(Q - P) * .002
    return inside(p, L, [(lambda q: R1, .30), (lambda q: (R1 + Q) / 2 - N[L] * .0006, .18), (lambda q: Q, .12)])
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
def bot_chino(): c = shell("chino"); w = c.rim(lambda q: q[:, 2] > .8)[0]; out = hemmed(c); return glue(*out, waistup(out[0], w), *pockets(out[0]))

# ---------- skirts laid by sums ----------
_HULL = None
def hull():
    """how far a skirt must reach at every angle, from the waist down to the knees: the jeans at the waist, and straight over every hollow below (as skirtshell does)"""
    global _HULL
    if _HULL is None:
        from scipy.spatial import ConvexHull
        a = np.linspace(0, 2 * np.pi, 97); D = np.c_[np.sin(a), -np.cos(a)]; zs = np.linspace(.866, .44, 40); R = []
        for z in zs: r = waistr(a, np.full(97, min(z, .866))) if z > .60 else None; R.append(r)
        lo = [i for i, z in enumerate(zs) if z <= .60]
        for i in lo: R[i] = R[i - 1]
        for i, z in enumerate(zs):
            if z > .79: continue
            r = R[i]; r = np.where(np.abs(r - .15) < 1e-4, .02, r); q = ConvexHull(D[:-1] * r[:-1, None]).equations; k = D @ q[:, :2].T; R[i] = np.where(k > 1e-6, -q[:, 2] / np.maximum(k, 1e-6), 9).min(1)
        R = np.maximum.accumulate(np.array(R), 0) + .0012
        for _ in range(4): R[1:-1] = .25 * R[:-2] + .5 * R[1:-1] + .25 * R[2:]
        _HULL = (a, zs, R)
    return _HULL
def hullr(t, z):
    a, zs, R = hull(); z = np.clip(np.broadcast_to(z, np.shape(t)), zs[-1], zs[0]); f = np.interp(-z, -zs, np.arange(len(zs))); i = np.minimum(f.astype(int), len(zs) - 2); f = f - i
    return np.array([np.interp(x, a, R[y]) * (1 - g) + np.interp(x, a, R[y + 1]) * g for x, y, g in zip(t % (2 * np.pi), i, f)])
def skirtgrid(hem, flare, n=192, rows=44, pleats=0, amp=0., wave=0., seed=4, top=.866, sew=.74, front=0.):
    """a skirt: rings from the waist to the hem. Below the hips it opens by `flare` (metres out per metre down). pleats = how many knife pleats (amp = how deep at the hem, laid flat above `sew`),
    wave = soft folds of a cloth that is cut round (A-line). front = how much shorter the hem is in front"""
    rng = np.random.default_rng(seed); t = np.linspace(0, 2 * np.pi, n, endpoint=False); D = np.c_[np.sin(t), -np.cos(t)]; hip = .79
    zs = np.r_[np.linspace(top, hip, 8)[:-1], np.linspace(hip, hem, rows)]; ph = rng.uniform(0, 2 * np.pi, 3); out = []
    for z in zs:
        base = hullr(t, z); d = max(0., hip - z); r = base + flare * d * (1 + .12 * np.cos(2 * t)) - .018 * ss(.62, .44, z) * (1 - ss(.0, .5, flare))
        open_ = ss(sew, sew - .10, z)
        if pleats: u = (t * pleats / (2 * np.pi)) % 1; saw = np.where(u < .82, u / .82, (1 - u) / .18); r = r + amp * open_ * (saw - .5) * (1 + .15 * np.sin(t * 3 + ph[0]))
        fold = np.zeros(n)
        if wave: q = d / max(hip - hem, .01); fold = open_ * q ** .8 * (1 - 1.8 * np.abs(np.sin(t * 6 + ph[0] + .5 * np.sin(t * 2 + ph[1])))) ** 1 ; fold += .25 * open_ * q * np.sin(t * 17 + ph[2]); r = r + wave * fold      # round pipe folds that grow towards the hem
        zz = z + front * ss(0, 1, d / max(hip - hem, .01)) * np.maximum(np.cos(t), 0) ** 2 * (z < hip) + .35 * wave * fold * (z < hip)      # where a fold stands out, the hem lifts a little: a wavy hem
        out.append(np.c_[AXIS + D * r[:, None], zz])
    X = np.array(out); m = len(X); V = X.reshape(-1, 3); T = grid(m, n, True); T = np.c_[T[:, 0], T[:, 1], T[:, 2]]
    # rows_ / grid go along columns: rebuild as rows x columns
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing="ij"); i, j = i.ravel(), j.ravel(); f = lambda i, j: i * n + j % n
    T = np.r_[np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1)], np.c_[f(i, j), f(i + 1, j + 1), f(i, j + 1)]]; c = V[T].mean(1); nn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (nn[:, :2] * (c[:, :2] - AXIS)).sum() > 0 else T[:, ::-1]
    return V, T, m, n
def skirtpiece(V, T, m, n, deep=.020, seam=None):
    p = piece(V, T); rowz = np.repeat(np.arange(m), n); hemL = np.arange((m - 1) * n, m * n); D = edgedist(V, T, hemL)
    p["uv"] = np.c_[np.minimum(D, .06) / .06, np.zeros(len(V))]; return [p, gridhem(p, m, n, max(1, round(deep / ((V[n * (m - 2), 2] - V[n * (m - 1), 2]) + 1e-6))))]
def bot_pleat():
    V, T, m, n = skirtgrid(.405, .30, n=240, pleats=24, amp=.0105, sew=.72); return glue(*skirtpiece(V, T, m, n))
def bot_aline():
    V, T, m, n = skirtgrid(.430, .42, n=192, wave=.024, front=.006); return glue(*skirtpiece(V, T, m, n))
def bot_tiered():
    """a long skirt in three tiers: each one gathered a little wider than the one above, and its hem lies over the top of the next"""
    out = []; tiers = [(.866, .600, .10, .0016, 150), (.612, .355, .30, .0040, 220), (.367, .110, .30, .0055, 280)]; rng = np.random.default_rng(9)
    for k, (z0, z1, fl, amp, n) in enumerate(tiers):
        t = np.linspace(0, 2 * np.pi, n, endpoint=False); D = np.c_[np.sin(t), -np.cos(t)]; zs = np.linspace(z0, z1, 26 if k else 30); ph = rng.uniform(0, 6.3, 4); X = []
        for z in zs:
            hip = .79; d = max(0., hip - z); base = hullr(t, min(z, .866)) + .22 * d * (1 + .12 * np.cos(2 * t)) + (fl - .22) * max(0., z0 - z) * (k > 0) + .004 * k
            g = ss(z0 - .01, z0 - .06, z) if k else ss(.72, .64, z); w = amp * g * (np.sin(t * n / 6 + ph[0] + .8 * np.sin(t * 5 + ph[1])) * .65 + .35 * np.sin(t * n / 2.7 + ph[2]))
            X.append(np.c_[AXIS + D * (base + w)[:, None], np.full(n, z)])
        X = np.array(X); m = len(X); V = X.reshape(-1, 3); i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing="ij"); i, j = i.ravel(), j.ravel(); f = lambda i, j: i * n + j % n
        T = np.r_[np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1)], np.c_[f(i, j), f(i + 1, j + 1), f(i, j + 1)]]; c = V[T].mean(1); nn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (nn[:, :2] * (c[:, :2] - AXIS)).sum() > 0 else T[:, ::-1]
        p = piece(V, T); hemL = np.arange((m - 1) * n, m * n); D_ = edgedist(V, T, hemL); top = edgedist(V, T, np.arange(n)) if k else np.full(len(V), .06); p["uv"] = np.c_[np.minimum(D_, .06) / .06, np.minimum(top, .06) / .06]
        if k: p["ao"] = np.where(top < .012, -(.55 + .45 * ss(0, .012, top)), 1.)       # the top of a tier lies in the shade of the hem above it
        out += [p, gridhem(p, m, n, 2)]
    return glue(*out)
def side_pocket(sh, s, z0=.470, z1=.600, y0=-.045, y1=.040, flap=.020):
    """a cargo pocket on the outside of the thigh, with a flap over it"""
    r = Rays((sh["V"], sh["T"])); out = []
    for kind, (a, b, lift, rnd) in (("bag", (z0, z1 - .004, .0055, .30)), ("flap", (z1 - flap, z1 + .004, .0085, .18))):
        nu, nv = 34, int((b - a) / .0018) + 2; u, v = np.meshgrid(np.linspace(y0 - (.002 if kind == "flap" else 0), y1 + (.002 if kind == "flap" else 0), nu), np.linspace(a, b, nv), indexing="ij")
        o = np.c_[np.full(nu * nv, .5 * s), u.ravel(), v.ravel()]; P, N, ok = r.hit(o, np.tile([-s, 0, 0.], (nu * nv, 1))); E = edges_of(grid(nu, nv)); P = lap(P, E, 1., 20); N = unit(lap(N, E, 1., 20))
        e = np.minimum.reduce([u.ravel() - u.min(), u.max() - u.ravel(), v.ravel() - a, b - v.ravel()]); t = np.clip(e / .0035, 0, 1); V = P + N * (-.0010 + (lift + .0010) * np.sqrt(t * (2 - t)))[:, None]
        T = grid(nu, nv); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f[:, 0] * s).sum() > 0 else T[:, ::-1]; q = piece(V, T, uv=np.c_[np.minimum(e, .06) / .06, np.zeros(len(V))], ao=1.)
        if kind == "bag": q["ao"] = np.where(v.ravel() > z1 - flap - .006, -.55, 1.)        # under the flap
        out.append(q)
    return glue(*out)
def bot_cargo():
    c = shell("wide"); w = c.rim(lambda q: q[:, 2] > .8)[0]; out = hemmed(c); sh = out[0]; return glue(*out, waistup(sh, w), *[side_pocket(sh, s) for s in (1, -1)], *pockets(sh))

PIECES = [
    ("bot-wide", bot_wide, "denim", ["legs", "shaft", "sock", "bow"], {}),
    ("bot-baggy", bot_baggy, "denim", ["legs", "shaft", "sock", "bow"], {}),
    ("bot-flare", bot_flare, "denim", ["legs", "shaft", "sock", "bow"], {}),
    ("bot-chino", bot_chino, "cloth", ["legs", "shaft", "sock", "tongue"], dict(seam=[.016, 0, 1])),
    ("bot-cargo", bot_cargo, "cloth", ["legs", "shaft", "sock", "bow"], dict(seam=[.006, 0, 1])),
    ("bot-tiered", bot_tiered, "cloth", ["legs"], dict(hang=.12, seam=[.010, .006], stride=.55)),
    ("bot-pleat", bot_pleat, "cloth", [], dict(hang=.10, seam=[.014, 0], stride=.85)),
    ("bot-aline", bot_aline, "denim", [], dict(hang=.10, seam=[0, 0, 2], stride=.85)),
    # the same shapes, only drawn differently: of = whose mesh it borrows. seam for denim: z 1 = worn at the knees; for print: y = which print, z 2 = a skirt
    ("bot-ripped", jeans, "denim", ["legs", "shaft", "sock", "tongue", "bow"], dict(of="bot-jeans", seam=[0, 0, 1])),
    ("bot-ripbaggy", bot_baggy, "denim", ["legs", "shaft", "sock", "bow"], dict(of="bot-baggy", seam=[0, 0, 1])),
    ("bot-jshorts", bot_shorts, "denim", [], dict(of="bot-shorts")),
    ("bot-flarepant", bot_flare, "cloth", ["legs", "shaft", "sock", "bow"], dict(of="bot-flare")),
    ("bot-stripes", bot_wide, "print", ["legs", "shaft", "sock", "bow"], dict(of="bot-wide", seam=[0, 1, 0])),
    ("bot-winter", bot_wide, "print", ["legs", "shaft", "sock", "bow"], dict(of="bot-wide", seam=[0, 4, 0])),
    ("bot-leopard", bot_baggy, "print", ["legs", "shaft", "sock", "bow"], dict(of="bot-baggy", seam=[0, 3, 0])),
    ("bot-check", bot_chino, "print", ["legs", "shaft", "sock", "tongue"], dict(of="bot-chino", seam=[0, 5, 0])),
    ("bot-tartan", bot_pleat, "print", [], dict(of="bot-pleat", seam=[0, 2, 2], stride=.85)),
]

if __name__ == "__main__":
    for n in sys.argv[1:] or DRAPES:
        c = DRAPES[n](); np.savez_compressed(os.path.join(CACHE, "tr-" + n + ".npz"), v=c.v.astype(np.float32), q=c.q.astype(np.uint16), arm=c.arm); print(n, len(c.v), len(c.q), c.v.min(0).round(3), c.v.max(0).round(3), flush=True)
