"""the bodices of the dresses, cut larger than the body and let fall in the cloth simulation (tailor.py), like the approved T-shirt and hoodie:
roomy, a little longer than the body so that it blouses over the waist band, and short sleeves that stand off the arm. python3 dressfall.py [name] keeps cache/<name>.npz"""
import sys
import weave
from clothes import *
from tailor import top, keep, girth, coatline, AX, OVAL, JERSEY
T0 = quads2tris(P0, Q)
POPLIN = dict(thick=.0030, bend=(24., 46.), rub=2., damp=4.)          # a woven cotton: a little stiffer than jersey, so fewer and larger folds
ALL = {"bodice": lambda: top(fine=1, hem=.800, sleeve=.190, oval=OVAL, ease=.022, drop=.010, belly=.0, long=.0, crook=.0, arm=(.066, .064, .063), cuff=0, waist=.012, **POPLIN)}
def tube(low, gap, flare, hem=.80, n=120):
    """what the lower part of a dress falls over: a smooth form round hips and legs, so that it never hangs in between them"""
    f = coatline(hem, low, gap, flare); a = np.linspace(-np.pi, np.pi, n, endpoint=False); p = rows_([np.c_[AX + np.c_[np.sin(a), -np.cos(a)] * f(a, np.full(n, z))[:, None], np.full(n, z)] for z in np.linspace(hem, low - .03, 40)]); return p["V"], p["T"]
UPPER = ARM & (along(P0) < .27)          # the upper arms: hands beside the skirt are left out, or they would push it in
def fallen(v, q, pin, rest, over, **kw):
    """the net falls in the figure's own pose, over the trunk, the upper arms and the form `over`: nothing moves, so nothing gets caught under the arms"""
    tr, up = ~ARM[T0].any(1), UPPER[T0].all(1); n = len(P0); return weave.simulate(v, q, pin, [v], rest, np.r_[P0, over[0]], np.r_[T0[tr], T0[up], over[1] + n], [np.unique(T0[tr]), np.unique(T0[up]), n + np.arange(len(over[0]))], still=0, move=0, **kw)
def longer(low, gap, flare, form, free=(1.00, 1.13), wide=.28, crease=.12, base="tee", sleeve=.170, **kw):
    """a dress in one piece: the T-shirt goes on below its hem down to `low`, `gap` outside hips and legs and `flare` wider at the edge, cut in one straight line from under the arms. Then it falls anew.
    wide = how much wider it is cut at the sides (that is where the folds come, the middle stays calm), crease = how much longer the sleeves are cut than they are worn: they lie in soft creases round the arm"""
    c = neckline(calm(loose(Shell(base)), sleeve)); L = np.array(c.rim(HEMSIDE)[0]); m, n0 = len(L), len(c.v); hem = c.v[L, 2].mean(); K = round((hem - low) / .0095); far = coatline(hem, low, gap, flare); ang = lambda V: np.arctan2(V[:, 0] - AX[0], AX[1] - V[:, 1])
    top_ = girth(c, ~c.arm, 1.06); line = lambda a, z: (lambda u: top_(a) * (1 - u) + far(a, np.full(len(a), low)) * u)(np.clip((1.06 - z) / (1.06 - low), 0, 1))
    b = ~c.arm & (c.v[:, 2] < 1.06); e = c.v[b]; D = e[:, :2] - AX; r = np.hypot(*D.T); c.v[b, :2] = AX + D * (1 + ss(1.06, .90, e[:, 2]) * (np.maximum(r, line(ang(e), e[:, 2])) / r - 1))[:, None]; P = c.v[L]; d = P[:, :2] - AX; r0, a = np.hypot(*d.T), ang(P); d = d / r0[:, None]; X = []
    for u in np.arange(1, K + 1) / K: z = P[:, 2] + (low - P[:, 2]) * u; r = np.maximum(line(a, z), r0 * (1 - ss(0, .35, u))); X.append(np.c_[AX + d * r[:, None], z])
    row = np.r_[L, n0 + np.arange(K * m)].reshape(K + 1, m); nx = np.roll(row, -1, 1); q = np.stack([row[:-1], nx[:-1], nx[1:], row[1:]], -1).reshape(-1, 4); v = np.r_[c.v, np.concatenate(X)]; f = np.cross(v[q[:, 1]] - v[q[:, 0]], v[q[:, 3]] - v[q[:, 0]]); q = q if (f[:, :2] * (v[q[:, 0]][:, :2] - AX)).sum() > 0 else q[:, ::-1]
    arm = np.r_[c.arm, np.zeros(K * m, bool)]; q = np.r_[c.q, q]; flat = np.r_[c.flat, np.concatenate(X)]; k = (ss(1.06, .95, v[:, 2]) * ~arm)[:, None]; flat = flat * (1 - k) + v * k; rest = v.copy(); b = ~arm; rest[b, :2] = AX + (v[b, :2] - AX) * (1 + wide * (.30 * (np.cos(ang(v[b])) > 0) + .70 * np.sin(ang(v[b])) ** 2) * ss(1.12, .66, v[b, 2]))[:, None]
    s_ = np.where(v[:, 0] < 0, -1, 1)[:, None] * [1, 0, 0] + [0, 1, 1]; t = along(v) * arm; end = t.max(); rest += ARMD * s_ * (crease * np.clip(t - .045, 0, end - .030 - .045))[:, None]; ends = np.zeros(len(v), bool); ends[np.concatenate([c.rim(side(k))[0] for k in (1, -1)])] = True
    pin = np.where(np.where(arm, t < .030, v[:, 2] > free[1]) | ends | (t > end - .016), 1., 0.); x = fallen(v, q, pin, rest, tube(*form), **kw)
    k = np.where(arm, ss(.030, .055, t), ss(free[1], free[0], v[:, 2]))[:, None]; c.v, c.q, c.arm, c.flat = v * (1 - k) + x * k, q, arm, flat; c.smooth_(24, np.exp(-((c.v[:, 2] - hem) / .035) ** 2) * ~arm); c.smooth_(30, ss(.10, .04, np.abs(c.v[:, 0])) * (c.v[:, 1] > .03) * ss(.52, .60, c.v[:, 2]) * ss(.95, .85, c.v[:, 2])); G = c.v[row]; d = G[..., :2] - AX; r = np.hypot(d[..., 0], d[..., 1])
    calm_ = gaussian_filter1d(gaussian_filter1d(r, m / 11, axis=1, mode="wrap"), 2., axis=0, mode="nearest"); w = ss(.150, .080, np.abs(G[..., 0])) * ss(.0, .05, G[..., 1]) * ss(0, 11, np.arange(K + 1))[:, None]; G[..., :2] = AX + d * (1 + w * (calm_ / r - 1))[..., None]; c.v[row] = G; return evened(c, row[-1], 6)          # calm in the middle of the back: no fold there
ALL["teedress"] = lambda: longer(.470, .016, .024, (.470, .0, .006), calm=60, **JERSEY)          # no. 3 on David's sheet: a T-shirt down to the knee
def gathered(ring, low, flare, full, form, n=300, step=.0085, seed=1, soft=3.4, **kw):
    """one tier of a gathered skirt: a strip `full` times as wide as the edge it is sewn to (`ring`, round the axis), held there and left to fall down to `low`. The cloth that is too much makes the folds:
    small gathers just under the seam, which open into broad, soft ones further down (`soft` = how much they are rounded, in columns)"""
    R0 = on(ring, n); a = np.linspace(-np.pi, np.pi, n, endpoint=False); D = np.c_[np.sin(a), -np.cos(a)]; r0 = np.hypot(*(R0[:, :2] - AX).T); z0 = R0[:, 2]; K = round((z0.mean() - low) / step); rng = np.random.default_rng(seed)
    wave = lambda m: (lambda q: q / q[-1] * 2 * np.pi * m)(np.cumsum(np.interp(np.arange(n), np.linspace(0, n, m + 1), np.r_[(lambda u: np.r_[u, u[:1]])(rng.uniform(.45, 1.55, m))]))); big, small = wave(17), wave(46); X, F = [], []; r_ = r0.mean() * full
    for k in range(K + 1): u = k / K; z = z0 + (low - z0) * u; X.append(np.c_[AX + D * (r0 + flare * u + (.006 * np.sin(big) + .001 * np.sin(small)) * min(1, k / 3))[:, None], z]); F.append(np.c_[AX + D * (r_ + .4 * flare * u), z])
    v, rest = np.concatenate(X), np.concatenate(F); i, j = np.meshgrid(np.arange(K), np.arange(n), indexing="ij"); i, j = i.ravel(), j.ravel(); f = lambda i, j: i * n + j % n; q = np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]
    pin = np.zeros(len(v)); pin[:n] = 1; v = fallen(v, q, pin, rest, tube(*form, hem=max(.80, z0.max())), **kw); G = v.reshape(K + 1, n, 3); top = G[0].copy(); G = gaussian_filter1d(gaussian_filter1d(G, soft, axis=1, mode="wrap"), 1., axis=0, mode="nearest"); u = np.arange(K + 1) * step
    G += (D[None] @ np.c_[np.eye(2), [0, 0]]) * (.0021 * np.sin(small + .6 * np.sin(3 * a))[None] * (ss(0, .006, u) * np.exp(-(u / .024) ** 1.5))[:, None])[..., None]; G[0] = top; return G.reshape(-1, 3), q, K + 1, n
def on(ring, n):
    """a ring of points round the axis as n points at even angles"""
    d = ring[:, :2] - AX; a = np.arctan2(d[:, 0], -d[:, 1]); o = np.argsort(a); t = np.linspace(-np.pi, np.pi, n, endpoint=False); r, z = (np.interp(t, a[o], w[o], period=2 * np.pi) for w in (np.hypot(*d.T), ring[:, 2])); return np.c_[AX + np.c_[np.sin(t), -np.cos(t)] * r[:, None], z]
def crest(R):
    """an even line along the tops of the folds of an edge: a seam there doesn't draw the cloth in, so the dress goes on in one slope"""
    d = R[:, :2] - AX; r = np.hypot(*d.T); k = gaussian_filter1d(maximum_filter1d(r, 21, mode="wrap"), 14, mode="wrap") - .0015; return np.c_[AX + d * (k / r)[:, None], relaxed(R.copy(), 300)[:, 2]]
def tiers(name, seams, flares, fulls, form, **kw):
    """the tiers of a dress, each hanging from the hem of the one above; kept as cache/<name>.npz"""
    c = Shell("fluttertop"); ring = relaxed(loopat(c.p(), seams[0], 200), 4); out = {}
    for k, (lo, fl, fu) in enumerate(zip(seams[1:], flares, fulls)):
        v, q, m, n = gathered(ring, lo, fl, fu, form, seed=k + 3, **kw)
        if k < len(flares) - 1: G = v.reshape(m, n, 3); e = crest(G[-1]); G += (e - G[-1])[None] * ss(.016, 0, (G[:, :, 2] - e[:, 2]).mean(1))[:, None, None]; v = G.reshape(-1, 3)          # its lower edge is sewn to the next one, so it runs even too
        out[f"v{k}"] = v.astype(np.float32); out[f"s{k}"] = np.array([m, n]); ring = crest(v[-n:])          # the next one is sewn to an even line, so its gathers start anew
        print(name, k, np.hypot(*(ring[:, :2] - AX).T).mean().round(3), flush=True)
    np.savez_compressed(os.path.join(CACHE, name + ".npz"), **out)
def scoop(c, front, side_, back):
    """a wider neck: the edge moves this many metres down over the chest, out on the shoulders and down at the nape, measured along the cloth"""
    P = c.v[c.rim(NECKSIDE)[0]]; a = np.arctan2(P[:, 0], NC[1] - P[:, 1]); D = np.where(np.cos(a) > 0, side_ + (front - side_) * np.maximum(np.cos(a), 0) ** 1.6, side_ + (back - side_) * np.maximum(-np.cos(a), 0) ** 1.6)
    d, i = cKDTree(P).query(c.v); c.cut((d > D[i] * .8) | c.arm | (c.v[:, 2] < 1.15)); L = np.array(c.rim(NECKSIDE)[0]); d, i = cKDTree(P).query(c.v[L]); Q = P[i] + (c.v[L] - P[i]) / d[:, None] * D[i][:, None]; h = skin(c.v[L])[1]
    for _ in range(4): Q = relaxed(Q, 6); n, g = skin(Q); Q = Q + n * (np.maximum(h, .0065) - g)[:, None]
    return fitted(c, L, Q, .030)
def fluttertop(wide=.62, ripple=.014, gather=.0022, roomy=.12, long=.025, low=.905, **kw):
    """the top of no. 2: the T-shirt with a wide neck, and sleeves cut much too wide: gathered where they are sewn on, open like a bell in soft waves (`ripple`) at the edge. They fall over the upper arm.
    roomy, long = how much wider and longer than it is worn the bodice is cut under the arms (mostly at the sides), down to the seam at `low`: soft folds, calm in the middle"""
    c = scoop(neckline(calm(loose(Shell("tee")), .170)), .024, .014, .006); s_ = np.where(c.v[:, 0] < 0, -1, 1)[:, None] * [1, 0, 0] + [0, 1, 1]; P = c.v * s_; t = along(P); mid = SHOULDER + t[:, None] * ARMD; d = P - mid; r = np.linalg.norm(d, axis=1); u = d / np.maximum(r, 1e-6)[:, None]
    e1 = unit(np.array([ARMD[2], 0, -ARMD[0]])); e1 = e1 if e1[0] > 0 else -e1; e2 = np.cross(ARMD, e1); a = np.arctan2(u @ e2, u @ e1); free = ss(-.85, .0, u @ e1) * c.arm          # e1 points away from the body: under the arm there is no room
    k = ss(.030, .165, t) * free; v = c.v + u * s_ * (k * (wide * r + ripple * np.cos(6 * a + .8 * np.sin(2 * a + .6))) + gather * free * ss(.026, .040, t) * np.exp(-((t - .040) / .045) ** 2 * (t > .040)) * np.cos(15 * a + np.sin(3 * a)))[:, None]; rest = v + 0; pin = np.where(c.arm & (t > .034) & (free > .30), 0., 1.)
    b = ~c.arm; z = c.v[:, 2]; d2 = c.v[:, :2] - AX; sn = d2[:, 0] ** 2 / (d2 ** 2).sum(1); m_ = ss(1.13, 1.05, z); rest[b, :2] = (AX + d2 * (1 + roomy * (.35 + .65 * sn) * m_)[:, None])[b]; rest[b, 2] = (z - long * (.35 + .65 * sn) * np.clip(1.10 - z, 0, None))[b]; hold = b & (z > low + .010) & (z < 1.12); pin[hold] = 0
    x = fallen(v, c.q, pin, rest, tube(.60, 0, 0), **kw); w = (c.arm * ss(.034, .050, t) + b * ss(1.12, 1.09, z) * ss(low + .008, low + .016, z))[:, None]; c.v = v * (1 - w) + x * w; c.smooth_(3, w[:, 0]); [evened(c, c.rim(side(q))[0], 5, .012) for q in (1, -1)]; return c
ALL["fluttertop"] = lambda: fluttertop(calm=50, **{**POPLIN, "bend": (14., 30.)})
TIERS = {"tiered": lambda: tiers("tiered", (.925, .765, .605, .440), (.036, .044, .068), (1.26, 1.32, 1.46), (.44, .0, .060), calm=45, sub=16, **{**POPLIN, "bend": (12., 26.)})}          # no. 2 on David's sheet
if __name__ == "__main__":
    for n in [n for n in sys.argv[1:] or ALL if n in ALL]: c = ALL[n](); keep(n, c); print(n, len(c.v), "points", flush=True)
    for n in [n for n in sys.argv[1:] or TIERS if n in TIERS]: TIERS[n]()          # they hang from a top that is already in the cache
