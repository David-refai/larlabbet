"""Skirts that fall like cloth. Each one is cut wide, held at the waist, and let go in the simulation (weave.py), so its folds are the ones that cloth makes: they begin where it leaves the hips, open towards the hem and lie against the legs.
    python3 skirts.py maxi satin ...     lets these fall again; the results are kept in cache/sk-<name>.npz
A net is rows of n points, from the waist down. The upper rows lie where every skirt lies (hullr), so every top fits over it."""
import sys
from tailor import *
from clothes import *
TOP, HIP = .866, .790
_HULL = None
def hull():
    """how far a skirt must reach at every angle, from the waist down to the knees: the jeans at the waist, and straight over every hollow below"""
    global _HULL
    if _HULL is None:
        from scipy.spatial import ConvexHull
        a = np.linspace(0, 2 * np.pi, 97); D = np.c_[np.sin(a), -np.cos(a)]; zs = np.linspace(TOP, .44, 40); R = [waistr(a, np.full(97, z)) if z > .60 else None for z in zs]
        for i, z in enumerate(zs):
            if z <= .60: R[i] = R[i - 1]
        for i, z in enumerate(zs):
            if z > .79: continue
            r = np.where(np.abs(R[i] - .15) < 1e-4, .02, R[i]); q = ConvexHull(D[:-1] * r[:-1, None]).equations; k = D @ q[:, :2].T; R[i] = np.where(k > 1e-6, -q[:, 2] / np.maximum(k, 1e-6), 9).min(1)
        R = np.maximum.accumulate(np.array(R), 0) + .0012
        for _ in range(4): R[1:-1] = .25 * R[:-2] + .5 * R[1:-1] + .25 * R[2:]
        _HULL = (a, zs, R)
    return _HULL
def hullr(t, z):
    a, zs, R = hull(); z = np.clip(np.broadcast_to(z, np.shape(t)), zs[-1], zs[0]); f = np.interp(-z, -zs, np.arange(len(zs))); i = np.minimum(f.astype(int), len(zs) - 2); f = f - i
    return np.array([np.interp(x, a, R[y]) * (1 - g) + np.interp(x, a, R[y + 1]) * g for x, y, g in zip(t % (2 * np.pi), i, f)])
def hips(na=32, nz=12):
    """the same as a small table for the app, in tenths of a millimetre: nz rows from TOP down to .44, na angles from the front round over the left side"""
    a = np.arange(na) * 2 * np.pi / na; return dict(top=TOP, low=.44, na=na, at=[round(float(AXIS[0]), 4), round(float(-AXIS[1]), 4)], r=[int(round(x * 1e4)) for z in np.linspace(TOP, .44, nz) for x in hullr(a, np.full(na, z))])
def tucked(c, room=.0070, down=.752, free=.712):
    """every top goes over the skirt and ends about `down`: above that no fold stands further out than `room` from where the skirt lies on the hips, and from there down to `free` the folds are let go"""
    d = c.v[:, :2] - AXIS; r = np.linalg.norm(d, axis=1); out = np.maximum(r - hullr(np.arctan2(d[:, 0], -d[:, 1]), np.minimum(c.v[:, 2], TOP)), 0); c.v[:, :2] += d / r[:, None] * ((room * (1 - np.exp(-out / room)) - out) * ss(free, down, c.v[:, 2]))[:, None]; return c
class Net:
    """rows x n points. v = where they are, rest = the shape the cloth is cut to, flat = where each point lies on the garment for what is drawn on it"""
    def __init__(s, X, rest=None, flat=None, closed=True):
        s.m, s.n = X.shape[:2]; s.v = X.reshape(-1, 3).copy(); s.rest = s.v.copy() if rest is None else rest.reshape(-1, 3); s.flat = s.v.copy() if flat is None else flat.reshape(-1, 3); s.arm = np.zeros(len(s.v), bool); m, n = s.m, s.n
        i, j = (x.ravel() for x in np.meshgrid(np.arange(m - 1), np.arange(n if closed else n - 1), indexing="ij")); f = lambda i, j: i * n + j % n; s.q = np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]
    row = property(lambda s: np.repeat(np.arange(s.m), s.n))
    def fall(s, pin, path=None, still=0, move=0, calm=70, legs=0., under=None, room=.012, **kw):
        """lets it hang. legs = how far apart the legs are at first (they come together during `move` and leave the cloth a little uneven); under = more things it may lie on, room = how far it stays off the thighs, which come forward in a step"""
        import weave
        v, t = shoes(); st = [moves(0, 0, legs), moves()] if legs else [moves()]; B = P0 + NB * (room * ss(.74, .66, ZB) * ss(.10, .30, ZB))[:, None]; body = [np.r_[posed(B, W0, M), carried(carried(v, v[:, 0] > 0, "footL", STEP0, M), v[:, 0] < 0, "footR", STEP0, M)] for M in st]; T = np.r_[T0, t + len(P0)]; low = TRUNK & (ZB < .9); parts = [np.where(low & (P0[:, 0] > 0))[0], np.where(low & (P0[:, 0] <= 0))[0], len(P0) + np.arange(len(v))]
        if under is not None: u, ut = under; body = [np.r_[b, u] for b in body]; T = np.r_[T, ut + len(P0) + len(v)]; parts.append(len(P0) + len(v) + np.arange(len(u)))
        s.v = weave.simulate(s.v, s.q, pin, path or [s.v], s.rest, body, T, parts, still=still, move=move, calm=calm, **kw); return s
    def smooth(s, it, w=1.): s.v = lap(s.v, edges_of(s.q), w, it); return s
def cone(length, slope, n=240, rows=46, top=HIP, square=0., widen=None, wob=0., seed=3, bell=None):
    """a skirt cut from a ring of cloth: from the hips it opens by `slope` radians out from the vertical (.35 = an A-line, .8 = half a circle or more) and is `length` metres long there; the wider it is cut, the more folds.
    square = 1: cut from a square cloth, so that four corners hang down. widen = more cloth at a height: a function of the way down (0..1) that multiplies the width, bell = the slope as such a function, for a skirt that lies close and opens low down"""
    a = 2 * np.pi * np.arange(n) / n; d = np.c_[np.sin(a), -np.cos(a)]; zt = np.linspace(TOP, top, 8)[:-1]; X, F = [], []
    for z in zt: X.append(np.c_[AXIS + d * hullr(a, z)[:, None], np.full(n, z)])
    r0 = hullr(a, top); t = np.linspace(0, 1, rows); L = np.full(n, length)
    if square: b = a - np.pi / 4 * (square < 0); L = length * (1 + (1 / np.maximum(np.abs(np.cos(b)), np.abs(np.sin(b))) - 1) * abs(square))
    rng = np.random.default_rng(seed); wd = np.ones(rows) if widen is None else widen(t); w = sum(np.cos(k * a + rng.uniform(0, 6.3)) / k ** .5 for k in (2, 3, 5, 7, 9, 11)) * wob; F = list(X); R = list(X); s_, r, z = 0., r0.copy(), np.full(n, top)
    for i, q in enumerate(t):
        if i: k = bell(q) if bell else slope * ss(0, .22, q); st = L / (rows - 1); r = r + st * np.sin(k); z = z - st * np.cos(k)
        X.append(np.c_[AXIS + d * (r + w * q)[:, None], z + w * q * .5]); R.append(np.c_[AXIS + d * r[:, None], z]); F.append(np.c_[AXIS + d * (r * wd[i])[:, None], top - q * L])
    X, R, F = np.array(X), np.array(R), np.array(F)
    g = np.sqrt(np.r_[np.ones(7), wd] ** 2 - 1)[:, None] * np.linalg.norm(R[..., :2] - AXIS, axis=2) * np.pi / n; R[..., :2] += (d * np.where(np.arange(n) % 2, 1., -1.)[:, None]) * g[..., None]      # wider, but no longer: every other thread lies further in and further out
    return Net(X, R, F)
def held(s, rows=8): return (s.row < rows) * 1.
def crinkle(n, waves, rng):
    """so many small waves round a row of n points, 0..1: no two are equally wide or deep, as where a thread is pulled by hand"""
    e = np.r_[0, np.cumsum(rng.uniform(.5, 1.6, waves))]; e = e / e[-1] * n; x = np.arange(n); j = np.clip(np.searchsorted(e, x, "right") - 1, 0, waves - 1); return (.5 - .5 * np.cos(2 * np.pi * (x - e[j]) / (e[j + 1] - e[j]))) * rng.uniform(.35, 1.25, waves)[j]
def gathered(s, waves, h, down=.10, seed=5):
    """the start of gathers: small waves below the waist, uneven, so that the wider cloth has somewhere to go"""
    w = crinkle(s.n, waves, np.random.default_rng(seed)); d = s.v[:, :2] - AXIS; r = np.linalg.norm(d, axis=1); t = np.clip((s.row - 7) / s.m, 0, 1); k = h * ss(0, .06, t); s.v[:, :2] += d / r[:, None] * (k * np.tile(w, s.m))[:, None]; return s
def maxi(): s = gathered(cone(.676, .165, n=272, rows=64, widen=lambda t: 1 + .22 * ss(0, .05, t)), 42, .0085); d = np.clip((s.row - 7) / s.m, 0, 1) * .676; return s.fall(held(s), pull=.0014 * (.22 + .78 * np.exp(-d / .16)), calm=64, bend=(20., 46.), thick=.0050, gap=.007, rub=1., damp=3.).smooth(1)
def aline(): s = cone(.372, .34, n=240, rows=44, wob=.004, seed=5); return s.fall(held(s), room=.016, calm=80, bend=(5., 11.), thick=.007, gap=.007, rub=1., damp=3.).smooth(1)      # stiff denim: a few wide waves
def slit(s, at, wide=.0):
    """opens a skirt in front from `at` metres below the hips, `wide` radians to each side at the hem, so that there is room for a step: one column of points is there twice, joined again above the slit"""
    X, R, F = (q.reshape(s.m, s.n, 3) for q in (s.v, s.rest, s.flat)); X, R, F = (np.concatenate([q, q[:, :1]], 1) for q in (X, R, F)); up = (F[0, 0, 2] - F[:, 0, 2]) < at + TOP - HIP
    k = wide * ss(0, .5, np.clip((F[0, 0, 2] - F[:, 0, 2] - at - TOP + HIP) / max(HIP - at - F[-1, 0, 2], 1e-3), 0, 1)) * (1 - np.linspace(0, 1, s.n + 1)[None] * 2)[0][:, None]      # the edges go apart, and the cloth beside them follows
    for q in (X, R): x, y = q[..., 0] - AXIS[0], q[..., 1] - AXIS[1]; c_, s_ = np.cos(k.T), np.sin(k.T); q[..., 0], q[..., 1] = AXIS[0] + x * c_ - y * s_, AXIS[1] + x * s_ + y * c_
    N = Net(X, R, F, closed=False); m, n = N.m, N.n; f = np.arange(m * n); f[(np.where(up)[0] * n + n - 1)] = np.where(up)[0] * n
    q = f[N.q]; u = np.unique(q); k = -np.ones(m * n, int); k[u] = np.arange(len(u)); N.q = k[q]; N.v, N.rest, N.flat, N.arm = N.v[u], N.rest[u], N.flat[u], N.arm[u]; N.rows_ = (np.arange(m * n) // n)[u]; return N
STIFF = dict(calm=80, thick=.007, gap=.007, rub=1., damp=3.)
def long_denim():
    """a straight, long denim skirt, open in front from the knee down"""
    N = slit(cone(.640, .13, n=240, rows=66, wob=.004, seed=8), .344, .17); return N.fall((N.rows_ < 8) * 1., room=.012, bend=(6., 13.), **STIFF).smooth(1)
# David's sheet of twenty skirts (2026-12-24): his numbers beside the cuts that were added for it
FULLER = lambda k: lambda t: 1 + k * ss(0, .45, t)
def straight(): s = cone(.500, .10, n=232, rows=52, wob=.006, seed=9, widen=FULLER(.045)); return s.fall(held(s), room=.012, bend=(12., 28.), **STIFF).smooth(1)                 # 3 and 10: straight down to the middle of the calf
def knee(): s = cone(.372, .20, n=232, rows=38, wob=.005, seed=11, widen=FULLER(.03)); return s.fall(held(s), room=.014, bend=(8., 18.), **STIFF).smooth(1)                     # 4: a short A-line that ends at the knee
def midi(): s = cone(.505, .29, n=232, rows=52, wob=.006, seed=12); return s.fall(held(s), room=.014, bend=(7., 16.), **STIFF).smooth(1)                    # 9 and 17: an A-line to the middle of the calf
def hide_(): s = cone(.500, .42, n=232, rows=52, wob=.007, seed=13); return s.fall(held(s), room=.014, bend=(4., 9.), **STIFF).smooth(1)                    # 19: leather, wide and stiff: a few large waves
def flared(): s = cone(.668, .40, n=272, rows=64, wob=.007, seed=14); return s.fall(held(s), room=.012, calm=90, bend=(20., 44.), thick=.0055, gap=.007, rub=1., damp=3.).smooth(1)      # 13: smooth over the hips, deep folds from there
def satin(): s = cone(.560, 0., n=256, rows=60, wob=.003, seed=15, bell=lambda q: .06 + .46 * ss(.52, .92, q)); return s.fall(held(s), room=.010, calm=84, bend=(34., 80.), thick=.0045, gap=.006, rub=.7, damp=3.).smooth(1)      # 12: cut on the bias: close, and swinging out below the knee
def ribbed(): s = cone(.530, .02, n=208, rows=54, wob=.002, seed=16); return s.fall(held(s), room=.010, bend=(8., 18.), **STIFF).smooth(2)                   # 16: a knitted tube
def sweat(): s = cone(.440, .07, n=216, rows=46, wob=.008, seed=17, widen=FULLER(.06)); return s.fall(held(s), room=.012, bend=(14., 32.), **STIFF).smooth(1)                    # 18
def pencil(): N = slit(cone(.420, .02, n=216, rows=46, wob=.007, seed=18, widen=FULLER(.05)), .358, .05); return N.fall((N.rows_ < 8) * 1., room=.010, bend=(10., 22.), **STIFF).smooth(1)      # 20
def midpleat(): s = pleats(.500, count=22, rows=54, slope=.12); z = s.flat[:, 2]; return pressed(s.fall(held(s, 8), room=.004, pull=.0016 * (1 - .75 * ss(.68, .32, z)), calm=50, bend=(26., 60.), thick=.0030, gap=.006, rub=.6, damp=3., noise=.0001))      # 7 and 8
def plisse(count=66, rows=56, length=.660, deep=.0085):
    """11: sun-ray pleats: narrow ones like an accordion's, flat at the waist and deeper all the way down"""
    per = 6; n = count * per; a = 2 * np.pi * np.arange(n) / n; d = np.c_[np.sin(a), -np.cos(a)]; w = np.abs((np.arange(n) % per) / per * 2 - 1); dn = np.r_[np.linspace(TOP, HIP, 8), HIP - np.linspace(0, length, rows)[1:]]; X, F = [], []; rng = np.random.default_rng(4); wave = sum(np.cos(k * a + rng.uniform(0, 6.3)) / k for k in (3, 5, 8)) * .010
    for z in dn: q = max(0, HIP - z); r = hullr(a, z) + .150 * q + wave * q / length; X.append(np.c_[AXIS + d * (r + (w - .3) * (.0010 + deep * (q / length) ** .8))[:, None], np.full(n, z)]); F.append(np.c_[AXIS + d * r[:, None], np.full(n, z)])
    s = Net(np.array(X), None, np.array(F)); return s.fall(held(s, 8), room=.004, pull=.0012, calm=46, bend=(30., 70.), thick=.0025, gap=.006, rub=.6, damp=3., noise=.0001)
def pleats(length, count=22, deep=.62, n=None, rows=44, slope=.10, sew=.055, flat_=None, **kw):
    """knife pleats: the cloth is `1 + 2 deep` times as wide as the skirt and folded back on itself, sewn down at the top and pressed, so that it remembers its folds (`pull`) while it swings open below. flat_ = a function of the angle: how much of the pleat is left there (0 = a flat front, as on a kilt)"""
    per = 12; n = count * per; u = (np.arange(n) % per) / per; col = np.arange(n) // per; w = 2 * np.pi / count
    # one pleat seen from above: a wide outer fold, back under it, and forwards again. a = the angle, o = how far in
    k = np.array([0, .16, .34, .52, .70, .86, 1.0, .86, .72, .72, .86, .98]); o = np.array([0, 0, 0, 0, 0, .0, -.0010, -.0040, -.0062, -.0070, -.0076, -.0060]); i = np.arange(n) % per; ang = (col + k[i] * (1 + deep * .25)) * w; ins = o[i]
    g = np.ones(n) if flat_ is None else flat_((col + .5) * w); ang = ang * g + (col + u) * w * (1 - g); ins = ins * g; dn = np.r_[np.linspace(TOP, HIP, 8), HIP - np.linspace(0, length, rows)[1:]]; d = np.c_[np.sin(ang), -np.cos(ang)]; X, F = [], []; plan = np.r_[0, np.cumsum(np.hypot(np.diff(ang) * .16, np.diff(ins)))]; tot = plan[-1] + .012; pa = plan / tot * 2 * np.pi
    for z in dn: q = max(0, HIP - z); r = hullr(ang, z) + slope * q + .004; X.append(np.c_[AXIS + d * (r + ins * (1 + 1.6 * q / length))[:, None], np.full(n, z)]); F.append(np.c_[AXIS + np.c_[np.sin(pa), -np.cos(pa)] * (tot / (2 * np.pi)), np.full(n, z)])
    s = Net(np.array(X), None, np.array(F)); s.rest = s.v.copy(); return s
def pressed(s, to=20, it=8):
    """the pleats run straight where they leave the seam: every thread is evened out on its way down"""
    X = s.v.reshape(s.m, s.n, 3); k = (ss(5, 7, np.arange(s.m)) * ss(to, to - 8, np.arange(s.m)))[1:-1, None, None]
    for _ in range(it): X[1:-1] += k * (.5 * (X[:-2] + X[2:]) - X[1:-1])
    s.v = X.reshape(-1, 3); return s
def pleat(): s = pleats(.385); z = s.flat[:, 2]; return pressed(s.fall(held(s, 8), room=.004, pull=.0016 * (1 - .75 * ss(.70, .42, z)), calm=46, bend=(26., 60.), thick=.0030, gap=.006, rub=.6, damp=3., noise=.0001))
TIERS = (.165, .335, .505)      # how far below the hips the seams between the tiers are (also in SEWN, shade.ts)
def tiered(full=(1.10, 1.24, 1.34, 1.44), waves=(34, 44, 52, 60), high=(.005, .0085, .0095, .0105), length=.655, slope=.165, n=304, rows=70, hold=.0016, **kw):
    """a long skirt in four tiers sewn to one another: at every seam the next tier is wider (`full` = how much more cloth than the skirt is wide) and is gathered into it in so many `waves`, which gives it its fullness. The thread in the seam holds them (`hold`), so they stay many and shallow: left alone the cloth runs together in a few wide tubes through all the tiers, and that looks like putty"""
    t = np.linspace(0, 1, rows); d = t * length; g = np.ones(rows); prev = 1.; ats = (0., *TIERS)
    for at, w in zip(ats, full): g = np.where(d > at, prev + (w - prev) * ss(at, at + .020, d), g); prev = w
    s = cone(length, slope, n=n, rows=rows, widen=lambda q: g); rng = np.random.default_rng(6); dd = s.v[:, :2] - AXIS; r = np.linalg.norm(dd, axis=1); amp = np.zeros((rows + 7, n))
    for j, at in enumerate(ats): w = crinkle(n, waves[j], rng); end = ats[j + 1] if j < 3 else 9; amp[7:] += (ss(at, at + .035, d) * (1 - ss(end - .020, end + .1 * (j > 2), d)) * high[j])[:, None] * w
    s.v[:, :2] += dd / r[:, None] * amp.ravel()[:, None]; under = np.min([np.where(d >= at, d - at, 9) for at in ats], 0); return s.fall(held(s), room=.010, **{**dict(calm=60, pull=np.repeat(np.r_[np.ones(7), .35 + .65 * np.exp(-under / .06)], n) * hold, bend=(30., 70.), thick=.0040, gap=.007, rub=1., damp=3.), **kw})
def tiers4(): return tiered(full=(1.07, 1.16, 1.24, 1.32), waves=(30, 38, 46, 54), high=(.0045, .007, .008, .009), slope=.150, bend=(20., 48.), thick=.0045)      # 5: firmer cotton, less of it
# ---------- what is sewn on, and the pieces for build.py ----------
LOW = lambda p: p[:, 2] < .66
def sewn_(n, deep=.024, thick=.0030):
    """a skirt from the cache with an inside at its hem: the shell and the piece"""
    c = tucked(Shell("sk-" + n)); p = c.p(); hems = [l for l in c.rim(LOW)]; F = c.flat; p["uv"][:, 0] = np.min([edgedist(F, p["T"], l) for l in hems], 0).clip(0, .06) / .06; return c, glue(p, *[lining(p, l, deep, thick) for l in hems])
def front(r, x, z, lift=0.): o = np.c_[np.atleast_1d(x), np.full(np.size(z), -.6), np.atleast_1d(z)]; P, N, ok = r.hit(o, [0, 1., 0]); return P + N * lift, N
def copper(p): p["c"][:, :2] = [1., 0.]; return p
def bot_aline():
    """a denim skirt with copper buttons all the way down the front and two pockets behind"""
    from trousers import pockets
    c, p = sewn_("aline"); r = Rays((p["V"], p["T"])); P, N = front(r, np.zeros(9), np.linspace(.750, .455, 9), .0004); return glue(p, *pockets(p), *[copper(button(a, b, r=.0062, h=.0026, seg=18)) for a, b in zip(P, N)])
def bot_longdenim():
    from trousers import pockets
    c, p = sewn_("longdenim"); return glue(p, *pockets(p))
def bot_pleat(): return sewn_("pleat", .016)[1]
def back(c, n, span=.030):
    """how far back in a fold each place of a gathered skirt lies: 0 on top, 1 in the bottom, seen against its neighbours round the row (`span` = how much of the way round to each side). Shallow folds count less. The shader gives it the deeper tone of the cloth (GATHERED, shade.ts)"""
    r = np.linalg.norm(c.v[:, :2] - AXIS, axis=1).reshape(-1, n); w = max(2, int(span * n)); S = np.stack([np.roll(r, i, 1) for i in range(-w, w + 1)]); hi, lo = S.max(0), S.min(0); f = (hi - r) / np.maximum(hi - lo, .005)
    return (.25 * np.roll(f, 1, 1) + .5 * f + .25 * np.roll(f, -1, 1)).ravel()
def bot_tiered(n="tiered"):
    c, p = sewn_(n); p["uv"][:, 1] = 0; p["uv"][:len(c.v), 1] = back(c, 304); return p
def rope(P, r, **k): return tube(np.asarray(P), r, **k)
def round_(p):
    """a way to find places on a skirt: at(angle from the front, height, how far out from the cloth); every height must lie on the skirt"""
    r = Rays((p["V"], p["T"]))
    def at(a, z, lift): a, z = np.broadcast_arrays(np.asarray(a, float), z); d = np.c_[np.sin(a), -np.cos(a), 0 * a]; o = np.c_[AXIS + d[:, :2] * .6, z]; P, N, ok = r.hit(o, -d); return P + N * lift, N
    return at
def facing(V, T): f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); return T if f[:, 1].sum() < 0 else T[:, ::-1]
def overlap(at, a, zs, side=1, k=1.):
    """the edge of the cloth that lies on top where a skirt is wrapped: a strip as thick as the cloth, along the angles a, that goes over into it on the side `side`"""
    us = np.linspace(0, .11, 8); up = np.array([0., .0026, .0030, .0030, .0028, .0022, .0012, .0002]) * k; V = np.stack([at(a + side * u, zs, h)[0] for u, h in zip(us, up)], 1).reshape(-1, 3); return piece(V, facing(V, grid(len(zs), len(us))))
def buckle(at, a, z, w=.0170, h=.0135, bar=.0036, thick=.0024, lift=.0072):
    """a flat metal frame with rounded corners that stands straight on the cloth, and its pin: every point in one plane, so that nothing bends with the folds under it. w, h = half its size, bar = how broad the metal is"""
    C, n = (q[0] for q in at(np.array([a]), np.array([z]), lift)); n = unit(n * [1, 1, 0]); v = np.array([0, 0, 1.]); u = np.cross(v, n); u = u if u[0] > 0 else -u; t = np.linspace(0, 2 * np.pi, 48, endpoint=False); f = lambda q: np.sign(q) * np.abs(q) ** .42
    ring = lambda k, d: C + np.outer(f(np.cos(t)) * (w - k), u) + np.outer(f(np.sin(t)) * (h - k), v) + n * d; e = .0007
    V = np.stack([ring(0, -.001), ring(0, thick - e), ring(e, thick), ring(bar - e, thick), ring(bar, thick - e), ring(bar, -.001)], 1).reshape(-1, 3); T = grid(48, 6, True); g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (g @ n).sum() > 0 else T[:, ::-1]
    s = np.linspace(-1, 1, 9); P = C + np.outer(s * (w - bar * .4), u) + np.outer(np.full(9, thick * .9) + .0006 * (1 - s ** 2), n); return [piece(V, T, c=1., x=.15), rope(P, .0013, seg=8, c=1., x=.15)]
def belt(at, a, z, lo, hi, w=.0092, lift=.0060):
    """a strap of the skirt's own cloth, folded and pressed, whose far end is rounded"""
    n = 40; an = np.linspace(a + lo, a + hi, n); q = np.sqrt(np.clip(1 - np.clip((an - (a + hi - .055)) / .055, 0, 1) ** 2, .02, 1)); V = np.stack([at(an, z + h * q, l)[0] for h, l in ((-w, -.0012), (-w * .94, lift - .0008), (-w * .82, lift), (w * .82, lift), (w * .94, lift - .0008), (w, -.0012))], 1).reshape(-1, 3); return [piece(V, facing(V, grid(n, 6)), ao=np.tile([.45, .72, .96, .96, .72, .45], n))]
def bot_wrap():
    """wrapped over to one side and held by a strap with a buckle, low enough to be seen under every top"""
    c, p = sewn_("straight"); at = round_(p); zs = np.linspace(.862, c.v[c.rim(LOW)[0], 2].max() + .001, 96); return glue(p, overlap(at, .50 + .10 * ss(.40, .80, zs), zs, -1, 1.2), *belt(at, .56, .694, -.13, .30), *buckle(at, .60, .694))
def bot_cargoskirt():
    from trousers import side_pocket, pockets
    c, p = sewn_("straight"); return glue(p, *[side_pocket(p, s, z0=.470, z1=.612, y0=-.062, y1=.032, flat=True) for s in (1, -1)], *pockets(p))
def bot_chinoskirt():
    from trousers import pockets
    c, p = sewn_("knee"); return glue(p, *pockets(p))
def bot_cordskirt():
    """buttons all the way down the front, and pockets behind"""
    from trousers import pockets
    c, p = sewn_("midi"); r = Rays((p["V"], p["T"])); P, N = front(r, np.zeros(9), np.linspace(.744, .330, 9), .0006); return glue(p, *pockets(p), *[copper(button(a, b, r=.0062, h=.0026, seg=18)) for a, b in zip(P, N)])
def simple(n, deep=.024): return lambda: sewn_(n, deep)[1]

LEGS, FREE = ["legs"], []
W, W2 = dict(stuff="flannel", worn=1.), dict(worn=1.)
PIECES = [      # seam: z 4 on cloth and z 2 on denim, corduroy and prints = a skirt, whose threads run round the whole of it; y = what is sewn or printed on it (shade.ts). The numbers are those of David's sheet
    ("bot-longdenim", bot_longdenim, "denim", LEGS, dict(hang=.12, seam=[0, 0, 2], stride=.45, **W2)),                                      # 1
    ("bot-aline", bot_aline, "denim", FREE, dict(hang=.10, seam=[0, 0, 2], stride=.75, **W2)),                                              # 2
    ("bot-cargoskirt", bot_cargoskirt, "cloth", FREE, dict(hang=.12, seam=[.016, -3, 4], stride=.45, stuff="canvas", **W2)),                # 3
    ("bot-chinoskirt", bot_chinoskirt, "cloth", FREE, dict(hang=.10, seam=[.018, -3, 4], stride=.65, stuff="drill", **W2)),                 # 4
    ("bot-tiers", lambda: bot_tiered("tiers4"), "cloth", LEGS, dict(hang=.12, seam=[.012, -1, 4], stride=.55, stuff="crinkle", worn=1.)),    # 5
    ("bot-pleat", bot_pleat, "cloth", FREE, dict(hang=.10, seam=[.012, 0, 4], stride=.75, **W)),                                            # 6
    ("bot-midpleat", simple("midpleat", .016), "cloth", FREE, dict(hang=.11, seam=[.012, 0, 4], stride=.60, **W)),                          # 8
    ("bot-tartan", None, "print", FREE, dict(of="bot-midpleat", seam=[0, 7, 2], stride=.60, stuff="flannel")),                              # 7
    ("bot-cordskirt", bot_cordskirt, "cord", FREE, dict(hang=.11, seam=[.016, 0, 2], stride=.60, worn=1.)),                                # 17
    ("bot-tweed", simple("midi"), "print", FREE, dict(hang=.11, seam=[.022, 8, 2], stride=.60, **W)),                                       # 9
    ("bot-wrap", bot_wrap, "cloth", FREE, dict(hang=.12, seam=[.020, 0, 4], stride=.45, **W)),                                              # 10
    ("bot-plisse", simple("plisse", .010), "cloth", LEGS, dict(hang=.12, seam=[.005, 0, 4], stride=.55, stuff="chiffon", worn=1.)),        # 11
    ("bot-satin", simple("satin", .012), "cloth", FREE, dict(hang=.12, seam=[.006, 0, 4], stride=.50, stuff="sateen", worn=1.)),            # 12
    ("bot-flared", simple("flared"), "cloth", LEGS, dict(hang=.12, seam=[.020, 0, 4], stride=.55, **W)),                                    # 13
    ("bot-tiered", bot_tiered, "cloth", LEGS, dict(hang=.12, seam=[.010, -1, 4], stride=.55, stuff="crinkle", worn=1.)),                     # 15 (14 is bot-maxi, build.py)
    ("bot-ribskirt", simple("ribbed"), "cloth", FREE, dict(hang=.12, seam=[.014, 0, 4], stride=.45, stuff="ribbed", worn=1.)),             # 16
    ("bot-sweatskirt", simple("sweat"), "cloth", FREE, dict(hang=.11, seam=[.018, -6, 4], stride=.55, stuff="sweat")),           # 18
    ("bot-leatherskirt", simple("hide"), "cloth", FREE, dict(hang=.11, seam=[.018, -4, 4], stride=.60, stuff="leather", worn=1.)),         # 19
    ("bot-pencil", simple("pencil", .016), "cloth", FREE, dict(hang=.11, seam=[0, -5, 4], stride=.45, stuff="suiting")),            # 20
]

ALL = dict(maxi=maxi, aline=aline, longdenim=long_denim, pleat=pleat, tiered=tiered, tiers4=tiers4, straight=straight, knee=knee, midi=midi, hide=hide_, flared=flared, satin=satin, ribbed=ribbed, sweat=sweat, pencil=pencil, midpleat=midpleat, plisse=plisse)
if __name__ == "__main__":
    import time
    for n in sys.argv[1:] or ALL: t = time.time(); c = ALL[n](); keep("sk-" + n, c); L = c.v[-240:, 2]; print(n, len(c.v), "points, hem", L.min().round(3), L.mean().round(3), L.max().round(3), f"{time.time() - t:.0f}s", flush=True)
