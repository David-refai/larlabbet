"""Head coverings (David's sheet of 10, 2026-12-23): a hijab with one fold under the chin, three wound hijabs, a sport hijab, a turban, the ghutra and the
shemagh with their black cord (agal), and a knitted beanie. Each one is a grid of points: the hijabs run from the edge round the face over the head, close
round the neck and out over the shoulders, where they lie on the widest top. The folds beside the face are rounded ridges between valley lines (hoodfolds,
across_fold), and the fold under the chin (crescent) or the end of the cloth that is wound round the neck (windup, WOUND) is a grid of its own on top of the rest.
The hijab with one fold and the ghutra have fallen by themselves in Blender's cloth simulation (hang); the results are kept in cache/cover-<id>.npz, so a build
does not need Blender. After a change of head, neck or tops: python3 covers.py classic ghutra
The cloths over the shoulders follow the head above the neck and the chest below it; turban and beanie follow the head stiffly, like a hat.
tint: r = light, g = second colour (the cap under a hijab; on the ghutra how near the hem is), b = third colour (dark: the cap under the turban, the cord), a = the stuff: see STUFF.
uv = metres across and along the cloth (for the weave and the shemagh's checks); on the beanie u counts the ribs and v is metres from the fold of its edge. The light's directions (normals) are only stored for the beanie: the app works out the others."""
from functools import lru_cache
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates, maximum_filter, minimum_filter1d
from clothes import *
from faces import worn
from face import _grown
from rig import follow, NAMES, IX
from hair import C, Skull, direction, slerp, angles, curve_, out_of
from specs import Face, LOBE, rings
STUFF = dict(crepe=0., jersey=.25, cotton=.5, cord=.75, knit=1.)
def grid(A, K, ring=True):
    """the quads of A columns x K rows; ring = the last column meets the first"""
    i, j = (x.ravel() for x in np.meshgrid(np.arange(A if ring else A - 1), np.arange(K - 1), indexing="ij")); f = lambda i, j: i % A * K + j; return np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]
def solid(head=False, hood=False):
    """what a cloth lies on: the neck and the widest top (with `hood` also its hood, which only a hijab takes away); with `head` also the head, without ears that stand out"""
    hd = top_hoodie(); m = hd["parts"][0][2]; v, t = hd["V"], hd["T"] if hood else hd["T"][:m // 3]; sk = Skull(P0, T0); q = P0 - C; l = np.linalg.norm(q, axis=1); d = q / l[:, None]; H = np.where((EAR | (ZB > 1.42))[:, None], C + d * np.minimum(l, sk.r(d) + .002)[:, None], P0)
    z = P0[T0][:, :, 2]; k = (z.min(1) > 1.21) & ~ARM[T0].any(1) & (head | (z.max(1) < 1.300)); return (np.r_[H, v], np.r_[T0[k], t + len(H)]), sk
def used(m): V, T = m; i, j = np.unique(T, return_inverse=True); return V[i], j.reshape(T.shape)
def together(*m): o = np.cumsum([0] + [len(v) for v, _ in m]); return np.concatenate([v for v, _ in m]), np.concatenate([t + a for (_, t), a in zip(m, o)])
def ground(m): v, t = used(m); return cKDTree(v), v, normals(v, t)       # what `lie` and `out_of` want to know about the thing under a cloth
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
def shawl(body, sk, set_=5., tent=7., peak=.006, open_=0., vol=.014, hem=(1.085, 1.120, 1.172, 1.140, 1.118), wide=(.238, .162, .136), neck=(.106, .114, .108), off=.010, hood=None, soft=2, tuck=.004, ease=12, rim=None, thick=None, tip=0., nape=1., A=280, K=190):
    """a cloth from the edge round the face, over the head, close round the neck and out over the shoulders; hem = its height at the back, over the shoulder and in front.
    rim = the edge as places in front of the face instead of on it, thick = how far out from the skull the cloth lies in every direction, tip = how far the corners over the shoulders stick out"""
    p = 360 * np.arange(A) / A; q, sg = loop(p); d = direction(*opening(q, sg, set_, tent, open_)); hit, _, ok = Rays((P0, T0)).hit(C + d * .4, -d); e = np.where(ok[:, None], hit + d * .0042, sk.at(d, .0075)); e = C + unit(e - C) * (gaussian_filter1d(np.linalg.norm(e - C, axis=1), 2, mode='wrap') + peak * np.exp(-(q / 17) ** 2))[:, None]; e = e if rim is None else rimmed(rim, A); al = np.radians(180 - q) * sg; co, si = np.cos(al), np.sin(al); fr = co > 0
    nr = np.c_[neck[0] * si, .034 - np.where(fr, neck[1], neck[2]) * co, 1.274 - .010 * co]
    he = np.c_[(wide[0] + tip * np.exp(-((q - 88) / 9) ** 2)) * si, .026 - np.where(fr, wide[1], wide[2]) * co, np.interp(q, [0, 45, 90, 130, 180], hem)]; mid = nr + (he - nr) * [.62, .62, .42]; P, S0 = [], []
    for i in range(A):
        a, g = unit(e[i] - C), unit(nr[i] - C); t = np.linspace(0, 1, 40)[:, None]
        if q[i] < 150: v_ = direction(np.interp(q[i], [0, 30, 60, 90, 120, 150], [180, 158, 132, 108, 92, 60]) * sg[i], np.interp(q[i], [0, 30, 60, 90, 120, 150], [62, 74, 92, 108, 128, 145])); d = unit(np.where(t < .62, slerp(a[None], v_[None], np.minimum(t / .62, 1)), slerp(v_[None], g[None], np.clip((t - .62) / .38, 0, 1))))
        else: d = unit(a * (1 - t) + g * t)
        t = t[:, 0]; r0, r1 = np.linalg.norm(e[i] - C), np.linalg.norm(nr[i] - C); hull = sk.r(d) + .0075 + vol * np.sin(np.pi * t) ** .7 if thick is None else sk.r(d) + thick(d); hull = hull if rim is None else hull + (r0 - hull[0]) * fall(t, 0, .22); w = np.maximum(ss(.72, 1, t), np.clip(q[i] - 110, 0, 40) / 40); R = hull * (1 - w) + (r0 + (r1 - r0) * t) * w; R[0] = r0
        c = np.r_[C + d * R[:, None], curve_([nr[i], mid[i], he[i]], 40)[1:]]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; u = np.linspace(0, l[-1], K); P.append(np.stack([np.interp(u, l, c[:, j]) for j in range(3)], 1)); S0.append(l[39] / l[-1])
    P = np.array(P); t = np.linspace(0, 1, K)[None] * np.ones((A, 1)); body = used(body); low = fall(P[..., 2], 1.285, 1.310); ax_ = np.array([0, .030]); rr = np.linalg.norm(P[..., :2] - ax_, axis=-1); at = lambda z: np.array([np.interp(z, P[i, ::-1, 2], rr[i, ::-1]) for i in range(A)])[:, None]      # from the ears' height it runs straight in to the neck
    z = P[..., 2]; most = at(1.290) + (at(1.500) - at(1.290)) * np.clip((z - 1.290) / .210, 0, 1) ** nape + tuck; w = ss(1.285, 1.318, z) * fall(z, 1.480, 1.505) * fall(q, 118, 142)[:, None] * ss(.03, .32, t); P[..., :2] = ax_ + (P[..., :2] - ax_) * (1 + (np.minimum(most / rr, 1) - 1) * w)[..., None]; P = P + (gaussian_filter1d(P, 9, axis=1, mode="nearest") - P) * (bell(z, 1.480, .050) * ss(.03, .30, t))[..., None]
    tr = (cKDTree(body[0]), body[0], normals(*body)); keep = ss(0, .05, t); P = smoothgrid(P, 14, keep); P = P + (gaussian_filter1d(P, ease, axis=1, mode="nearest") - P) * bell(P[..., 2], 1.275, .0038 * ease)[..., None]      # no sharp crease where the neck meets the chest
    for _ in range(3): P = smoothgrid(lie(tr, P, off, low), 10, keep * low)
    l = np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); s = l - gaussian_filter1d(np.array(S0) * l[:, -1], 10, mode='wrap')[:, None]; s = gaussian_filter1d(s, 8, axis=0, mode='wrap'); w = np.degrees(al)[:, None] * np.ones_like(l); h = np.zeros_like(l)
    if hood: h = np.maximum(h, folds(p[:, None] * np.ones_like(l), l, *hood))
    h = h + .0030 * np.exp(-((l - .007) / .006) ** 2) * fall(q, 60, 100)[:, None] + peak * .9 * np.exp(-(q[:, None] / 13) ** 2) * fall(l, .004, .085)                # the crease that runs back from the point over the forehead
    N = smoothgrid(gridnormals(P), 12); P = P + N * h[..., None]; P = smoothgrid(P, soft, keep); P = lie(tr, P, off * .6, low, 4, 5); return P, l, (l - s)[:, 0]
def rimmed(pts, A):
    """the edge round the face through a few places (degrees round: 0 = over the forehead, 180 = under the chin; x, y, z on the figure's left side), the same on both sides"""
    q, x, y, z = np.array(pts, float).T; k = np.r_[q, 360 - q[-2:0:-1], 360]; f = lambda v, s=1: CubicSpline(k, np.r_[v, s * v[-2:0:-1], v[0]], bc_type="periodic")(360 * np.arange(A) / A); return np.stack([f(x, -1), f(y), f(z)], 1)
def placed(l, neck, A, n=(12, 17, 6, 5), short=0.):
    """where the rows of the stored grid go: close together in the folds beside the face, even over the head, few under the wound part, where nobody sees them. n = how many rows each stretch gets, short = how much of each column is left out at the hem"""
    a, k = l.shape; end = l[:, -1] - short; b1 = np.minimum(.070, .35 * neck); b2 = np.maximum(b1 * 1.6, neck - .075); b3 = neck + .105 * ss(.15, .19, end - neck) + .60 * (end - neck) * ss(.19, .15, end - neck); cut = np.stack([0 * b1, b1, b2, b3, end], 1)
    at = np.concatenate([np.linspace(cut[:, q], cut[:, q + 1], m, endpoint=False, axis=1) for q, m in enumerate(n)] + [cut[:, -1:]], 1); j = np.array([np.interp(at[i], l[i], np.arange(k)) for i in range(a)]); i, r = np.meshgrid(np.arange(A) * a / A, np.arange(j.shape[1]), indexing="ij"); return map_coordinates(j, [i, r], order=1, mode="grid-wrap")
def rolled(P, l, shut=False):
    """a rounded edge along both ends of the rows: round the face it turns in to the skin, under the chin as far as the throat, so nobody sees in behind the cloth; along the hem it is folded under. shut = from the cheeks down it goes all the way in to the neck -> points, metres along"""
    deep = .0100 + .0280 * ss(105, 170, loop(360 * np.arange(len(P)) / len(P))[0])[:, None, None]; n = gridnormals(P); i0, i1 = unit(P[:, 4:5] - P[:, :1]), unit(P[:, -5:-4] - P[:, -1:]); a, b = P[:, :1], P[:, -1:]
    inner = a - n[:, :1] * deep + i0 * .004; inner = inner + (a * [.35, 0, 1] + [0, 0, .006] - inner) * ss(88, 115, loop(360 * np.arange(len(P)) / len(P))[0])[:, None, None] if shut else inner
    X = np.concatenate([inner, a - n[:, :1] * .0062, a - n[:, :1] * .0032 - i0 * .0018, a - n[:, :1] * .0008 - i0 * .0012, P, b - n[:, -1:] * .0010 - i1 * .0012, b - n[:, -1:] * .0030 + i1 * .0006, P[:, -3:-2] - n[:, -3:-2] * .0034], 1); z = np.zeros((len(l), 3)); return X, np.concatenate([z, z[:, :1], l, z + l[:, -1:]], 1)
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
# ---------- cloth that falls by itself ----------
def hang(v, q, pin, body, rest=None, frames=26, bend=1., mass=.25, stiff=12, shear=5, damp=3, gap=.004, own=0.):
    """lets a grid of cloth fall over a body in Blender's cloth simulation. pin = 1 where it is held, rest = the shape it is cut to, own = how near it may come to itself (0 = not looked at)"""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    def obj(n, v, q): me = bpy.data.meshes.new(n); me.from_pydata(v.tolist(), [], q.tolist()); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
    b = obj("body", *body); b.modifiers.new("col", "COLLISION"); b.collision.thickness_outer = gap; b.collision.thickness_inner = .02; b.collision.cloth_friction = 8
    o = obj("cloth", v, q); g = o.vertex_groups.new(name="pin"); [g.add([int(i)], float(w), "REPLACE") for i, w in enumerate(pin) if w > 0]
    m = o.modifiers.new("cloth", "CLOTH"); s = m.settings; s.quality = 5; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = shear; s.bending_stiffness = bend; s.vertex_group_mass = "pin"; s.pin_stiffness = 1; s.air_damping = damp
    if rest is not None: o.shape_key_add(name="Basis"); r = o.shape_key_add(name="rest"); r.data.foreach_set("co", rest.ravel()); r.value = 0; s.rest_shape_key = r
    k = m.collision_settings; k.distance_min = gap; k.collision_quality = 2; k.use_self_collision = own > 0; k.self_distance_min = max(own, .001); m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); a = np.empty(len(e.vertices) * 3); e.vertices.foreach_get("co", a); return a.reshape(-1, 3)
KNOT_, KNOTR = np.array([0, .150, 1.474]), .060                         # where the hair is tied, low at the back, and how big the knot is
def hair(sk, d, face=False):
    """how far out from the skull's middle the hair under the cloth reaches in the direction d: a little outside the skull, with the knot at the back. face = keeps inside the skin in front, where there is no hair"""
    az, th = angles(d); r = sk.r(d) + .013 - .004 * ss(100, 150, np.abs(az)) * ss(20, 45, th); b = KNOT_ - C; m = (d * b).sum(-1); q = b @ b - m ** 2; s = np.where(q < KNOTR ** 2, m + np.sqrt(np.maximum(KNOTR ** 2 - q, 0)), 0)
    h = np.clip(.5 + .5 * (s - r) / .030, 0, 1); r = np.where(s > 0, r + (s - r) * h + .030 * h * (1 - h), r); return r + (sk.r(d) - .012 - r) * fall(np.abs(az), 70, 95) * ss(38, 50, th) if face else r
def haired(sk, body):
    """the head with its tied hair, the neck and the clothes, for a cloth to fall on"""
    az, th = np.meshgrid(np.arange(0, 360, 5.), np.linspace(1, 124, 34), indexing="ij"); D = direction(az, th); H = (C + D * hair(sk, D, True)[..., None]).reshape(-1, 3); t = quads2tris(H, grid(72, 34)); t = t if (normals(H, t) * (H - C)).sum() > 0 else t[:, ::-1]; v, u = used(body); return np.r_[H, v], np.r_[t, u + len(H)]
def fallen(k, A, K, ring=True):
    """a simulated cloth from cache/, on a finer grid"""
    X = np.load(os.path.join(CACHE, f"cover-{k}.npz"))["v"].astype(float); a, n = X.shape[:2]; i, j = np.meshgrid(np.arange(A) * a / A if ring else np.linspace(0, a - 1, A), np.linspace(0, n - 1, K), indexing="ij"); X = np.concatenate([X[-4:], X, X[:4]] if ring else [2 * X[:1] - X[4:0:-1], X, 2 * X[-1:] - X[-2:-6:-1]]); return np.stack([map_coordinates(X[..., c], [i + 4, j], order=3, mode="nearest") for c in range(3)], -1)
# ---------- the hijab with one fold ----------
# Its edge stands in front of the face, so that the face lies deep in the cloth; the cloth bulges over a knot of hair at the back; and under the chin there is a single wide fold, that comes out of
# the cloth beside one cheek, hangs in a bow under the chin and goes over the other shoulder (crescent).
RIM = [(0, 0, -.136, 1.655), (12, .029, -.134, 1.648), (25, .055, -.129, 1.631), (40, .081, -.123, 1.604), (55, .1025, -.115, 1.572), (70, .115, -.102, 1.538), (90, .1195, -.085, 1.495), (110, .1165, -.077, 1.450), (125, .1085, -.074, 1.412), (140, .094, -.082, 1.378), (155, .070, -.098, 1.354), (168, .038, -.111, 1.343), (180, 0, -.117, 1.340)]
def reshaped(rim):
    """the edge was measured on the first head. Where the skull has been made higher and rounder since (SKULL in face.py), it stands out as much further as the skin does, so the cap under it stays behind it"""
    q = np.array(rim, float); d = unit(q[:, 1:] - C); out = lambda X: .6 - Rays((X, quads2tris(X, Q))).dist(C + .6 * d, -d); q[:, 1:] += d * ((out(headscale(G)) - out(_grown(G))) * fall(q[:, 0], 100, 140))[:, None]; return q
RIM = reshaped(RIM)
BROWBAND = [(0, 1.603), (.04, 1.6005), (.075, 1.589), (.098, 1.572), (.112, 1.548), (.118, 1.520)]                      # the lower edge of the cap under it, as seen from the front: x, z
AT_ = [0, 40, 75, 110, 140, 180, 220, 250, 285, 320]                    # degrees round the edge, for the lines of the folds
def valleys(lines, k=(2.3, 1.55, 1.08, 1., .86, .70)): k = [*k, *k[-2:0:-1]]; return PchipInterpolator(np.r_[np.array(AT_) - 360, AT_, np.array(AT_) + 360], np.tile([[x * q for x in lines] for q in k], (3, 1)))
def across_fold(l, L, H, skew=1.5):
    """rounded folds between the valley lines L (columns x lines, metres along) with the heights H (columns x folds)"""
    out = np.zeros_like(l)
    for k in range(L.shape[1] - 1): u = (l - L[:, k:k + 1]) / np.maximum(L[:, k + 1:k + 2] - L[:, k:k + 1], 1e-4); out = np.maximum(out, np.where((u > 0) & (u < 1), H[:, k:k + 1] * roll(u, skew), 0))
    return out
def where_z(P, l, i, z):
    """how far along column i the cloth is at the height z, seen from the hem upwards"""
    zz = P[i, ::-1, 2]; m = int(np.argmax(zz)) + 1; return float(np.interp(z, np.maximum.accumulate(zz[:m]), l[i, ::-1][:m]))
# lines round the figure, in degrees from the middle of the forehead towards the figure's left (180 = under the chin): metres along from the edge round the face, or "height"
FOLD_TOP = [(244, .004), (232, .003), (222, .001), (212, .002), (196, .008), (180, .016), (165, "1.311"), (150, "1.311"), (130, "1.317"), (110, "1.327"), (90, "1.337"), (70, "1.350"), (45, "1.366"), (25, "1.392"), (8, "1.420")]       # the upper edge of the fold
FOLD_LOW = [(244, .038), (228, .046), (212, .062), (196, .080), (180, .094), (165, "1.240"), (150, "1.243"), (130, "1.254"), (110, "1.268"), (90, "1.279"), (70, "1.276"), (45, "1.278"), (25, "1.296"), (8, "1.330")]   # and where it goes back in to the rest
FOLD_HIGH = [(244, -.002), (234, .0008), (220, .009), (202, .019), (180, .0245), (150, .0245), (120, .022), (95, .018), (75, .014), (55, .012), (38, .009), (20, .0035), (8, 0.)]
BOW = [(262, "1.352"), (244, "1.326"), (226, "1.290"), (210, "1.258"), (194, "1.236"), (178, "1.224"), (162, "1.219"), (146, "1.222"), (128, "1.236"), (110, "1.254"), (92, "1.272"), (74, "1.285")]        # a soft crease on the chest that hangs in the same bow
def table(tab, P, l):
    A = len(P); q = [t[0] for t in tab][::-1]; v = [where_z(P, l, int(round(a / 360 * A)) % A, float(x)) if isinstance(x, str) else x for a, x in tab][::-1]; f = PchipInterpolator(q, v); return lambda p: f(np.clip(p, q[0], q[-1]))
SECTION = PchipInterpolator([0, .06, .2, .4, .62, .8, .92, 1], [.66, .84, .98, 1., .90, .66, .36, -.10]); SAG = PchipInterpolator([0, .5, .8, .93, 1], [0, .3, 1., .9, .2]); RUNOUT = PchipInterpolator([0, .035, .09, .17, .30, .55, .80, .92, 1], [0, .62, .92, 1., .94, .60, .18, .02, 0])
def crescent(P, l, U=84, sag=.009):
    """the single fold, a grid of its own on the cloth P: a rounded upper edge that stands out from the neck, a full back, and a lower side that hangs over the crease under it -> its points, which place on the cloth each one lies over (part of the way round, metres from the edge), and how far each column has become a fold of its own"""
    A, K = P.shape[:2]; N = smoothgrid(gridnormals(P), 30); a0, a1 = FOLD_TOP[0][0], FOLD_TOP[-1][0]; p = np.linspace(a0, a1, U); H = table(FOLD_HIGH, P, l)(p); a, b = table(FOLD_TOP, P, l)(p), table(FOLD_LOW, P, l)(p); out, over = [], []; i = p / 360 * A; on = np.clip(H / .02, 0, 1); tail = ss(52, 112, p)       # tail = 0 where it runs out behind the shoulder: there its upper edge is a last soft step, and its lower side goes over into the cloth (RUNOUT)
    def at(L, h): over.append(L); j = np.array([np.interp(x, l[int(round(q)) % A], np.arange(K)) for x, q in zip(L, i)]); f = lambda X: np.stack([map_coordinates(X[..., c], [i, j], order=1, mode="grid-wrap") for c in range(3)], -1); return f(P) + unit(f(N)) * h[:, None]
    for d, h in ((.022, .08), (.011, .34), (.003, .56)): out.append(at(a + d, h * H * tail * ss(12, 38, a0 - p) - .0012 - .0040 * fall(H * tail, .002, .010)))                  # the inside of the edge
    for v in (0, .025, .06, .11, .165, .22, .28, .34, .40, .46, .52, .58, .64, .70, .76, .82, .87, .915, .95, .98, 1.):
        rim = fall(v, 0, .14) * fall(a0 - p, 12, 38)              # at the start its upper edge is the edge of the cloth, not a second one on top of it
        out.append(at(a + (b - a) * v + sag * SAG(v) * on, (SECTION(v) * H * tail) * (1 - rim) - .0015 * rim + H * RUNOUT(v) * (1 - tail) - .0045 * np.maximum((1 - tail) * max(fall(v, 0, .04), ss(.88, 1, v)), ss(.9, 1, v))))
    X = np.stack(out, 1); X = X + (gaussian_filter1d(X, 2.2, axis=0, mode="nearest") - X) * ss(0, 6, np.minimum(np.arange(U), U - 1 - np.arange(U)))[:, None, None]; own = ss(4, 34, a0 - p)[:, None]       # it begins as the folds beside the cheek, in their shape and their light, and grows out of them: own = 0 is still the cloth itself, 1 the fold on its own
    return np.concatenate([X[:, :3], smoothgrid(X, 2, own, ring=False)[:, 3:]], 1), np.stack([np.tile(i[:, None] / A, len(over)), np.stack(over, 1)], -1), own
def spread(body, sk): return shawl(body, sk, rim=RIM, thick=lambda d: hair(sk, d) - sk.r(d) + .006, peak=.003, wide=(.192, .152, .130), hem=(1.150, 1.176, 1.210, 1.166, 1.148), tip=.020, nape=1.3, ease=18)
def fall_classic(body, sk, A=130, K=76, more=.12, longer=.03, bend=2., frames=26):
    """the cloth is cut wider and longer below the ears than it starts, so that it falls in folds from the knot of hair to the shoulders"""
    P, l, _ = spread(body, sk); X, L = thin(P, l, A, K); q = loop(360 * np.arange(A) / A)[0]; pin = np.maximum(fall(L, .010, .030), fall(L, .150, .210) * ss(1.50, 1.56, X[..., 2])); ax_ = np.array([0, .030]); rest = X.copy(); rest[..., :2] = ax_ + (X[..., :2] - ax_) * (1 + more * ss(1.50, 1.40, X[..., 2:])); rest[..., 2] -= longer * np.clip((1.50 - X[..., 2]) / .20, 0, 1) * ss(150, 110, q)[:, None]
    return hang(rest.reshape(-1, 3), grid(A, K), pin.ravel(), haired(sk, body), None, frames, bend).reshape(A, K, 3)
CAPE = np.array([0, .020, 1.300]), PchipInterpolator([0, 30, 50, 65, 75, 85, 95, 110], [.212, .210, .205, .200, .202, .216, .246, .300])       # the hem in front: how far from the middle of the neck the cloth reaches, by degrees round from the front; it ends in a corner over each shoulder
HOODLINES, HOODHIGH = [0, .015, .040, .075, .115], [.0045, .0120, .0130, .0100]
def single(body, sk):
    """-> the grid of the cloth and metres along it, the shade in its folds, and the single fold: its points, the places it lies over, its shade"""
    P, l, neck = spread(body, sk); A, K = l.shape; p = 360 * np.arange(A) / A; q, sg = loop(p); G = smoothgrid(fallen("classic", A, K), 10); P = P + (G - P) * (ss(0, .08, l - .05 - .09 * fall(q, 40, 75)[:, None]) * fall(q, 118, 148)[:, None])[..., None]
    P[..., 0] *= 1 - .15 * ss(1.480, 1.385, P[..., 2]) * ss(1.255, 1.320, P[..., 2]) * ss(.01, .07, l); l = np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1)
    L = valleys(HOODLINES)(p); f = np.interp(q, [0, 25, 45, 75, 110, 140, 165, 180], [0, .25, .85, 1.15, 1.15, .75, .32, .18])[:, None]      # how high the folds are: full beside the cheeks, nearly gone under the chin, where there is to be one single fold
    h = across_fold(l, L, np.array(HOODHIGH)[None] * f)
    top, bow = table(FOLD_LOW, P, l)(p), table(BOW, P, l)(p); on = np.interp(p, [74, 100, 130, 200, 235, 262], [0, .7, 1, 1, .7, 0])[:, None]; S = np.stack([np.minimum(top, bow - .010), bow, l[:, -1] + .030], 1); h = np.maximum(h, across_fold(l, S, np.stack([0 * p + .0060, 0 * p + .0035], 1) * on, 1.8))
    N = smoothgrid(gridnormals(P), 12); keep = ss(0, .05, l); P = P + N * h[..., None]; P = smoothgrid(P, 2, keep)
    for m in (body, *tops()): P = lie(ground(m), P, .010, fall(P[..., 2], 1.290, 1.325), 4, 5)
    rows = [np.linspace(0, 1, 5)[:-1] * (L[:, 1:2])] + [L[:, k:k + 1] + (L[:, k + 1:k + 2] - L[:, k:k + 1]) * np.array(v) for k, v in ((1, (0, .22, .46, .70, .87, .96)), (2, (0, .22, .46, .70, .87, .96)), (3, (0, .25, .55, .80, .94)))]
    o = P - CAPE[0]; over = np.linalg.norm(o, axis=-1) - CAPE[1](np.clip(np.degrees(np.arctan2(np.abs(o[..., 0]), -o[..., 1])), 0, 110)); over = np.where(l < neck[:, None], -1, over); i = np.arange(A); k = np.maximum(np.argmax(over > 0, 1), 1); g0, g1 = over[i, k - 1], over[i, k]
    end = np.where(over.max(1) > 0, l[i, k - 1] + (l[i, k] - l[i, k - 1]) * np.clip(-g0 / np.maximum(g1 - g0, 1e-6), 0, 1), l[:, -1]); end = gaussian_filter1d(end, 3, mode="wrap")
    mid = gaussian_filter1d(np.maximum(neck - .02, np.where((p > 60) & (p < 215), top, 0)), 4, mode="wrap"); a = L[:, -1:]; b = np.maximum(mid - .004, L[:, -1] + .004)[:, None]; rows += [a + (b - a) * np.linspace(0, 1, 21)[:-1], b + (end[:, None] - b) * np.linspace(0, 1, 14)]
    at = np.maximum.accumulate(np.concatenate(rows, 1), 1); n = 104; j = np.array([np.interp(at[i], l[i], np.arange(K)) for i in range(A)]); i, r = np.meshgrid(np.arange(n) * A / n, np.arange(j.shape[1]), indexing="ij"); j = map_coordinates(j, [i, r], order=1, mode="grid-wrap")
    f = lambda X: map_coordinates(X, [np.meshgrid(np.arange(n) * A / n, np.arange(j.shape[1]), indexing="ij")[0], j], order=1, mode="grid-wrap"); ao = smoothgrid(creases(P, n=30, deep=.0011)[..., None], 14)[..., 0]
    F, over, own = crescent(P, l); c = over[..., 0] * A; like = map_coordinates(ao, [c, np.array([np.interp(x, l[int(round(q)) % A], np.arange(K)) for q, x in zip(c[:, 0], over[..., 1])])], order=1, mode="grid-wrap"); shade = like + (creases(F, False, n=12, deep=.0022) - like) * own; shade[:, :4] *= [.4, .4, .45, .85]      # dark in behind its upper edge
    return thin(P, l, n, j.shape[1], rows=j), f(ao), (F, over, shade)
def browband(face, sk, A=56, K=16):
    """the cap under it, seen between the edge of the cloth and the forehead"""
    x, z = np.array(BROWBAND).T; u = np.linspace(-1, 1, A); X = np.sign(u) * np.abs(u) * x[-1]; Z = CubicSpline(x, z, bc_type=((1, 0.), (2, 0.)))(np.abs(X)); h, _, ok = Rays(face).hit(np.stack([X, 0 * X - .6, Z], 1), np.array([0, 1., 0])); d0 = unit(h - C); az, th = angles(d0); d1 = direction(az * 1.02, th - 26)
    return np.array([[sk.at(slerp(a, b, np.maximum(t, 0)), .0008 if t < 0 else .0040) for t in np.linspace(-.05, 1, K)] for a, b in zip(d0, d1)])
# ---------- turban ----------
# where the lines of a band begin, how high they reach in the middle, and where they end, by how many degrees up from the turban's edge they lie: (degrees up, degrees round, degrees down from the top).
# The lowest line begins under one ear and passes over the forehead; the ones above it begin further and further back, so that the folds run side by side past the ear instead of meeting in a point, but none of them as far as the middle of the back: there the bands round the nape lie open, side by side all the way up
FRONT = dict(start=[(0, 95, 126), (30, 112, 120), (65, 130, 109), (110, 144, 92)], top=56., end=[(0, -146, 106), (45, -152, 95), (110, -150, 78)])
BACK = dict(start=[(0, 90, 126), (25, 82, 106), (55, 76, 86), (90, 70, 66)], top=-118., end=[(0, -112, 118), (30, -100, 98), (60, -92, 80), (90, -84, 62)])
def overears(D):
    """the cloth reaches further down over the ears than a straight band would"""
    az, th = angles(D); q = np.abs(az); return direction(az, th + 9. * np.exp(-((q - 80) / 26) ** 2) * ss(62, 108, th))
def slice_(sg, front, a, b, n=36, m=16, gap=.02):
    """directions of a band that runs from behind one ear (sg = 1: the figure's left) over the head (front) or round the nape to the other side. a, b = how far up from the turban's edge it lies (degrees);
    m = how many points across, or where they lie (0..1) -> directions (n x m), how wide the band is there (0..1). Every line is the circle on the head through its start, its middle and its end"""
    way = FRONT if front else BACK; up = np.linspace(a, b, m) if np.ndim(m) == 0 else a + (b - a) * m; at = lambda k: direction(sg * PchipInterpolator(*np.array(way[k], float).T[:2])(up), PchipInterpolator(*np.array(way[k], float).T[[0, 2]])(up))
    p, q = at("start"), at("end"); h = (way["top"] - up) if front else (-way["top"] - up); e = direction(np.where(h < 0, 180., 0.) if front else 180. + 0 * h, np.abs(h)); k = unit(np.cross(e - p, q - p)); c = k * (k * p).sum(1, keepdims=True); x = unit(p - c); y = np.cross(k, x); R = np.sqrt(1 - (c * c).sum(1))
    ang = lambda v: np.arctan2(((v - c) * y).sum(1), ((v - c) * x).sum(1)) % (2 * np.pi); g = ang(q); t = np.linspace(gap, 1 - gap, n)[:, None] * g; D = c + R[None, :, None] * (np.cos(t)[..., None] * x + np.sin(t)[..., None] * y); wide = np.linalg.norm(D[:, -1] - D[:, 0], axis=1); return overears(D), (wide / wide.max())[:, None]
def brow(az):
    """the turban's lower edge: degrees down from the top, round the head"""
    q = np.concatenate([slice_(sg, fr, 0, 1, 200, 2, 0.)[0][:, 0] for sg in (1, -1) for fr in (True, False)]); a_, th = angles(q); az = (np.asarray(az, float) + 180) % 360 - 180; k = np.abs((a_[None] - az.ravel()[:, None] + 180) % 360 - 180) < 3; return np.array([th[i].max() for i in k]).reshape(az.shape)
def core(sk, d, edge):
    """the shape the bands are wound on: d = directions, edge = how far down it goes there (degrees)"""
    az, th = angles(d); t = np.clip((edge - th) / edge, 0, 1); side = ss(35, 80, np.abs(az)) * ss(150, 110, np.abs(az)); r = sk.r(d) + .004 + ss(0, .16, t) * (.006 - .005 * side + (.017 - .015 * side) * np.sin(np.pi * np.clip(t * 1.1, 0, 1)) ** 1.5); P = C + d * r[..., None]; P[..., 2] += .044 * ss(.30, 1, t); return P
# the bands in the order they are wound, first round the nape and then over the forehead: side, over the forehead?, how many, how many degrees apart, points along each. Every band lies on the ones before it and goes in under the next one
BANDS = [(sg, front, i, w, i == n - 1, N) for sg, front, n, w, N in ((-1, False, 4, 18., 30), (1, False, 5, 18., 30), (-1, True, 5, 18., 46), (1, True, 5, 18., 46)) for i in range(n)]; LAP = 1.25      # LAP = how wide a band is, compared with how far it is to the next one
PLEAT = np.array([.03, .10, .21, .37, .56, .76, .92])                                              # where the points lie across a pleat: close together at its lower edge
ACROSS = np.r_[0, 0, PLEAT / 2, .5, .5 + PLEAT / 2, 1]                                             # and across a band of two pleats. Its first two points lie in the same direction, one down on the cloth below it and one up on the fold: there the band is as thick as cloth is
def turban(sk, face, A=72, K=16, k=2):
    """long pleated bands wound slanting round the head, crossing over the forehead, on a tight cloth -> pieces. The pleats lie like tiles on a roof: round and thick at the lower edge, thin at the upper one, where the next one begins.
    How dark it is in the folds is worked out here from the distance to them, as they are too narrow for the light that is worked out for every point"""
    az = 360 * np.arange(A) / A; ed = brow(az) - 3; t = np.linspace(0, 1, K)[None, :, None]; d = unit(slerp(direction(az, ed)[:, None], direction(np.array(180.), np.array(8.))[None, None] * np.ones((A, 1, 1)), t)); out = [cloth(core(sk, d, ed[:, None]), x="cotton")]
    for i, (sg, front, nr, wd, last, N) in enumerate(BANDS):
        D, wide = slice_(sg, front, nr * wd, (nr + LAP) * wd, n=N * 4 - 3, m=ACROSS); hit, _, ok = Rays(face, *((g["V"], g["T"]) for g in out)).hit((C + D * .45).reshape(-1, 3), -D.reshape(-1, 3)); r = np.linalg.norm(hit - C, axis=1).reshape(D.shape[:2]); top = maximum_filter(r, (9, 5), mode="nearest")[::4]      # what lies there already
        D, wide, r = D[::4], wide[::4], gaussian_filter1d(minimum_filter1d(r, 9, axis=0, mode="nearest"), 3, axis=0, mode="nearest")[::4] - .0015; n, m, _ = D.shape; u = ACROSS[None]; l = np.linspace(-1.5, 1.5, n)[:, None]; al = np.abs(l); ends = ss(.15, 1.1, al)
        rs = np.maximum(gaussian_filter(top, (2.2, 1.2), mode="nearest"), gaussian_filter(top, (1, 0), mode="nearest")); v = np.clip(u + .12 * np.sin(np.pi * u) * np.sin(1.3 * l + 2.1 * i), 0, 1); f = np.where(u == 1, 1., (v * k) % 1); j = np.floor(np.minimum(v * k, k - .01))      # f = how far up in its pleat a point lies, j = which pleat
        low = .85 if sg > 0 and front else .70; amp = (1 - .55 * ss(1.05, 1.42, al)) * (1 - .30 * j) * (.85 + .15 * np.sin(2.3 * l + 1.7 * i + 2 * j)) * (low + (1 - low) * ends)      # the pleats don't run quite even, and are drawn out flatter in the middle, where other bands cross over them, and at their ends
        q = np.abs(angles(D)[0]); h = (.0014 + .0026 * ss(.75, 1.15, al) * front + .0104 * amp * roll(1 - f, 2.6)) * wide ** .6 * (1 - .60 * ss(40, 75, q) * ss(150, 120, q))      # thinner over the ears, where many bands lie on each other
        w = np.where(np.arange(m) == 0, 0, np.sin(np.pi * np.maximum(u, .5)) ** .20) * ss(1.0, .955, al / 1.5); P = C + D * (r * (1 - w) + (rs + h) * w)[..., None]; g = cloth(P, ring=False, x="cotton")
        W = gaussian_filter1d(np.linalg.norm(np.diff(P[:, 1:], axis=1), axis=2).sum(1)[:, None], 2, axis=0, mode="nearest"); up, down = f * W / k, (1 - f) * W / k; c = 1 - .30 * (1 - ends) * (.5 + .5 * np.sin(1.9 * l + 2.7 * i + 3.1 * j)) * (j > 0)      # metres from the lower and the upper edge of the pleat; c: here and there the fold in the middle of a band is shallower
        b = np.where((nr == 0) & (j == 0), .25, 1.)      # the edge round the face is a rounded hem with light on it, not the bottom of a fold
        dark = (1 - .67 * b * c * np.exp(-(up / .0036) ** 2)) * (1 - .24 * b * c * np.exp(-(up / .0135) ** 2)) * (1 - .55 * c * np.exp(-(down / .0075) ** 2))
        if not last: dark = dark * np.where(u < 1 / LAP, 1 - .52 * np.exp(-((1 / LAP - u) * W / .0085) ** 2), .47)      # the shadow of the next band
        dark = np.clip(dark * (.55 + .45 * g["ao"].reshape(n, m)), .14, 1.1); dark[:, 0] = .18; g["ao"] = dark.ravel(); out.append(g)
    return out
def lobes(cover=None):
    """earrings with a covering that hides the ears: what hangs in the lobe still shows, the small rings further up on the ear don't -> for each kind how many metres it is let down, and how much of it is drawn (corners of triangles; what hangs in the lobe comes first); and how far in towards the head they hang.
    cover = the turban (points, triangles): it covers the lobes as well and lays the ears flat, so there the earrings come out from under the middle of its hem"""
    x, y, z = P0[LOBE]; out = {}; edge = close = 0
    if cover is not None: X = np.arange(x - .040, x + .020, .0005); hit, _, ok = Rays(cover).hit(np.c_[X, 0 * X + y, 0 * X + z - .06], np.array([0, 0, 1.])); low = np.where(ok, hit[:, 2], 9.); edge = low.min(); close = x - X[low < edge + .004].mean()
    for k, inside in (("hoop", .005), ("stud", .0035), ("set", .0055)):      # inside = how much of its top the cloth hides
        g = rings(k, Face(P0)); h = g["V"][g["T"]][..., 2].max(1); n = int(np.argmax(np.r_[h, 9.] > z + .020)); out[k] = [0 if cover is None else round(float(h[:n].max() - inside - edge), 4), 3 * n]
    return out, close
# ---------- ghutra and shemagh ----------
RING = (1.632, 1.608)                                               # how high the agal lies over the forehead and at the nape: nearly level
def ringz(az): return RING[0] + (RING[1] - RING[0]) * (1 - np.cos(np.radians(az))) / 2
def level(sk, az, z, off):
    """the points on the head (off = metres outside the skull) that lie at the height z, one for each place round it"""
    az = np.asarray(az, float); th = np.arange(4, 116, .5); d = direction(az[:, None] * np.ones(len(th)), th[None] * np.ones((len(az), 1))); h = C[2] + d[..., 2] * (sk.r(d) + off); return sk.at(direction(az, np.array([np.interp(-a, -b, th) for a, b in zip(np.broadcast_to(z, az.shape), h)])), off)
def fan(edge, at, z, rx, front, back, turn):
    """one line round the figure from front edge to front edge: rx, front and back = its half axes, turn = how far round to the front it reaches (degrees from the back), z = its height at the back, over the shoulder, at the tip beside it and at the front edge"""
    q = np.abs(180 - at); m = 180 - edge; b = np.radians(180 + np.sign(at - 180 + 1e-9) * q / m * turn); return np.c_[rx * np.sin(b), .022 - np.where(np.cos(b) > 0, front, back) * np.cos(b), PchipInterpolator([0, m * .50, m * .74, m], z)(q)]
# The cloth before it falls, line by line. Its front edge is the curve on David's sheet: close to the temple, out beside the cheek, in again beside the neck, and at the bottom the cloth goes out to a tip over the shoulder
LINES = [((1.545, 1.548, 1.550, 1.552), .172, .129, .160, 129), ((1.482, 1.485, 1.488, 1.490), .182, .117, .160, 139), ((1.425, 1.428, 1.431, 1.431), .187, .167, .160, 117), ((1.380, 1.383, 1.385, 1.385), .188, .260, .158, 103),
         ((1.340, 1.345, 1.350, 1.350), .194, .180, .155, 112), ((1.285, 1.292, 1.293, 1.293), .210, .137, .155, 128), ((1.230, 1.262, 1.262, 1.264), .228, .146, .160, 130), ((1.070, 1.150, 1.196, 1.236), .268, .137, .178, 136)]
@lru_cache
def tops():
    """the tops a cloth over the shoulders lies on, besides the hoodie of `solid`: their sleeves and backs don't stand out in the same places"""
    return [used((g["V"], g["T"][(g["V"][g["T"]][..., 2] > .95).all(1)])) for g in (tee(), top_stripe(), top_knit(), top_jacket())]
def broad_head(more=.024):
    """the head with flat ears, `more` wider at the sides: there the cloth stands out from the head, as it comes out from under the cord"""
    sk = Skull(P0, T0); z = P0[T0][:, :, 2]; v, t = used((P0, T0[(z.max(1) > 1.29) & ~ARM[T0].any(1)])); r = np.linalg.norm(v - C, axis=1); d = (v - C) / r[:, None]; q, th = angles(d); q = np.abs(q); r = np.where((q > 55) & (v[:, 2] > 1.36), np.minimum(r, sk.r(d) + .002), r)
    v = C + d * r[:, None]; return v + unit((v - C) * [1, 1, 0]) * (more * ss(56, 88, q) * fall(q, 100, 155) * ss(1.36, 1.46, v[:, 2]) * fall(v[:, 2], 1.530, 1.605))[:, None], t
WIDER = 1.8                                                         # how much wider the cloth is at the hem than under the cord
def fall_ghutra(body, sk, A=150, K=64, wider=WIDER, longer=1.03, bend=45., frames=34, edge=56, waves=8, high=.011, firm=.8, soft=.03):
    """the cloth hangs from the cord. It is cut wider and wider downwards, like the square it is made of, so it falls in soft folds and comes to rest on the shoulders; only its front edges are held where they are"""
    A, K = int(A), int(K); az = np.linspace(edge, 360 - edge, A); top = lambda e: level(sk, 180 + (az - 180) * (180 - e) / (180 - edge), ringz(az) + .004, .0085); lines = [top(48), level(sk, az, ringz(az) - .026, .0105), *(fan(edge, az, *a) for a in LINES)]
    X = np.array([resampled(curve_([x[i] for x in lines], 90), K) for i in range(A)]); low = [body, *tops()]
    for m in low: X = lie(ground(m), X, .010, fall(X[..., 2], 1.300, 1.320), ring=False)
    X = smoothgrid(X, 12, ss(.03, .06, np.linspace(0, .5, K)[None] * np.ones((A, 1))), ring=False)
    l = np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(X, axis=1), axis=2), 1)], 1); wide = np.linalg.norm(np.diff(X[:, 0], axis=0), axis=1).sum(); r0 = l.mean(0)[-1] / (wider - 1); a = (np.arange(A) / (A - 1) - .5) * wide / r0; side = np.minimum(np.arange(A), A - 1 - np.arange(A))[:, None] * wide / (A - 1)
    r = r0 + l + (longer - 1) * np.maximum(l - .05, 0) * ss(.0, .05, side); rest = np.stack([r * np.sin(a)[:, None], 0 * l, -r * np.cos(a)[:, None]], -1)       # the flat cloth: a piece of a ring
    u = np.linspace(0, 1, A)[:, None]; X = X + gridnormals(X, False) * (high * (np.sin(2 * np.pi * waves * u + 1.1 * np.sin(2 * np.pi * u * 2 + .6)) + 1) * ss(.05, .20, l) * ss(.01, .05, side))[..., None]      # the folds have a place to begin
    pin = np.maximum(fall(l, .022, .040), firm * fall(side, 0, soft)); return hang(X.reshape(-1, 3), grid(A, K, False), pin.ravel(), together(*(used(m) for m in low), broad_head()), rest.reshape(-1, 3), int(frames), bend).reshape(A, K, 3)
def curtain(body, sk, edge=56, A=230, K=120):
    """the part below the cord: from temple to temple round the back of the head, past the cheeks, and out over the shoulders, as it fell (fall_ghutra). Behind it is drawn in a little to the neck and lies close to the back, and the front edges are turned outwards"""
    P = smoothgrid(fallen("ghutra", A, K, False), 12, ring=False); f = lambda P: np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); wide = np.concatenate([np.zeros((1, K)), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), 0)]); e = np.minimum(wide, wide[-1:] - wide)          # e = metres from the front edge
    P = smoothgrid(P, 60, fall(e, .04, .13) * ss(.24, .34, f(P)), ring=False); z = P[..., 2]; ax_ = np.array([0, .030]); o = P[..., :2] - ax_; back = ss(-.03, .10, o[..., 1]); P[..., :2] = ax_ + o * (1 - ss(1.500, 1.380, z) * (.05 * ss(1.225, 1.330, z) + .14 * back * (.85 + .15 * ss(1.225, 1.330, z))))[..., None]
    for m in (body, *tops()): P = lie(ground(m), P, .007, fall(z, 1.300, 1.325), ring=False)
    P = P + smoothgrid(gridnormals(P, False), 10, ring=False) * (.010 * np.exp(-(e / .014) ** 2) * ss(.05, .20, f(P)))[..., None]; d = P - C; r = np.linalg.norm(d, axis=-1); d = d / r[..., None]; P = C + d * np.maximum(r, (sk.r(d) + .008) * ss(1.335, 1.375, z))[..., None]; return P, f(P)
def past_hood(P):
    """how the cloth moves when the hoodie is worn (the move `hood`): it hangs outside the hood, which sticks out behind the neck, and goes straight down from there"""
    h = top_hoodie(); n = h["parts"][0][2]; R = Rays(used((h["V"], h["T"][n // 3:len(h["T"]) - h["thin"]]))); ax_ = np.array([0, .030]); a, z = np.radians(np.arange(-180, 180, 2.)), np.arange(1.19, 1.34, .004); A_, Z = np.meshgrid(a, z, indexing="ij"); d = np.stack([np.sin(A_), np.cos(A_), 0 * A_], -1); far = np.maximum(.5 - R.dist(np.concatenate([ax_ + d[..., :2] * .5, Z[..., None]], -1).reshape(-1, 3), -d.reshape(-1, 3), .5), 0).reshape(A_.shape)
    o = P[..., :2] - ax_; r = np.linalg.norm(o, axis=-1); rs = smoothgrid(r[..., None], 40, ring=False)[..., 0]; at = np.degrees(np.arctan2(o[..., 0], o[..., 1])); far = maximum_filter(far, (5, 5), mode=("wrap", "nearest")); w = map_coordinates(far, [(at + 180) / 2, (P[..., 2] - z[0]) / .004], order=1, mode="grid-wrap", cval=0) * ((P[..., 2] > z[0]) & (P[..., 2] < z[-1]))
    more = np.where(w > 0, np.maximum(w + .009 - np.minimum(r, rs), 0), 0).max(1); more = gaussian_filter1d(maximum_filter(more, 9), 5, mode="nearest"); return np.concatenate([o / r[..., None] * (more[:, None] * fall(P[..., 2], 1.300, 1.470) * (.80 + .20 * ss(1.10, 1.25, P[..., 2])))[..., None], 0 * P[..., :1]], -1)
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
# read off David's picture: a full, round crown that stands well above the head, and a wide turned-up edge whose sides are upright and which stands out as a step from the crown
TOP, HIGH = 1.766, .166                                             # how high the crown goes, and how far down from there it still widens
DOME = PchipInterpolator([0, .010, .069, .161, .253, .345, .438, .53, .622, .714, .807, .90, 1, 1.3], [0, .17, .355, .525, .638, .722, .800, .858, .915, .950, .976, .990, 1, 1])      # how wide it is at each part of that
FOLD = PchipInterpolator([0, 25, 45, 70, 90, 120, 150, 180], [1.675, 1.670, 1.656, 1.629, 1.612, 1.601, 1.597, 1.596])      # how high the fold of the turned-up edge lies round the head (degrees from the front)
MID = np.array([0, .0085, 0])                                       # the hat's middle line
RIBS = 40                                                           # knitted ribs round the hat
def plan(face, az, Z):
    """how far out the head with its ears reaches from the hat's middle line, in every direction az and at every height Z. From the forehead to the ears and from there to the back it goes straight across, like a taut cloth"""
    e = np.stack([np.sin(np.radians(az)), -np.cos(np.radians(az)), 0 * az], 1); o = MID + e[:, None] * .45 + np.array([0, 0, 1.]) * Z[None, :, None]; r = np.clip(.45 - Rays(face).dist(o.reshape(-1, 3), np.repeat(-e, len(Z), 0)).reshape(len(az), len(Z)), 0, .4)
    c = np.cos(np.radians(az[:, None] - az[None])); far = (r[None] * np.maximum(c, 0)[..., None]).max(1); return np.where(c[..., None] > .05, far[None] / np.maximum(c, .05)[..., None], 9.).min(1)
def beanie(face, per=4, front=68.5, back=111., side=22., wide=(30, 44)):
    """a ribbed, knitted hat. per = points across each rib, front, back = where its lower edge lies at the forehead and at the nape (degrees down from the top), side = how much further down it goes over the ears and wide = how far round, to the front and to the back (the same sums as `bandAt` in figure.ts)
    -> points (round x along), metres along from the fold of the edge (+ down over the edge, - up over the crown), what the app must know"""
    A = RIBS * per; az = 360 * np.arange(A) / A - 180; q = np.abs(az); x, y = np.sin(np.radians(az)), -np.cos(np.radians(az)); e = np.stack([x, y, 0 * az], 1); rib = -np.cos(np.radians(RIBS * az)); ring = lambda v, n: gaussian_filter1d(v, n, mode="wrap")
    Z = np.arange(1.44, 1.631, .01); H = plan(face, az, Z); far = ring(np.where((Z[None] < 1.46) | (q[:, None] < 50) & (Z[None] < 1.53), 0, H).max(1), 5); head = lambda z: np.array([np.interp(z[i], Z, H[i]) for i in range(A)])       # the widest the head gets under the edge (without the nose)
    base = ring(np.maximum(.65 / np.sqrt((x / .161) ** 2 + (y / .1655) ** 2) + .35 * far, far + .001), 3); th = np.radians(front + (back - front) * (1 + y) / 2 + side * np.exp(-((q - 88) / np.where(q < 88, *wide)) ** 2)); lo, hi = C[2] + base / np.tan(th), FOLD(q)      # nearly round, and room for the ears; the heights of the edge and of its fold
    crown = lambda z: (base + .007) * DOME(np.clip((TOP - z) / HIGH, 0, 1.3)); lean = lambda z: .014 * np.clip((z - TOP + HIGH) / HIGH, 0, 1) ** 1.4; near = ring(head(lo), 4) + .013; near = np.maximum(near, .55 * base + .45 * near + .002); out, rows = crown(hi) + .0115, []
    def row(r, z, bump): rows.append(MID + e * (r + bump * rib)[:, None] + np.stack([0 * z, lean(z), z], 1))
    for up, r in [(.045, near - .0105), (.020, near - .0105), (.006, near - .0095)]: row(np.maximum(r, head(lo + up) + .002), lo + up, .0012)      # the inside, close to the head and the ears
    for up, r in [(-.0005, near - .006), (-.0025, near), (.0005, near + .0045)]: row(r, lo + up, .0012)
    for t in (.07, .20, .36, .54, .72, .88): row(np.array([PchipInterpolator([0, .16, .45, .80, 1], [a + .0045, .55 * a + .45 * m + .005, m, .52 * m + .48 * o + .001, o])(t) for a, m, o in zip(near, base + .0215, out)]), lo + t * (hi - lo), .0019)
    k = len(rows)
    for up, r in [(-.0015, 0), (.0015, .0022), (.0012, .0060), (-.0035, .0100)]: row(out - r, hi + up, .0014)
    turn = np.arccos(1 - np.clip((TOP - hi) / HIGH, 0, 1)); mid = MID + np.array([0, .007, TOP - HIGH])
    for s in np.r_[.05, .13, .22, .32, .42, .52, .62, .71, .79, .86, .92, .97, 1.]:
        z = TOP - HIGH * (1 - np.cos(turn * (1 - s))); r = crown(z) * (s < 1); P = MID + e * r[:, None] + np.stack([0 * z, lean(z), z], 1); r = r / .165      # drawn together at the top: eight soft folds and a small hollow in the middle
        rows.append(P + unit(P - mid) * (.0017 * rib * np.clip(r / .55, 0, 1) ** .7 - .0030 * (1 + np.cos(np.radians(8 * az))) * np.exp(-((r - .26) / .15) ** 2) - .0050 * np.exp(-(r / .10) ** 2))[:, None])
    P = np.stack(rows, 1); l = np.c_[np.zeros(A), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)]; return P, l[:, k + 1:k + 2] - l, dict(fit=[front + 3, back + 3, None, .008, 12, 46, side, *wide])
def seamed(g, A, K):
    """one more column on top of the first one of a closed ring, so that a number that counts round it doesn't run back to 0 in the last gap"""
    T = g["T"]; c = T // K; T = np.where(((c == A - 1).any(1) & (c == 0).any(1))[:, None] & (c == 0), T + A * K, T); return dict({k: np.concatenate([g[k], g[k][:K]]) for k in ("V", "N", "c", "uv", "ao")}, T=T)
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
        rows = placed(l, neck, 96, short=.024 * over_hem(180 - 360 * np.arange(len(l)) / len(l))) if w else None; P, l = thin(P, l, 96, 41, rows=rows); X, L = rolled(P, l, k == "sport"); g = [cloth(X, L, x="crepe" if w else "jersey", deep=.0017 if w else .0060)]
        if w: g.append(cloth(W, x="crepe", u0=.5, deep=.0012))
        if k != "sport": g.append(cloth(under(sk, back=HIJABS[k].get("open_", 0) + 4), ring=False, b=1., x="jersey"))
        return {**glue(*g), **(dict(low=X.shape[0] * X.shape[1]) if w else {})}, True
    if k == "classic":
        (P, l), ao, (F, over, shade) = single(body, sk); X, L = rolled(P, l, True); g = [cloth(X, L), cloth(browband(face, sk), ring=False, b=1., x="jersey"), cloth(F, ring=False, u0=.5)]; g[2]["ao"] = shade.ravel(); e = rimmed(RIM, 400); d, i = cKDTree(e).query(g[1]["V"]); r_ = lambda v: np.hypot(v[:, 0], v[:, 2] - 1.470); g[1]["ao"] = .16 + .89 * ss(-.004, .036, d * np.sign(r_(e[i]) - r_(g[1]["V"]))); g[0]["ao"] = (np.pad(ao, ((0, 0), (4, 3)), mode="edge") * np.r_[.10, .35, .70, .92, np.ones(ao.shape[1] + 3)]).ravel(); n = len(g[0]["V"]); return dict(glue(*g), low=n, lit=(n, n + len(g[1]["V"])), rim=(L, over)), True
    if k == "turban": return outside(glue(*turban(sk, face), cloth(under(sk, 40, low=64.), ring=False, c=1., x="jersey")), face), False
    P, l = curtain(body, sk); P, l = thin(P, l, *MORE[k]["hang"], False); cords = agal(sk); cur = cloth(P, l, False, x="cotton"); a = np.linspace(-.5, .5, len(P))[:, None] * np.linalg.norm(np.diff(P[:, 0], axis=0), axis=1).sum(); r = l.mean(0)[-1] / (WIDER - 1); cur["uv"] = np.stack([(r + l) * np.sin(a / r), (r + l) * np.cos(a / r) - r], -1).reshape(-1, 2)      # the weave and the checks are straight on the flat cloth
    cur["c"][:, 0] = np.clip(1 - (l[:, -1:] - l) / .045, 0, 1).ravel()      # how near the hem is, for the shemagh's border
    for q in cords: q["c"][:, 1] = 1; q["c"][:, 2] = STUFF["cord"]
    top = cloth(dome(sk), x="cotton"); a_, th = (np.radians(x) for x in angles(unit(top["V"] - C))); top["uv"] = .180 * th[:, None] * np.c_[np.sin(a_), np.cos(a_)]      # the weave runs straight over the top of the head
    g = glue(cur, top, cloth(flap(sk), ring=False, x="cotton", u0=.2), *cords); hood = np.zeros_like(g["V"]); hood[:len(cur["V"])] = past_hood(P).reshape(-1, 3); return dict(g, moves=dict(hood=hood)), True
def outside(g, *others, k=64):
    """without the triangles that nobody can see from anywhere (what lies wholly under other bands); for the stiff pieces"""
    V, T = g["V"], g["T"]; R = Rays((V, T), *others); u, a = (np.arange(k) + .5) / k * 2 - 1, np.arange(k) * 2.399963; h = np.sqrt(1 - u * u); m = V[T].mean(1); on = np.zeros(len(T), bool)
    for p in (m, *(m + (V[T[:, j]] - m) * .85 for j in range(3)), *(m + (V[T[:, j]] + V[T[:, j - 1]] - 2 * m) * .42 for j in range(3))):
        for d in np.c_[h * np.cos(a), h * np.sin(a), u]: i = np.where(~on)[0]; on[i] = R.dist(p[i] + d * .0006, np.broadcast_to(d, (len(i), 3)), 9.) > 1
    near = np.zeros(len(V), bool); near[T[on]] = True; on = near[T].any(1)                            # and their neighbours, so that no slit is left
    i, t = np.unique(T[on], return_inverse=True); return dict({q: g[q][i] for q in ("V", "N", "c", "uv", "ao")}, T=t.reshape(-1, 3))
# what the app has to know: bare = no short hair is drawn on the skin round it, hides = parts of the clothes, cap = how much lighter (+) or darker (-) the cap under the scarf is, hang = the first points are a cloth that hangs free, so many columns of so many points, seam = stitched seams
MORE = {**{k: dict(bare=1, hides=["hood"], cap=c) for k, c in (("hijab", .14), ("drape", -.20), ("wrap", .16), ("classic", .12))}, "sport": dict(bare=1, hides=["hood"], seam=[0, 1, 0]), "turban": dict(bare=1), "ghutra": dict(hang=[100, 36])}
def carried(m, l, over):
    """a wider jaw or a longer chin takes the edge round the face with it: the cloth behind the edge follows, less and less over 13 cm. What is rolled in behind the edge and the fold that lies on the cloth (the last points) go with the cloth, so that no layer comes through another. l = metres from the edge for every point of the cloth, over = the place on it that each point of the fold lies over"""
    m = m.copy(); A = len(l); q = m[:l.size].reshape(*l.shape, 3); q += (q[:, 4:5] - q) * fall(l, .010, .130)[..., None]; q[:, :4] = q[:, 4:5]; c = over[:, 0, 0] * A; on = lambda c: np.stack([np.stack([np.interp(L, l[i % A, 4:], q[i % A, 4:, k]) for k in range(3)], -1) for i, L in zip(c.astype(int), over[..., 1])])
    f = (c % 1)[:, None, None]; m[-over[..., 0].size:] = (on(c) * (1 - f) + on(c + 1) * f).reshape(-1, 3); return m
WIDEST = ("face8", "face3", "face1", "face9")
def clear_of(v, mo, P, MO, T, A=96, gap=.0025):
    """a tight cloth stays outside the skin with every face shape: where a full cheek would come out through it, the cloth goes out as far, and what is round it follows. The edge that is rolled in behind the face is left alone"""
    K = len(v) // A; out = dict(mo); free = np.ones((A, K)); free[:, :4] = 0; P = P + MO["flat"]; low = (ss(1.425, 1.400, v[:, 2]) * ss(1.27, 1.29, v[:, 2])).reshape(A, K)
    def into(Q, c): N = normals(Q, T); d, i = cKDTree(Q).query(c, 6); s = ((c[:, None] - Q[i]) * N[i]).sum(-1).min(1); return np.where((d[:, 0] < .020) & (s > -.012), np.maximum(gap - s, 0), 0).reshape(A, K), N[i].mean(1)
    was = into(P, v)[0]; w = ss(4, 10, np.arange(K))[None, :, None]
    # points side by side can follow different places on the jaw and the neck, which tears a crease under the ear: the move is evened out, but not at the edge round the face. The cloth next to the edge goes with it, less and less over seven steps (7 cm), or the edge hangs under a long chin as a lip
    near = 1 - ss(4.5, 11.5, np.arange(K))[None, :, None]; near[:, :5] = 0
    def even(m): m = m.reshape(A, K, 3); m = m + (m[:, 4:5] - m) * near; q = np.stack([gaussian_filter(m[..., i], 2.5, mode=("wrap", "nearest")) for i in range(3)], -1); return (m * (1 - w) + q * w).reshape(-1, 3).astype(np.float32)
    def room(q): p = np.maximum(q[0] - was, 0) * free * low; p = np.maximum(p, gaussian_filter(maximum_filter(p, 3, mode=("wrap", "nearest")), 1.2, mode=("wrap", "nearest"))) * free; return (unit(q[1]) * p.reshape(-1, 1)).astype(np.float32)
    for n, m in mo.items():
        m = out[n] = even(m)
        if n[:4] == "face": out[n] = m + room(into(P + MO[n], v + m))
    # a broad chin or a marked jaw takes its room where the fullest faces need it
    for n in [n for n in mo if n in MO and n[:4] == "chin" and (n[4:].isdigit() or n[4] == "J")]:
        need = [into(P + MO[f] + MO[n], v + out[f] + out[n]) for f in WIDEST if f in mo]
        if need: out[n] = out[n] + room((np.max([q[0] for q in need], 0), need[0][1]))
    return out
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
def touch(cover, skin):
    """how much light the cloth leaves for the skin round it: dark in the corner where they meet, and out over a few centimetres. The same 128 x 48 numbers round the head as for hair (`shadow` in cuts.py, `dim` in shade.ts)"""
    P, T = skin; N = normals(P, T); o = unit(P - C); k = (P[:, 2] > 1.29) & ((N * o).sum(1) > .15); az, th = np.meshgrid((np.arange(128) + .5) / 128 * 360 - 180, 30 + (np.arange(48) + .5) / 48 * 135); far, i = cKDTree(o[k]).query(direction(az.ravel(), th.ravel()), k=6); w = 1 / (far + .004) ** 2; w = (w / w.sum(1, keepdims=True))[..., None]; p, n = (P[k][i] * w).sum(1), unit((N[k][i] * w).sum(1))
    R = Rays(cover); a = ambient(R, p, unit(n + [0, -.10, .50]), far=.09, off=.002, k=72) * (.20 + .80 * ambient(R, p, n, far=.040, off=.001, k=72)); return np.clip(.04 + 1.0 * gaussian_filter(a.reshape(48, 128), 1.2, mode=("nearest", "wrap")), 0, 1)
def leaning(V, W, **angles):
    """how points lie when joints are turned sideways (armL = -.34: that arm hangs down, with all that hangs on it), and what turns a small step there back to where they are built"""
    turn = lambda d, t: np.stack([d[:, 0] * np.cos(t) - d[:, 2] * np.sin(t), d[:, 1], d[:, 0] * np.sin(t) + d[:, 2] * np.cos(t)], 1); out, back = V.copy(), np.zeros(len(V))
    for j, t in angles.items():
        on = {j}
        for n, _, _, up in BONES: on |= {n} if up in on else set()
        w = W[:, [IX[n] for n in on]].sum(1); d = V - np.array(BONES[IX[j]][1]); out += w[:, None] * (turn(d, t) - d); back -= t * w
    return out, lambda m: turn(m, back)
STANDS = {}, dict(armL=-.35, armR=.33, head=.075), dict(armL=-.33, armR=.35, head=-.075)              # as it is built, and as it stands: arms down, the head a little to one side or the other
def pressed(tops, cloth, skin, reach=.014, gap=.003, soft=(.006, .032)):
    """how far thick clothes give way under a head cloth, or a padded shoulder comes out through it: tops = {name: (points, weights)}, cloth = (points, triangles, weights), skin = the same. Every point that lies outside the cloth in one of the ways the figure stands goes in under it,
    straight towards the body, and what is round it follows, less and less over 3 cm, so that the padding swells again beyond the hem"""
    P, T, W = skin; v, t, w = cloth; out = {}
    for a in STANDS:
        q = leaning(P, W, **a)[0]; near = cKDTree(q); N = normals(q, T); R = Rays((leaning(v, w, **a)[0], t))
        for n, (V, W_) in tops.items():
            k = np.where(V[:, 2] > 1.02)[0]; p, back = leaning(V[k], W_[k], **a); d, i = near.query(p, k=16); f = 1 / (d + .008)[..., None]; u = unit((N[i] * f).sum(1)); m = np.maximum(reach + gap - R.dist(p - u * reach, u, 9.), 0); hit = m > .0003
            if m.max(initial=0) < .0006: continue
            e, j = cKDTree(p[hit]).query(p, k=[*range(1, 25)], distance_upper_bound=soft[1]); m = back(-u * (np.r_[m[hit], 0.][j] * fall(e, *soft)).max(1)[:, None]); o = out.setdefault(n, np.zeros_like(V)); o[k] = np.where((np.linalg.norm(m, axis=1) > np.linalg.norm(o[k], axis=1))[:, None], m, o[k])
    return out
def add_covers(pk, items, P, W, T, reg, MO, ONLY=None, log=print):
    """called from build.py: every head cloth as cover-<id>, and the beanie as hat-beanie. Gives the cloths that lie on the shoulders back, {id: (points, triangles, weights)}"""
    body, sk = solid(); skin = (P + MO["flat"], T[reg == 0]); made = {}
    for k in [*HIJABS, "classic", "turban", "ghutra"]:
        if ONLY and "cover-" + k not in ONLY: continue
        g, soft = make(k, body, sk, skin); v, t = g["V"], g["T"]; R = Rays((v, t), skin); a_ = ambient(R, v, g["N"], far=.10, off=.002); dark = a_ < .20; a_ = a_ * (.45 + .55 * ambient(R, v, g["N"], far=.020, off=.0008, k=48)); a_ = evened(a_, dark, t, g["low"]) if "low" in g else .05 + .95 * evened(a_, dark, t, len(v), m=3) if k == "turban" else a_; kw = dict(bone="head")
        if "lit" in g: a_[slice(*g["lit"])] = .92                                                # the cap has its shade already
        mo = None
        if soft: mo = {**worn(v, P, MO), **g.get("moves", {})}; mo.update({"chin" + n[4:]: m for n, m in worn(v, P, {"face" + n[4:]: m for n, m in MO.items() if n[:4] == "chin"}).items()}); mo = {n: carried(m, *g["rim"]) for n, m in mo.items()} if "rim" in g else clear_of(v, mo, P, MO, T[reg == 0]) if k == "sport" else mo; hw = follow(v, P, W, t); k_ = ss(1.225, 1.330, v[:, 2])[:, None]; low = hw.copy(); low[:, [i for i, x in enumerate(NAMES) if x[:3] in ("arm", "for", "han", "sho")]] *= .35; low[:, IX["chest"]] += .4; low /= low.sum(1, keepdims=True); hw = low * (1 - k_); hw[:, IX["head"]] += k_[:, 0]; kw = dict(W=hw)
        if "W" in kw: made[k] = v, t, kw["W"]
        hung, close = lobes((v, t)) if k == "turban" else ({}, 0)
        for n in hung:
            if "rings-" + n in pk.meshes: pk.inwards("rings-" + n, "flat", close)
        pk.add("cover-" + k, v, t, np.c_[np.clip(a_ * 1.1 * g["ao"], 0, 1), g["c"]], uv=g["uv"], wide=True, keep="hang" in MORE.get(k, {}), morphs=coarse(mo) if soft else None, **kw); items["cover-" + k] = dict(slot="cover", mat="scarf", dim=pk._add(np.round(touch((v, t), skin).reshape(-1, 1) * 63).astype(np.uint8) * 4), **MORE.get(k, {}), **(dict(rings=hung) if hung else {})); log("cover-" + k, v, t)
    if not ONLY or "hat-beanie" in ONLY:
        skin = (P + .6 * MO["flat"], T[reg == 0]); B, l, info = beanie(skin); A, K = B.shape[:2]; g = seamed(cloth(B, l, x="knit"), A, K); g["uv"][:, 0] = np.repeat(np.arange(A + 1) * RIBS / A + .5, K); v, t = g["V"], g["T"]; a_ = ambient(Rays((v, t), skin), v, g["N"], far=.10, off=.002)
        pk.add("hat-beanie", v, t, np.c_[np.clip(a_ * 1.1, 0, 1), g["c"]], uv=g["uv"], nm=g["N"], wide=True, bone="head"); items["hat-beanie"] = dict(slot="hat", mat="scarf", rings=lobes()[0], **info); log("hat-beanie", v, t)
    return made
if __name__ == "__main__":                                              # python3 covers.py classic ... : simulates these again and keeps them in cache/ (needs the bpy package)
    import sys
    for k in sys.argv[1:] or ["classic", "ghutra"]: X = dict(classic=fall_classic, ghutra=fall_ghutra)[k](*solid()); np.savez_compressed(os.path.join(CACHE, f"cover-{k}.npz"), v=X.astype(np.float32)); print(k, X.shape, flush=True)
