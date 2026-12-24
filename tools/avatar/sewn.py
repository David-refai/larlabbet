"""A bag's body is sewn and filled as a real one: a front and a back cut out of cloth along an outline, a strip between them (the gusset), filled with air that
presses outwards and a load that presses more at the bottom, hung up where its straps are fixed and laid against the wearer. A small cloth simulation gives
the creases that run out from the seams, the sag and the round corners. Each result is kept in cache/bag-<name>.npz, so only a changed bag is simulated again.
Local axes: u = across, y = away from the wearer, v = up, metres.  python3 bags.py fill heart ...  simulates again (needs `pip install numba`)."""
from rig import *
from scipy.spatial import Delaunay
CACHE = os.path.join(HERE, "cache")
def evenly(P, h, closed=True):
    """points h apart along a line; a corner that is marked by a doubled point stays a corner"""
    P = np.asarray(P, float); P = np.r_[P, P[:1]] if closed else P; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(3, int(round(L[-1] / h))); t = np.linspace(0, L[-1], n + 1); q = np.stack([np.interp(t, L, P[:, j]) for j in range(P.shape[1])], 1); return q[:-1] if closed else q
def smooth(P, n=600, closed=True):
    """a soft line through a few points"""
    from scipy.interpolate import CubicSpline
    P = np.asarray(P, float); P = np.r_[P, P[:1]] if closed else P; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1) ** .5)]; return CubicSpline(L, P, bc_type="periodic" if closed else "natural")(np.linspace(0, L[-1], n, endpoint=not closed))
def inside(P, ol):
    x, y = P.T; a, b = ol, np.roll(ol, -1, 0); c = np.zeros(len(P), bool)
    for (x0, y0), (x1, y1) in zip(a, b):
        if y0 == y1: continue
        c ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    return c
def flat(ol, h, coarse=1.):
    """an even net of triangles inside an outline whose points lie h apart; the outline's own points come first"""
    lo, hi = ol.min(0) - h, ol.max(0) + h; r = h * .866; ys = np.arange(lo[1], hi[1], r); P = np.concatenate([np.c_[np.arange(lo[0], hi[0], h) + (k % 2) * h / 2, np.full(len(np.arange(lo[0], hi[0], h)), y)] for k, y in enumerate(ys)])
    P = P[inside(P, ol)]; d = cKDTree(evenly(ol, h / 4)).query(P)[0]; P = P[d > .62 * h]
    if coarse > 1:                                                          # a side that is hardly seen: points far from the edge lie further apart
        q, _ = flat(evenly(ol, h * coarse), h * coarse); d0 = cKDTree(evenly(ol, h / 4)).query(q)[0]; d1 = cKDTree(evenly(ol, h / 4)).query(P)[0]; P = P[d1 < h * 2.2]; P = np.r_[P, q[d0 > h * 2.2 + h * coarse * .5]]
    V = np.r_[ol, P]; n = len(ol)
    for _ in range(6):
        T = Delaunay(V).simplices; T = T[inside(V[T].mean(1), ol)]; e = edges_of(T); s = np.zeros_like(V); c = np.zeros(len(V)); np.add.at(s, e[:, 0], V[e[:, 1]]); np.add.at(s, e[:, 1], V[e[:, 0]]); np.add.at(c, e[:, 0], 1); np.add.at(c, e[:, 1], 1); q = s / np.maximum(c, 1)[:, None]; V[n:] += .6 * (q[n:] - V[n:])
    T = Delaunay(V).simplices; T = T[inside(V[T].mean(1), ol)]; a = area2(V, T); T, a = T[np.abs(a) > 1e-9], a[np.abs(a) > 1e-9]; T = np.where((a < 0)[:, None], T[:, ::-1], T); return V, T
def area2(V, T): a, b = V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]; return a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]
def edges_of(T): return np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
def cut(ol, depth, h=.0045, coarse=1.):
    """the sewn body before it is filled. ol = outline (u, v) counter-clockwise, depth = width of the strip between front and back: a number, or f(u, v, k) with k = 0..1 round the outline; 0 = the two sides are sewn straight to each other.
    Returns V, T, part (0 front, 1 strip, 2 back) for each triangle, uv on the cloth for each corner of each triangle, and the outline's point numbers on the front and on the back"""
    ol = evenly(ol, h); n = len(ol); P, T = flat(ol, h); m = len(P); Pb, Tb = flat(ol, h, coarse) if coarse > 1 else (P, T); mb_ = len(Pb); k = np.arange(n) / n; d = np.broadcast_to(depth(ol[:, 0], ol[:, 1], k) if callable(depth) else float(depth), n); L = np.r_[0, np.cumsum(np.linalg.norm(np.roll(ol, -1, 0) - ol, axis=1))]
    def spread(P, T):                                                         # the sides start flat, but as deep as the strip is at each place of the edge
        D = np.zeros(len(P)); D[:n] = d / 2; e = edges_of(T)
        for _ in range(400): s = np.zeros(len(P)); c = np.zeros(len(P)); np.add.at(s, e[:, 0], D[e[:, 1]]); np.add.at(s, e[:, 1], D[e[:, 0]]); np.add.at(c, e[:, 0], 1); np.add.at(c, e[:, 1], 1); D[n:] = (s / c)[n:]
        return D
    if d.max() < 1e-6: V = np.r_[np.c_[P[:, 0], np.full(m, .0006), P[:, 1]], np.c_[Pb[n:, 0], np.full(mb_ - n, -.0006), Pb[n:, 1]]]; V[:n, 1] = 0; mb = np.r_[np.arange(n), np.arange(m, m + mb_ - n)]; rows = [np.arange(n)]
    else:
        r = max(1, int(round(d.max() / h))); V = [np.c_[P[:, 0], spread(P, T), P[:, 1]], np.c_[Pb[:, 0], -spread(Pb, Tb), Pb[:, 1]]]; rows = [np.arange(n)]
        for j in range(1, r): rows.append(m + mb_ + (j - 1) * n + np.arange(n)); V.append(np.c_[ol[:, 0], d * (.5 - j / r), ol[:, 1]])
        rows.append(m + np.arange(n)); V = np.concatenate(V); mb = np.arange(m, m + mb_)
    Tf, Tk = T, mb[Tb][:, ::-1]; tri, part, uv = [Tk, Tf], [np.full(len(Tb), 2), np.full(len(T), 0)], [Pb[Tb][:, ::-1], P[T]]
    for a, b in zip(rows[:-1], rows[1:]):                                                                                 # the strip: metres round, metres across
        j = len(tri) - 2; i = np.arange(n); i1 = (i + 1) % n; wa, wb = d * j / max(1, len(rows) - 1), d * (j + 1) / max(1, len(rows) - 1)
        tri.append(np.concatenate([np.c_[a[i], b[i1], a[i1]], np.c_[a[i], b[i], b[i1]]])[:, ::-1]); part.append(np.full(2 * n, 1))
        A, B, A1, B1 = np.c_[L[i], wa], np.c_[L[i], wb], np.c_[L[i + 1], wa[i1]], np.c_[L[i + 1], wb[i1]]; uv.append(np.concatenate([np.stack([A, B1, A1], 1), np.stack([A, B, B1], 1)])[:, ::-1])
    T = np.concatenate(tri); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); part = np.concatenate(part); fr = part == 0
    T, uv = T.copy(), np.concatenate(uv)
    if f[fr, 1].sum() < 0: T[fr], uv[fr] = T[fr][:, ::-1], uv[fr][:, ::-1]
    if f[part == 2, 1].sum() > 0: q = part == 2; T[q], uv[q] = T[q][:, ::-1], uv[q][:, ::-1]
    q = part == 1
    if q.any() and (f[q] * (V[T[q]].mean(1) - V.mean(0))).sum() < 0: T[q], uv[q] = T[q][:, ::-1], uv[q][:, ::-1]
    return dict(V=V, T=T, part=part, uv=uv, front=rows[0], back=rows[-1], ol=ol, rows=rows)
try: from numba import njit
except ImportError: njit = lambda **k: (lambda f: f)                                            # only needed to simulate again; the results are in cache/
@njit(cache=True, fastmath=True)
def _run(x, x0, w, E, L, Ce, nb, nn, Cb, T, steps, dt, press, load, vol, grav, damp, W, wlo, wh, hold, fric, near, sew, tv, cloth):
    """small steps of position based cloth. w = 1 / mass (0 = held), E, L, Ce = edges, their length and how they give, nb = each point's neighbours (nn of them), Cb = how easily it bends, W = the wall as a height y over (u, v)"""
    n = len(x); v = np.zeros((n, 3)); p = np.empty((n, 3)); F = np.empty((n, 3)); cell = near * 1.01; head = np.empty(1 << 16, np.int64); nxt = np.empty(n, np.int64); a2 = 1 / (dt * dt); V = 0.
    for s in range(steps):
        t = min(1., s / (steps * .45)); F[:] = 0; V = 0.; top = x[:, 2].max()
        for q in range(len(T)):
            a, b, c = T[q]; V += (x[a, 0] * (x[b, 1] * x[c, 2] - x[b, 2] * x[c, 1]) + x[a, 1] * (x[b, 2] * x[c, 0] - x[b, 0] * x[c, 2]) + x[a, 2] * (x[b, 0] * x[c, 1] - x[b, 1] * x[c, 0])) / 6
        air = press * min(3., max(-1., (vol / max(V, 1e-9)) ** 2 - .0)) if vol > 0 else press
        if vol > 0 and V > vol: air = press * max(-2., 1 - 12 * (V / vol - 1))
        for q in range(len(T)):
            a, b, c = T[q]; ux, uy, uz = x[b] - x[a]; vx, vy, vz = x[c] - x[a]; pr = (air + load * 9.81 * 1000 * (top - (x[a, 2] + x[b, 2] + x[c, 2]) / 3)) / 6 * min(1., t * 4); fx, fy, fz = (uy * vz - uz * vy) * pr, (uz * vx - ux * vz) * pr, (ux * vy - uy * vx) * pr
            for i in (a, b, c): F[i, 0] += fx; F[i, 1] += fy; F[i, 2] += fz
        for i in range(n):
            if w[i] == 0: p[i] = x0[i] + (hold[i] - x0[i]) * t; continue
            for k in range(3): v[i, k] = v[i, k] * damp + dt * F[i, k] * w[i]
            v[i, 2] -= dt * 9.81 * grav; sp = np.sqrt((v[i] ** 2).sum())
            if sp > 1.2: v[i] *= 1.2 / sp
            for k in range(3): p[i, k] = x[i, k] + dt * v[i, k]
        for q in range(len(E)):
            a, b = E[q]; wa, wb = w[a], w[b]
            if wa + wb == 0: continue
            dx, dy, dz = p[a, 0] - p[b, 0], p[a, 1] - p[b, 1], p[a, 2] - p[b, 2]; d = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; L_ = L[q] * (1 + (sew[q] - 1) * t); r = (d - L_); al = Ce[q] * a2 * (1 if r > 0 else 3.); r /= (wa + wb + al) * d
            p[a, 0] -= wa * r * dx; p[a, 1] -= wa * r * dy; p[a, 2] -= wa * r * dz; p[b, 0] += wb * r * dx; p[b, 1] += wb * r * dy; p[b, 2] += wb * r * dz
        for i in range(n):
            m = nn[i]
            if m == 0 or Cb[i] <= 0: continue
            cx = cy = cz = 0.; sw = 0.
            for k in range(m): j = nb[i, k]; cx += p[j, 0]; cy += p[j, 1]; cz += p[j, 2]; sw += w[j]
            cx, cy, cz = cx / m - p[i, 0], cy / m - p[i, 1], cz / m - p[i, 2]; r = 1 / (w[i] + sw / (m * m) + a2 / Cb[i]); p[i, 0] += w[i] * r * cx; p[i, 1] += w[i] * r * cy; p[i, 2] += w[i] * r * cz
            for k in range(m): j = nb[i, k]; g = w[j] * r / m; p[j, 0] -= g * cx; p[j, 1] -= g * cy; p[j, 2] -= g * cz
        if near > 0 and s % 2 == 0:                                           # the cloth doesn't go through itself
            head[:] = -1
            for i in range(n): h = (int(np.floor(p[i, 0] / cell)) * 73856093 ^ int(np.floor(p[i, 1] / cell)) * 19349663 ^ int(np.floor(p[i, 2] / cell)) * 83492791) & 65535; nxt[i] = head[h]; head[h] = i
            for i in range(n):
                c0, c1, c2 = int(np.floor(p[i, 0] / cell)), int(np.floor(p[i, 1] / cell)), int(np.floor(p[i, 2] / cell))
                for a in range(-1, 2):
                    for b in range(-1, 2):
                        for c in range(-1, 2):
                            j = head[((c0 + a) * 73856093 ^ (c1 + b) * 19349663 ^ (c2 + c) * 83492791) & 65535]
                            while j >= 0:
                                if j > i and w[i] + w[j] > 0:
                                    dx, dy, dz = p[i, 0] - p[j, 0], p[i, 1] - p[j, 1], p[i, 2] - p[j, 2]; d2 = dx * dx + dy * dy + dz * dz
                                    if d2 < near * near:
                                        far = (x0[i, 0] - x0[j, 0]) ** 2 + (x0[i, 1] - x0[j, 1]) ** 2 + (x0[i, 2] - x0[j, 2]) ** 2 + (0 if cloth[i] == cloth[j] else 1)
                                        if far > 5 * near * near: d = np.sqrt(d2) + 1e-9; r = (near - d) / d / (w[i] + w[j]) * .5; p[i, 0] += w[i] * r * dx; p[i, 1] += w[i] * r * dy; p[i, 2] += w[i] * r * dz; p[j, 0] -= w[j] * r * dx; p[j, 1] -= w[j] * r * dy; p[j, 2] -= w[j] * r * dz
                                j = nxt[j]
        if W.shape[0] > 1:
            for i in range(n):
                if w[i] == 0: continue
                fu, fv = (p[i, 0] - wlo[0]) / wh, (p[i, 2] - wlo[1]) / wh; iu, iv = int(np.floor(fu)), int(np.floor(fv))
                if iu < 0 or iv < 0 or iu >= W.shape[0] - 1 or iv >= W.shape[1] - 1: continue
                fu -= iu; fv -= iv; y = (W[iu, iv] * (1 - fu) + W[iu + 1, iv] * fu) * (1 - fv) + (W[iu, iv + 1] * (1 - fu) + W[iu + 1, iv + 1] * fu) * fv
                if p[i, 1] < y: p[i, 1] = y; p[i, 0] += (x[i, 0] - p[i, 0]) * fric; p[i, 2] += (x[i, 2] - p[i, 2]) * fric
        for i in range(n):
            for k in range(3): v[i, k] = (p[i, k] - x[i, k]) / dt; x[i, k] = p[i, k]
    return V
def fill(b, pin, press=600., load=.05, vol=0., steps=2600, bend=1., give=2e-7, mass=.45, grav=1., slow=8., gather=None, wall=None, start=None, hold=None, near=0., damp=.995, stiffseam=0., seed=3):
    """hangs the sewn body up by its pinned points, fills it and lets it settle. press = the air in it (Pa), load = how heavy the things in it are (kg to a litre), vol = the most it holds (litres, 0 = anything), bend = how stiff the cloth is (1 = canvas), give = how much it stretches, slow = the mass it moves with (more = calmer),
    gather = f(P) -> how short an edge there is drawn (1 = not at all), wall(u, v) = the height y of what it lies against, start = where the points begin (when the cloth is cut in another shape), hold = where the pinned points end up, near = how far apart two layers of cloth stay (0 = not looked at)"""
    V = b["V"].astype(float); T = b["T"].astype(np.int64); x0 = V.copy() if start is None else np.asarray(start, float).copy(); n = len(V); E = edges_of(T); L = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1)
    o = np.random.default_rng(seed).permutation(len(E)); E, L = E[o], L[o]; sew = np.ones(len(E)) if gather is None else np.clip(gather(V[E].mean(1), E), .05, 2.); area = np.zeros(n); A = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1) / 6; [np.add.at(area, T[:, k], A) for k in range(3)]
    w = 1 / np.maximum(area * slow, 1e-9); w[pin > .5] = 0; nl = [[] for _ in range(n)]; [(nl[a].append(c), nl[c].append(a)) for a, c in E.tolist()]; m = max(map(len, nl)); nb = np.array([q + [0] * (m - len(q)) for q in nl]); nn = np.array([len(q) for q in nl]); seam = np.zeros(n, bool)
    for r in (b["front"], b["back"]): seam[r] = True
    h2 = np.median(L) ** 2; Cb = np.full(n, bend * 2.5e-4 / h2 * 1.0); Cb[seam] *= stiffseam
    if wall is None: W, wlo, wh = np.zeros((1, 1)), np.zeros(2), 1.
    else: wh = .004; lo, hi = x0[:, [0, 2]].min(0) - .06, x0[:, [0, 2]].max(0) + .06; gu, gv = np.meshgrid(np.arange(lo[0], hi[0], wh), np.arange(lo[1], hi[1], wh), indexing="ij"); W, wlo = np.asarray(wall(gu.ravel(), gv.ravel()), float).reshape(gu.shape), lo
    x = x0.copy(); dt = 1 / 60 / 16; V_ = _run(x, x0, w, E.astype(np.int64), L, np.full(len(E), give), nb, nn, Cb, T, steps, dt, press, load, vol / 1000, grav * mass / slow, damp, W, wlo, wh, x0 if hold is None else np.asarray(hold, float), .35, near, sew, 0., np.where(np.arange(n) < 0, 1, 0)); b["litres"] = V_ * 1000
    return x
def kept(name, make, *of):
    """the simulated points from cache/, or made now if what they were made of (`of`) has changed; without numba the kept ones are used as they are"""
    import sys, hashlib; f = os.path.join(CACHE, f"bag-{name}.npz"); k = hashlib.sha1(b"".join(np.round(np.asarray(q, float), 3).tobytes() if not isinstance(q, str) else q.encode() for q in of)).hexdigest()[:12]; n = len(of[0]); have = dict(np.load(f)) if os.path.exists(f) else None
    if have is not None and len(have["V"]) == n and not ("fill" in sys.argv and name in sys.argv) and (str(have["k"]) == k or type(_run).__name__ == "function"): return have["V"].astype(float)
    import time; t = time.time(); V = make().astype(np.float32).astype(float); np.savez_compressed(f, V=V.astype(np.float32), k=k); print(f"  {name}: filled again, {n} points, {time.time() - t:.0f} s", flush=True); return V
