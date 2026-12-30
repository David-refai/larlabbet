"""Hair as thick, soft locks that follow combed paths over the skull. Only the paths are stored; the app lays a rounded, tapering lock along each of them
(`lay` below does the same sums) and its shader draws the strands and the silky shine. A group is a dict:
P (m, n, 3) points, N (m, n, 3) outward normals, W and H (m, n) half width and height, K points round each lock,
tone (m) = lighter or darker, seed (m) = which strands, tip = from where to where along the lock the tip colour comes in, ao (m, n) = light."""
from rig import *
from scipy.ndimage import map_coordinates, gaussian_filter, gaussian_filter1d
C = np.array([0., .012, 1.520 + SKULL["lift"]])                       # the middle of the skull (it rises with the head, face.py)
def direction(az, th):
    """az: degrees from straight ahead towards the figure's left; th: degrees down from the top"""
    a, t = np.radians(az), np.radians(th); return np.stack([np.sin(a) * np.sin(t), -np.cos(a) * np.sin(t), np.cos(t) * np.ones_like(a)], -1)
def angles(d): return np.degrees(np.arctan2(d[..., 0], -d[..., 1])), np.degrees(np.arccos(np.clip(d[..., 2], -1, 1)))
class Skull:
    """a smooth hull of the head without ears and nose: how far out the surface is in every direction.
    neck = also the hollow of the neck, and where hair ends: nape = how far down from the top (degrees) the skull goes at the back before the neck begins, ear = the front, the top, the back and the lobe of the ear (degrees round, down, round, down)"""
    def __init__(s, V, T, neck=False):
        r = Rays((V, T)); az, th = np.meshgrid(np.arange(-180, 180, 4.), np.arange(0, 181, 4.)); d = direction(az, th).reshape(-1, 3); R = (.6 - r.dist(C + d * .6, -d)).reshape(az.shape)
        earish = (np.abs(np.abs(az) - 100) < 30) & (np.abs(th - 98) < 34); nose = (np.abs(az) < 24) & (np.abs(th - 116) < 26); lim = gaussian_filter(np.where(earish | nose, 0, R), 3, mode=("nearest", "wrap")) / np.maximum(gaussian_filter(np.where(earish | nose, 0., 1), 3, mode=("nearest", "wrap")), 1e-3)
        R = np.where(earish, np.minimum(R, lim + .002), np.where(nose, np.minimum(R, lim), R)); s.R = gaussian_filter(R, 1.2, mode=("nearest", "wrap"))
        if not neck: return
        # low at the back, seen from outside, the shoulders are in the way: there the skin is found from the inside, and evened out less, so that the hollow of the neck is kept
        s.R += ss(118, 128, th) * ss(104, 116, np.abs(az)) * (1 / gaussian_filter(1 / np.minimum(r.dist(np.broadcast_to(C, d.shape), d), .3).reshape(az.shape), .7, mode=("nearest", "wrap")) - s.R)
        # the outline of the back of the neck, level by level, from five sides: the neck begins where it is most hollow
        z = np.arange(1.325, 1.48, .001); a = np.radians(np.arange(140, 221, 20.))[:, None]; w = np.stack(np.broadcast_arrays(np.sin(a), -np.cos(a), 0 * z), -1).reshape(-1, 3); q = gaussian_filter1d((.4 - r.dist(np.c_[C[0], C[1], 0] + np.c_[0 * w[:, :2], np.tile(z, 5)] + w * .4, -w)).reshape(5, -1).mean(0), 7)
        g = np.gradient(q, z); k = np.gradient(g, z) / (1 + g * g) ** 1.5; i = np.argmax(np.where((z > 1.34) & (z < 1.44), k, -1)); s.neck = float(z[i]); s.nape = round(float(np.degrees(np.arctan2(q[i], s.neck - C[2]))), 1)
        # the ear stands out from the hull. In front of that comes the small bump before the hole of the ear, 4 degrees wide
        a, t = np.meshgrid(np.arange(82, 119.), np.arange(74, 140.)); d = direction(a, t).reshape(-1, 3); m = (.6 - r.dist(C + d * .6, -d) - s.r(d)).reshape(a.shape) > .003; s.ear = (a[m].min() - 4, t[m].min(), a[m].max(), t[m].max())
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
    return dict(P=P, N=N, W=np.broadcast_to(np.asarray(W, float), (m, n)).copy(), H=np.broadcast_to(np.asarray(H, float), (m, n)).copy(), K=K, tip=tip, tone=(rng.uniform(0, 1, m) if tone is None else np.broadcast_to(np.asarray(tone, float), m)).copy(), seed=rng.uniform(0, 1, m), far=np.zeros(m))
def section(K):
    """the cut through a lock: a dome with a flat back; x across, y out"""
    F = K - 2; a = -.12 + (np.pi + .24) * np.arange(F) / (F - 1); return np.r_[np.cos(a), -.5, .5], np.r_[np.where(np.sin(a) > 0, np.sin(a), np.sin(a) * .6), -.55, -.55]
def lay(g):
    """lays the locks along the paths: the same sums as `hairLocks` in the app's figure.ts (which makes locs, `turn`, round at the back too; the light is worked out with this shape)"""
    P, W, H, K = g["P"], g["W"], g["H"], g["K"]; m, n = P.shape[:2]; _, B, N = frame(P, g["N"]); x, y = section(K)
    V = P[:, :, None] + B[:, :, None] * (W[..., None] * x)[..., None] + N[:, :, None] * (H[..., None] * y)[..., None]; nm = unit(B[:, :, None] * (H[..., None] * x)[..., None] + N[:, :, None] * (W[..., None] * y)[..., None]); c, r, k = (q.ravel() for q in np.meshgrid(np.arange(m), np.arange(n - 1), np.arange(K), indexing="ij")); q = lambda r, k: (c * n + r) * K + k % K; a, b, d, e = q(r, k), q(r, k + 1), q(r + 1, k + 1), q(r + 1, k)
    return V.reshape(-1, 3), np.concatenate([np.c_[a, d, b], np.c_[a, e, d]]), nm.reshape(-1, 3)
# ---------- a sheet of hair: one calm surface ----------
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
LINE = dict(front=56, temple=57.5, side=-1, nape=128, burn=100, ear=(91, 93, 113, 128)); NAPE = 2.      # build.py sets nape and ear from the head itself: the hair goes down to NAPE degrees above the neck (Skull.nape), and all the way to the ear (Skull.ear)
def outline(front=56, temple=57.5, side=-1, nape=128, burn=100, arch=0, ear=LINE["ear"], skin=False):
    """the hairline as points, degrees round the head and degrees down from the top: straight over the forehead, a corner at the temple, down in front of the ears (burn), over the ears (side = how far below their top), close behind them, low at the nape.
    arch = a rounder forehead with a small peak in the middle, for hair that is combed back. skin = for the hair that is drawn on the skin (`scalp` in shade.ts): the sideburn lies against the ear, and the line goes on under the ear, which has no hair of its own (`earless`), so that there is no bare skin between them"""
    a, t, b, l = ear; v = [front + 2.2, front - .3, temple + 4.5, temple + 10, 76.5] if arch else [front, front + .5, temple, temple + 6, 81]
    near = [(69, burn - 5), (77, burn), (a, burn + 6), (b - 1, l - 5), (b + 2, l - 2)] if skin else [(69, burn - 4), (77, burn), (a - 2, t + side), (b - 2, t + side + 1), (b + 1, l - 8)]
    return np.array([(0, v[0]), (28, v[1]), (42, v[2]), (46, v[3]), (50, v[4]), (60, burn - 12), *near, (b + 10, nape - 8), (140, nape), (180, nape)], float).T
def hairline(az, th, **line):
    """> 0 where hair grows"""
    return (np.interp(np.abs(az), *outline(**line)) - th) / 30
def earless(sk, V, T, ear):
    """the points of the ear that stand out from the head. The skin round its root, right up to the fold where the ear begins, belongs to the head: hair can be drawn there"""
    d = unit(V - C); az, th = angles(d); az = np.abs(az); a, t, b, _ = LINE["ear"]; flat = ((normals(V, T) * d).sum(1) > .55) & (sk.off(V) < .0015) & ((az > (a + b) / 2) | (th < t + 3) | (az < a + 4.5) & (th < t + 10) | (az < a + 1.5) & (th < t + 15) | (az < a - 1)); on = ~ear; E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.r_[E, E[:, ::-1]]
    while True:
        new = np.zeros(len(V), bool); new[E[on[E[:, 0]], 1]] = True; new &= flat & ~on
        if not new.any(): return ear & ~on
        on |= new
def out_of(body, P, lim):
    """keeps the paths outside the clothed body"""
    tr, bp, bn = body; q = P.reshape(-1, 3); d, i = tr.query(q, k=4); w = 1 / (d + 1e-4) ** 2; w /= w.sum(1, keepdims=True); hp, hn = (bp[i] * w[..., None]).sum(1), unit((bn[i] * w[..., None]).sum(1)); s = ((q - hp) * hn).sum(1); L = np.broadcast_to(lim, P.shape[:2]).reshape(-1)
    return (q + hn * np.maximum(L - s, 0)[:, None]).reshape(P.shape)

def rooted(line=None):
    """where hair that is put up begins: along the hairline, and in front of the ear along the whole sideburn. Gives a function of the degrees round the head"""
    L = {**LINE, **(line or {})}; near = L["ear"][0]
    def low(az): h = hairline(az, 0 * az, **L); return (h + (hairline(az, 0 * az, **L, skin=True) - h) * fall(np.abs(az), near - 1.5, near + 2.5)) * 30
    return low
def inorder(b, least=.3, soft=5.):
    """b = which way each of many hairs goes that lie side by side: changed as little as possible, so that every one lies beside the one before it and none crosses it"""
    n = len(b); k = least * (b[-1] - b[0]) / n * np.arange(n); V = []
    for x in b - k:
        V.append((x, 1))
        while len(V) > 1 and V[-2][0] > V[-1][0]: (x, i), (y, j) = V.pop(), V.pop(); V.append(((x * i + y * j) / (i + j), i + j))
    v = np.repeat([x for x, _ in V], [i for _, i in V]); m = int(4 * soft); return gaussian_filter1d(np.pad(v, m, mode="reflect", reflect_type="odd"), soft)[m:-m] + k
def gather(e, A, aim=None, reach=12., end=.985):
    """hair combed from the points A, which lie side by side round the head, to the place e: a function of the place among them (0..1) and of how far the hair has come, which gives directions.
    Seen from e each hair has a way of its own, in the same order as the points, also where the line turns back round the ear: it takes that way within `reach` degrees. aim = points that it should pass, if it is not to go straight"""
    f = unit(A[0] - e * (A[0] @ e)); l = np.cross(e, f); way = lambda d: np.unwrap(np.arctan2(d @ l, d @ f)); b = way(A); s = np.sign(b[-1] - b[0]); g = s * inorder(s * (b if aim is None else way(aim))); r = np.arccos(np.clip(A @ e, -1, 1)); k = np.linspace(0, 1, len(A)); reach = np.broadcast_to(reach, len(A))
    def comb(p, t): q = lambda v: np.interp(p, k, v)[:, None]; ro = q(r) * (1 - end * t); w = q(b) + (q(g) - q(b)) * ss(0, 1, np.degrees(q(r) - ro) / q(reach)); return e * np.cos(ro)[..., None] + (f * np.cos(w)[..., None] + l * np.sin(w)[..., None]) * np.sin(ro)[..., None]
    return comb
def gatherpath(sk, tie=(180, 58), line=None, thick=.012, n=30, lay_=0., rise=.0, start=2., fan=0.):
    """hair pulled back from the whole hairline to one place on the head: p = 0..360, evenly along the line from the forehead round the figure's left; fan = over the forehead it first spreads a little to the sides"""
    on = rooted(line); q = np.linspace(0, 180, 1441); D = direction(q, on(q) - start); far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(D, axis=0), axis=1))]; q = np.interp(np.linspace(0, far[-1], 721), far, q); comb = gather(direction(*tie), direction(q, on(q) - start))
    def path(p, mid):
        p = np.asarray(p, float) % 360; side = np.where(p > 180, -1., 1.); p = np.where(p > 180, 360 - p, p) / 180; az = np.interp(p, np.linspace(0, 1, 721), q); t = np.linspace(0, 1, n)[None]; d = comb(p, t); u = np.radians(az)[:, None]
        d = unit(d + fan * (ss(0, 9, az) * fall(az, 26, 80))[:, None, None] * np.sin(np.pi * np.clip(t / .8, 0, 1))[..., None] * np.stack([np.cos(u), np.sin(u), 0 * u], -1)) * np.stack([side, 0 * side + 1, 0 * side + 1], -1)[:, None]
        return sk.at(d, .0012 + thick * ss(0, .35, t) + .010 * ss(.55, 1, t) + .008 * lay_ + rise * np.sin(np.pi * t) * fall(az, 30, 90)[:, None])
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
def ball(c, R, up, turns=1.1, squash=.86, open_=8):
    """a bun: hair wound round a ball, from the bottom to the middle on top, where it leaves a hole of `open_` degrees -> (path, normal)"""
    up = unit(np.asarray(up, float)); e1 = unit(np.cross(up, [1., .02, .03])); e2 = np.cross(up, e1); n = 30; t = np.linspace(0, 1, n)[None]
    def path(p, mid): a = np.radians(np.asarray(p, float))[:, None] + turns * 2 * np.pi * t; th = np.radians(158 - (158 - open_) * t); return c + ((e1 * np.cos(a)[..., None] + e2 * np.sin(a)[..., None]) * np.sin(th)[..., None] + up * (np.cos(th) * squash - .10 * ss(.72, 1, t))[..., None]) * R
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
