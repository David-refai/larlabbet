"""Head coverings (David's sheet of 10, 2026-12-23): three hijabs, a sport hijab, a turban, the ghutra and the shemagh with their black cord (agal),
and a knitted beanie. Each one is a grid of points: the hijabs run from the edge round the face over the head, close round the neck and out over the
shoulders, where they lie on the widest top; their folds are rounded ridges between valley lines that are written down per style (CLASSIC, LOOSE, DEEP).
The cloths over the shoulders follow the head above the neck and the chest below it; turban and beanie follow the head stiffly, like a hat.
tint: r = light, g = second colour (the cap under a hijab; on the ghutra how near the hem is), b = third colour (dark: the cap under the turban, the cord), a = the stuff: see STUFF.
uv = metres across and along the cloth (for the weave and the shemagh's checks)."""
import sys
from scipy.ndimage import gaussian_filter1d
from clothes import *
from faces import worn
from rig import follow, NAMES, IX
from hair import C, Skull, direction, slerp, angles, smoothpath, resample, curve_, out_of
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
    az = sg * (np.interp(q, [0, 20, 45, 70, 90, 115, 140, 160, 180], [0, 24, 46, 57, 60, 58, 44, 24, 0]) + wide * ss(20, 80, q) * fall(q, 100, 160)); th = np.interp(q, [0, 20, 45, 70, 90, 115, 140, 160, 180], [49, 50, 57, 75, 92, 116, 136, 146, 149]); return az, th - set_ * fall(q, 34, 84) - tent * np.maximum(1 - q / 50, 0) ** 1.25
def roll(u, skew=1.5): return np.sin(np.pi * np.clip(u, 0, 1) ** skew) ** .8                       # a fold seen from the end: a round back, a sharp valley, one side steeper
def folds(w, s, at, lines, amp, skew=1.5):
    """folds that run round the cloth. w = degrees round, s = metres along it; lines = for each place in `at` (degrees) how far along every valley lies, amp = height of the fold between two valleys at the same places"""
    lines, amp = np.asarray(lines, float), np.asarray(amp, float); o = np.concatenate([np.array(at) - 360, at, np.array(at) + 360]); from scipy.interpolate import PchipInterpolator as Pc
    L = Pc(o, np.tile(lines, (3, 1)))(w); H = Pc(o, np.tile(amp, (3, 1)))(w); out = np.zeros(np.shape(s))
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
def shawl(body, sk, set_=5., tent=7., peak=.006, open_=0., big=1., vol=.014, hem=(1.085, 1.120, 1.172, 1.140, 1.118), wide=(.238, .162, .136), neck=(.114, .118, .114), off=.010, cowl=None, hood=None, soft=2, A=280, K=190):
    """a cloth from the edge round the face, over the head, close round the neck and out over the shoulders; hem = its height at the back, over the shoulder and in front"""
    p = 360 * np.arange(A) / A; q, sg = loop(p); d = direction(*opening(q, sg, set_, tent, open_)); hit, _, ok = Rays((P0, T0)).hit(C + d * .4, -d); e = np.where(ok[:, None], hit + d * .0042, sk.at(d, .0075)); e = C + unit(e - C) * (gaussian_filter1d(np.linalg.norm(e - C, axis=1), 2, mode='wrap') + peak * np.maximum(1 - q / 26, 0) ** 1.3)[:, None]; al = np.radians(180 - q) * sg; co, si = np.cos(al), np.sin(al); fr = co > 0
    nr = np.c_[neck[0] * si, .034 - np.where(fr, neck[1], neck[2]) * co, 1.274 - .010 * co]
    he = np.c_[wide[0] * si, .026 - np.where(fr, wide[1], wide[2]) * co, np.interp(q, [0, 45, 90, 130, 180], hem)]; mid = nr + (he - nr) * [.62, .62, .42]; P, S0 = [], []
    for i in range(A):
        a, g = unit(e[i] - C), unit(nr[i] - C); t = np.linspace(0, 1, 40)[:, None]
        if q[i] < 150: v_ = direction(np.interp(q[i], [0, 30, 60, 90, 120, 150], [180, 158, 132, 108, 92, 60]) * sg[i], np.interp(q[i], [0, 30, 60, 90, 120, 150], [62, 74, 92, 108, 128, 145])); d = unit(np.where(t < .62, slerp(a[None], v_[None], np.minimum(t / .62, 1)), slerp(v_[None], g[None], np.clip((t - .62) / .38, 0, 1))))
        else: d = unit(a * (1 - t) + g * t)
        t = t[:, 0]; r0, r1 = np.linalg.norm(e[i] - C), np.linalg.norm(nr[i] - C); hull = sk.r(d) + .0075 + vol * np.sin(np.pi * t) ** .7; w = np.maximum(ss(.72, 1, t), np.clip(q[i] - 110, 0, 40) / 40); R = hull * (1 - w) + (r0 + (r1 - r0) * t) * w; R[0] = r0
        c = np.r_[C + d * R[:, None], curve_([nr[i], mid[i], he[i]], 40)[1:]]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; u = np.linspace(0, l[-1], K); P.append(np.stack([np.interp(u, l, c[:, j]) for j in range(3)], 1)); S0.append(l[39] / l[-1])
    P = np.array(P); t = np.linspace(0, 1, K)[None] * np.ones((A, 1)); body = used(body); low = fall(P[..., 2], 1.285, 1.310); tr = (cKDTree(body[0]), body[0], normals(*body)); keep = ss(0, .05, t); P = smoothgrid(P, 14, keep)
    for _ in range(3): P = smoothgrid(lie(tr, P, off, low), 10, keep * low)
    l = np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); s = l - gaussian_filter1d(np.array(S0) * l[:, -1], 10, mode='wrap')[:, None]; s = gaussian_filter1d(s, 8, axis=0, mode='wrap'); w = np.degrees(al)[:, None] * np.ones_like(l); h = np.zeros_like(l)
    if cowl: h = np.maximum(h, folds(w, s, *cowl))
    if hood: h = np.maximum(h, folds(p[:, None] * np.ones_like(l), l, *hood))
    h = h * big + peak * 1.1 * np.exp(-(q[:, None] / 9) ** 2) * fall(l, .004, .075)                # the crease that runs back from the point over the forehead
    N = smoothgrid(gridnormals(P), 12); P = P + N * h[..., None]; P = smoothgrid(P, soft, keep); P = lie(tr, P, off * .6, low, 4, 5); return P, l
def rolled(P, l):
    """a rounded edge along both ends of the rows: round the face it turns in to the skin, so nobody sees in behind the cloth; along the hem it is folded under -> points, metres along"""
    n = gridnormals(P); i0, i1 = unit(P[:, 4:5] - P[:, :1]), unit(P[:, -5:-4] - P[:, -1:]); a, b = P[:, :1], P[:, -1:]
    X = np.concatenate([a - n[:, :1] * .0100 + i0 * .003, a - n[:, :1] * .0042 + i0 * .0004, a - n[:, :1] * .0012 - i0 * .0012, P, b - n[:, -1:] * .0010 - i1 * .0012, b - n[:, -1:] * .0030 + i1 * .001, b - n[:, -1:] * .0040 + i1 * .014], 1); z = np.zeros((len(l), 3)); return X, np.concatenate([z, l, z + l[:, -1:]], 1)
def under(sk, reach=100, A=40, K=7):
    """the tight cap under the scarf: only the band that shows over the forehead"""
    p = np.linspace(-reach, reach, A); q, sg = np.abs(p), np.where(p < 0, -1., 1.); az, th = opening(q, sg); d0 = direction(az, th); d1 = direction(az * 1.02, th - 26); t = np.linspace(-.06, 1, K); P = np.array([[sk.at(slerp(a, b, np.maximum(u, 0)), .0008 if u < 0 else .0040) for u in t] for a, b in zip(d0, d1)]); return P
# valleys of the folds round the neck: [degrees round (0 = front, 90 = the figure's left)], metres below the neck's narrowest place, height of each fold
def cowl(base, tilt=0., amp=1., back=(-.020, .020, .060, .105)):
    """the folds round the neck. base = how far below the neck's narrowest place every valley lies in front (metres), tilt = how much higher they lie on the figure's left side than on the right:
    that makes the folds run slanting, as when one end of the cloth is laid over the shoulder. -> what `folds` wants"""
    at = [-180, -120, -75, -35, 0, 35, 75, 120]; n = len(base); bk = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(back)), back); L, H = [], []
    for a in at: wf = float(fall(abs(a), 80, 150)); L.append((np.array(base) - tilt * np.sin(np.radians(a))) * wf + bk * (1 - wf)); H.append(amp * np.interp(abs(a), [0, 35, 75, 120, 180], [.0165, .0150, .0100, .0065, .0040]) * np.interp(np.linspace(0, 1, n - 1), [0, .4, 1], [1, 1.05, .72]))
    return at, L, H
def hoodfolds(lines, amp=1.):
    """the soft folds that run down beside the face: valleys in metres from the edge at the temple, closer together further back"""
    at = [0, 40, 75, 110, 140, 180, 220, 250, 285, 320]; k = [2.2, 1.35, 1., .82, .66, .58, .68, .86, 1.08, 1.45]; h = [0, .4, .9, 1.1, .75, .6, .85, 1.1, .85, .35]; return at, [np.array(lines) * q for q in k], [amp * q * np.interp(np.linspace(0, 1, len(lines) - 1), [0, 1], [.0058, .0046]) for q in h]
CLASSIC, CLASSICHOOD = cowl([-.046, -.012, .024, .060], .026), hoodfolds([.026, .066, .108])
# ---------- turban ----------
def brow(az):
    """the turban's lower edge: degrees down from the top, round the head (high over the forehead, over the top of the ears, low at the nape)"""
    q = np.abs((np.asarray(az, float) + 180) % 360 - 180); return np.interp(q, [0, 14, 30, 48, 66, 84, 105, 140, 180], [46, 50.5, 60, 73, 90, 104, 111, 113, 112])
def wound(sk, d, more=0., sink=0.):
    """where the turban's own round shape lies in the direction d (the bands are laid on it): it stands out most at the sides and is highest a little in front of the top"""
    az, th = angles(d); lim = brow(az); t = np.clip((lim - th) / lim, 0, 1); r = sk.r(d) + .006 + np.sin(np.pi / 2 * np.clip(t / .12, 0, 1)) ** .55 * (.010 + more + .008 * ss(30, 90, np.abs(az)) * (1 - t) + .022 * np.sin(np.pi * np.clip(t * 1.1, 0, 1)) ** 1.5) - sink; P = C + d * r[..., None]; P[..., 2] += .020 * ss(.35, 1, t); return P, t
# the bands: tilt (degrees, + = rises towards the figure's left), lean (higher in front than at the nape), where (degrees above the middle), half width, how high it lies on the others
BANDS = [(sg * 36, 13, at + (0 if sg > 0 else -3), 12.5, .0020 + .0024 * (4 - i) + (.0014 if sg > 0 else 0)) for i, at in enumerate((-12, 6, 24, 42, 60)) for sg in (1, -1)]
def turban(sk, A=96, K=22, n=60, m=9):
    """long bands wound slanting round the head, crossing each other over the forehead, on a tight cap. Every band is a strip of its own that lies in a tilted plane round the head:
    it is rounded across, its edges go in under the next band, and where it comes down to the turban's lower edge it goes in under the others -> pieces"""
    az = 360 * np.arange(A) / A; t = np.linspace(0, 1, K)[None, :, None]; d = unit(slerp(direction(az, brow(az) + 1.5)[:, None], direction(np.array(180.), np.array(12.))[None, None] * np.ones((A, 1, 1)), t)); out = [cloth(wound(sk, d)[0], x="cotton")]
    for tilt, lean, at, half, high in BANDS:
        ax_ = unit(np.array([-np.sin(np.radians(tilt)), np.sin(np.radians(lean)), np.cos(np.radians(tilt))])); e1 = unit(np.cross(ax_, [0, 1., 0])); e2 = np.cross(ax_, e1); f = np.radians(np.arange(360.)); mid = np.radians(at); ring = np.cos(mid) * (np.cos(f)[:, None] * e1 + np.sin(f)[:, None] * e2) + np.sin(mid) * ax_
        a_, th_ = angles(ring); up = brow(a_) - th_; on = up > 2; k = int(np.argmin(up)); o = np.roll(np.arange(360), -k); o = o[on[o]]; f = np.unwrap(f[o]); f = np.linspace(f[0], f[-1], n)[:, None]; b = np.radians(at + half * np.linspace(-1, 1, m))[None]; u = np.linspace(0, 1, m)[None]
        D = np.cos(b)[..., None] * (np.cos(f)[..., None] * e1 + np.sin(f)[..., None] * e2) + np.sin(b)[..., None] * ax_; a_, th_ = angles(D); w = ss(7, 19, brow(a_) - th_) * np.sin(np.pi * np.linspace(0, 1, n))[:, None] ** .35 * (fall(np.abs(a_), 100, 132) if tilt > 0 else 1)        # at the back only one way of winding shows
        P, _ = wound(sk, D, (high + .0078 * np.sin(np.pi * u) ** .55 + .0011 * np.cos(6 * np.pi * u) * np.sin(np.pi * u)) * w, .014 * (1 - w)); out.append(cloth(P, ring=False, x="cotton"))
    # the last two turns lie along the edge from the nape to the forehead, cross there and run up over the other side: they hide where the bands begin
    from scipy.interpolate import PchipInterpolator as Pc
    for sg, high in ((1, .0052), (-1, .0098)):
        x = np.linspace(-100, 192, 84); y = np.where(x > 12, brow(x) - 8.6, Pc([-100, -70, -40, -14, 12], [16, 21, 28.5, 36, brow(12) - 8.6])(x)); y = gaussian_filter1d(y, 1.5, mode="nearest"); c = direction(sg * x, y); side = unit(np.cross(c, np.gradient(c, axis=0))) * -sg; u = np.linspace(0, 1, 13); half = np.interp(x, [-100, -60, 0, 40, 192], [9, 11, 11, 9.5, 9.5])
        D = unit(c[:, None] + side[:, None] * np.tan(np.radians(half))[:, None, None] * (2 * u - 1)[None, :, None]); w = (ss(-98, -62, x) * fall(x, 178, 192))[:, None]; e = np.sin(np.pi * u)[None]; pleat = .0030 * np.abs(np.sin(3 * np.pi * u))[None] ** .7
        P, _ = wound(sk, D, (high + .0062 * e ** .4 + pleat) * w, .013 * (1 - w) + .004 * (1 - e ** .3)); out.append(cloth(P, ring=False, x="cotton"))
    return out
# ---------- ghutra and shemagh ----------
RING = (47, 82)                                                      # the agal: degrees down from the top at the forehead and at the nape
def ringth(az): return RING[0] + (RING[1] - RING[0]) * (1 - np.cos(np.radians(az))) / 2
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
def curtain(body, sk, edge=54, A=230, K=120, off=.009):
    """the part below the cord: from temple to temple round the back of the head, down past the cheeks and out over the shoulders, in long soft folds"""
    body = used(body); tr = (cKDTree(body[0]), body[0], normals(*body)); az = np.linspace(edge, 360 - edge, A); q = np.abs(180 - az); sg = np.sign(az - 180 + 1e-9); top = sk.at(direction(az, ringth(az)), .0085); be = np.radians(180 + sg * np.interp(q, [0, 180 - edge], [0, 152])); a_ = np.radians(az)
    ear = np.c_[.124 * np.sin(a_) * (1 + .04 * ss(90, 126, q)), .020 - np.where(np.cos(a_) > 0, .120, .124) * np.cos(a_), np.interp(q, [0, 60, 126], [1.415, 1.425, 1.440])]; jaw = np.c_[.146 * np.sin(be), .028 - np.where(np.cos(be) > 0, .118, .138) * np.cos(be), np.interp(q, [0, 70, 126], [1.300, 1.318, 1.325])]
    hem = np.c_[.226 * np.sin(be), .028 - .156 * np.cos(be), np.interp(q, [0, 40, 80, 104, 126], [1.085, 1.125, 1.190, 1.170, 1.105])]; P = np.array([resampled(curve_([top[i], ear[i], jaw[i], hem[i]], 60), K) for i in range(A)]); t = np.linspace(0, 1, K)[None] * np.ones((A, 1)); P = smoothgrid(P, 6, ss(0, .06, t), ring=False)
    clear = lambda P, o: (lambda d, r: C + unit(d) * np.maximum(r, (sk.r(unit(d)) + o) * ss(1.335, 1.375, P[..., 2]))[..., None])(P - C, np.linalg.norm(P - C, axis=-1)); P = clear(P, .0125)      # round the head, not through it
    low = fall(P[..., 2], 1.290, 1.315); up = ss(55, 85, q)[:, None]           # over the hood it is only pushed backwards
    for _ in range(3): P = smoothgrid(lie(tr, P, off, low, ring=False, lift=up), 8, ss(0, .06, t) * low, ring=False)
    P = smoothgrid(taut(P), 10, ss(0, .05, t), ring=False); l = np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); u = (az[:, None] - edge) / (360 - 2 * edge) * np.ones_like(l); f = ss(.01, .13, l) * (1 - .45 * ss(.20, .30, l) * fall(q, 60, 100)[:, None])
    h = .0100 * roll((u * 12 + .9 * np.sin(u * 9.4) + .30 * l / .3) % 1, 1.2) + .0022 * np.sin(u * 2 * np.pi * 27 + 14 * l); N = smoothgrid(gridnormals(P, False), 10, ring=False); P = P + N * (h * f)[..., None]
    P[..., 2] -= .004 * np.sin(u * 2 * np.pi * 6 + 1) * ss(.8, 1, t); P = smoothgrid(P, 2, ss(0, .04, t), ring=False); Z = P
    for _ in range(3): P = smoothgrid(taut(lie(tr, P, off * .55, low, 3, 6, ring=False, lift=up)) - Z, 14, ring=False) + Z      # what the hood pushes out is spread over the cloth round it, and the folds stay
    return clear(P, .0080), l
def dome(sk, off=.0085, A=72, K=14):
    """the cloth over the top of the head, from under the cord"""
    az = 180 + 360 * np.arange(A) / A; d0 = direction(az, ringth(az) + 1); t = np.linspace(0, 1, K); T = direction(np.array(180.), np.array(4.)) * np.ones((A, 1)); return np.stack([sk.at(slerp(d0, T, u), off + .007 * np.sin(np.pi * min(u * 1.1, 1)) ** .8 + .0016 * np.sin(np.radians(az * 7 + 40)) * (1 - u) * float(ss(0, .2, u))) for u in t], 1)
def flap(sk, A=46, K=9):
    """the edge over the forehead: drawn up into a small pleat in the middle"""
    az = np.linspace(-80, 80, A); q = np.abs(az); dn = np.interp(q, [0, 4, 11, 22, 45, 62, 80], [13.5, 15.5, 19.5, 19, 19.5, 25, 36]); dn = gaussian_filter1d(dn, 1.2, mode="nearest"); t = np.linspace(0, 1, K); w = .0050 * np.exp(-(q / 3.5) ** 2) - .0030 * np.exp(-((q - 9) / 5) ** 2)
    return np.stack([sk.at(direction(az, ringth(az) - 2 + (dn + 2) * u), .0080 + (.0035 + w) * u ** 1.5) for u in t], 1)
def agal(sk):
    """the black double cord"""
    out = []
    for k, (up, r, off) in enumerate([(-4.3, .0104, .0185), (4.5, .0104, .0195)]):
        az = np.linspace(0, 360, 73)[:-1]; P = sk.at(direction(az, ringth(az) + up - .3), off); out.append(tube(np.r_[P, P[:2]], r, 9))
    return out
# ---------- beanie ----------
def beanie(sk, ribs=44, per=3):
    """a ribbed, knitted hat with a wide turned-up edge"""
    A = ribs * per; az = 360 * np.arange(A) / A; th = 72 + (106 - 72) * (1 - np.cos(np.radians(az))) / 2 + 6 * np.exp(-((np.abs(np.where(az > 180, 360 - az, az)) - 88) / 26) ** 2); d0 = direction(az, th); rib = np.cos(2 * np.pi * np.arange(A) / per); T = direction(np.array(180.), np.array(6.)) * np.ones((A, 1)); rows = []; turn = 27
    def row(down, off, bump=.0011): rows.append(sk.at(direction(az, th - down), off + bump * rib))
    for down, off in [(4, .004), (1, .005), (-.6, .009), (-.8, .014), (0, .0185), (2, .0205)]: row(down, off)
    for u in np.linspace(.15, .92, 5): row(turn * u, .0210 + .0025 * np.sin(np.pi * u), .0017)
    for down, off in [(turn - .6, .0215), (turn + .6, .0190), (turn + .4, .0150), (turn - .5, .0125)]: row(down, off)
    e = unit(rows[-1] - C)
    for u in np.linspace(.02, 1, 13) ** .9: rows.append(sk.at(slerp(e, T, u), .0130 + .024 * np.sin(np.pi * min(u * 1.05, 1)) ** .7 * (1 - .1 * u) + .020 * u + .0013 * rib * (1 - u) ** .4))
    return np.stack(rows, 1), dict(fit=[75, 109, None, .004, 6])
SPORT = dict(set_=-1.5, tent=0., peak=0., vol=.0035, hem=(1.176, 1.188, 1.206, 1.190, 1.166), wide=(.172, .142, .120), neck=(.086, .096, .090), off=.007, soft=4)
LOOSE, LOOSEHOOD = cowl([-.052, -.012, .032, .078], -.036, 1.2), hoodfolds([.022, .062, .105], 1.3)
DEEP, DEEPHOOD = cowl([-.050, -.022, .006, .034, .062], .0, .85), hoodfolds([.018, .044, .076, .110], 1.)
# ---------- putting them in the file ----------
def thin(P, l, A, K, ring=True):
    """fewer points: the folds are worked out on a fine grid and stored on a coarser one"""
    from scipy.ndimage import map_coordinates
    a, k = P.shape[:2]; i, j = np.meshgrid(np.arange(A) * (a / A if ring else (a - 1) / (A - 1)), np.linspace(0, k - 1, K), indexing="ij"); f = lambda X: map_coordinates(X, [i, j], order=1, mode="grid-wrap" if ring else "nearest"); return np.stack([f(P[..., c]) for c in range(3)], -1), f(l)
def cloth(P, l=None, ring=True, b=0., c=0., x="crepe", u0=0.):
    """a grid as a piece: uv = metres round and along"""
    A, K = P.shape[:2]; V = P.reshape(-1, 3); T = quads2tris(V, grid(A, K, ring)); n = normals(V, T); T = T if (n * (V - C)).sum() > 0 else T[:, ::-1]; ar = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, K // 2], axis=0), axis=1))] + u0
    if l is None: l = np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1)
    return piece(V, T, b, c, STUFF[x], uv=np.stack([ar[:, None] * np.ones((1, K)), l], -1).reshape(-1, 2))
HIJABS = dict(hijab=dict(cowl=CLASSIC, hood=CLASSICHOOD, tent=8., wide=(.186, .152, .130), hem=(1.176, 1.196, 1.222, 1.206, 1.194)), drape=dict(cowl=LOOSE, hood=LOOSEHOOD, vol=.021, tent=13., peak=.009, open_=5., big=1.15, wide=(.216, .166, .140), hem=(1.140, 1.166, 1.208, 1.180, 1.158)), wrap=dict(cowl=DEEP, hood=DEEPHOOD, vol=.015, tent=10., set_=11., wide=(.178, .148, .128), hem=(1.186, 1.204, 1.228, 1.214, 1.204)), sport=SPORT)
def make(k, body, sk):
    """-> the piece, does it follow the body (else only the head), more for the app"""
    if k in HIJABS:
        P, l = shawl(body, sk, **HIJABS[k]); P, l = thin(P, l, 96, 58); X, L = rolled(P, l); g = [cloth(X, L, x="jersey" if k == "sport" else "crepe")]
        if k != "sport": g.append(cloth(under(sk), ring=False, b=1., x="jersey"))
        return glue(*g), True
    if k == "turban": return glue(*turban(sk), cloth(under(sk, 34), ring=False, c=1., x="jersey")), False
    P, l = curtain(body, sk); P, l = thin(P, l, 100, 36, False); cords = agal(sk); cur = cloth(P, l, False, x="cotton"); cur["c"][:, 0] = np.clip(1 - (l[:, -1:] - l) / .030, 0, 1).ravel()      # how near the hem is, for the shemagh's border
    for q in cords: q["c"][:, 1] = 1; q["c"][:, 2] = STUFF["cord"]
    return glue(cur, cloth(dome(sk), x="cotton"), cloth(flap(sk), ring=False, x="cotton", u0=.2), *cords), True
def coarse(mo, steps=89):
    """the moves that follow a face shape, only where they can be seen and in steps of about a tenth of a millimetre (89 steps go evenly into the file's 2047): that halves what they weigh in the file"""
    out = {}
    for k, m in mo.items(): m = m * ss(.0003, .0010, np.linalg.norm(m, axis=1))[:, None]; r = max(float(np.abs(m).max()), 1e-9); out[k] = (np.round(m / r * steps) / steps * r).astype(np.float64)
    return out
def add_covers(pk, items, P, W, T, reg, MO, ONLY=None, log=print):
    """called from build.py: every head cloth as cover-<id>, and the beanie as hat-beanie"""
    body, sk = solid(); hooded = solid(hood=True)[0]; skin = (P + MO["flat"], T[reg == 0])
    for k in [*HIJABS, "turban", "ghutra"]:
        if ONLY and "cover-" + k not in ONLY: continue
        g, soft = make(k, body if k in HIJABS else hooded, sk); v, t = g["V"], g["T"]; a_ = ambient(Rays((v, t), skin), v, g["N"], far=.10, off=.002); kw = dict(bone="head")
        if soft: hw = follow(v, P, W, t); k_ = ss(1.225, 1.330, v[:, 2])[:, None]; low = hw.copy(); low[:, [i for i, x in enumerate(NAMES) if x[:3] in ("arm", "for", "han", "sho")]] *= .35; low[:, IX["chest"]] += .4; low /= low.sum(1, keepdims=True); hw = low * (1 - k_); hw[:, IX["head"]] += k_[:, 0]; kw = dict(W=hw)
        pk.add("cover-" + k, v, t, np.c_[np.clip(a_ * 1.1, 0, 1), g["c"]], uv=g["uv"], nm=g["N"], wide=True, morphs=coarse(worn(v, P, MO)) if soft else None, **kw); items["cover-" + k] = dict(slot="cover", mat="scarf", **(dict(bare=1, hides=["hood"]) if k in HIJABS else {}), **(dict(seam=[0, 1, 0]) if k == "sport" else {})); log("cover-" + k, v, t)
    if not ONLY or "hat-beanie" in ONLY:
        B, info = beanie(sk); g = cloth(B, x="knit"); g["uv"][:, 0] = np.repeat(np.arange(B.shape[0]) / 3., B.shape[1]); v, t = g["V"], g["T"]; a_ = ambient(Rays((v, t), skin), v, g["N"], far=.10, off=.002)
        pk.add("hat-beanie", v, t, np.c_[np.clip(a_ * 1.1, 0, 1), g["c"]], uv=g["uv"], nm=g["N"], wide=True, bone="head"); items["hat-beanie"] = dict(slot="hat", mat="scarf", **info); log("hat-beanie", v, t)
