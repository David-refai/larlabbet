"""Hair as thick, soft locks that follow combed paths over the skull. Only the paths are stored; the app lays a rounded, tapering lock along each of them
(`lay` below does the same sums) and its shader draws the strands and the silky shine. A group is a dict:
P (m, n, 3) points, N (m, n, 3) outward normals, W and H (m, n) half width and height, K points round each lock,
tone (m) = lighter or darker, seed (m) = which strands, tip = from where to where along the lock the tip colour comes in, ao (m, n) = light."""
from rig import *
from scipy.ndimage import map_coordinates, gaussian_filter
C = np.array([0., .012, 1.520])                                      # the middle of the skull
def direction(az, th):
    """az: degrees from straight ahead towards the figure's left; th: degrees down from the top"""
    a, t = np.radians(az), np.radians(th); return np.stack([np.sin(a) * np.sin(t), -np.cos(a) * np.sin(t), np.cos(t) * np.ones_like(a)], -1)
def angles(d): return np.degrees(np.arctan2(d[..., 0], -d[..., 1])), np.degrees(np.arccos(np.clip(d[..., 2], -1, 1)))
class Skull:
    """a smooth hull of the head without ears and nose: how far out the surface is in every direction"""
    def __init__(s, V, T):
        r = Rays((V, T)); az, th = np.meshgrid(np.arange(-180, 180, 4.), np.arange(0, 181, 4.)); d = direction(az, th).reshape(-1, 3); R = (.6 - r.dist(C + d * .6, -d)).reshape(az.shape)
        earish = (np.abs(np.abs(az) - 100) < 30) & (np.abs(th - 98) < 34); nose = (np.abs(az) < 24) & (np.abs(th - 116) < 26); lim = gaussian_filter(np.where(earish | nose, 0, R), 3, mode=("nearest", "wrap")) / np.maximum(gaussian_filter(np.where(earish | nose, 0., 1), 3, mode=("nearest", "wrap")), 1e-3)
        R = np.where(earish, np.minimum(R, lim + .002), np.where(nose, np.minimum(R, lim), R)); s.R = gaussian_filter(R, 1.2, mode=("nearest", "wrap"))
    def r(s, d): az, th = angles(d); return map_coordinates(s.R, [np.ravel(th) / 4, (np.ravel(az) + 180) / 4], order=1, mode="grid-wrap").reshape(np.shape(az))
    def at(s, d, off): d = unit(d); return C + d * (s.r(d) + off)[..., None]
    def off(s, p): q = p - C; l = np.linalg.norm(q, axis=-1); return l - s.r(q / l[..., None])
def slerp(a, b, t):
    w = np.arccos(np.clip((a * b).sum(-1, keepdims=True), -1, 1)); k = np.maximum(np.sin(w), 1e-6); return np.where(w < 1e-4, a, np.sin((1 - t) * w) / k * a + np.sin(t * w) / k * b)
def smoothpath(P, it=3):
    P = P.copy()
    for _ in range(it): P[:, 1:-1] = .25 * P[:, :-2] + .5 * P[:, 1:-1] + .25 * P[:, 2:]
    return P
def resample(P, n, bend=.05):
    """n points along each path, closer together where it bends"""
    out = np.empty((len(P), n, 3))
    for i, p in enumerate(P):
        d = np.diff(p, axis=0); l = np.linalg.norm(d, axis=1); q = d / np.maximum(l, 1e-9)[:, None]; k = np.r_[0, np.arccos(np.clip((q[1:] * q[:-1]).sum(1), -1, 1)), 0]; k = np.convolve(np.r_[k[0], k, k[-1]], [.25, .5, .25], "valid")
        L = np.r_[0, np.cumsum(l + bend * (k[1:] + k[:-1]))]; t = np.linspace(0, L[-1], n); out[i] = np.stack([np.interp(t, L, p[:, j]) for j in range(3)], 1)
    return out
def hullnormal(P):
    """the calm normal of the whole head of hair: a ball at the top, a column further down"""
    d = P - C; low = ss(-.02, -.18, d[..., 2]); d = np.stack([d[..., 0], d[..., 1] - .03 * low, d[..., 2] * (1 - .92 * low)], -1); return unit(d)
def frame(P, N): tg = np.empty_like(P); tg[:, 1:-1] = P[:, 2:] - P[:, :-2]; tg[:, 0] = P[:, 1] - P[:, 0]; tg[:, -1] = P[:, -1] - P[:, -2]; tg = unit(tg); B = unit(np.cross(tg, N)); return tg, B, np.cross(B, tg)
def locks(P, W, H, N=None, K=10, tone=None, tip=(.35, 1.), roll=0., rng=None):
    m, n = P.shape[:2]; rng = rng or np.random.default_rng(1); N = hullnormal(P) if N is None else np.broadcast_to(N, P.shape); _, B, N = frame(P, N); a = np.broadcast_to(np.asarray(roll, float), (m, n))[..., None]; N = N * np.cos(a) + B * np.sin(a)
    return dict(P=P, N=N, W=np.broadcast_to(np.asarray(W, float), (m, n)).copy(), H=np.broadcast_to(np.asarray(H, float), (m, n)).copy(), K=K, tip=tip, tone=(rng.uniform(0, 1, m) if tone is None else np.broadcast_to(np.asarray(tone, float), m)).copy(), seed=rng.uniform(0, 1, m))
def section(K):
    """the cut through a lock: a dome with a flat back; x across, y out"""
    F = K - 2; a = -.12 + (np.pi + .24) * np.arange(F) / (F - 1); return np.r_[np.cos(a), -.5, .5], np.r_[np.where(np.sin(a) > 0, np.sin(a), np.sin(a) * .6), -.55, -.55]
def lay(g):
    """lays the locks along the paths: the same sums as `hairLocks` in the app's figure.ts"""
    P, W, H, K = g["P"], g["W"], g["H"], g["K"]; m, n = P.shape[:2]; _, B, N = frame(P, g["N"]); x, y = section(K)
    V = P[:, :, None] + B[:, :, None] * (W[..., None] * x)[..., None] + N[:, :, None] * (H[..., None] * y)[..., None]; nm = unit(B[:, :, None] * (H[..., None] * x)[..., None] + N[:, :, None] * (W[..., None] * y)[..., None]); c, r, k = (q.ravel() for q in np.meshgrid(np.arange(m), np.arange(n - 1), np.arange(K), indexing="ij")); q = lambda r, k: (c * n + r) * K + k % K; a, b, d, e = q(r, k), q(r, k + 1), q(r + 1, k + 1), q(r + 1, k)
    return V.reshape(-1, 3), np.concatenate([np.c_[a, d, b], np.c_[a, e, d]]), nm.reshape(-1, 3)
# ---------- a sheet of hair: one calm surface, divided in thick soft locks that part from each other towards the tips ----------
COLS = 11
def across(c=COLS): return np.sin(np.pi / 2 * (2 * np.arange(c) / (c - 1) - 1) * .96) / np.sin(np.pi / 2 * .96)
def combed(path, p0, p1, width=11., relief=.0085, lift=.0045, narrow=(.50, 1., .10), jitter=.10, drift=.35, seed=1, tone=(.15, .85), split=(), tip=(.35, 1.), curl=True, n=30, vary=.35, flare=(0, 0), normal=None, end=.0):
    """path(p) -> (m, n, 3): the calm path for every place p (degrees round the head). The sheet from p0 to p1 is cut into locks about `width` degrees wide (always cut at `split`).
    a group whose tones stay under .4 is an inner layer: dark, and pressed in under the skin at the edge of a hat.
    relief = how much the locks bulge, lift = how much some lie above others, narrow = from where to where along the hair they get thinner, and how thin the tips are,
    flare = how far the tips stand out (from, to), normal = outwards at a point (else the middle of the head), end = how much of the bulge is left where the hair starts (0..1)"""
    r = np.random.default_rng(seed); ed = [p0]
    for s in [*split, p1]:
        k = max(1, round((s - ed[-1]) / width)); w = r.uniform(1 - vary, 1 + vary, k); w = w / w.sum() * (s - ed[-1]); ed += (ed[-1] + np.cumsum(w)).tolist()
    ed = np.array(ed); normal = normal or hullnormal; L = len(ed) - 1; Ns = []; mid, hw = (ed[1:] + ed[:-1]) / 2, (ed[1:] - ed[:-1]) / 2; x = across(); t = np.linspace(0, 1, n); G = []; up = lift * (.5 + .5 * np.where(np.arange(L) % 2, 1, -1) * r.uniform(.4, 1, L)); ph = r.uniform(0, 6.28, L); W = np.zeros(L)
    for j in range(L):
        P = path(np.linspace(ed[j], ed[j + 1], 9), mid[j]); m = P.shape[1]; tt = t * (1 - jitter * r.uniform(0, 1)); nr = 1 - (1 - narrow[2]) * ss(narrow[0], narrow[1], t); dr = drift * np.sin(ph[j] + 4.5 * t) * ss(.2, .8, t)
        X = x[:, None] * nr[None] * 1.04 + dr[None] * (1 - nr[None] * .6); q = np.stack([map_coordinates(P[..., c], [(X * .5 + .5) * 8, np.broadcast_to(tt * (m - 1), X.shape)], order=1, mode="nearest") for c in range(3)], -1); N = normal(q)
        rise = np.maximum(ss(.0, .22, t), end); A = relief * (.22 + .78 * rise) * (.35 + .65 * nr); pr = (1 - np.abs(x) ** 2.6) ** .62; pr2 = np.cos(x * 5.5 + ph[j] * 3) * (1 - x * x) * .10; h = up[j] * rise * ss(1.02, .75, t) + A * (pr + pr2)[:, None] - .0012 + r.uniform(*flare) * ss(.45, 1., t) ** 1.5; e = np.zeros((COLS, n))
        if curl and j in (0, L - 1): e = ss(.35, 1., (x if j else -x))[:, None] * np.minimum(.0105, .003 + .02 * t)[None] * ss(1, .7, t)[None]     # the free edge bends in towards the head
        q = q + N * (h - e)[..., None]; G.append(q); Ns.append(N); W[j] = np.linalg.norm(q[-1] - q[0], axis=-1).max() / 2
    P = np.concatenate(G); u, v = grads(P, COLS); s = np.sign((np.cross(u, v).reshape(P.shape) * np.concatenate(Ns)).sum()) or 1; return dict(sheet=True, inner=tone[1] <= .4, P=P, c=COLS, tip=tip, tone=r.uniform(*tone, L), seed=r.uniform(0, 1, L), hw=W, flip=int(s < 0))
def grads(P, c):
    m, n = P.shape[0] // c, P.shape[1]; Q = P.reshape(m, c, n, 3); u = np.empty_like(Q); u[:, 1:-1] = Q[:, 2:] - Q[:, :-2]; u[:, 0] = Q[:, 1] - Q[:, 0]; u[:, -1] = Q[:, -1] - Q[:, -2]; v = np.empty_like(Q); v[:, :, 1:-1] = Q[:, :, 2:] - Q[:, :, :-2]; v[:, :, 0] = Q[:, :, 1] - Q[:, :, 0]; v[:, :, -1] = Q[:, :, -1] - Q[:, :, -2]; return u, v
def laysheet(g):
    """points, triangles and normals of a sheet: the same sums as `hairSheet` in the app's figure.ts"""
    P, c = g["P"], g["c"]; m, n = P.shape[0] // c, P.shape[1]; u, v = grads(P, c); s = -1 if g["flip"] else 1; N = unit(np.cross(u, v) + 1e-12) * s
    j, k, r = (q.ravel() for q in np.meshgrid(np.arange(m), np.arange(c - 1), np.arange(n - 1), indexing="ij")); q = lambda k, r: (j * c + k) * n + r; a, b, d, e = q(k, r), q(k + 1, r), q(k + 1, r + 1), q(k, r + 1); T = np.concatenate([np.c_[a, b, d], np.c_[a, d, e]]); return P.reshape(-1, 3), T if s > 0 else T[:, ::-1], N.reshape(-1, 3)
def mesh_of(g): return laysheet(g) if g.get("sheet") else lay(g)
def tris(g): return g["P"].shape[0] // g["c"] * (g["c"] - 1) * (g["P"].shape[1] - 1) * 2 if g.get("sheet") else g["P"].shape[0] * (g["P"].shape[1] - 1) * g["K"] * 2
def lit(groups, solid, far=.07, gain=1.2):
    """works out how much light gets in between the locks, one value per path point"""
    M = [mesh_of(g) for g in groups]; k = np.cumsum([0] + [len(v) for v, _, _ in M]); V, T, N = np.concatenate([m[0] for m in M]), np.concatenate([m[1] + a for m, a in zip(M, k)]), np.concatenate([m[2] for m in M]); r = Rays((V, T), *solid)
    for g, a, b in zip(groups, k, k[1:]):
        if g.get("sheet"): o = ambient(r, V[a:b], N[a:b], far=far, k=48, off=.0025)
        else: n = g["K"]; q = np.arange(a, b).reshape(-1, n); top = q[:, (n - 2) // 2]; o = ambient(r, V[top], N[top], far=far, k=64, off=.002)
        g["ao"] = np.clip(o * gain, 0, 1).reshape(g["P"].shape[:2])
    return groups
LINE = dict(front=48, temple=56, side=93, nape=128, burn=100)
AT = [0, 28, 46, 57, 63, 76, 88, 108, 122, 140, 180]
def hairline(az, th, front=48, temple=56, side=93, nape=128, burn=100):
    """> 0 where hair grows: high over the forehead, down in front of the ears (burn), over the ears, low at the nape"""
    return (np.interp(np.abs(az), AT, [front, front + 1, temple, temple + 6, burn - 6, burn, side, side + 1, nape - 8, nape, nape]) - th) / 30
def out_of(body, P, lim):
    """keeps the paths outside the clothed body"""
    tr, bp, bn = body; q = P.reshape(-1, 3); d, i = tr.query(q, k=4); w = 1 / (d + 1e-4) ** 2; w /= w.sum(1, keepdims=True); hp, hn = (bp[i] * w[..., None]).sum(1), unit((bn[i] * w[..., None]).sum(1)); s = ((q - hp) * hn).sum(1); L = np.broadcast_to(lim, P.shape[:2]).reshape(-1)
    return (q + hn * np.maximum(L - s, 0)[:, None]).reshape(P.shape)
def parting(u, part, back=(40, 75)): u = np.asarray(u, float); return unit(np.stack([part * (1 - .1 * u), -np.cos(np.radians(back[0] + back[1] * u)), np.sin(np.radians(back[0] + back[1] * u))], -1))

# ---------- hair that falls from a parting ----------
HOOD = np.array([0, .118, 1.262]), np.array([.150, .118, .085])                                      # a hood that lies on the back: long hair falls over it
def fallpath(sk, body, length=1.07, wave=.011, part=.22, spread=.030, flip=0., puff=1., back=(40, 75), freq=1., front=(.6, 1.1), th=104., lay_=0., edge=(56., 304.), n=44, cut=97.):
    """p = degrees round the head where the hair passes the ears' height: 60 = the left temple, 180 = the middle of the back, 300 = the right temple"""
    def path(p, mid):
        p = np.asarray(p, float); m = len(p); k = np.abs(p - 180) / 108; u = np.where(k < 1, 1 - k, -.10 * (k - 1) / .15) * .95; fr = np.where(p < 180, front[0] * ss(edge[0] + 30, edge[0], p), front[1] * ss(edge[1] - 34, edge[1], p)); a, e = parting(u, part, back)[:, None], direction(p, np.full(m, th))[:, None]; t = np.linspace(0, 1, 30)[None, :, None]; d = slerp(a, e, t); q_ = t[..., 0]
        d = unit(d + np.array([0, -.10, .16]) * np.sin(np.pi * t) * fr.reshape(-1, 1, 1)); P = sk.at(d, .0085 + .010 * lay_ + (.020 * np.sin(np.pi * np.minimum(1, q_ * 1.15) * .9) + .004 * ss(.0, .25, q_)) * puff - .0065 * (1 - ss(0, .10, q_))); q = P[:, -1:]
        L = np.maximum(q[..., 2] - length, .012); s = np.linspace(0, 1, 34)[None, 1:]; o = q - C; o[..., 2] = 0; o = unit(o); side = np.cross(o, [0, 0, 1.]); ph = np.radians(p)[:, None] * 3 + mid * 1.7
        H_ = q + np.array([0, 0, -1.]) * (L * s)[..., None] + o * (.016 * np.sin(s * np.pi * .9) - spread * s * s + flip * s ** 4 + wave * np.sin(ph + s * 9 * freq) * s)[..., None] + side * (wave * 1.1 * np.cos(ph + s * 9 * freq) * np.minimum(1, 2 * s))[..., None]
        if length < 1.2:      # hair at the sides passes in front of the shoulder or behind it, never over the top
            fr_ = min(mid, 360 - mid) < cut; wide = ss(.070, .115, np.abs(q[..., 0])); goal = -.066 if fr_ else .150; g_ = (goal - q[..., 1]) * ss(.02, .50, s); H_[..., 1] += wide * np.where((q[..., 1] > goal) == fr_, g_, 0); H_[..., 0] -= wide * np.sign(q[..., 0]) * .026 * ss(.1, .7, s)
            c_, R_ = HOOD; z = (H_ - c_) / R_; y_ = c_[1] + R_[1] * np.sqrt(np.maximum(1 - z[..., 0] ** 2 - z[..., 2] ** 2, 0)) + .006 + .010 * lay_; low = (1 - ss(.0, .16, 1.262 - H_[..., 2])) * (z[..., 2] < 0); y_ = np.where(z[..., 2] < 0, y_ * 0 + np.maximum(y_, (c_[1] + R_[1] * np.sqrt(np.maximum(1 - z[..., 0] ** 2, 0)) + .006 + .010 * lay_) * low), y_)
            if not fr_: H_[..., 1] = np.where((np.abs(z[..., 0]) < 1) & (z[..., 2] < 1), np.maximum(H_[..., 1], y_), H_[..., 1])
        P = np.concatenate([P, H_], 1); lim = np.where(np.arange(P.shape[1]) > 26, .024 + .009 * lay_, 0.); k = P[..., 2] < 1.40; Z = out_of(body, P, lim); P = np.where(k[..., None], Z, P); return resample(smoothpath(P, 6), n)
    return path
def shortpath(sk, part=.5, back=(40, 70), ends=((60, 70), (180, 90), (300, 66)), height=((60, .012), (180, .016), (300, .036)), stay=((60, .003), (300, .010)), edge=(57., 303.), round_=14., push=(0, -.05, 0), up=0., wave=.0, seed=0, top=.5, n=36, lay_=0.):
    """short hair combed from a parting and round the crown: ends = how far down it reaches (degrees from the top), height = its thickness, stay = how far from the skin the tips are; each as (place, value) pairs"""
    f = lambda tab, p: np.interp(p, *zip(*tab)); c0 = np.random.default_rng(seed).uniform(0, 6.28, 6)
    def path(p, mid):
        p = np.asarray(p, float); m = len(p); k = np.abs(p - 180) / 108; u = np.where(k < 1, 1 - k, -.10 * (k - 1) / .15) * .95; a, e = parting(u, part, back)[:, None], direction(p, f(ends, p))[:, None]; t = np.linspace(0, 1, n)[None, :, None]; q = t[..., 0]; d = slerp(a, e, t)
        fr = ss(edge[1] - 60, edge[1], p) + ss(edge[0] + 40, edge[0], p); d = unit(d + np.asarray(push) * np.sin(np.pi * t) * fr.reshape(-1, 1, 1)); bow = np.where(q < top, np.sin(np.pi / 2 * np.minimum(q / top, 1)) ** .8, np.cos(np.pi / 2 * np.clip((q - top) / (1 - top), 0, 1)) ** .9)
        ed = np.minimum(p - edge[0], edge[1] - p); lip = np.sqrt(np.clip(1 - (1 - np.clip(ed / round_, 0, 1)) ** 2, 0, 1)); H = f(height, p)[:, None]; S_ = f(stay, p)[:, None]; off = (H * bow + S_ * q ** 1.5) * (.06 + .94 * lip[:, None]) + .0025 + .008 * lay_
        if wave: off = off + wave * bow * (np.sin(p[:, None] * .045 + 7 * q + c0[0]) + .6 * np.sin(p[:, None] * .11 - 5 * q + c0[1]))
        P = sk.at(d, off); return resample(smoothpath(P, 2), n)
    return path
def _bow(q, top): return np.where(q < top, np.sin(np.pi / 2 * np.minimum(q / top, 1)) ** .8, np.cos(np.pi / 2 * np.clip((q - top) / (1 - top), 0, 1)) ** .9)
def _tab(tab): x, y = zip(*tab); return lambda p: np.interp(p, x, y)
def turn_(v, ax_, a):
    """turns v round the axis by a (radians)"""
    a = np.asarray(a)[..., None]; k = np.broadcast_to(ax_, v.shape); return v * np.cos(a) + np.cross(k, v) * np.sin(a) + k * (k * v).sum(-1, keepdims=True) * (1 - np.cos(a))
def crownpath(sk, crown=(180, 24), ends=((0, 62), (180, 104), (360, 62)), height=((0, .03), (360, .03)), stay=((0, .006), (360, .006)), at=.014, twist=30., top=.45, wave=0., n=34, lay_=0., seed=0, fringe=0.):
    """hair that grows out from the crown in all directions; p = degrees round the head (0 = the forehead)"""
    a = direction(*crown); fe, fh, fs = _tab(ends), _tab(height), _tab(stay); c0 = np.random.default_rng(seed).uniform(0, 6.28, 6)
    def path(p, mid):
        p = np.asarray(p, float) % 360; m = len(p); t = np.linspace(0, 1, n)[None]; e = np.broadcast_to(direction(p, fe(p))[:, None], (m, n, 3)); e = turn_(e, a, np.radians(twist) * (1 - t) ** 1.4 * np.ones((m, 1))); d = slerp(np.broadcast_to(a, e.shape), e, t[..., None])
        off = at * (1 - ss(0, .45, t)) + fh(p)[:, None] * _bow(t, top) * ss(0, .3, t) + fs(p)[:, None] * t ** 1.5 + .0025 + .008 * lay_ + wave * np.sin(np.pi * t) * (np.sin(np.radians(p)[:, None] * 5 + 6 * t + c0[0]) + .6 * np.sin(np.radians(p)[:, None] * 11 - 5 * t + c0[1])); return resample(smoothpath(sk.at(d, off), 2), n)
    return path
def sweptpath(sk, side=62., line=((-62, 62), (-46, 54), (-28, 48), (0, 47), (28, 48), (46, 54), (62, 62)), ends=((-62, 74), (0, 62), (62, 74)), height=((-62, .008), (-40, .030), (0, .050), (40, .030), (62, .008)), stay=((-62, .002), (62, .002)), lean=0., n=34, lay_=0., back=1.02):
    """hair combed from the forehead up and back over the top; p = degrees to the side on the hairline, `lean` = how far it bends to one side on its way"""
    fl, fe, fh, fs = _tab(line), _tab(ends), _tab(height), _tab(stay)
    def path(p, mid):
        p = np.asarray(p, float); m = len(p); t = np.linspace(0, 1, n)[None]; a, e = direction(p, fl(p))[:, None], direction(180 - p * back + lean, fe(p))[:, None]; d = slerp(a, e, t[..., None]); d = unit(d + np.array([1., 0, 0]) * (np.sin(np.pi * t) * np.radians(lean) * .4 * fall(np.abs(p), 20, 62)[:, None])[..., None])
        off = fh(p)[:, None] * ss(-.04, .16, t) ** .7 * (1 - .72 * ss(.22, 1, t)) + fs(p)[:, None] * t + .0015 + .008 * lay_; return resample(smoothpath(sk.at(d, off), 1), n)
    return path
def gatherpath(sk, tie=(180, 58), line=None, thick=.012, n=30, lay_=0., rise=.0, start=2.):
    """hair pulled back from the whole hairline to one place on the head"""
    e = direction(*tie); L = {**LINE, **(line or {})}
    def path(p, mid):
        p = np.asarray(p, float) % 360; az = np.where(p > 180, p - 360, p); hl = hairline(az, 0 * az, **L) * 30; hl = np.where(np.abs(az) < 115, np.minimum(hl, 92), hl) - start; t = np.linspace(0, 1, n)[None]; a = direction(az, hl)[:, None]; d = slerp(a, np.broadcast_to(e, (len(p), 1, 3)), t[..., None] * .985)
        return sk.at(d, .0012 + thick * ss(0, .35, t) + .010 * ss(.55, 1, t) + .008 * lay_ + rise * np.sin(np.pi * t) * fall(np.abs(az), 30, 90)[:, None])
    return path
def halvespath(sk, tie=(118, 113), thick=.013, n=32, lay_=0., puff=.008):
    """a middle parting from the forehead to the nape, and each half combed to its own place behind the ear; p: 0..180 the left half: along the hairline from the ear to the forehead, then along the parting to the nape; 180..360 the right one the other way round"""
    def path(p, mid):
        p = np.asarray(p, float); left = mid < 180; s = 1 if left else -1; q = np.where(left, p, 360 - p) / 180; az = np.interp(q, [0, .30], [82, 1.2]); hl = hairline(az, 0 * az, **LINE) * 30 - 2
        a = np.where((q < .30)[:, None], direction(az * s, np.minimum(hl, 92)), direction(0 * q + 1.2 * s, np.interp(q, [.30, .65, 1], [46, -38, -124])))[:, None]; e = direction(tie[0] * (1 if left else -1), tie[1])[None, None]; t = np.linspace(0, 1, n)[None]; d = slerp(a, np.broadcast_to(e, (len(p), 1, 3)), t[..., None] * .985)
        return sk.at(d, .0010 + thick * ss(0, .25, t) + puff * np.sin(np.pi * t) + .006 * ss(.6, 1, t) + .008 * lay_)
    return path
def axisframe(A):
    """a calm frame along a curve: tangent and two directions across"""
    tg = unit(np.gradient(A, axis=0)); u = np.empty_like(A); u[0] = unit(np.cross(tg[0], [1., .01, .02])); 
    for i in range(1, len(A)): u[i] = unit(u[i - 1] - tg[i] * (u[i - 1] @ tg[i]))
    return tg, u, np.cross(tg, u)
def curve_(pts, n):
    """a smooth curve through a few points"""
    from scipy.interpolate import CubicSpline
    pts = np.asarray(pts, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; return CubicSpline(s, pts)(np.linspace(0, s[-1], n))
def bundle(A, R, flat=1., turn=0., wave=0., freq=1.):
    """a tail of hair round the curve A with the radius R along it -> (path, normal)"""
    n = len(A); tg, u, w = axisframe(A); t = np.linspace(0, 1, n)
    def path(p, mid):
        a = np.radians(np.asarray(p, float))[:, None] + turn * t[None]; q = A[None] + (u[None] * np.cos(a)[..., None] + w[None] * np.sin(a)[..., None] * flat) * R[None, :, None]; return q + (u * np.sin(9 * freq * t + mid * .02)[:, None] + w * np.cos(9 * freq * t + mid * .02)[:, None] * .6)[None] * wave * t[None, :, None]
    tr = cKDTree(A); return path, lambda q: unit(q - A[tr.query(q.reshape(-1, 3))[1]].reshape(q.shape))
def ball(c, R, up, turns=1.1, squash=.86):
    """a bun: hair wound round a ball, from the bottom to the middle on top -> (path, normal)"""
    up = unit(np.asarray(up, float)); e1 = unit(np.cross(up, [1., .02, .03])); e2 = np.cross(up, e1); n = 30; t = np.linspace(0, 1, n)[None]
    def path(p, mid): a = np.radians(np.asarray(p, float))[:, None] + turns * 2 * np.pi * t; th = np.radians(158 - 150 * t); return c + ((e1 * np.cos(a)[..., None] + e2 * np.sin(a)[..., None]) * np.sin(th)[..., None] + up * (np.cos(th) * squash - .10 * ss(.72, 1, t))[..., None]) * R
    return path, lambda q: unit((q - c) + up * 1e-4)
def ring(c, axis_, R, r, n=30, seg=9):
    """a hair band"""
    ax_ = unit(np.asarray(axis_, float)); e1 = unit(np.cross(ax_, [.3, .2, 1.])); e2 = np.cross(ax_, e1); a, b = np.meshgrid(2 * np.pi * np.arange(n) / n, 2 * np.pi * np.arange(seg) / seg, indexing="ij"); d = e1 * np.cos(a)[..., None] + e2 * np.sin(a)[..., None]; wob = 1 + .10 * np.sin(a * 9)[..., None]; V = c + d * R + (d * np.cos(b)[..., None] + ax_ * np.sin(b)[..., None] * 1.35) * r * wob
    i, j = (q.ravel() for q in np.meshgrid(np.arange(n), np.arange(seg), indexing="ij")); q = lambda i, j: i % n * seg + j % seg; T = np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]]); return V.reshape(-1, 3), T
def braid(A, r, turns=6.5, thick=.62, seg=54):
    """three strands woven round the curve A; r = half its width along it"""
    A = curve_(A, seg); tg, u, w = axisframe(A); t = np.linspace(0, 1, seg); r = np.broadcast_to(r, seg); P, N, W = [], [], []
    for k in range(3): f = 2 * np.pi * (turns * t / 2 + k / 3); q = A + (u * (np.sin(f) * r * .62)[:, None]) + w * (np.sin(2 * f) * r * .36)[:, None]; P.append(q); N.append(unit(w * np.sign(np.sin(2 * f) + 1e-3)[:, None] * 0 + (q - A) + w * (np.sin(2 * f) * r * .5)[:, None])); W.append(r * thick)
    return np.array(P), np.array(N), np.array(W)
def loose_locks(sk, path, ps, w=.010, h=.006, out=.012, cut=(0, 1), seed=5, tone=.6, seg=24, bend=.012):
    """a few thin locks of their own on top of the sheet"""
    r = np.random.default_rng(seed); ps = np.asarray(ps, float); P = np.concatenate([path(np.array([p]), p) for p in ps]); m, n = P.shape[:2]; t = np.linspace(*cut, seg); P = np.stack([map_coordinates(P[..., c], np.meshgrid(np.arange(m), t * (n - 1), indexing="ij"), order=1, mode="nearest") for c in range(3)], -1); N = hullnormal(P); s = np.linspace(0, 1, seg)[None]
    P = P + N * (out * ss(0, .3, s))[..., None] + np.cross(N, [0, 0, 1.]) * (r.normal(0, bend, (m, 1)) * s ** 2)[..., None]; return locks(P, w * r.uniform(.8, 1.25, (m, 1)) * ss(-.02, .25, s) * (1 - .94 * ss(.55, 1, s)), h * ss(-.05, .2, s) * (1 - .9 * ss(.6, 1, s)), tone=np.clip(tone + r.uniform(-.2, .2, m), 0, 1), roll=r.uniform(-.2, .2, (m, 1)) * s, rng=r)
def falling(sk, body, width=12., seed=3, edge=(55., 305.), under=True, loose=(62, 78, 92, 268, 282, 298), narrow=(.66, 1., .16), jitter=.10, relief=.0085, cut=97., **k):
    top = fallpath(sk, body, edge=edge, cut=cut, **k); G = [combed(top, *edge, width=width, seed=seed, split=(cut, 360 - cut), narrow=narrow, jitter=jitter, relief=relief)]
    if under: G.append(combed(fallpath(sk, body, edge=edge, cut=cut, lay_=-.75, **k), edge[0] + 9, edge[1] - 9, width=width * 1.35, seed=seed + 1, split=(cut + 1, 359 - cut), narrow=(.72, 1., .22), jitter=jitter * .8, relief=relief * .8, tone=(0, .35), n=24))
    if len(loose): G.append(loose_locks(sk, top, loose, seed=seed + 2))
    return G
