"""Head coverings (David's sheet of 10, 2026-12-23): three hijabs, a sport hijab, a turban, the ghutra and the shemagh with their black cord (agal),
and a knitted beanie. Each one is a grid of points: the hijabs run from the edge round the face over the head, close round the neck and out over the
shoulders, where they lie on the widest top; their folds are rounded ridges between valley lines that are written down per style (CLASSIC, LOOSE, DEEP).
The cloths over the shoulders follow the head above the neck and the chest below it; turban and beanie follow the head stiffly, like a hat.
tint: r = light, g = second colour (the cap under a hijab; on the ghutra how near the hem is), b = third colour (dark: the cap under the turban, the cord), a = the stuff: see STUFF.
uv = metres across and along the cloth (for the weave and the shemagh's checks)."""
import sys
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates, maximum_filter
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
def shawl(body, sk, set_=5., tent=7., peak=.006, open_=0., big=1., vol=.014, hem=(1.085, 1.120, 1.172, 1.140, 1.118), wide=(.238, .162, .136), neck=(.114, .118, .114), off=.010, cowl=None, hood=None, soft=2, tuck=.004, A=280, K=190):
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
    tr = (cKDTree(body[0]), body[0], normals(*body)); keep = ss(0, .05, t); P = smoothgrid(P, 14, keep); P = P + (gaussian_filter1d(P, 12, axis=1, mode="nearest") - P) * bell(P[..., 2], 1.275, .045)[..., None]      # no sharp crease where the neck meets the chest
    for _ in range(3): P = smoothgrid(lie(tr, P, off, low), 10, keep * low)
    l = np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); s = l - gaussian_filter1d(np.array(S0) * l[:, -1], 10, mode='wrap')[:, None]; s = gaussian_filter1d(s, 8, axis=0, mode='wrap'); w = np.degrees(al)[:, None] * np.ones_like(l); h = np.zeros_like(l)
    if cowl: h = np.maximum(h, folds(w, s, *cowl))
    if hood: h = np.maximum(h, folds(p[:, None] * np.ones_like(l), l, *hood))
    h = h * big + .0030 * np.exp(-((l - .007) / .006) ** 2) * fall(q, 60, 100)[:, None] + peak * .9 * np.exp(-(q[:, None] / 13) ** 2) * fall(l, .004, .085)                # the crease that runs back from the point over the forehead
    N = smoothgrid(gridnormals(P), 12); P = P + N * h[..., None]; P = smoothgrid(P, soft, keep); P = lie(tr, P, off * .6, low, 4, 5); return P, l
def rolled(P, l):
    """a rounded edge along both ends of the rows: round the face it turns in to the skin, under the chin as far as the throat, so nobody sees in behind the cloth; along the hem it is folded under -> points, metres along"""
    deep = .0100 + .0280 * ss(105, 170, loop(360 * np.arange(len(P)) / len(P))[0])[:, None, None]; n = gridnormals(P); i0, i1 = unit(P[:, 4:5] - P[:, :1]), unit(P[:, -5:-4] - P[:, -1:]); a, b = P[:, :1], P[:, -1:]
    X = np.concatenate([a - n[:, :1] * deep + i0 * .004, a - n[:, :1] * .0062, a - n[:, :1] * .0032 - i0 * .0018, a - n[:, :1] * .0008 - i0 * .0012, P, b - n[:, -1:] * .0010 - i1 * .0012, b - n[:, -1:] * .0030 + i1 * .0006, P[:, -3:-2] - n[:, -3:-2] * .0034], 1); z = np.zeros((len(l), 3)); return X, np.concatenate([z, z[:, :1], l, z + l[:, -1:]], 1)
def under(sk, reach=100, A=40, K=7, back=4.):
    """the tight cap under the scarf: only the band that shows over the forehead. back = how many degrees it lies behind the scarf's edge at the temples, so that it ends out of sight"""
    p = np.linspace(-reach, reach, A); q, sg = np.abs(p), np.where(p < 0, -1., 1.); az, th = opening(q, sg); az = az + sg * back * ss(26, 58, q); d0 = direction(az, th); d1 = direction(az * 1.02, th - 26); t = np.linspace(-.06, 1, K); P = np.array([[sk.at(slerp(a, b, np.maximum(u, 0)), .0008 if u < 0 else .0040) for u in t] for a, b in zip(d0, d1)]); return P
# valleys of the folds round the neck: [degrees round (0 = front, 90 = the figure's left)], metres below the neck's narrowest place, height of each fold
def cowl(base, sag=.045, tilt=-.018, amp=1., back=(-.020, .020, .060, .105)):
    """the folds round the neck. base = how far below the neck's narrowest place every valley lies in front (metres), sag = how much higher it begins beside the jaws, so that the folds hang in bows under the chin,
    tilt = how much higher on the figure's left side than on the right: one end of the cloth is laid over the shoulder. -> what `folds` wants"""
    at = [-180, -120, -75, -35, 0, 35, 75, 120]; n = len(base); bk = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(back)), back); L, H = [], []
    for a in at: wf = float(fall(abs(a), 80, 150)); L.append((np.array(base) - sag * ss(0, 85, abs(a)) - tilt * np.sin(np.radians(a))) * wf + bk * (1 - wf)); H.append(amp * np.interp(abs(a), [0, 35, 75, 120, 180], [.0165, .0155, .0110, .0045, .0025]) * np.interp(np.linspace(0, 1, n - 1), [0, .4, 1], [.9, 1.05, .85]))
    return at, L, H
def hoodfolds(lines, amp=1.):
    """the soft folds that run down beside the face: valleys in metres from the edge at the temple, closer together further back"""
    at = [0, 40, 75, 110, 140, 180, 220, 250, 285, 320]; k = [2.2, 1.35, 1., .82, .66, .58, .68, .86, 1.08, 1.45]; h = [0, .4, .9, 1.1, .75, .6, .85, 1.1, .85, .35]; return at, [np.array(lines) * q for q in k], [amp * q * np.interp(np.linspace(0, 1, len(lines) - 1), [0, 1], [.0058, .0046]) for q in h]
CLASSIC, CLASSICHOOD = cowl([-.054, -.024, .008, .044, .084]), hoodfolds([.026, .066, .108])
# ---------- turban ----------
KNOT, FAR, APEX, NAPE = (97., 126.), (-148., 106.), (0., 41.), (180., 118.)              # degrees round and down from the top: behind the left ear, where the bands begin; low at the back on the other side, where they end; the edge over the forehead and at the nape
def slice_(sg, front, a, b, n=36, m=16, gap=.03):
    """directions of a band that runs from behind one ear (sg = 1: the figure's left) over the head to the other side: narrow at both ends and widest in the middle, like a slice of an orange.
    All its lines lie in planes through KNOT and FAR. a, b = how far up from the turban's edge it lies in the middle (degrees); front = over the forehead, else round the nape -> directions (n x m), how wide the band is there (0..1)"""
    m2 = lambda q: direction(np.array(sg * q[0]), np.array(q[1])); p, q, e = m2(KNOT), m2(FAR), m2(APEX if front else NAPE); ax_ = unit(q - p); w0 = e - p; w0 = unit(w0 - ax_ * (w0 @ ax_)); w1 = np.cross(ax_, w0); w1 = w1 * np.sign(w1[2] + 1e-9)
    def line(f, t):
        w = np.cos(f) * w0 + np.sin(f) * w1; k = np.cross(ax_, w); c = k * (k @ p); R = np.sqrt(1 - c @ c); x = unit(p - c); y = np.cross(k, x); y = y * np.sign(y @ w + 1e-9); g = np.arctan2((q - c) @ y, (q - c) @ x) % (2 * np.pi); return c + R * (np.cos(t * g) * x + np.sin(t * g) * y)
    turn = np.radians(np.arange(0, 150, 3.)); mid = np.array([line(f, .5) for f in turn]); up = np.r_[0, np.cumsum(np.degrees(np.arccos(np.clip((mid[1:] * mid[:-1]).sum(1), -1, 1))))]
    D = np.stack([line(f, np.linspace(gap, 1 - gap, n)[:, None]) for f in np.interp(np.linspace(a, b, m), up, turn)], 1); wide = np.linalg.norm(D[:, -1] - D[:, 0], axis=1); return D, (wide / wide.max())[:, None]
def brow(az):
    """the turban's lower edge: degrees down from the top, round the head"""
    q = np.concatenate([slice_(sg, fr, 0, 1, 200, 2, 0.)[0][:, 0] for sg in (1, -1) for fr in (True, False)]); a_, th = angles(q); az = (np.asarray(az, float) + 180) % 360 - 180; k = np.abs((a_[None] - az.ravel()[:, None] + 180) % 360 - 180) < 3; return np.array([th[i].max() for i in k]).reshape(az.shape)
def core(sk, d, edge):
    """the shape the bands are wound on: d = directions, edge = how far down it goes there (degrees)"""
    az, th = angles(d); t = np.clip((edge - th) / edge, 0, 1); r = sk.r(d) + .004 + ss(0, .16, t) * (.004 + .010 * ss(40, 100, np.abs(az)) * (1 - t) + .016 * np.sin(np.pi * np.clip(t * 1.1, 0, 1)) ** 1.5); P = C + d * r[..., None]; P[..., 2] += .020 * ss(.35, 1, t); return P
# the bands in the order they are wound: side, over the forehead?, from and to (degrees up from the edge). Every band lies on the ones before it
BANDS = [(sg, front, a, a + 18) for sg, front, n in ((-1, False, 5), (-1, True, 6), (1, False, 5), (1, True, 6)) for a in np.arange(n) * 15.]
def turban(sk, face, A=72, K=16, k=3):
    """long pleated bands wound slanting round the head, crossing over the forehead, on a tight cloth -> pieces"""
    az = 360 * np.arange(A) / A; ed = brow(az) - 3; t = np.linspace(0, 1, K)[None, :, None]; d = unit(slerp(direction(az, ed)[:, None], direction(np.array(180.), np.array(8.))[None, None] * np.ones((A, 1, 1)), t)); out = [cloth(core(sk, d, ed[:, None]), x="cotton")]
    for i, (sg, front, a, b) in enumerate(BANDS):
        D, wide = slice_(sg, front, a, b, n=36 * 4 - 3, m=5 * k + 1); hit, _, ok = Rays(face, *((g["V"], g["T"]) for g in out)).hit((C + D * .45).reshape(-1, 3), -D.reshape(-1, 3)); r = np.linalg.norm(hit - C, axis=1).reshape(D.shape[:2]); top = maximum_filter(r, (9, 3), mode="nearest")[::4]      # what lies there already
        D, wide, r = D[::4], wide[::4], gaussian_filter1d(r, 4, axis=0, mode="nearest")[::4] - .0015; n, m, _ = D.shape; u = np.linspace(0, 1, m)[None]; l = np.linspace(-1.5, 1.5, n)[:, None]
        rs = np.maximum(gaussian_filter(top, (1.5, 1.2), mode="nearest"), top); v = np.clip(u + .10 * np.sin(np.pi * u) * np.sin(1.3 * l + 2.1 * i), 0, 1); f = (v * k) % 1; amp = .75 + .25 * np.sin(2.3 * l + 1.7 * i + 2 * np.floor(np.minimum(v * k, k - .01)))      # the pleats don't run quite even
        h = (.0015 + .0080 * amp * roll(1 - f, 1.6)) * wide ** .6; w = np.sin(np.pi * u) ** .30 * ss(1.0, .93, np.abs(l) / 1.5); out.append(cloth(C + D * (r * (1 - w) + (rs + h) * w)[..., None], ring=False, x="cotton"))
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
SPORT = dict(set_=-1.5, tent=0., peak=0., vol=.0035, hem=(1.176, 1.188, 1.206, 1.190, 1.166), wide=(.172, .142, .120), neck=(.090, .098, .094), off=.011, soft=4)
LOOSE, LOOSEHOOD = cowl([-.056, -.020, .020, .062, .106], .050, -.026, 1.2), hoodfolds([.022, .062, .105], 1.3)
DEEP, DEEPHOOD = cowl([-.054, -.028, .000, .030, .062], .040, -.012, .95), hoodfolds([.018, .044, .076, .110], 1.)
# ---------- putting them in the file ----------
def thin(P, l, A, K, ring=True):
    """fewer points: the folds are worked out on a fine grid and stored on a coarser one"""
    a, k = P.shape[:2]; i, j = np.meshgrid(np.arange(A) * (a / A if ring else (a - 1) / (A - 1)), np.linspace(0, k - 1, K), indexing="ij"); f = lambda X: map_coordinates(X, [i, j], order=1, mode="grid-wrap" if ring else "nearest"); return np.stack([f(P[..., c]) for c in range(3)], -1), f(l)
def creases(P, ring=True, n=6, deep=.0022):
    """the shade in the folds: darker where the cloth lies deeper than round about, a little lighter on the back of a fold"""
    d = ((smoothgrid(P, n, ring=ring) - P) * gridnormals(P, ring)).sum(-1)[..., None]; d = smoothgrid(d, 2, ring=ring) - smoothgrid(d, 40, ring=ring); return np.clip(1 - .45 * d[..., 0] / deep, .40, 1.12)
def cloth(P, l=None, ring=True, b=0., c=0., x="crepe", u0=0.):
    """a grid as a piece: uv = metres round and along, ao = the shade in its folds"""
    A, K = P.shape[:2]; V = P.reshape(-1, 3); T = quads2tris(V, grid(A, K, ring)); n = normals(V, T); T = T if (n * (V - C)).sum() > 0 else T[:, ::-1]; ar = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, K // 2], axis=0), axis=1))] + u0
    if l is None: l = np.concatenate([np.zeros((A, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1)
    return piece(V, T, b, c, STUFF[x], ao=creases(P, ring).ravel(), uv=np.stack([ar[:, None] * np.ones((1, K)), l], -1).reshape(-1, 2))
HIJABS = dict(hijab=dict(cowl=CLASSIC, hood=CLASSICHOOD, set_=9., tent=9., wide=(.190, .158, .130), hem=(1.176, 1.196, 1.222, 1.198, 1.172)), drape=dict(cowl=LOOSE, hood=LOOSEHOOD, vol=.021, set_=8., tent=9., peak=.009, open_=4., wide=(.216, .170, .140), hem=(1.140, 1.166, 1.208, 1.176, 1.146)),
              wrap=dict(cowl=DEEP, hood=DEEPHOOD, vol=.015, set_=12., tent=8., wide=(.182, .152, .128), hem=(1.186, 1.204, 1.228, 1.206, 1.182)), sport=SPORT)
def make(k, body, sk, face):
    """-> the piece, does it follow the body (else only the head). body, face = what it lies on"""
    if k in HIJABS:
        P, l = shawl(body, sk, **HIJABS[k]); P, l = thin(P, l, 96, 58); X, L = rolled(P, l); g = [cloth(X, L, x="jersey" if k == "sport" else "crepe")]
        if k != "sport": g.append(cloth(under(sk, back=HIJABS[k].get("open_", 0) + 4), ring=False, b=1., x="jersey"))
        return glue(*g), True
    if k == "turban": return outside(glue(*turban(sk, face), cloth(under(sk, 34), ring=False, c=1., x="jersey")), face), False
    P, l = curtain(body, sk); P, l = thin(P, l, 100, 36, False); cords = agal(sk); cur = cloth(P, l, False, x="cotton"); cur["c"][:, 0] = np.clip(1 - (l[:, -1:] - l) / .045, 0, 1).ravel()      # how near the hem is, for the shemagh's border
    for q in cords: q["c"][:, 1] = 1; q["c"][:, 2] = STUFF["cord"]
    top = cloth(dome(sk), x="cotton"); a_, th = (np.radians(x) for x in angles(unit(top["V"] - C))); top["uv"] = .112 * th[:, None] * np.c_[np.sin(a_), np.cos(a_)]      # the weave runs straight over the top of the head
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
def add_covers(pk, items, P, W, T, reg, MO, ONLY=None, log=print):
    """called from build.py: every head cloth as cover-<id>, and the beanie as hat-beanie"""
    body, sk = solid(); hooded = solid(hood=True)[0]; skin = (P + MO["flat"], T[reg == 0])
    for k in [*HIJABS, "turban", "ghutra"]:
        if ONLY and "cover-" + k not in ONLY: continue
        g, soft = make(k, body if k in HIJABS else hooded, sk, skin); v, t = g["V"], g["T"]; R = Rays((v, t), skin); a_ = ambient(R, v, g["N"], far=.10, off=.002) * (.45 + .55 * ambient(R, v, g["N"], far=.020, off=.0008, k=48)); kw = dict(bone="head")
        mo = None
        if soft: mo = worn(v, P, MO); mo.update({"chin" + n[4:]: m for n, m in worn(v, P, {"face" + n[4:]: m for n, m in MO.items() if n[:4] == "chin"}).items()}); hw = follow(v, P, W, t); k_ = ss(1.225, 1.330, v[:, 2])[:, None]; low = hw.copy(); low[:, [i for i, x in enumerate(NAMES) if x[:3] in ("arm", "for", "han", "sho")]] *= .35; low[:, IX["chest"]] += .4; low /= low.sum(1, keepdims=True); hw = low * (1 - k_); hw[:, IX["head"]] += k_[:, 0]; kw = dict(W=hw)
        pk.add("cover-" + k, v, t, np.c_[np.clip(a_ * 1.1 * g["ao"], 0, 1), g["c"]], uv=g["uv"], nm=g["N"], wide=True, morphs=coarse(mo) if soft else None, **kw); items["cover-" + k] = dict(slot="cover", mat="scarf", **MORE.get(k, {})); log("cover-" + k, v, t)
    if not ONLY or "hat-beanie" in ONLY:
        B, info = beanie(sk); g = cloth(B, x="knit"); g["uv"][:, 0] = np.repeat(np.arange(B.shape[0]) / 3., B.shape[1]); v, t = g["V"], g["T"]; a_ = ambient(Rays((v, t), skin), v, g["N"], far=.10, off=.002)
        pk.add("hat-beanie", v, t, np.c_[np.clip(a_ * 1.1, 0, 1), g["c"]], uv=g["uv"], nm=g["N"], wide=True, bone="head"); items["hat-beanie"] = dict(slot="hat", mat="scarf", **info); log("hat-beanie", v, t)
