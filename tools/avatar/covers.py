"""Head coverings (David's sheet of 10, 2026-12-23): three hijabs, a sport hijab, a turban, the ghutra and the shemagh with their black cord (agal),
and a knitted beanie. Each one is a grid of points: the hijabs run from the edge round the face over the head, close round the neck and out over the
shoulders, where they lie on the widest top. The folds beside the face are rounded ridges between valley lines (hoodfolds), and the end of the cloth that is
wound round the neck is a grid of its own on top of the rest, whose rows follow the folds on the sheet (WOUND, windup).
The cloths over the shoulders follow the head above the neck and the chest below it; turban and beanie follow the head stiffly, like a hat.
tint: r = light, g = second colour (the cap under a hijab; on the ghutra how near the hem is), b = third colour (dark: the cap under the turban, the cord), a = the stuff: see STUFF.
uv = metres across and along the cloth (for the weave and the shemagh's checks). The light's directions (normals) are not stored: the app works them out."""
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates, maximum_filter
from clothes import *
from faces import worn
from rig import follow, NAMES, IX
from hair import C, Skull, direction, slerp, angles, curve_, out_of
STUFF = dict(crepe=0., jersey=.25, cotton=.5, cord=.75, knit=1.)
def grid(A, K, ring=True):
    """the quads of A columns x K rows; ring = the last column meets the first"""
    i, j = (x.ravel() for x in np.meshgrid(np.arange(A if ring else A - 1), np.arange(K - 1), indexing="ij")); f = lambda i, j: i % A * K + j; return np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]
def solid(head=False, hood=False):
    """what a cloth lies on: the neck and the widest top (with `hood` also its hood, which only a hijab takes away); with `head` also the head, without ears that stand out"""
    hd = top_hoodie(); m = hd["parts"][0][2]; v, t = hd["V"], hd["T"] if hood else hd["T"][:m // 3]; sk = Skull(P0, T0); q = P0 - C; l = np.linalg.norm(q, axis=1); d = q / l[:, None]; H = np.where((EAR | (ZB > 1.42))[:, None], C + d * np.minimum(l, sk.r(d) + .002)[:, None], P0)
    z = P0[T0][:, :, 2]; k = (z.min(1) > 1.21) & ~ARM[T0].any(1) & (head | (z.max(1) < 1.300)); return (np.r_[H, v], np.r_[T0[k], t + len(H)]), sk
def used(m): V, T = m; i, j = np.unique(T, return_inverse=True); return V[i], j.reshape(T.shape)
# ---------- hijab ----------
def loop(q): return np.where(q > 180, 360 - q, q), np.where(q > 180, -1., 1.)
def opening(q, sg, set_=0., tent=0., wide=0.):
    """the edge of the cloth round the face: q = 0 over the forehead ... 180 under the chin. set_ = degrees further back over the forehead, tent = how many degrees the middle is drawn up into a point"""
    k = [0, 20, 45, 70, 90, 115, 140, 160, 180]; az = CubicSpline(k, [0, 23, 44.5, 57, 60, 58, 44, 24, 0], bc_type="natural")(q); th = CubicSpline(k, [49, 52, 61, 77, 92, 116, 136, 146, 149], bc_type="clamped")(q)
    return sg * (az + wide * ss(20, 80, q) * fall(q, 100, 160)), th - set_ * fall(q, 18, 80) - tent * np.exp(-(np.asarray(q) / 21.) ** 1.5)
def roll(u, skew=1.5): return np.sin(np.pi * np.clip(u, 0, 1) ** skew) ** .8                       # a fold seen from the end: a round back, a sharp valley, one side steeper
def folds(w, s, at, lines, amp, skew=1.5):
    """folds that run round the cloth. w = degrees round, s = metres along it; lines = for each place in `at` (degrees) how far along every valley lies, amp = height of the fold between two valleys at the same places"""
    lines, amp = np.asarray(lines, float), np.asarray(amp, float); o = np.concatenate([np.array(at) - 360, at, np.array(at) + 360])
    L = PchipInterpolator(o, np.tile(lines, (3, 1)))(w); H = PchipInterpolator(o, np.tile(amp, (3, 1)))(w); out = np.zeros(np.shape(s))
    for k in range(lines.shape[1] - 1): u = (s - L[..., k]) / np.maximum(L[..., k + 1] - L[..., k], 1e-4); out = np.maximum(out, np.where((u > 0) & (u < 1), H[..., k] * roll(u, skew), 0))
    return out
def smoothgrid(X, n, w=1., ring=True):
    """the smoothing brush on a grid (ring = closed round)"""
    w = np.broadcast_to(w, X.shape[:2])[..., None]; side = (lambda X, k: np.roll(X, k, 0)) if ring else (lambda X, k: np.concatenate([X[:1], X[:-1]]) if k > 0 else np.concatenate([X[1:], X[-1:]]))
    for _ in range(n): X = X + w * (.25 * (side(X, 1) + side(X, -1)) + .25 * np.concatenate([X[:, :1], X[:, :-1]], 1) + .25 * np.concatenate([X[:, 1:], X[:, -1:]], 1) - X)
    return X
def lie(tr, P, off, w, n=5, soft=8, ring=True, lift=1.):
    """lets a grid lie on the clothed body: the push away from it is spread softly, so the seams under the cloth don't show through (lift = how much of it may go upwards)"""
    for _ in range(n): P = P + smoothgrid(out_of(tr, P, off) - P, soft, ring=ring) * w[..., None] * 1.15 * np.stack([np.ones(P.shape[:2]), np.ones(P.shape[:2]), np.broadcast_to(lift, P.shape[:2])], -1)
    return P
def gridnormals(P, ring=True):
    T = quads2tris(P.reshape(-1, 3), grid(*P.shape[:2], ring)); N = normals(P.reshape(-1, 3), T); return (N if (N * (P.reshape(-1, 3) - C)).sum() > 0 else -N).reshape(P.shape)
def shawl(body, sk, set_=5., tent=7., peak=.006, open_=0., vol=.014, hem=(1.085, 1.120, 1.172, 1.140, 1.118), wide=(.238, .162, .136), neck=(.106, .114, .108), off=.010, hood=None, soft=2, tuck=.004, ease=12, A=280, K=190):
    """a cloth from the edge round the face, over the head, close round the neck and out over the shoulders; hem = its height at the back, over the shoulder and in front"""
    p = 360 * np.arange(A) / A; q, sg = loop(p); d = direction(*opening(q, sg, set_, tent, open_)); hit, _, ok = Rays((P0, T0)).hit(C + d * .4, -d); e = np.where(ok[:, None], hit + d * .0042, sk.at(d, .0075)); e = C + unit(e - C) * (gaussian_filter1d(np.linalg.norm(e - C, axis=1), 2, mode='wrap') + peak * np.exp(-(q / 17) ** 2))[:, None]; al = np.radians(180 - q) * sg; co, si = np.cos(al), np.sin(al); fr = co > 0
    nr = np.c_[neck[0] * si, .034 - np.where(fr, neck[1], neck[2]) * co, 1.274 - .010 * co]
    he = np.c_[wide[0] * si, .026 - np.where(fr, wide[1], wide[2]) * co, np.interp(q, [0, 45, 90, 130, 180], hem)]; mid = nr + (he - nr) * [.62, .62, .42]; P, S0 = [], []
    for i in range(A):
        a, g = unit(e[i] - C), unit(nr[i] - C); t = np.linspace(0, 1, 40)[:, None]
        if q[i] < 150: v_ = direction(np.interp(q[i], [0, 30, 60, 90, 120, 150], [180, 158, 132, 108, 92, 60]) * sg[i], np.interp(q[i], [0, 30, 60, 90, 120, 150], [62, 74, 92, 108, 128, 145])); d = unit(np.where(t < .62, slerp(a[None], v_[None], np.minimum(t / .62, 1)), slerp(v_[None], g[None], np.clip((t - .62) / .38, 0, 1))))
        else: d = unit(a * (1 - t) + g * t)
        t = t[:, 0]; r0, r1 = np.linalg.norm(e[i] - C), np.linalg.norm(nr[i] - C); hull = sk.r(d) + .0075 + vol * np.sin(np.pi * t) ** .7; w = np.maximum(ss(.72, 1, t), np.clip(q[i] - 110, 0, 40) / 40); R = hull * (1 - w) + (r0 + (r1 - r0) * t) * w; R[0] = r0
        c = np.r_[C + d * R[:, None], curve_([nr[i], mid[i], he[i]], 40)[1:]]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; u = np.linspace(0, l[-1], K); P.append(np.stack([np.interp(u, l, c[:, j]) for j in range(3)], 1)); S0.append(l[39] / l[-1])
    P = np.array(P); t = np.linspace(0, 1, K)[None] * np.ones((A, 1)); body = used(body); low = fall(P[..., 2], 1.285, 1.310); ax_ = np.array([0, .030]); rr = np.linalg.norm(P[..., :2] - ax_, axis=-1); at = lambda z: np.array([np.interp(z, P[i, ::-1, 2], rr[i, ::-1]) for i in range(A)])[:, None]      # from the ears' height it runs straight in to the neck
    z = P[..., 2]; most = at(1.290) + (at(1.500) - at(1.290)) * np.clip((z - 1.290) / .210, 0, 1) + tuck; w = ss(1.285, 1.318, z) * fall(z, 1.480, 1.505) * fall(q, 118, 142)[:, None] * ss(.03, .32, t); P[..., :2] = ax_ + (P[..., :2] - ax_) * (1 + (np.minimum(most / rr, 1) - 1) * w)[..., None]; P = P + (gaussian_filter1d(P, 9, axis=1, mode="nearest") - P) * (bell(z, 1.480, .050) * ss(.03, .30, t))[..., None]
    tr = (cKDTree(body[0]), body[0], normals(*body)); keep = ss(0, .05, t); P = smoothgrid(P, 14, keep); P = P + (gaussian_filter1d(P, ease, axis=1, mode="nearest") - P) * bell(P[..., 2], 1.275, .0038 * ease)[..., None]      # no sharp crease where the neck meets the chest
    for _ in range(3): P = smoothgrid(lie(tr, P, off, low), 10, keep * low)
    l = np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); s = l - gaussian_filter1d(np.array(S0) * l[:, -1], 10, mode='wrap')[:, None]; s = gaussian_filter1d(s, 8, axis=0, mode='wrap'); w = np.degrees(al)[:, None] * np.ones_like(l); h = np.zeros_like(l)
    if hood: h = np.maximum(h, folds(p[:, None] * np.ones_like(l), l, *hood))
    h = h + .0030 * np.exp(-((l - .007) / .006) ** 2) * fall(q, 60, 100)[:, None] + peak * .9 * np.exp(-(q[:, None] / 13) ** 2) * fall(l, .004, .085)                # the crease that runs back from the point over the forehead
    N = smoothgrid(gridnormals(P), 12); P = P + N * h[..., None]; P = smoothgrid(P, soft, keep); P = lie(tr, P, off * .6, low, 4, 5); return P, l, (l - s)[:, 0]
def placed(l, neck, A, n=(12, 17, 6, 5), short=0.):
    """where the rows of the stored grid go: close together in the folds beside the face, even over the head, few under the wound part, where nobody sees them. n = how many rows each stretch gets, short = how much of each column is left out at the hem"""
    a, k = l.shape; end = l[:, -1] - short; b1 = np.minimum(.070, .35 * neck); b2 = np.maximum(b1 * 1.6, neck - .075); b3 = neck + .105 * ss(.15, .19, end - neck) + .60 * (end - neck) * ss(.19, .15, end - neck); cut = np.stack([0 * b1, b1, b2, b3, end], 1)
    at = np.concatenate([np.linspace(cut[:, q], cut[:, q + 1], m, endpoint=False, axis=1) for q, m in enumerate(n)] + [cut[:, -1:]], 1); j = np.array([np.interp(at[i], l[i], np.arange(k)) for i in range(a)]); i, r = np.meshgrid(np.arange(A) * a / A, np.arange(j.shape[1]), indexing="ij"); return map_coordinates(j, [i, r], order=1, mode="grid-wrap")
def rolled(P, l):
    """a rounded edge along both ends of the rows: round the face it turns in to the skin, under the chin as far as the throat, so nobody sees in behind the cloth; along the hem it is folded under -> points, metres along"""
    deep = .0100 + .0280 * ss(105, 170, loop(360 * np.arange(len(P)) / len(P))[0])[:, None, None]; n = gridnormals(P); i0, i1 = unit(P[:, 4:5] - P[:, :1]), unit(P[:, -5:-4] - P[:, -1:]); a, b = P[:, :1], P[:, -1:]
    X = np.concatenate([a - n[:, :1] * deep + i0 * .004, a - n[:, :1] * .0062, a - n[:, :1] * .0032 - i0 * .0018, a - n[:, :1] * .0008 - i0 * .0012, P, b - n[:, -1:] * .0010 - i1 * .0012, b - n[:, -1:] * .0030 + i1 * .0006, P[:, -3:-2] - n[:, -3:-2] * .0034], 1); z = np.zeros((len(l), 3)); return X, np.concatenate([z, z[:, :1], l, z + l[:, -1:]], 1)
def under(sk, reach=100, A=40, K=7, back=4., low=0.):
    """the tight cap under the scarf: only the band that shows over the forehead. back = how many degrees it lies behind the scarf's edge at the temples, so that it ends out of sight; low = at least so many degrees down from the top"""
    p = np.linspace(-reach, reach, A); q, sg = np.abs(p), np.where(p < 0, -1., 1.); az, th = opening(q, sg); az = az + sg * back * ss(26, 58, q); th = np.maximum(th, low); d0 = direction(az, th); d1 = direction(az * 1.02, th - 26); t = np.linspace(-.06, 1, K); P = np.array([[sk.at(slerp(a, b, np.maximum(u, 0)), .0008 if u < 0 else .0040) for u in t] for a, b in zip(d0, d1)]); return P
# the end of the cloth, wound round the neck on top of the rest. The lines between its folds are traced on the sheet and written as directions seen from HUB, a point between the shoulders:
# AT = degrees round (0 = front, 90 = the figure's left), WOUND = for each of them how many degrees above HUB the upper edge, the valleys between the folds and the lower edge lie.
# The folds come from behind the neck on the figure's right, hang in bows under the chin and go over the left shoulder, where the lower edge follows the hem
HUB, AT = np.array([0, .030, 1.190]), [-180, -135, -90, -72, -50, -30, 0, 25, 50, 72, 95, 135]
WOUND = dict(hijab=[[49, 44, 40, 36, 31], [51, 46, 42, 38, 33], [53, 46, 42, 38, 33], [51, 41.5, 36.5, 31.5, 25], [48.5, 34, 28, 22.5, 17], [45, 26.5, 20.5, 14.5, 7], [42, 23, 14, 6.5, -7], [43.5, 28, 20.5, 12.5, -3], [45.5, 36, 30, 24, 10], [46.5, 42, 38, 33.5, 18], [48.5, 45, 41.5, 38, 21], [49.5, 45.5, 41.5, 37.5, 29]],
             drape=[[49, 44, 38, 32, 25], [51, 46, 41, 35, 27], [53, 48, 43.5, 38, 30], [51, 46, 41, 33.5, 26.5], [48, 41, 33, 24, 17.5], [44.5, 36, 26, 15.5, 7], [41.5, 32.5, 21, 9, -7], [43, 36, 24.5, 13.5, -3], [45, 39, 30, 20, 8], [46, 43, 36, 27, 15], [48, 45, 39, 32, 19], [49.5, 45, 39.5, 33.5, 26]],
             wrap=[[49, 44, 40, 36, 31], [51, 46, 42, 38, 33], [52.5, 46.5, 43, 39.5, 35.5], [51, 45, 41, 36.5, 31.5], [48.5, 41, 36, 29.5, 22], [45, 35.5, 28, 20, 9], [42, 32, 21, 10.5, -7], [43.5, 37, 27.5, 18, -3], [46, 41.5, 35.5, 29, 9], [47, 44, 40.5, 37, 17], [48.5, 46, 43, 40, 21], [49.5, 45.5, 41.5, 37.5, 29]])
FOLDROWS = (0, .05, .13, .24, .35, .46, .58, .70, .82, .93), (0, .17, .36, .56, .75, .91), (0, .17, .36, .56, .75, .91), (0, .10, .21, .32, .43, .54, .65, .76, .87, .95, 1.)
def over_hem(w):
    """where the wound part reaches down over the hem of the cloth beneath (1), from a little right of the middle to the left shoulder"""
    return ss(-24, -8, w) * ss(125, 100, w)
def windup(P, body, lines, amp=(.0160, .0145, .0140, .0120), lift=.0055, U=80):
    """the wound part as a grid of its own, so that its rows follow the folds. P = the cloth it lies on, body = the clothes under that"""
    A, K = P.shape[:2]; w, e = np.arange(-180, 180, 2.), np.arange(-24, 72, 1.5); ray = lambda w, e: np.stack([np.sin(w) * np.cos(e), -np.cos(w) * np.cos(e), np.sin(e)], -1)
    W, E = np.meshgrid(np.radians(w), np.radians(e), indexing="ij"); d = ray(W, E); far = np.zeros(W.size)
    for m in ((P.reshape(-1, 3), quads2tris(P.reshape(-1, 3), grid(A, K))), (body[0] + normals(*body) * .012, body[1])): h, _, ok = Rays(m).hit((HUB + d * .6).reshape(-1, 3), -d.reshape(-1, 3)); far = np.maximum(far, np.where(ok, np.linalg.norm(h - HUB, axis=1), 0))
    r = gaussian_filter(maximum_filter(far.reshape(W.shape), 3, mode=("wrap", "nearest")), (2.5, 1.5), mode=("wrap", "nearest")); X = HUB + d * r[..., None]; N = smoothgrid(gridnormals(X), 6)
    u = np.linspace(-180, 180, U, endpoint=False); o = np.concatenate([np.array(AT) - 360, AT, np.array(AT) + 360]); L = CubicSpline(o, np.tile(np.array(lines, float), (3, 1)))(u)
    hem = P[:, -1] - HUB; hw, he = np.degrees(np.arctan2(hem[:, 0], -hem[:, 1])), np.degrees(np.arctan2(hem[:, 2], np.hypot(hem[:, 0], hem[:, 1]))); q = np.argsort(hw); left = over_hem(u); L[:, -1] = L[:, -1] * (1 - left) + (np.interp(u, hw[q], he[q], period=360) - 2.) * left
    back = np.interp(np.abs(u), [55, 90, 150], [1., .72, .45]); S, H = [], []
    for k, us in enumerate(FOLDROWS):
        g = (L[:, k + 1] - L[:, k]) * -.0027                                                     # about how wide the fold is, in metres
        for v in us:
            h = lift * back + np.minimum(.42 * g, amp[k]) * back * roll(v, 1.5)
            if k == 0: h = (h - lift * back * .55 * ss(.40, 0, v)) * ss(0, .05, v) - .0080 * (v == 0) - (.0038 * (bell(u, -74, 36, 4) + .8 * bell(u, 78, 28, 4)) + np.minimum(.0046, .085 * g) * bell(u, 0, 52, 4)) * np.exp(-((v - .46 - .0022 * (u + 70)) / .11) ** 2)      # a thin edge, and a crease that comes from behind on both sides and runs slanting under the chin
            if k == len(FOLDROWS) - 1: h = h - left * sum(d_ * np.exp(-((v - a - b * (u - 30)) / .085) ** 2) * bell(u, m, 30) for a, b, m, d_ in ((.36, -.0060, 34, .0050), (.66, -.0065, 44, .0042)))      # two soft folds that run up over the shoulder
            if k == len(FOLDROWS) - 1: h = h * (1 - left * .55 * ss(.35, .95, v)) if v < 1 else 0 * h - .0050
            S.append(L[:, k] * (1 - v) + L[:, k + 1] * v); H.append(h)
    S, H = np.stack(S, 1), np.stack(H, 1)[..., None]; H = smoothgrid(H, 1, ss(.5, 3, np.arange(H.shape[1]))); i, j = ((u + 180) / 2.)[:, None] * np.ones(S.shape[1]), (S + 24) / 1.5; at = lambda X: np.stack([map_coordinates(np.r_[X, X[:1]][..., c], [i, j], order=1, mode="nearest") for c in range(3)], -1)
    return at(X) + unit(at(N)) * H
def hoodfolds(lines, amp=1.):
    """the long folds that run down beside the face: valleys in metres from the edge at the temple, closer together near the edge and towards the chin"""
    at = [0, 40, 75, 110, 140, 180, 220, 250, 285, 320]; k = [2.6, 1.7, 1.08, 1., .86, .70, .86, 1., 1.08, 1.7]; h = [0, .35, 1., 1.05, .75, .15, .75, 1.05, 1., .35]; g = np.diff(lines); return at, [np.array(lines) * q for q in k], [amp * q * np.minimum(.30 * g, .0062) for q in h]
CLASSICHOOD = hoodfolds([.010, .026, .049, .084])
# ---------- turban ----------
KNOT, FAR, APEX, NAPE = (97., 126.), (-148., 106.), (0., 56.), (180., 118.)              # degrees round and down from the top: behind the left ear, where the bands begin; low at the back on the other side, where they end; the edge over the forehead and at the nape
def slice_(sg, front, a, b, n=36, m=16, gap=.03):
    """directions of a band that runs from behind one ear (sg = 1: the figure's left) over the head to the other side: narrow at both ends and widest in the middle, like a slice of an orange.
    All its lines lie in planes through KNOT and FAR. a, b = how far up from the turban's edge it lies in the middle (degrees); front = over the forehead, else round the nape; m = how many points across, or where they lie (0..1) -> directions (n x m), how wide the band is there (0..1)"""
    m2 = lambda q: direction(np.array(sg * q[0]), np.array(q[1])); p, q, e = m2(KNOT), m2(FAR), m2(APEX if front else NAPE); ax_ = unit(q - p); w0 = e - p; w0 = unit(w0 - ax_ * (w0 @ ax_)); w1 = np.cross(ax_, w0); w1 = w1 * np.sign(w1[2] + 1e-9)
    def line(f, t):
        w = np.cos(f) * w0 + np.sin(f) * w1; k = np.cross(ax_, w); c = k * (k @ p); R = np.sqrt(1 - c @ c); x = unit(p - c); y = np.cross(k, x); y = y * np.sign(y @ w + 1e-9); g = np.arctan2((q - c) @ y, (q - c) @ x) % (2 * np.pi); return c + R * (np.cos(t * g) * x + np.sin(t * g) * y)
    turn = np.radians(np.arange(0, 150, 3.)); mid = np.array([line(f, .5) for f in turn]); up = np.r_[0, np.cumsum(np.degrees(np.arccos(np.clip((mid[1:] * mid[:-1]).sum(1), -1, 1))))]
    D = np.stack([line(f, np.linspace(gap, 1 - gap, n)[:, None]) for f in np.interp(np.linspace(a, b, m) if np.ndim(m) == 0 else a + (b - a) * m, up, turn)], 1); wide = np.linalg.norm(D[:, -1] - D[:, 0], axis=1); return D, (wide / wide.max())[:, None]
def brow(az):
    """the turban's lower edge: degrees down from the top, round the head"""
    q = np.concatenate([slice_(sg, fr, 0, 1, 200, 2, 0.)[0][:, 0] for sg in (1, -1) for fr in (True, False)]); a_, th = angles(q); az = (np.asarray(az, float) + 180) % 360 - 180; k = np.abs((a_[None] - az.ravel()[:, None] + 180) % 360 - 180) < 3; return np.array([th[i].max() for i in k]).reshape(az.shape)
def core(sk, d, edge):
    """the shape the bands are wound on: d = directions, edge = how far down it goes there (degrees)"""
    az, th = angles(d); t = np.clip((edge - th) / edge, 0, 1); r = sk.r(d) + .004 + ss(0, .16, t) * (.006 + .013 * ss(40, 100, np.abs(az)) * (1 - t) + .016 * np.sin(np.pi * np.clip(t * 1.1, 0, 1)) ** 1.5); P = C + d * r[..., None]; P[..., 2] += .020 * ss(.35, 1, t); return P
# the bands in the order they are wound: side, over the forehead?, from and to (degrees up from the edge). Every band lies on the ones before it
BANDS = [(sg, front, a, a + 1.25 * w) for sg, front, n, w in ((-1, False, 4, 18.), (-1, True, 4, 23.), (1, False, 4, 18.), (1, True, 5, 18.)) for a in np.arange(n) * w]
ACROSS = np.r_[0, .022, .10, .20, .30, .40, .47, .53, .61, .70, .80, .90, .978, 1]                 # where the points lie across a band: close together at its edges and in the valley in the middle
def turban(sk, face, A=72, K=16, k=2):
    """long pleated bands wound slanting round the head, crossing over the forehead, on a tight cloth -> pieces"""
    az = 360 * np.arange(A) / A; ed = brow(az) - 3; t = np.linspace(0, 1, K)[None, :, None]; d = unit(slerp(direction(az, ed)[:, None], direction(np.array(180.), np.array(8.))[None, None] * np.ones((A, 1, 1)), t)); out = [cloth(core(sk, d, ed[:, None]), x="cotton")]
    for i, (sg, front, a, b) in enumerate(BANDS):
        D, wide = slice_(sg, front, a, b, n=36 * 4 - 3, m=ACROSS); hit, _, ok = Rays(face, *((g["V"], g["T"]) for g in out)).hit((C + D * .45).reshape(-1, 3), -D.reshape(-1, 3)); r = np.linalg.norm(hit - C, axis=1).reshape(D.shape[:2]); top = maximum_filter(r, (9, 3), mode="nearest")[::4]      # what lies there already
        D, wide, r = D[::4], wide[::4], gaussian_filter1d(r, 4, axis=0, mode="nearest")[::4] - .0015; n, m, _ = D.shape; u = ACROSS[None]; l = np.linspace(-1.5, 1.5, n)[:, None]
        rs = np.maximum(gaussian_filter(top, (1.5, 1.2), mode="nearest"), top); v = np.clip(u + .10 * np.sin(np.pi * u) * np.sin(1.3 * l + 2.1 * i), 0, 1); f = (v * k) % 1; j = np.floor(np.minimum(v * k, k - .01)); amp = (1 - .45 * j) * (.80 + .20 * np.sin(2.3 * l + 1.7 * i + 2 * j)) * (lambda m: m + (1 - m) * ss(.15, 1.1, np.abs(l)))(.95 if sg > 0 and front else .55)      # the pleats don't run quite even, and are drawn out flat in the middle, where other bands cross over them
        h = (.0030 + .0085 * amp * roll(1 - f, 2.6)) * wide ** .6; w = np.sin(np.pi * u) ** .20 * ss(1.0, .93, np.abs(l) / 1.5); out.append(cloth(C + D * (r * (1 - w) + (rs + h) * w)[..., None], ring=False, x="cotton", deep=.0013))
    return out
# ---------- ghutra and shemagh ----------
RING = (1.632, 1.608)                                               # how high the agal lies over the forehead and at the nape: nearly level
def ringz(az): return RING[0] + (RING[1] - RING[0]) * (1 - np.cos(np.radians(az))) / 2
def level(sk, az, z, off):
    """the points on the head (off = metres outside the skull) that lie at the height z, one for each place round it"""
    az = np.asarray(az, float); th = np.arange(4, 116, .5); d = direction(az[:, None] * np.ones(len(th)), th[None] * np.ones((len(az), 1))); h = C[2] + d[..., 2] * (sk.r(d) + off); return sk.at(direction(az, np.array([np.interp(-a, -b, th) for a, b in zip(np.broadcast_to(z, az.shape), h)])), off)
def taut(P, ax=(0, .028)):
    """a hanging cloth doesn't go into hollows: every column is drawn straight from one place that carries it to the next (head, hood, shoulder)"""
    P = P.copy(); o = P[..., :2] - ax; r = np.linalg.norm(o, axis=-1); R = r.copy(); z = P[..., 2]
    for i in range(len(P)):
        h = []
        for k in range(P.shape[1]):
            while len(h) > 1 and (r[i, h[-1]] - r[i, h[-2]]) * (z[i, h[-2]] - z[i, k]) <= (r[i, k] - r[i, h[-2]]) * (z[i, h[-2]] - z[i, h[-1]]): h.pop()
            h.append(k)
        R[i] = np.interp(-z[i], -z[i, h], r[i, h])
    P[..., :2] = ax + o * (np.maximum(R, r) / np.maximum(r, 1e-6))[..., None]; return P
def curtain(body, sk, edge=56, A=230, K=120, off=.009):
    """the part below the cord: from temple to temple round the back of the head, past the cheeks, and out over the shoulders in long soft folds; the front edges are turned outwards"""
    body = used(body); tr = (cKDTree(body[0]), body[0], normals(*body)); az = np.linspace(edge, 360 - edge, A); q = np.abs(180 - az); sg = np.sign(az - 180 + 1e-9); m = 180 - edge
    def ring(rx, front, back, z, turn): b = np.radians(180 + sg * q / m * turn); return np.c_[rx * np.sin(b), .022 - np.where(np.cos(b) > 0, front, back) * np.cos(b), np.interp(q, [0, m / 2, m], z)]       # turn = how far round to the front the cloth reaches (degrees from the back)
    top = [level(sk, az, ringz(az) + .004, .0085), level(sk, az, ringz(az) - .026, .0105)]; P = [ring(.166, .112, .160, (1.530, 1.535, 1.540), 141), ring(.190, .110, .158, (1.440, 1.445, 1.450), 118), ring(.198, .110, .156, (1.320, 1.325, 1.340), 105), ring(.256, .150, .165, (1.085, 1.128, 1.202), 106)]
    P = np.array([resampled(curve_([*(x[i] for x in top), *(x[i] for x in P)], 80), K) for i in range(A)]); t = np.linspace(0, 1, K)[None] * np.ones((A, 1)); P = smoothgrid(P, 6, ss(0, .06, t), ring=False)
    clear = lambda P, o: (lambda d, r: C + unit(d) * np.maximum(r, (sk.r(unit(d)) + o) * ss(1.335, 1.375, P[..., 2]))[..., None])(P - C, np.linalg.norm(P - C, axis=-1)); P = clear(P, .0125)      # round the head, not through it
    low = fall(P[..., 2], 1.290, 1.315); up = ss(55, 85, q)[:, None]           # over the hood it is only pushed backwards
    for _ in range(3): P = smoothgrid(lie(tr, P, off, low, ring=False, lift=up), 8, ss(0, .06, t) * low, ring=False)
    e = np.radians(m - q)[:, None] * .17; P = P + (smoothgrid(taut(P), 10, ss(0, .05, t), ring=False) - P) * ss(.01, .08, e)[..., None]          # e = metres from the front edge, which may swing in and out
    l = np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); u = (az[:, None] - edge) / (360 - 2 * edge) * np.ones_like(l); f = ss(.03, .16, l)
    h = .0105 * roll((u * 10 + .9 * np.sin(u * 9.4) + .30 * l / .3) % 1, 1.2) * ss(.012, .035, e) + .0020 * np.sin(u * 2 * np.pi * 23 + 14 * l) + .012 * np.exp(-(e / .014) ** 2) * ss(.05, .20, l); N = smoothgrid(gridnormals(P, False), 10, ring=False); P = P + N * (h * f)[..., None]
    P[..., 2] -= (.004 * np.sin(u * 2 * np.pi * 6 + 1) + .022 * np.exp(-(e / .045) ** 2)) * ss(.8, 1, t); P = smoothgrid(P, 2, ss(0, .04, t), ring=False); Z = P
    for _ in range(3): Q_ = lie(tr, P, off * .55, low, 3, 6, ring=False, lift=up); P = smoothgrid(Q_ + (taut(Q_) - Q_) * ss(.01, .08, e)[..., None] - Z, 14, ring=False) + Z      # what the hood pushes out is spread over the cloth round it, and the folds stay
    return clear(P, .0080), l
def dome(sk, A=72, K=14):
    """the cloth over the top of the head, from under the cords; it fills the space inside them"""
    az = 180 + 360 * np.arange(A) / A; d0 = unit(level(sk, az, ringz(az) - .004, .0085) - C); T = direction(np.array(180.), np.array(4.)) * np.ones((A, 1)); return np.stack([sk.at(slerp(d0, T, u), .0090 + .013 * np.sin(np.pi * min(u * 1.6, 1)) ** .8 + .006 * u + .0016 * np.sin(np.radians(az * 7 + 40)) * (1 - u) * float(ss(0, .2, u))) for u in np.linspace(0, 1, K)], 1)
def flap(sk, A=61, K=10):
    """the edge over the forehead: two soft bows with a small pleat between them, and a lip that turns outwards"""
    az = np.linspace(-84, 84, A); q = np.abs(az); z = CubicSpline([0, 4, 10, 18, 31, 45, 60, 84], [1.587, 1.581, 1.573, 1.573, 1.582, 1.587, 1.582, 1.560], bc_type="clamped")(q); w = .0060 * np.exp(-(q / 3) ** 2) - .0035 * np.exp(-((q - 7) / 3) ** 2) + .0030 * np.exp(-((q - 16) / 9) ** 2)
    return np.stack([level(sk, az, ringz(az) + .004 - (ringz(az) + .004 - z) * u, .0085) + unit(level(sk, az, z, 0.) - C) * ((w + .0025) * u ** 1.2 + .0035 * u ** 8)[..., None] for u in np.linspace(0, 1, K)[:, None] * np.ones(A)], 1)
def agal(sk, r=.0128):
    """the black double cord: two thick rings on top of each other, seam at the nape"""
    az = np.linspace(180, 540, 73)[:-1]; S = level(sk, az, ringz(az) - r, 0.); e = unit((S - C) * [1, 1, 0]); out = []
    for up, o in ((0., .0255), (2 * r - .0006, .0205)): P = S + e * o + [0, 0, up]; out.append(tube(np.r_[P, P[:2]], r, 10))
    return out
# ---------- beanie ----------
DOME = PchipInterpolator([0, .25, .5, .75, .90, .97, 1], [1, .92, .79, .59, .40, .23, 0])                    # how wide the crown still is at each part of its height
def beanie(sk, face, ribs=44, per=3, turn=29, side=17):
    """a ribbed, knitted hat with a wide turned-up edge that lies over the upper half of the ears, and a crown that narrows upwards to a round top. turn = how wide the edge is, side = how much further down it goes at the ears (degrees)"""
    A = ribs * per; az = 360 * np.arange(A) / A; th = 72 + (111 - 72) * (1 - np.cos(np.radians(az))) / 2 + side * np.exp(-((np.abs(np.where(az > 180, 360 - az, az)) - 88) / 26) ** 2); rib = np.cos(2 * np.pi * np.arange(A) / per); rows = []
    D = direction(az[:, None] * np.ones(14), th[:, None] - np.arange(-4, 10)); hit, _, ok = Rays(face).hit((C + D * .45).reshape(-1, 3), -D.reshape(-1, 3)); ear = np.maximum(np.linalg.norm(hit - C, axis=1).reshape(D.shape[:2]) - sk.r(D), 0).max(1); ear = gaussian_filter1d(maximum_filter(ear, 11, mode="wrap"), 4, mode="wrap")      # how far the ears stand out under the edge
    def row(down, off, bump=.0014): rows.append(sk.at(direction(az, th - down), np.maximum(off, ear * (1 - (max(down, 0) / (turn + 5)) ** 2) + .0008 + .34 * off) + bump * rib))
    for down, off in [(4, .004), (1, .005), (-.6, .009), (-.8, .014), (0, .0185), (2, .0205)]: row(down, off)
    for u in np.linspace(.15, .92, 5): row(turn * u, .0210 + .0025 * np.sin(np.pi * u), .0021)
    for down, off in [(turn - .6, .0215), (turn + .6, .0190), (turn + .4, .0150), (turn - .5, .0125)]: row(down, off)
    e = rows[-1] - rib[:, None] * .0014 * unit(rows[-1] - C); top = C + [0, .010, sk.r(np.array([0., 0, 1])) + .042]
    for s in np.r_[.03, .10, .19, .29, .39, .49, .59, .69, .78, .86, .93, .98, 1.]:
        q = top + (e - top) * np.array([DOME(s), DOME(s), 1 - s]) - C; r = np.linalg.norm(q, axis=1); d = q / np.maximum(r, 1e-6)[:, None]; rows.append(C + d * (np.maximum(r, sk.r(d) + .009) + .0019 * rib * (1 - s) ** .45 - .0022 * (1 + np.cos(np.radians(az * 9 + 20))) * np.exp(-((s - .84) / .13) ** 2))[:, None])      # drawn together at the top
    return np.stack(rows, 1), dict(fit=[75, 114, None, .008, 12, 46, side])
SPORT = dict(set_=-1.5, tent=0., peak=0., vol=.0035, hem=(1.176, 1.188, 1.206, 1.190, 1.166), wide=(.172, .142, .120), neck=(.114, .116, .112), off=.011, soft=4, ease=20)
LOOSEHOOD = hoodfolds([.012, .031, .058, .096], 1.2)
DEEPHOOD = hoodfolds([.009, .023, .043, .072, .110], 1.05)
# ---------- putting them in the file ----------
def thin(P, l, A, K, ring=True, rows=None):
    """fewer points: the folds are worked out on a fine grid and stored on a coarser one. rows = where the rows go (A x K, places in the fine grid), or evenly"""
    a, k = P.shape[:2]; i, j = np.meshgrid(np.arange(A) * (a / A if ring else (a - 1) / (A - 1)), np.linspace(0, k - 1, K), indexing="ij"); j = j if rows is None else rows; f = lambda X: map_coordinates(X, [i, j], order=1, mode="grid-wrap" if ring else "nearest"); return np.stack([f(P[..., c]) for c in range(3)], -1), f(l)
def creases(P, ring=True, n=6, deep=.0022):
    """the shade in the folds: darker where the cloth lies deeper than round about, a little lighter on the back of a fold"""
    d = ((smoothgrid(P, n, ring=ring) - P) * gridnormals(P, ring)).sum(-1)[..., None]; d = smoothgrid(d, 2, ring=ring) - smoothgrid(d, 40, ring=ring); return np.clip(1 - .45 * d[..., 0] / deep, .40, 1.12)
def cloth(P, l=None, ring=True, b=0., c=0., x="crepe", u0=0., deep=.0022):
    """a grid as a piece: uv = metres round and along, ao = the shade in its folds"""
    A, K = P.shape[:2]; V = P.reshape(-1, 3); T = quads2tris(V, grid(A, K, ring)); n = normals(V, T); T = T if (n * (V - C)).sum() > 0 else T[:, ::-1]; ar = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, K // 2], axis=0), axis=1))] + u0
    if l is None: l = np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1)
    return piece(V, T, b, c, STUFF[x], ao=creases(P, ring, deep=deep).ravel(), uv=np.stack([ar[:, None] * np.ones((1, K)), l], -1).reshape(-1, 2))
HIJABS = dict(hijab=dict(wound=WOUND['hijab'], hood=CLASSICHOOD, set_=9., tent=9., wide=(.190, .158, .130), hem=(1.176, 1.196, 1.222, 1.198, 1.172)), drape=dict(wound=WOUND['drape'], hood=LOOSEHOOD, vol=.021, set_=8., tent=9., peak=.009, open_=4., wide=(.216, .170, .140), hem=(1.140, 1.166, 1.208, 1.176, 1.146)),
              wrap=dict(wound=WOUND['wrap'], hood=DEEPHOOD, vol=.015, set_=12., tent=8., wide=(.182, .152, .128), hem=(1.186, 1.204, 1.228, 1.206, 1.182)), sport=SPORT)
def make(k, body, sk, face):
    """-> the piece, does it follow the body (else only the head). body, face = what it lies on"""
    if k in HIJABS:
        how = dict(HIJABS[k]); w = how.pop("wound", None); P, l, neck = shawl(body, sk, **how); W = w and windup(P, used(body), w)
        rows = placed(l, neck, 96, short=.024 * over_hem(180 - 360 * np.arange(len(l)) / len(l))) if w else None; P, l = thin(P, l, 96, 41, rows=rows); X, L = rolled(P, l); g = [cloth(X, L, x="crepe" if w else "jersey", deep=.0017 if w else .0060)]
        if w: g.append(cloth(W, x="crepe", u0=.5, deep=.0012))
        if k != "sport": g.append(cloth(under(sk, back=HIJABS[k].get("open_", 0) + 4), ring=False, b=1., x="jersey"))
        return {**glue(*g), **(dict(low=X.shape[0] * X.shape[1]) if w else {})}, True
    if k == "turban": return outside(glue(*turban(sk, face), cloth(under(sk, 40, low=64.), ring=False, c=1., x="jersey")), face), False
    P, l = curtain(body, sk); P, l = thin(P, l, 100, 36, False); cords = agal(sk); cur = cloth(P, l, False, x="cotton"); cur["c"][:, 0] = np.clip(1 - (l[:, -1:] - l) / .045, 0, 1).ravel()      # how near the hem is, for the shemagh's border
    for q in cords: q["c"][:, 1] = 1; q["c"][:, 2] = STUFF["cord"]
    top = cloth(dome(sk), x="cotton"); a_, th = (np.radians(x) for x in angles(unit(top["V"] - C))); top["uv"] = .180 * th[:, None] * np.c_[np.sin(a_), np.cos(a_)]      # the weave runs straight over the top of the head
    return glue(cur, top, cloth(flap(sk), ring=False, x="cotton", u0=.2), *cords), True
def outside(g, *others, k=64):
    """without the triangles that nobody can see from anywhere (what lies wholly under other bands); for the stiff pieces"""
    V, T = g["V"], g["T"]; R = Rays((V, T), *others); u, a = (np.arange(k) + .5) / k * 2 - 1, np.arange(k) * 2.399963; h = np.sqrt(1 - u * u); m = V[T].mean(1); on = np.zeros(len(T), bool)
    for p in (m, *(m + (V[T[:, j]] - m) * .85 for j in range(3)), *(m + (V[T[:, j]] + V[T[:, j - 1]] - 2 * m) * .42 for j in range(3))):
        for d in np.c_[h * np.cos(a), h * np.sin(a), u]: i = np.where(~on)[0]; on[i] = R.dist(p[i] + d * .0006, np.broadcast_to(d, (len(i), 3)), 9.) > 1
    near = np.zeros(len(V), bool); near[T[on]] = True; on = near[T].any(1)                            # and their neighbours, so that no slit is left
    i, t = np.unique(T[on], return_inverse=True); return dict({q: g[q][i] for q in ("V", "N", "c", "uv", "ao")}, T=t.reshape(-1, 3))
# what the app has to know: bare = no short hair is drawn on the skin round it, hides = parts of the clothes, cap = how much lighter (+) or darker (-) the cap under the scarf is, seam = stitched seams
MORE = {**{k: dict(bare=1, hides=["hood"], cap=c) for k, c in (("hijab", .14), ("drape", -.20), ("wrap", .16))}, "sport": dict(bare=1, hides=["hood"], seam=[0, 1, 0]), "turban": dict(bare=1)}
def coarse(mo, steps=89):
    """the moves that follow a face shape, only where they can be seen and in steps of about a tenth of a millimetre (89 steps go evenly into the file's 2047): that halves what they weigh in the file"""
    out = {}
    for k, m in mo.items(): m = m * ss(.0003, .0010, np.linalg.norm(m, axis=1))[:, None]; r = max(float(np.abs(m).max()), 1e-9); out[k] = (np.round(m / r * steps) / steps * r).astype(np.float64)
    return out
def evened(a, hidden, T, low, n=12, m=5):
    """the light on a cloth that lies partly under another: points that nobody can see take the light of their nearest visible neighbours (they are dark, and would draw
    dark teeth out from under the edge above them), and then the brush evens it out, so that the shadow along the edge is one soft band. low = how many of the points belong to the lower cloth"""
    e = np.r_[T[:, :2], T[:, 1:], T[:, [2, 0]]]; e = np.r_[e, e[:, ::-1]]; a, ok = a.copy(), ~hidden; c = np.maximum(np.bincount(e[:, 0], minlength=len(a)), 1)
    for _ in range(n): w = np.bincount(e[:, 0], ok[e[:, 1]], len(a)); s = np.bincount(e[:, 0], ok[e[:, 1]] * a[e[:, 1]], len(a)); new = ~ok & (w > 0); a[new] = s[new] / w[new]; ok = ok | new
    for _ in range(m): a[:low] += (np.bincount(e[:, 0], a[e[:, 1]], len(a)) / c - a)[:low] * .7
    return a
def add_covers(pk, items, P, W, T, reg, MO, ONLY=None, log=print):
    """called from build.py: every head cloth as cover-<id>, and the beanie as hat-beanie"""
    body, sk = solid(); hooded = solid(hood=True)[0]; skin = (P + MO["flat"], T[reg == 0])
    for k in [*HIJABS, "turban", "ghutra"]:
        if ONLY and "cover-" + k not in ONLY: continue
        g, soft = make(k, body if k in HIJABS else hooded, sk, skin); v, t = g["V"], g["T"]; R = Rays((v, t), skin); a_ = ambient(R, v, g["N"], far=.10, off=.002); dark = a_ < .20; a_ = a_ * (.45 + .55 * ambient(R, v, g["N"], far=.020, off=.0008, k=48)); a_ = evened(a_, dark, t, g.get("low", 0)) if "low" in g or k == "turban" else a_; kw = dict(bone="head")
        mo = None
        if soft: mo = worn(v, P, MO); mo.update({"chin" + n[4:]: m for n, m in worn(v, P, {"face" + n[4:]: m for n, m in MO.items() if n[:4] == "chin"}).items()}); hw = follow(v, P, W, t); k_ = ss(1.225, 1.330, v[:, 2])[:, None]; low = hw.copy(); low[:, [i for i, x in enumerate(NAMES) if x[:3] in ("arm", "for", "han", "sho")]] *= .35; low[:, IX["chest"]] += .4; low /= low.sum(1, keepdims=True); hw = low * (1 - k_); hw[:, IX["head"]] += k_[:, 0]; kw = dict(W=hw)
        pk.add("cover-" + k, v, t, np.c_[np.clip(a_ * 1.1 * g["ao"], 0, 1), g["c"]], uv=g["uv"], wide=True, morphs=coarse(mo) if soft else None, **kw); items["cover-" + k] = dict(slot="cover", mat="scarf", **MORE.get(k, {})); log("cover-" + k, v, t)
    if not ONLY or "hat-beanie" in ONLY:
        skin = (P, T[reg == 0]); B, info = beanie(sk, skin); g = cloth(B, x="knit"); g["uv"][:, 0] = np.repeat(np.arange(B.shape[0]) / 3., B.shape[1]); v, t = g["V"], g["T"]; a_ = ambient(Rays((v, t), skin), v, g["N"], far=.10, off=.002)
        pk.add("hat-beanie", v, t, np.c_[np.clip(a_ * 1.1, 0, 1), g["c"]], uv=g["uv"], wide=True, bone="head"); items["hat-beanie"] = dict(slot="hat", mat="scarf", **info); log("hat-beanie", v, t)
