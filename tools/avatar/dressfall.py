"""the bodices of the dresses, cut larger than the body and let fall in the cloth simulation (tailor.py), like the approved T-shirt and hoodie:
roomy, a little longer than the body so that it blouses over the waist band, and short sleeves that stand off the arm. python3 dressfall.py [name] keeps cache/<name>.npz"""
import sys
import weave
from clothes import *
from tailor import top, keep, girth, coatline, AX, OVAL, KNIT, FLEECE
T0 = quads2tris(P0, Q)
JERSEY = dict(thick=.0032, bend=(20., 40.), rub=2., damp=4.)
POPLIN = dict(thick=.0030, bend=(24., 46.), rub=2., damp=4.)          # a woven cotton: a little stiffer than jersey, so fewer and larger folds
ALL = {"bodice": lambda: top(fine=1, hem=.800, sleeve=.190, oval=OVAL, ease=.022, drop=.010, belly=.0, long=.0, crook=.0, arm=(.066, .064, .063), cuff=0, waist=.012, **POPLIN)}
def tube(low, gap, flare, hem=.80, n=120):
    """what the lower part of a dress falls over: a smooth form round hips and legs, so that it never hangs in between them"""
    f = coatline(hem, low, gap, flare); a = np.linspace(-np.pi, np.pi, n, endpoint=False); p = rows_([np.c_[AX + np.c_[np.sin(a), -np.cos(a)] * f(a, np.full(n, z))[:, None], np.full(n, z)] for z in np.linspace(hem, low - .03, 40)]); return p["V"], p["T"]
UPPER = ARM & (along(P0) < .27)          # the upper arms: hands beside the skirt are left out, or they would push it in
def fallen(v, q, pin, rest, over, arms=UPPER, **kw):
    """the net falls in the figure's own pose, over the trunk, the upper arms (or the whole ones, `arms`) and the form `over`: nothing moves, so nothing gets caught under the arms"""
    tr, up = ~ARM[T0].any(1), arms[T0].all(1); n = len(P0); return weave.simulate(v, q, pin, [v], rest, np.r_[P0, over[0]], np.r_[T0[tr], T0[up], over[1] + n], [np.unique(T0[tr]), np.unique(T0[up]), n + np.arange(len(over[0]))], still=0, move=0, **kw)
def belled(c, wide):
    """the sleeves wider towards the edge, but not under the arm, where there is no room"""
    s_ = np.where(c.v[:, 0] < 0, -1, 1)[:, None] * [1, 0, 0] + [0, 1, 1]; P = c.v * s_; t = along(P); d = P - (SHOULDER + t[:, None] * ARMD); e1 = unit(np.array([ARMD[2], 0, -ARMD[0]])); e1 = e1 if e1[0] > 0 else -e1; return c.v + d * s_ * (wide * ss(.02, .17, t) * ss(-.85, .0, unit(d) @ e1) * c.arm)[:, None]
def longer(low, gap, flare, form, free=(1.00, 1.13), wide=.28, crease=.12, base="tee", sleeve=.170, bell=.0, still=.0, held=False, **kw):
    """a dress in one piece: the T-shirt goes on below its hem down to `low`, `gap` outside hips and legs and `flare` wider at the edge, cut in one straight line from under the arms. Then it falls anew.
    wide = how much wider it is cut at the sides (that is where the folds come, the middle stays calm), crease = how much longer the sleeves are cut than they are worn: they lie in soft creases round the arm,
    bell = how much wider the sleeves are at the edge, still = how much of the folds is taken away again (0..1): thin jersey hangs nearly plain, held = the sleeves stay as they are (long ones have their folds already)"""
    c = neckline(calm(loose(Shell(base)), sleeve)); c.v = belled(c, bell); L = np.array(c.rim(HEMSIDE)[0]); m, n0 = len(L), len(c.v); hem = c.v[L, 2].mean(); K = round((hem - low) / .0095); far = coatline(hem, low, gap, flare); ang = lambda V: np.arctan2(V[:, 0] - AX[0], AX[1] - V[:, 1])
    top_ = girth(c, ~c.arm, 1.06); line = lambda a, z: (lambda u: top_(a) * (1 - u) + far(a, np.full(len(a), low)) * u)(np.clip((1.06 - z) / (1.06 - low), 0, 1))
    b = ~c.arm & (c.v[:, 2] < 1.06); e = c.v[b]; D = e[:, :2] - AX; r = np.hypot(*D.T); c.v[b, :2] = AX + D * (1 + ss(1.06, .90, e[:, 2]) * (np.maximum(r, line(ang(e), e[:, 2])) / r - 1))[:, None]; P = c.v[L]; d = P[:, :2] - AX; r0, a = np.hypot(*d.T), ang(P); d = d / r0[:, None]; X = []
    for u in np.arange(1, K + 1) / K: z = P[:, 2] + (low - P[:, 2]) * u; r = np.maximum(line(a, z), r0 * (1 - ss(0, .35, u))); X.append(np.c_[AX + d * r[:, None], z])
    row = np.r_[L, n0 + np.arange(K * m)].reshape(K + 1, m); nx = np.roll(row, -1, 1); q = np.stack([row[:-1], nx[:-1], nx[1:], row[1:]], -1).reshape(-1, 4); v = np.r_[c.v, np.concatenate(X)]; f = np.cross(v[q[:, 1]] - v[q[:, 0]], v[q[:, 3]] - v[q[:, 0]]); q = q if (f[:, :2] * (v[q[:, 0]][:, :2] - AX)).sum() > 0 else q[:, ::-1]
    arm = np.r_[c.arm, np.zeros(K * m, bool)]; q = np.r_[c.q, q]; fl = c.flat[L]; flat = np.r_[c.flat, np.concatenate([np.c_[fl[:, :2], fl[:, 2] + (low - fl[:, 2]) * u] for u in np.arange(1, K + 1) / K])]; rest = v.copy(); b = ~arm; rest[b, :2] = AX + (v[b, :2] - AX) * (1 + wide * (.30 * (np.cos(ang(v[b])) > 0) + .70 * np.sin(ang(v[b])) ** 2) * ss(1.12, .66, v[b, 2]))[:, None]
    s_ = np.where(v[:, 0] < 0, -1, 1)[:, None] * [1, 0, 0] + [0, 1, 1]; t = along(v) * arm; end = t.max(); rest += ARMD * s_ * (crease * np.clip(t - .045, 0, end - .030 - .045) * (not held))[:, None]; ends = np.zeros(len(v), bool); ends[np.concatenate([c.rim(side(k))[0] for k in (1, -1)])] = True
    pin = np.where(np.where(arm, (t < .030) | held, v[:, 2] > free[1]) | ends | (t > end - .016), 1., 0.); x = fallen(v, q, pin, rest, tube(*form), **kw)
    k = np.where(arm, ss(.030, .055, t) * (not held), ss(free[1], free[0], v[:, 2]))[:, None]; c.v, c.q, c.arm, c.flat = v * (1 - k) + x * k, q, arm, flat; c.smooth_(24, np.exp(-((c.v[:, 2] - hem) / .035) ** 2) * ~arm + np.exp(-((t - .045) / .02) ** 2) * arm * (not held)); c.smooth_(30, ss(.10, .04, np.abs(c.v[:, 0])) * (c.v[:, 1] > .03) * ss(.52, .60, c.v[:, 2]) * ss(.95, .85, c.v[:, 2])); G = c.v[row]; d = G[..., :2] - AX; r = np.hypot(d[..., 0], d[..., 1])
    calm_ = gaussian_filter1d(gaussian_filter1d(r, m / 11, axis=1, mode="wrap"), 2., axis=0, mode="nearest"); w = np.maximum(still, ss(.150, .080, np.abs(G[..., 0])) * ss(.0, .05, G[..., 1])) * ss(0, 11, np.arange(K + 1))[:, None]; G[..., :2] = AX + d * (1 + w * (calm_ / r - 1))[..., None]; c.v[row] = G; c = evened(c, row[-1], 6); k = (ss(1.06, .95, c.v[:, 2]) * ~arm)[:, None]; c.flat = c.flat * (1 - k) + c.v * k; return c          # calm in the middle of the back: no fold there
ALL["teedress"] = lambda: longer(.470, .016, .024, (.470, .0, .006), wide=.06, crease=.02, bell=.24, still=.5, calm=60, **JERSEY)          # no. 3 on David's sheet: a T-shirt down to the knee
LONG = dict(sleeve=.392, held=True, base="longtee")
ALL["shirtdress"] = lambda: longer(.505, .018, .030, (.505, .0, .010), wide=.10, still=.25, calm=50, **LONG, **POPLIN)          # no. 9: a loose shirt down to the knee
ALL["longshirt"] = lambda: longer(.315, .030, .070, (.315, .022, .050), wide=.06, still=.85, calm=50, **LONG, **POPLIN)          # no. 15: wide at the hem, falls in long folds
ALL["jumperdress"] = lambda: longer(.520, .034, .010, (.520, .012, .004), wide=.05, still=.45, calm=50, base="sweater", sleeve=.388, held=True, **KNIT)          # nos 6 and 10: a long, heavy jumper
ALL["hoodiedress"] = lambda: longer(.540, .024, .012, (.540, .004, .004), wide=.08, still=.25, calm=50, base="hoodie", sleeve=.376, held=True, **FLEECE)          # no. 8
def panelled(ring, low, flare, deep=.013, n=300, step=.0105, folds=11, seed=1, last=False):
    """one tier of a gathered skirt, sewn to `ring` and hanging down to `low`, `flare` wider there. It falls in broad, flat folds, as thin cotton does: panels that stand out and panels that lie back, with a rather clear edge between them, no two alike.
    -> points, rows, columns, and how far back each point lies (0..1), which gets the cloth's second, deeper tone (`gauze` in fabric.ts). The small tight pleats under the seam are drawn there too"""
    R0 = on(ring, n); a = np.linspace(-np.pi, np.pi, n, endpoint=False); D = np.c_[np.sin(a), -np.cos(a)]; r0 = np.hypot(*(R0[:, :2] - AX).T); z0 = R0[:, 2]; K = round((z0.mean() - low) / step); rng = np.random.default_rng(seed); u = np.arange(K + 1)[:, None] / K
    w = rng.uniform(.75, 1.25, folds); edge = np.r_[0, np.cumsum(w)] / w.sum() * 2 * np.pi - np.pi + rng.uniform(0, .3); out = rng.uniform(.52, .68, folds); turn = rng.uniform(-.045, .045, folds + 1); turn[-1] = turn[0]; full = rng.uniform(.75, 1.15, folds); begin = rng.uniform(-.04, .12, folds); S = np.zeros((K + 1, n))
    for f in range(folds):
        e0 = edge[f] + turn[f] * u; e1 = edge[f + 1] + turn[f + 1] * u; q = (a[None] - e0) % (2 * np.pi) / (e1 - e0); hard, soft = .055, .13; lie = ss(out[f] - hard, out[f] + hard, q) * ss(1 + soft * .3, 1 - soft, q) * (q <= 1.05)          # one side of the fold turns sharply, the other one softly
        S = np.maximum(S, lie * full[f] * ss(begin[f] - .05, begin[f] + .24, u))
    S = np.clip(gaussian_filter1d(S, .8, axis=1, mode="wrap"), 0, 1); d = deep * ss(.0, .55, u) * (1 if last else 1 - ss(.80, 1, u)); r = r0[None] + flare * (u ** .85) + .0035 * np.sin(np.pi * np.clip(u / .35, 0, 1)) + d * (.42 - S)
    z = z0[None] + (low - z0[None]) * u + (.004 * (S - .4) * ss(.6, 1, u) if last else 0); G = np.stack([AX[0] + D[None, :, 0] * r, AX[1] + D[None, :, 1] * r, z * np.ones_like(r)], -1); return G.reshape(-1, 3), K + 1, n, S.ravel()
def on(ring, n):
    """a ring of points round the axis as n points at even angles"""
    d = ring[:, :2] - AX; a = np.arctan2(d[:, 0], -d[:, 1]); o = np.argsort(a); t = np.linspace(-np.pi, np.pi, n, endpoint=False); r, z = (np.interp(t, a[o], w[o], period=2 * np.pi) for w in (np.hypot(*d.T), ring[:, 2])); return np.c_[AX + np.c_[np.sin(t), -np.cos(t)] * r[:, None], z]
def crest(R):
    """an even line along the tops of the folds of an edge: a seam there doesn't draw the cloth in, so the dress goes on in one slope"""
    d = R[:, :2] - AX; r = np.hypot(*d.T); k = gaussian_filter1d(maximum_filter1d(r, 21, mode="wrap"), 14, mode="wrap") - .0015; return np.c_[AX + d * (k / r)[:, None], relaxed(R.copy(), 300)[:, 2]]
def tiers(name, seams, flares, **kw):
    """the tiers of a dress, each hanging from the hem of the one above; kept as cache/<name>.npz"""
    c = Shell("fluttertop"); ring = relaxed(loopat(c.p(), seams[0], 200), 4); out = {}
    for k, (lo, fl) in enumerate(zip(seams[1:], flares)):
        v, m, n, back = panelled(ring, lo, fl, seed=k + 3, last=k == len(flares) - 1, **kw); out[f"v{k}"] = v.astype(np.float32); out[f"s{k}"] = np.array([m, n]); out[f"b{k}"] = back.astype(np.float32); ring = v[-n:]; print(name, k, np.abs(ring[:, 0]).max().round(3), flush=True)
    np.savez_compressed(os.path.join(CACHE, name + ".npz"), **out)
def scoop(c, front, side_, back):
    """a wider neck: the edge moves this many metres down over the chest, out on the shoulders and down at the nape, measured along the cloth"""
    P = c.v[c.rim(NECKSIDE)[0]]; a = np.arctan2(P[:, 0], NC[1] - P[:, 1]); D = np.where(np.cos(a) > 0, side_ + (front - side_) * np.maximum(np.cos(a), 0) ** 1.6, side_ + (back - side_) * np.maximum(-np.cos(a), 0) ** 1.6)
    d, i = cKDTree(P).query(c.v); c.cut((d > D[i] * .8) | c.arm | (c.v[:, 2] < 1.15)); L = np.array(c.rim(NECKSIDE)[0]); d, i = cKDTree(P).query(c.v[L]); Q = P[i] + (c.v[L] - P[i]) / d[:, None] * D[i][:, None]; h = skin(c.v[L])[1]
    for _ in range(4): Q = relaxed(Q, 6); n, g = skin(Q); Q = Q + n * (np.maximum(h, .0065) - g)[:, None]
    return fitted(c, L, Q, .030)
def fluttertop(wide=.85, ripple=.012, gather=.0022, roomy=.05, long=.006, low=.905, reach=.170, **kw):
    """the top of no. 2: the T-shirt with a wide neck, and sleeves cut much too wide: gathered where they are sewn on, open like a bell in soft waves (`ripple`) at the edge. They fall over the upper arm.
    reach = how long the sleeves are. roomy, long = how much wider and longer than it is worn the bodice is cut under the arms (mostly at the sides), down to the seam at `low`: soft folds, calm in the middle"""
    c = neckline(calm(loose(Shell("tee")), .170)); t = along(c.v); c.v = c.v + ARMD * (np.where(c.v[:, 0] < 0, -1, 1)[:, None] * [1, 0, 0] + [0, 1, 1]) * (np.maximum(t - .030, 0) * ((reach - .030) / .140 - 1) * c.arm)[:, None]
    c = scoop(c, .024, .014, .006); s_ = np.where(c.v[:, 0] < 0, -1, 1)[:, None] * [1, 0, 0] + [0, 1, 1]; P = c.v * s_; t = along(P); mid = SHOULDER + t[:, None] * ARMD; d = P - mid; r = np.linalg.norm(d, axis=1); u = d / np.maximum(r, 1e-6)[:, None]
    e1 = unit(np.array([ARMD[2], 0, -ARMD[0]])); e1 = e1 if e1[0] > 0 else -e1; e2 = np.cross(ARMD, e1); a = np.arctan2(u @ e2, u @ e1); free = ss(-.85, .0, u @ e1) * c.arm          # e1 points away from the body: under the arm there is no room
    k = ss(.030, reach - .005, t) * free; v = c.v + u * s_ * (k * (wide * r + ripple * np.cos(6 * a + .8 * np.sin(2 * a + .6))) + gather * free * ss(.026, .040, t) * np.exp(-((t - .040) / .045) ** 2 * (t > .040)) * np.cos(15 * a + np.sin(3 * a)))[:, None]; rest = v + 0; pin = np.where(c.arm & (t > .034) & (free > .30), 0., 1.)
    b = ~c.arm; z = c.v[:, 2]; d2 = c.v[:, :2] - AX; sn = d2[:, 0] ** 2 / (d2 ** 2).sum(1); m_ = ss(1.13, 1.05, z); rest[b, :2] = (AX + d2 * (1 + roomy * (.35 + .65 * sn) * m_)[:, None])[b]; rest[b, 2] = (z - long * (.35 + .65 * sn) * np.clip(1.10 - z, 0, None))[b]; hold = b & (z > low + .010) & (z < 1.12); pin[hold] = 0
    x = fallen(v, c.q, pin, rest, tube(.60, 0, 0), **kw); w = (c.arm * ss(.034, .050, t) + b * ss(1.12, 1.09, z) * ss(low + .008, low + .016, z))[:, None]; c.v = v * (1 - w) + x * w; c.smooth_(3, w[:, 0]); [evened(c, c.rim(side(q))[0], 5, .012) for q in (1, -1)]; return c
ALL["fluttertop"] = lambda: fluttertop(calm=50, **{**POPLIN, "bend": (14., 30.)})
ALL["fluttertop2"] = lambda: fluttertop(wide=1.15, ripple=.014, reach=.215, calm=50, **{**POPLIN, "thick": .0026, "bend": (18., 36.)})          # no. 20: thinner cloth, wider and down to the elbow
def balloon(wide=.024, ripple=.0040, crease=.045, roomy=.05, long=.012, low=.905, scoop_=(.014, .010, .004), **kw):
    """a bodice with long, wide sleeves that are gathered into a cuff at the wrist: the long T-shirt, its sleeves cut `wide` metres wider from above the elbow down and `crease` longer than they are worn, so they hang in soft folds over the cuff. Down to the waist seam at `low` it is as loose as `fluttertop`"""
    c = scoop(neckline(calm(loose(Shell("longtee")), .392)), *scoop_); s_ = np.where(c.v[:, 0] < 0, -1, 1)[:, None] * [1, 0, 0] + [0, 1, 1]; P = c.v * s_; t = along(P); end = t[c.arm].max(); g = np.linspace(.0, end, 28); mid = np.array([P[c.arm][np.argsort(np.abs(t[c.arm] - q))[:110]].mean(0) for q in g]); mid = gaussian_filter1d(mid, 1.5, axis=0, mode="nearest")
    d = P - np.stack([np.interp(t, g, mid[:, k]) for k in range(3)], 1); d -= np.outer(d @ ARMD, ARMD); u = unit(d); e1 = unit(np.array([ARMD[2], 0, -ARMD[0]])); e1 = e1 if e1[0] > 0 else -e1; e2 = np.cross(ARMD, e1); a = np.arctan2(u @ e2, u @ e1); free = .45 + .55 * ss(-1, .2, np.cos(a)); k = ss(.10, .30, t) * ss(end - .008, end - .050, t) * c.arm
    v = c.v + u * s_ * (k * (wide * free + ripple * np.cos(9 * a + .7 * np.sin(2 * a))))[:, None]; rest = v + ARMD * s_ * (crease * np.clip(t - .14, 0, end - .14) * c.arm)[:, None]; pin = np.where(c.arm & (t > .09) & (t < end - .010), 0., 1.)
    b = ~c.arm; z = c.v[:, 2]; d2 = c.v[:, :2] - AX; sn = d2[:, 0] ** 2 / (d2 ** 2).sum(1); m_ = ss(1.13, 1.05, z); rest[b, :2] = (AX + d2 * (1 + roomy * (.35 + .65 * sn) * m_)[:, None])[b]; rest[b, 2] = (z - long * (.35 + .65 * sn) * np.clip(1.10 - z, 0, None))[b]; hold = b & (z > low + .010) & (z < 1.12); pin[hold] = 0
    x = fallen(v, c.q, pin, rest, tube(.60, 0, 0), arms=ARM, **kw); w = (c.arm * ss(.09, .13, t) + b * ss(1.12, 1.09, z) * ss(low + .008, low + .016, z))[:, None]; c.v = v * (1 - w) + x * w; c.smooth_(3, w[:, 0]); return c
ALL["balloon"] = lambda: balloon(calm=45, **{**POPLIN, "bend": (14., 30.)})          # nos 11 to 14, 16 and 17
TIERS = {"tiered": lambda: tiers("tiered", (.925, .770, .615, .455), (.032, .036, .042))}          # no. 2 on David's sheet
if __name__ == "__main__":
    for n in [n for n in sys.argv[1:] or ALL if n in ALL]: c = ALL[n](); keep(n, c); print(n, len(c.v), "points", flush=True)
    for n in [n for n in sys.argv[1:] or TIERS if n in TIERS]: TIERS[n]()          # they hang from a top that is already in the cache
