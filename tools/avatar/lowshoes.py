"""Low shoes, sewn with the tools of cobbler.py, boots.py and trainers.py (David's sheet of twenty: 5 and 7 canvas shoes, 6 slip-on, 8 boat shoe, 16 derby, 18 ballet flat).
Each has a last of its own, measured on the sheet (lasts.py). Lines on it are (a, t) as in trainers.py: a = 0 at the toes, .5 at the heel, positive on the outer side; t = the number of the ring."""
from trainers import *
from lasts import LAST
BROAD = lambda y: (1 + .02 * ss(-.09, -.02, y)) * (1 - .08 * ss(-.095, -.140, y)); SLIM = lambda y: (1 - .05 * ss(-.02, -.08, y)) * (1 - .16 * ss(-.085, -.140, y))
class Last(Skin):
    """a last with its sole line and the edge of the opening; opening: rows of (|a|, t); thin = how much the last is smaller than the shoe on the sheet, for the thickness of what is sewn on it"""
    def __init__(s, n, opening, foot=BROAD, low=((-.150, .0060), (-.090, .0012), (-.040, 0), (.130, 0)), out=.0035, back=.375, high=7.2, thin=0.):
        rings, top, (toes, all_), flare = LAST[n]; up = np.array([q[3] for q in rings]); up = (up - up[0]) / (up[-1] - up[0]); rings = [(q[0] - flare * f + thin * .6, q[1], q[2] + .0032 * np.sin(np.pi * h) * (h < 1) - thin, q[3], q[4] * all_ - thin, *q[5:]) for q, f, h in zip(rings, (1, 1.1, 1.0, .70, .30, .08, *[0] * 9), up)]; s.top = table(*zip(*top)); s.low = table(*zip(*low)); y = FOOT[:, 1]; super().__init__(rings, FOOT * np.c_[foot(y) * all_ * (1 + toes * ss(-.060, -.125, y)), np.ones(len(FOOT))], floor=lambda y: s.top(y) - .0050); s.out = lambda y: out + thin * .8 + 0 * y; q = np.asarray(opening, float); q = q[q[:, 0] <= back]
        # from its lowest place at the ankle the edge rises in one calm curve to the top of the heel
        z0, z1 = s.at([q[-1, 0]], [q[-1, 1]])[0, 2], s.at([.5], [high])[0, 2]; a = np.linspace(q[-1, 0], .5, 14)[1:]; u = (a - q[-1, 0]) / (.5 - q[-1, 0]); q = np.r_[q, np.c_[a, [float(s.level(z0 + (z1 - z0) * f, b)) for f, b in zip(.5 - .5 * np.cos(np.pi * u ** .66), a)]]]; s.edge = PchipInterpolator(q[:, 0], q[:, 1]); s.O = s.at(np.linspace(0, 1, 400, endpoint=False), .75)[:, :2]
    def opening(s, a): a = np.abs(np.asarray(a, float)); return s.edge(np.where(a > .5, 1 - a, a))
    def rim(s, a0, a1, n=60): a = np.linspace(a0, a1, n); return np.c_[a, s.opening(a)]
    def slit(s, half, v0, v1, n=26): v = np.linspace(v0, v1, n); return np.c_[s.across(half(v), v), v]
    def hid(s, a, t): return (t < .12) | (t > s.opening(a) - .02) | (np.abs(a) > .4985)
    def top_at(s, a): return s.top(s.at(a, 0.)[..., 1])
    def lay(s, d, e, t0, h=0.):
        """points d metres to the side of the middle and e metres up from the ring t0, h over the leather"""
        d, e = np.asarray(d, float), np.asarray(e, float); per = np.linalg.norm(s.at([0.], [t0 + .2]) - s.at([0.], [t0 - .2])) / .4; t = t0 + e / per; a = s.across(d, t); return s.at(a, t) + s.normal(a, t) * np.asarray(h)[..., None]
    def step(s, a, t, v):
        """a step v in space, along the leather, as a step in (a, t)"""
        h = 1e-3; da, dt = (s.at(a + h, t) - s.at(a - h, t)) / (2 * h), (s.at(a, t + 10 * h) - s.at(a, t - 10 * h)) / (20 * h); g, m, n = (da * da).sum(1), (da * dt).sum(1), (dt * dt).sum(1); p, q = (da * v).sum(1), (dt * v).sum(1); D = g * n - m * m + 1e-18; return np.c_[(n * p - m * q) / D, (g * q - m * p) / D]
    def strip(s, L, w):
        """the outline of a strip w metres wide along the line L"""
        L = np.asarray(L, float); P, N = s.at(L[:, 0], L[:, 1]), s.normal(L[:, 0], L[:, 1]); e = unit(np.cross(N, np.gradient(P, axis=0))) * (np.broadcast_to(w, len(L)) / 8)[:, None]; out = []
        for sg in (1, -1):
            q = L
            for _ in range(4): q = q + s.step(q[:, 0], q[:, 1], sg * e)      # in four small steps, since the leather bends
            out.append(q[::sg])
        return np.concatenate(out)
both = lambda L: (np.asarray(L), flip(L)); inout = lambda L: (np.asarray(L), inner(L)); BASE = .06; SOLE = lambda a, t: (t < .12) | (np.abs(a) > .4985)
def sew(k, L, th, slot, stuff, seam=1, lift=.0007, **kw): return cut(k, L, th, slot, stuff, seam, lift, **{"open_": SOLE, "quiet": SOLE, **kw})
def round_heel(L): L = np.asarray(L, float); return np.r_[L, (flip(L) + [1, 0])]                  # a line that ends in the middle of the heel, and the same on the other side
def upper(k, slot, stuff, slit=None, th=.0009, lift=0., seam=1, step=.0050, fine=.0022, **kw):
    """the whole upper in one piece, from the sole to the opening, with a slit for the tongue"""
    A = np.linspace(-.5, .5, 160); low = np.c_[A, np.full(160, BASE)]; hid = (lambda a, t: (t < .12) | (np.abs(a) > .4985)) if kw.pop("bare", 0) else k.hid
    top = np.r_[k.rim(.5, slit[-1, 0]), slit[::-1], flip(slit[::-1]), k.rim(-slit[-1, 0], -.5)] if slit is not None else k.rim(.5, -.5, 160)
    return cut(k, np.r_[low, top], th, slot, stuff, seam, lift, open_=hid, step=step, fine=fine, quiet=SOLE, **kw)
def lining(k, slot, a0=.095, r=lambda a: .0010 + 0 * a, sock=None, deep=.0032, edge=None, stuff="lining", rows=7, dim=.34):
    """the bound edge of the opening, the inside of the shoe and its insole; a0 = where the opening begins at the slit (0 for a shoe that has none), edge = slot and stuff of the binding"""
    if a0: a = np.linspace(a0, 1 - a0, 150)
    else: a = np.linspace(0, 1, 151)
    q = np.where(a > .5, a - 1, a); t = k.opening(q); P, N = k.at(q, t), k.normal(q, t); w = r(np.abs(q)); out = [dress(tube(P - N * (w * .35)[:, None], w, 8), *(edge or (slot, stuff)))]
    j = np.linspace(0, 1, rows); T_ = t[:, None] * (1 - j) + .2 * j; I, M = on(k, np.stack([np.broadcast_to(q[:, None], T_.shape), T_], -1), 0.); I = I - M * (deep * ss(-.05, .12, j) * .75 + deep * .25)[None, :, None]; out.append(dress(sheet(I[::2], -M[::2], N=-M[::2], ao=np.tile(np.linspace(max(.85, dim), dim, rows), len(q[::2]))), slot, stuff))
    g = np.c_[k.O, k.top(k.O[:, 1])][::5]; c = np.c_[footline(g[:, 1]), g[:, 1:]]; out.append(dress(sheet(np.stack([g + [0, 0, .002], c + [0, 0, .003]], 1), [0, 0, 1.], True, ao=.55), slot if sock is None else sock, stuff)); return glue(*out)
def tongue(k, v, w, slot, stuff, back, lift=-.0030, th=.0018, seam=1, step=.0050, ao=1.):
    """a tongue: rows v (t) and half its width w at each of them; ao = how much light reaches it down between the laces"""
    v2 = np.linspace(v[0], v[-1], 40); w2 = PchipInterpolator(v, w)(v2); wrap = lambda q: np.c_[np.where(q[:, 0] > .5, q[:, 0] - 1, q[:, 0]), q[:, 1]]; L = np.r_[wrap(np.c_[k.across(w2, v2), v2]), wrap(np.c_[k.across(-w2, v2), v2])[::-1]]; out = [cut(k, L, th, slot, stuff, seam, lift=lift, round_=.0007, step=step, fine=.0022, ao=ao)]
    P, N = on(k, np.stack([np.stack([k.across(np.full(40, q) * w2, v2) for q in np.linspace(-1, 1, 9)], 1), np.broadcast_to(v2[:, None], (40, 9))], -1), lift - .0004); out.append(dress(sheet(P, -N, N=-N, ao=.75), back, "lining")); return glue(*out)
def eyelet(p, n, r=.0021, slot=4, hole=3, stuff="metal", wide=.0008, seg=11):
    """a ring round a hole for the laces"""
    e = unit(np.cross(n, [0, 1., .3])); g = np.cross(n, e); q = np.linspace(0, 2 * np.pi, seg); return glue(dress(tube(p + n * .0002 + np.outer(np.cos(q) * r, e) + np.outer(np.sin(q) * r, g), wide, 5), slot, stuff), dot(p + n * .0005, n, r, hole, 9))
def mirror_eye(a, t, sg): return a if sg > 0 else inner([(a, t)])[0, 0]
def laces(k, eyes, slot=6, w=.0084, high=.0046, gap=None, th=.0026, last=.75, bar=False, slant=(.10, -.75), start=.34, both=False, off=0.):
    """laces that come up through each hole, cross over and go in under the leather on the other side; w = the width of a flat lace, or a negative number: the radius of a round one;
    slant = how far up they have come on the other side, counted in holes: from the outer and from the inner side; both = there is one from each side in the lowest pair of holes too; off = how far beside the hole they start, so that one sees into it"""
    gap = gap or (lambda t: .012); out = []; q = np.linspace(0, 1, 22); v = [e[1] for e in eyes]; v = [v[0] - .9 * (v[1] - v[0])] + v + [v[-1] + last]
    def strand(a, t, h): P = k.at(a, t) + k.normal(a, t) * h[:, None]; out.append(ribbon(P, k.normal(a, t), w=w, slot=slot, th=th) if w > 0 else cord(P, -w, slot, 6))
    for i, (a, t) in enumerate(eyes):
        for sg, sl in zip((1, -1) if i or both else (1,), slant if i else (slant[0], abs(slant[0]))):
            t1 = t + (v[i + 2] - t) * sl if sl > 0 else t + (t - v[i]) * sl; a0 = mirror_eye(a, t, sg) * (1 - off); d1 = -sg * (gap(t1) + .0015); a1 = float(k.across([d1], [t1])[0]); strand(a0 + (a1 - a0) * q, t + (t1 - t) * q + .10 * np.sin(np.pi * q), high * np.minimum(1, start + 3.2 * q) + (.0011 + .0011 * sg) * np.sin(np.pi * q) - (high + .0022) * ss(.76, 1., q))
    if bar: a, t = eyes[0]; a0, a1 = a, mirror_eye(a, t, -1); strand(a0 + (a1 - a0) * q, t + 0 * q, high * .8 * np.minimum(1, .2 + 4 * np.minimum(q, 1 - q)))
    return glue(*out)
def puffy(P, N, w, th, slot, stuff="mesh", dim=1.):
    """a thick, soft lace along P that lies with N up: round above and flatter below, and darker underneath; dim = how much light reaches it along its length"""
    P = np.asarray(P, float); g = unit(np.gradient(P, axis=0)); s = unit(np.cross(g, N)); n = unit(np.cross(s, g)); n = n * np.sign((n * N).sum(1))[:, None]; c = np.arange(10) * np.pi / 5; x = .5 * np.sign(np.cos(c)) * np.abs(np.cos(c)) ** .7; y = np.where(np.sin(c) > 0, 1., .55) * np.sin(c)
    w = np.broadcast_to(w, len(P))[:, None]; V = P[:, None] + s[:, None] * (x * w)[..., None] + n[:, None] * (y * th * .5)[None, :, None]; m = unit(np.c_[np.cos(c), np.sin(c) * (w.max() / th) ** .5]); M = s[:, None] * m[None, :, :1] + n[:, None] * m[None, :, 1:]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; i = np.r_[0:10, 0]
    ao = np.where(np.sin(c) > .3, 1., np.where(np.sin(c) > -.3, .74, .40))[i][None] * np.broadcast_to(dim, len(P))[:, None]; return dress(sheet(V[:, i], M[:, i], N=unit(M[:, i]), uv=np.stack([np.broadcast_to(L[:, None], (len(P), 11)), x[i] * w], -1), ao=ao.ravel()), slot, stuff)
def xlaces(k, eyes, slot=6, w=.0100, th=.0054, high=.0070, low=None, gap=None, hole=.0030, stuff="mesh"):
    """thick laces from hole to hole: straight across the lowest pair, then from every hole slantwise up to the next one on the other side, so that they cross over the tongue, one lying on the other.
    high = the middle of a lace over the leather beside the slit, low = over the tongue in it; gap = half the width of the slit at t"""
    gap = gap or (lambda t: .012); low = high if low is None else low; out = []; q = np.linspace(0, 1, 26); end = ss(.085, 0., q) + ss(.915, 1., q); f = np.linspace(0, 1, 13)[None]
    def strand(a0, t0, a1, t1, up):
        a, t = a0 + (a1 - a0) * q, t0 + (t1 - t0) * q; X = k.at(a[:, None] * f, np.broadcast_to(t[:, None], (26, 13))); d = np.linalg.norm(np.diff(X, axis=1), axis=2).sum(1)                     # metres from the middle of the front
        h = high + (low - high) * ss(.0015, -.0035, d - gap(t)) + up * th * .78 * np.sin(np.pi * q) ** 2 - (high + hole) * end ** 1.5; out.append(puffy(k.at(a, t) + k.normal(a, t) * h[:, None], k.normal(a, t), w * (1 - .30 * end), th, slot, stuff, dim=1 - .55 * end))
    strand(eyes[0][0], eyes[0][1], mirror_eye(*eyes[0], -1), eyes[0][1], 0)
    for i, ((a, t), (b, v)) in enumerate(zip(eyes[:-1], eyes[1:])): strand(a, t, mirror_eye(b, v, -1), v, i % 2 == 0); strand(mirror_eye(a, t, -1), t, b, v, i % 2 == 1)
    return glue(*out)
def plain(p, k, t0, r=.0075):
    """the leather round the lower point of a slit (the middle of the front, row t0) gets the skin's own direction again: the rounded edge of a cut piece is right along a line, but below a point it becomes a streak of light"""
    d = np.linspace(-r * 1.3, r * 1.3, 41); t = np.linspace(t0 - .7, t0 + .5, 41); T_, D_ = np.meshgrid(t, d, indexing="ij"); A = np.stack([k.across(D_[i], T_[i]) for i in range(41)]); X, M = k.at(A.ravel(), T_.ravel()), k.normal(A.ravel(), T_.ravel())
    near = np.linalg.norm(p["V"] - k.at([0.], [t0])[0], axis=1); w = (1 - ss(r * .6, r, near))[:, None]; p["N"] = unit(p["N"] * (1 - w) + M[cKDTree(X).query(p["V"])[1]] * w); return p
def bars(k, eyes, slot=6, r=.0011, high=.0034, bow=.30, dive=0.):
    """round laces straight across, as on a smart shoe; dive = how far the ends go down into their holes"""
    q = np.linspace(-1, 1, 23) if not dive else np.sin(np.linspace(-np.pi / 2, np.pi / 2, 27)); out = []
    for i, (a, t) in enumerate(eyes): a0, a1 = mirror_eye(a, t, 1), mirror_eye(a, t, -1); A = a0 * (1 - q) / 2 + a1 * (1 + q) / 2; T_ = t + bow * (1 - q ** 2); out.append(cord(k.at(A, T_) + k.normal(A, T_) * (.0012 + high * (1 - np.abs(q) ** 8) - dive * ss(.90, 1., np.abs(q)))[:, None], r, slot, 6))
    return glue(*out)
def bowtie(k, t0, slot, r=.0010, loop=.019, wide=.0065, tail=.021, turn=(.35, -.35), tails=(-1.15, -.75), h=.0024, n=26, stuff="thread"):
    """a small bow: two loops, two ends and a knot; the angles are measured from straight to the side, positive = upwards"""
    out = []; u = np.linspace(0, 1, n); put = lambda P, r: out.append(dress(tube(P, r, 6), slot, stuff) if stuff != "thread" else cord(P, r, slot, 6))
    for sg, g, z in ((1, turn[0], tails[0]), (-1, turn[1], tails[1])):
        x, y = loop * np.sin(np.pi * u) ** .8, wide * np.sin(2 * np.pi * u); put(k.lay(sg * (x * np.cos(g) - y * np.sin(g)), x * np.sin(g) + y * np.cos(g), t0, h + .0050 * np.sin(np.pi * u) ** 2), r)
        x = tail * u; y = .0025 * np.sin(np.pi * u); put(k.lay(sg * (x * np.cos(z) - y * np.sin(z)), x * np.sin(z) + y * np.cos(z), t0, h * (1 - .45 * u) + .0008), r)
    a = np.linspace(0, 2 * np.pi, 13); c = k.lay([0.], [0.], t0, h + .0006)[0]; m = k.normal([0.], [t0])[0]; s_ = np.array([1., 0, 0]); f = np.cross(m, s_); put(c + np.outer(np.cos(a) * r * 1.3, m) + np.outer(np.sin(a) * r * 2.0, f), r * 1.25); return glue(*out)
def rimband(k, m, d=0.):
    """a line round the opening and back again m metres further down: a strip along its edge"""
    a = np.linspace(.5, -.5, 180); t = k.opening(a); per = np.linalg.norm(k.at(a, t) - k.at(a, t - .15), axis=1) / .15; return np.r_[np.c_[a, t - d / per], np.c_[a, t - m / per][::-1]]
def unrolled(p):
    """uv in metres for a pattern: the piece is laid out flat with as little stretch as possible (as rigid as possible, Sorkine and Alexa 2007), the first axis across the foot"""
    from scipy.sparse import csr_matrix; from scipy.sparse.csgraph import connected_components; from scipy.sparse.linalg import splu
    n = len(p["V"]); T = p["T"]; g = csr_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), (n, n)); lab = connected_components(g, False)[1]; big = np.bincount(lab[T[:, 0]]).argmax(); I = np.flatnonzero(lab == big); new = -np.ones(n, int); new[I] = np.arange(len(I)); T = new[T[lab[T[:, 0]] == big]]; V = p["V"][I]; m = len(I)
    c = V.mean(0); _, _, ax = np.linalg.svd((V - c)[::3], full_matrices=False); nrm = unit(p["N"][I].mean(0)); e = unit(np.array([1., 0, 0]) - nrm * nrm[0]) if abs(nrm[0]) < .9 else np.array([0, 1., 0]); f = np.cross(nrm, e); U = np.c_[(V - c) @ e, (V - c) @ f]
    X = V[T]; w = []; loc = np.zeros((len(T), 3, 2)); a = X[:, 1] - X[:, 0]; b = X[:, 2] - X[:, 0]; la = np.linalg.norm(a, axis=1); loc[:, 1, 0] = la; loc[:, 2, 0] = (a * b).sum(1) / la; loc[:, 2, 1] = np.linalg.norm(np.cross(a, b), axis=1) / la
    for k in range(3): x, y = X[:, k] - X[:, (k + 2) % 3], X[:, (k + 1) % 3] - X[:, (k + 2) % 3]; w.append(np.clip((x * y).sum(1) / (np.linalg.norm(np.cross(x, y), axis=1) + 1e-12), .05, 8))      # the cotangent opposite to the edge k, k+1
    i = np.concatenate([T[:, k] for k in range(3)]); j = np.concatenate([T[:, (k + 1) % 3] for k in range(3)]); W = np.concatenate(w); L = csr_matrix((np.r_[-W, -W, W, W], (np.r_[i, j, i, j], np.r_[j, i, i, j])), (m, m)).tolil(); L[0, 0] += 1; solve = splu(L.tocsc()); a, b = U[T[:, 1]] - U[T[:, 0]], U[T[:, 2]] - U[T[:, 0]]; up = np.sign(np.median(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0])); loc[:, :, 1] *= up
    for _ in range(40):
        d = np.stack([U[T[:, (k + 1) % 3]] - U[T[:, k]] for k in range(3)], 1); l = np.stack([loc[:, (k + 1) % 3] - loc[:, k] for k in range(3)], 1); ww = np.stack(w, 1)[..., None]; co = (ww * d * l).sum((1, 2)); si = (ww[..., 0] * (d[..., 1] * l[..., 0] - d[..., 0] * l[..., 1])).sum(1); h = np.hypot(co, si) + 1e-15; co, si = co / h, si / h; rl = np.stack([l[..., 0] * co[:, None] - l[..., 1] * si[:, None], l[..., 0] * si[:, None] + l[..., 1] * co[:, None]], -1) * ww; R = np.zeros((m, 2))
        for k in range(3): np.add.at(R, T[:, (k + 1) % 3], rl[:, k]); np.add.at(R, T[:, k], -rl[:, k])
        U = solve.solve(R)
    uv = np.zeros((n, 2)); uv[I] = U; rest = np.flatnonzero(lab != big); uv[rest] = U[cKDTree(V).query(p["V"][rest])[1]]; return dict(p, uv=uv - uv.min(0))

# ---------- soles ----------
class Rim:
    """the line round the sole: at(s) gives the points, y and a function that goes d metres out from it"""
    def __init__(s, O, n=960): s.q, s.L = ring(O, n); s.g = np.linspace(0, s.L, n + 1); o = outs(s.q); s.q = np.r_[s.q, s.q[:1]]; s.o = np.r_[o, o[:1]]
    def at(s, u): u = np.asarray(u, float) % s.L; P = np.c_[np.interp(u, s.g, s.q[:, 0]), np.interp(u, s.g, s.q[:, 1])]; e = unit(np.c_[np.interp(u, s.g, s.o[:, 0]), np.interp(u, s.g, s.o[:, 1])]); y = P[:, 1]; return P, y, lambda d, z: np.c_[P + e * np.broadcast_to(d, len(y))[:, None], np.broadcast_to(z, len(y))]
    def cross(s, y):
        """s where the line crosses y, on the outer and on the inner side"""
        u = np.linspace(0, s.L, 4000, endpoint=False); P = s.at(u)[0]; x = P[:, 1] - y; i = np.flatnonzero((x[:-1] < 0) != (x[1:] < 0)); return u[i]
def wall(R, top, low, bands, us=None, n=150, closed=True, deg=46):
    """the side of a sole, band by band: (slot, stuff, seam, [(metres out, part of the height, metres added)]); every band is a sheet of its own, so that the line between two colours is sharp"""
    u = np.arange(n) * R.L / n if us is None else np.asarray(us); P, y, at = R.at(u); z1, z0 = top(y), low(y); out = []
    for slot, stuff, seam, rows in bands:
        X = np.stack([at(r[0](y) if callable(r[0]) else r[0], z0 + (z1 - z0) * (r[1](y) if callable(r[1]) else r[1]) + r[2]) for r in rows], 1); ao = np.tile([r[3] if len(r) > 3 else 1. for r in rows], len(u)); a = sheet(X, np.r_[0, 0, 1.], closed, ao=ao); a["T"] = facing(a, P) if closed else (a["T"] if (np.cross(a["V"][a["T"][:, 1]] - a["V"][a["T"][:, 0]], a["V"][a["T"][:, 2]] - a["V"][a["T"][:, 0]])[:, :2] * (at(1., 0)[:, None, :2] - P[:, None]).repeat(len(rows), 1).reshape(-1, 2)[a["T"][:, 0]]).sum() > 0 else a["T"][:, ::-1]); out.append(dress(creased(dict(a, uv=np.c_[np.repeat(u, len(rows)), a["V"][:, 2]]), deg), slot, stuff, seam))
    return glue(*out)
def under(R, low, out, slot, stuff="rubber", n=150, us=None):
    """the side that stands on the ground"""
    P, y, at = R.at(np.arange(n) * R.L / n if us is None else us); z = low(y); u = sheet(np.stack([at(out(y) if callable(out) else out, z), np.c_[np.c_[footline(y), y], z]], 1), [0, 0, -1.], True); u["N"][:] = [0, 0, -1.]; return dress(u, slot, stuff)
def heel(R, y0, top, slots, out=.0, lines=5, tip=.0035, n=70, slope=.0):
    """a heel under the back of the sole: layers of leather (thin grooves between them) on a dark tip; y0 = where its straight front stands"""
    c = R.cross(y0); u = np.linspace(c.min(), c.max(), n); P, y, at = R.at(u); f = np.linspace(P[-1], P[0], 14)[1:-1]; f[:, 1] += .0016 * np.sin(np.linspace(0, np.pi, 14)[1:-1]); Q = np.r_[at(0, 0)[:, :2], f]; e = np.r_[at(1., 0)[:, :2] - P, np.tile([0, -1.], (12, 1))]; Z = np.r_[top(y), top(f[:, 1])]; ring_ = lambda d, z: np.c_[Q + e * d, np.broadcast_to(z, len(Q))]; hs = [0]; rows = [ring_(out, 0 * Z + tip)]
    for i in range(1, lines + 1): z = tip + (Z - tip) * i / lines; rows += [ring_(out + .0003, z - (Z - tip) / lines * .85), ring_(out + .0003, z - .0005), ring_(out - .0003, z - .0001)]
    b = sheet(np.stack(rows, 1), np.r_[0, 0, 1.], True); b["T"] = facing(b, Q); b = creased(dict(b, uv=np.c_[np.repeat(np.arange(len(Q)) * .002, len(rows)), b["V"][:, 2]]), 40); r2 = [ring_(out + .0002, 0 * Z + tip), ring_(out + .0002, 0 * Z + .0005), ring_(out - .0008, 0 * Z)]; t = sheet(np.stack(r2, 1), np.r_[0, 0, 1.], True); t["T"] = facing(t, Q); m = np.tile(Q.mean(0), (len(Q), 1)); g = sheet(np.stack([ring_(out - .0008, 0 * Z), np.c_[m, 0 * Z]], 1), [0, 0, -1.], True); g["N"][:] = [0, 0, -1.]
    return glue(dress(b, slots[0], "rubber"), dress(creased(t, 40), slots[1], "rubber"), dress(g, slots[1], "rubber"))
def standing(b, k, **kw): return socked(b, k, k.opening, **kw)
def booted(f, *a):
    def run(): b, k = f(*a); return shafted(b, getattr(k, "loose", ()), back=.020)
    return run
def dense(R, *ys, n=150):
    """places round the sole, with a pair of them close together on each side of every line y, so that a step there is sharp"""
    u = list(np.arange(n) * R.L / n)
    for y in ys:
        for c in R.cross(y): u = [q for q in u if abs(q - c) > R.L / n * .4] + [c - .0002, c + .0002]
    return np.sort(np.array(u))

# ---------- 5 and 7: canvas shoes with a rubber toe cap ----------
CANVAS = {
    7: dict(open=[(0, 8.3), (.093, 7.8), (.1013, 7.68), (.1306, 7.66), (.1533, 7.46), (.1854, 6.95), (.2543, 5.84), (.3161, 4.95), (.353, 4.95), (.3909, 5.45), (.43, 6.1), (.46, 6.8), (.48, 7.2), (.5, 7.3)], cap=[(.0670, BASE), (.0659, .39), (.0599, 1.34), (.0376, 2.18), (.016, 2.47), (0, 2.52)], stay=([(.1889, 6.66), (.1720, 5.39), (.1580, 3.38), (.1270, 1.83), (.1010, .96), (.0960, BASE)], [(.0735, BASE), (.0720, .50), (.0675, 1.51), (.0560, 2.85), (.0410, 3.22), (0, 3.35)]), patch=[(.2520, BASE), (.2440, .55), (.221, 1.44), (.1785, 1.94), (.1365, 1.68), (.0900, .90)], eyes=[(.0865, 2.60), (.0940, 3.55), (.0965, 4.60), (.1073, 5.35), (.1200, 5.95), (.1290, 6.72)], tongue=9.2),
    5: dict(open=[(0, 8.5), (.093, 8.4), (.12, 8.32), (.1423, 8.18), (.1935, 7.51), (.2605, 6.34), (.3239, 5.40), (.3702, 5.25), (.41, 5.6), (.43, 6.0), (.46, 6.8), (.48, 7.2), (.5, 7.3)], cap=[(.0935, BASE), (.0901, 1.16), (.0760, 2.17), (.0345, 3.02), (.015, 3.16), (0, 3.2)], stay=None, patch=None, eyes=[(.0930, 3.32), (.0935, 4.32), (.0965, 5.06), (.1080, 5.62), (.1190, 6.23), (.1275, 7.04)], tongue=9.3)}
def canvas(n):
    q = CANVAS[n]; k = Last(n, q["open"]); C, W, B, L, E, LACE, F = 0, 1, 2, 5, 4, 6, 7; out = []; g = lambda v: .0060 + .0085 * ss(v0, 7.6, v); v0 = q["eyes"][0][1] + .30; sl = k.slit(g, v0, float(k.opening(.10)) - .02)
    out.append(upper(k, C, "canvas", sl, seam=1))
    if q["patch"]: out += [sew(k, line(p), .0007, C, "canvas", quiet=lambda a, t: (t < .12) | (np.abs(a) < .112)) for p in inout(q["patch"])]
    if q["stay"]:
        s0, s1 = line(q["stay"][0]), line(q["stay"][1]); st = np.r_[k.rim(.1700, .1886, 6), s0, s1]; s2 = sl[sl[:, 1] > v0 + .1]; mid = np.r_[k.rim(-.1700, -s2[-1, 0], 8), flip(s2[::-1]), [(0, v0)], s2, k.rim(s2[-1, 0], .1700, 8)]
        out.append(sew(k, np.r_[st, inner(st), mid], .0008, C, "canvas", lift=.0010, open_=k.hid, step=.0042))
    cap = line(q["cap"]); out.append(sew(k, np.r_[cap, flip(cap)], .0017, W, "rubber", 0, lift=.0004, round_=.0013, step=.0048))
    v1 = q["tongue"]; out.append(tongue(k, [v0 - .6, 5.5, 7.0, 8.2, v1 - .35, v1 - .10, v1], [.0170, .0220, .0290, .0330, .0315, .0250, .0170], C, "canvas", L)); out.append(lining(k, L, .10, r=lambda a: .0009 + 0 * a, edge=(C, "canvas")))
    kind = "metal" if n == 5 else "rubber"
    for a, t in q["eyes"]:
        for sg in (1, -1): b = mirror_eye(a, t, sg); p, m = k.at([b], [t])[0], k.normal([b], [t])[0]; out.append(eyelet(p + m * .0019, m, .0019, E, B if n == 7 else E, kind, .0010))
    for a, t in ((-.245, 1.80), (-.285, 1.90)): p, m = k.at([a], [t])[0], k.normal([a], [t])[0]; out.append(eyelet(p + m * .0012, m, .0019, E, B if n == 7 else E, kind, .0008))
    out.append(laces(k, q["eyes"], LACE, gap=g, both=True, off=.035))
    # the foxing: a band of rubber, a thin line at its upper edge, a rougher bumper round the toes
    R = Rim(k.O); o = lambda d: lambda y: k.out(y) + d
    if n == 7: rows = [(B, "rubber", 0, [(-.004, 1, -.0004, .1), (o(-.0014), 1, .0002, .5), (o(-.0003), 1, -.0002), (o(0), 1, -.0007), (o(-.0002), 1, -.0017)]), (F, "rubber", 0, [(o(-.0004), 1, -.0015), (o(.0002), 1, -.0024), (o(.0004), .55, 0), (o(.0004), 0, .0080), (o(.0001), 0, .0073), (o(-.0003), 0, .0040), (o(-.0012), 0, .0018), (o(-.0028), 0, .0004), (o(-.0048), 0, 0)])]
    else: rows = [(F, "rubber", 0, [(-.004, 1, -.0004, .1), (o(-.0018), 1, .0002, .6), (o(-.0006), 1, -.0003), (o(0), 1, -.0013), (o(.0002), .80, 0), (o(-.0003), .78, 0, .8), (o(.0004), .75, 0), (o(.0006), .50, 0), (o(.0005), 0, .0072), (o(.0001), 0, .0066), (o(-.0003), 0, .0038), (o(-.0012), 0, .0017), (o(-.0028), 0, .0004), (o(-.0048), 0, 0)])]
    out += [wall(R, k.top, k.low, rows), under(R, k.low, o(-.0048), F)]; b = .150; u = np.linspace(-b, b, 70) * R.L; f = lambda d: lambda y: k.out(y) + .0004 + d * ss(-.050, -.075, y); out.append(wall(R, k.top, k.low, [(F, "rubber", 2, [(f(-.0004), .84, 0), (f(.0007), .81, 0), (f(.0009), .50, 0), (f(.0007), 0, .0082), (f(-.0004), 0, .0076)])], us=u, closed=False))
    if n == 7: u = np.linspace(*R.cross(-.066), 100); h = lambda y: .25 + .27 * ss(-.050, .090, y); z = lambda m: (lambda y: h(y) + m / (k.top(y) - k.low(y))); out.append(wall(R, k.top, k.low, [(B, "rubber", 0, [(o(-.0002), z(.0009), 0), (o(.0008), z(.0006), 0), (o(.0008), z(-.0006), 0), (o(-.0002), z(-.0009), 0)])], us=u, closed=False))
    return glue(*out), k

# ---------- 6: the slip-on ----------
def slipon():
    k = Last(6, [(0, 7.70), (.0439, 7.66), (.0850, 7.55), (.1230, 7.12), (.1430, 6.72), (.1942, 6.26), (.2551, 5.61), (.3077, 5.20), (.3508, 5.40), (.3871, 5.90)]); C, W, K, E, L, I = 0, 1, 2, 3, 5, 6; out = [upper(k, C, "canvas", seam=0)]
    bind = np.r_[line([(.3270, BASE), (.3210, .50), (.2971, 1.26), (.2500, 2.15), (.2131, 3.41), (.1700, 4.95), (.1470, 5.95), (.1455, 6.52), (.1290, 7.02), (.0880, 7.50), (.0439, 7.66), (0, 7.70)])]; inn = inner(bind)
    # the padded collar and the elastic at its front
    for sg in (1, -1):
        lo = line([(.4500, 3.05), (.416, 2.68), (.3695, 2.25), (.3283, 2.30), (.2864, 2.46), (.2350, 2.75)]); P = np.r_[lo, k.rim(.1700, .4500, 60)]; out.append(sew(k, P if sg > 0 else flip(P), .0014, C, "canvas", 0, lift=.0005, round_=.0013, open_=k.hid))
        g = np.r_[line([(.2370, 5.62), (.2390, 4.3), (.2420, 2.9)]), line([(.2060, 3.7), (.1960, 4.6), (.1990, 6.05)])]; out.append(sew(k, g if sg > 0 else inner(g), .0004, C, "knit", 0, lift=.0020))
    out.append(unrolled(sew(k, np.r_[bind[:-1], inn], .0010, K, "check", 0, lift=.0012, step=.0042, open_=k.hid)))
    h = line([(.3920, BASE), (.3945, .64), (.4041, 1.92), (.4317, 2.87), (.4701, 3.50), (.5, 3.62)]); out.append(unrolled(sew(k, round_heel(h), .0007, K, "check", 0, lift=.0005)))
    for B in (bind, inn): P, N = k.at(B[:, 0], B[:, 1]), k.normal(B[:, 0], B[:, 1]); out.append(dress(flatten(tube(P[::2] + N[::2] * .0021, .0021, 8), P[::2] + N[::2] * .0021, N[::2], .62), E, "canvas"))
    tag = np.array([(.262, 1.62), (.262, 1.98), (.279, 1.90), (.279, 1.54)]); out.append(sew(k, tag, .0005, E, "canvas", 0, lift=.0016, step=.002))
    out.append(lining(k, L, 0, r=lambda a: .0009 + .0030 * ss(.15, .24, a), sock=I, deep=.0062, edge=(C, "canvas"))); R = Rim(k.O); o = lambda d: lambda y: k.out(y) + d
    out += [wall(R, k.top, k.low, [(W, "rubber", 0, [(-.004, 1, -.0004, .1), (o(-.0014), 1, .0004, .6), (o(-.0004), 1, 0), (o(-.0001), 1, -.0014)]), (E, "rubber", 0, [(o(-.0001), 1, -.0012), (o(.0003), 1, -.0015), (o(.0003), 1, -.0026), (o(-.0001), 1, -.0029)]), (W, "rubber", 0, [(o(-.0001), 1, -.0027), (o(.0002), 1, -.0036), (o(.0005), .5, 0), (o(.0003), 0, .0062), (o(-.0003), 0, .0036), (o(-.0013), 0, .0016), (o(-.0028), 0, .0004), (o(-.0046), 0, 0)])]), under(R, k.low, o(-.0046), W)]
    return glue(*out), k
def flatten(p, P, N, f):
    """presses a tube flat against the leather"""
    i = cKDTree(P).query(p["V"])[1]; d = ((p["V"] - P[i]) * N[i]).sum(1); return dict(p, V=p["V"] - N[i] * (d * (1 - f))[:, None], N=unit(p["N"] + N[i] * ((p["N"] * N[i]).sum(1) * (1 / f - 1))[:, None]))

# ---------- 16: the derby ----------
def derby():
    k = Last(16, [(0, 8.4), (.0585, 8.38), (.093, 8.22), (.1548, 7.66), (.2151, 7.02), (.3023, 5.85), (.3556, 5.46), (.4117, 5.55), (.44, 6.0), (.46, 6.6), (.48, 7.1), (.5, 7.3)], SLIM, ((-.150, .0070), (-.090, .0015), (-.040, 0), (.130, 0)), .0040); C, S, H, T, L, LACE = 0, 1, 2, 3, 5, 6; out = []; g = lambda v: .0066 + .0082 * ss(5.6, 8.4, v); v0 = 5.75; sl = k.slit(g, v0, 8.30)
    up = upper(k, C, "burnished", k.slit(lambda v: .0008 + (g(v) + .0012) * ss(v0 - .1, v0 + .9, v), v0, 8.30), seam=0, step=.0040); out.append(plain(up, k, v0))
    for sg in (1, -1):
        f = (lambda L: np.asarray(L)) if sg > 0 else inner; fr = line([(sl[2, 0], sl[2, 1]), (.0390, 5.62), (.0560, 5.50), (.1000, 4.98), (.1520, 3.70), (.2010, 2.52)], [(.2010, 2.52), (.2317, 2.72), (.2687, 2.68), (.3084, 2.28), (.3369, 1.60), (.3530, .69), (.3580, BASE)]); q = np.r_[fr, [(.42, BASE), (.4999, BASE), (.4999, 3.)], k.rim(.4999, sl[-1, 0], 120), sl[::-1][:-2]]; out.append(sew(k, f(q), .0013, C, "burnished", 1, lift=.0007, open_=k.hid, step=.0040))
        st = line([(.1398, 7.75), (.1360, 6.75), (.1480, 5.77), (.1800, 4.56), (.2030, 3.45)]); w = np.r_[st, np.c_[st[::-1, 0] - .0035, st[::-1, 1]]]; out.append(sew(k, w if sg > 0 else inner(w), .0002, C, "burnished", 3, lift=.0020, round_=.0002, step=.002))
        for a, t in EYES16: b = mirror_eye(a, t, sg); p, m = k.at([b], [t])[0], k.normal([b], [t])[0]; out.append(dot(p + m * .0022, m, .0031, LACE, 12))
    out.append(tongue(k, [4.9, 6.0, 7.0, 7.9, 8.25, 8.50], [.0150, .0190, .0235, .0270, .0245, .0150], C, "burnished", L, lift=-.0028, ao=.36)); out.append(lining(k, L, .075, r=lambda a: .0009 + 0 * a, edge=(L, "calf"), stuff="calf")); out.append(bars(k, EYES16, LACE, r=.0018, high=.0030, bow=.10, dive=.0030))
    R = Rim(k.O); o = lambda d: lambda y: k.out(y) + d; y0 = .0640; rise = lambda y: k.low(y) + (k.top(y) - .0068 - k.low(y)) * ss(-.045, .022, y)
    out += [wall(R, k.top, rise, [(S, "rubber", 1, [(-.004, 1, -.0004, .1), (o(-.0012), 1, .0002, .5), (o(-.0002), 1, 0), (o(.0002), 1, -.0008), (o(.0001), 1, -.0022), (o(-.0010), 1, -.0026)]), (T, "rubber", 0, [(o(-.0010), 1, -.0024), (o(.0002), 1, -.0030), (o(.0004), 1, -.0038), (o(.0002), 0, .0006), (o(-.0008), 0, 0)])]), under(R, rise, o(-.0008), T), heel(R, y0, lambda y: rise(y) + .0004, (H, LACE), out=.0036)]
    return glue(*out), k
EYES16 = [(.0755, 5.68), (.0744, 6.23), (.0710, 6.79), (.0734, 7.37)]

# ---------- 18: the ballet flat ----------
def ballet():
    k = Last(18, [(0, 4.40), (.0117, 4.38), (.0521, 4.07), (.0872, 3.64), (.1077, 3.38), (.1385, 3.02), (.1785, 2.74), (.2239, 2.62), (.2618, 2.84), (.2948, 3.42), (.3195, 4.10), (.35, 4.85), (.40, 5.75), (.45, 6.7), (.48, 7.0), (.5, 7.1)], lambda y: SLIM(y) * .97, ((-.150, .0040), (-.090, .0010), (-.040, 0), (.130, 0)), .0010); C, S, H, L, I = 0, 1, 2, 5, 6; out = [upper(k, C, "calf", seam=0, step=.0040, fine=.0018)]
    out.append(cut(k, rimband(k, .0040), .0009, C, "calf", 3, lift=.0006, open_=k.hid, step=.003, fine=.0018)); out.append(lining(k, L, 0, r=lambda a: .0010 + 0 * a, sock=I, deep=.0026, edge=(C, "calf"), stuff="calf")); out.append(bowtie(k, 4.15, C, r=.0012, loop=.031, wide=.0080, tail=.036, turn=(.05, -.40), tails=(-.62, -1.15), stuff="calf"))
    R = Rim(k.O); o = lambda d: lambda y: k.out(y) + d; rise = lambda y: k.low(y) + (k.top(y) - .0034 - k.low(y)) * ss(-.045, .022, y); out += [wall(R, k.top, rise, [(S, "rubber", 0, [(-.004, 1, -.0004, .1), (o(-.0008), 1, 0, .5), (o(0), 1, -.0006), (o(0), 0, .0006), (o(-.0010), 0, 0)])]), under(R, rise, o(-.0010), S), heel(R, .0600, lambda y: rise(y) + .0004, (H, H), out=.0002, lines=1, tip=.0012)]
    return glue(*out), k

# ---------- 8: the boat shoe ----------
MOC8 = [(.1734, 3.24), (.1532, 2.79), (.1236, 2.30), (.0880, 2.10), (.050, 2.06), (.0111, 2.08), (0, 2.08)]; EYES8 = [(.0966, 5.22), (.1148, 5.91)]
def boat():
    k = Last(8, [(0, 6.9), (.05, 6.85), (.10, 6.70), (.1368, 6.41), (.1622, 6.06), (.2251, 5.08), (.2509, 4.86), (.2818, 5.08), (.3261, 5.45), (.3821, 5.90)]); C, W, L, E, T, LACE, IN = 0, 1, 5, 4, 6, 2, 3; out = []; g = lambda v: .0105 + .0045 * ss(5.4, 6.8, v); sl = k.slit(g, 5.35, 6.68)
    out.append(upper(k, C, "nubuck", k.slit(lambda v: .0008 + (g(v) + .0012) * ss(5.25, 6.1, v), 5.35, 6.68), seam=0)); moc = line(MOC8); a = np.linspace(-.5, .5, 160)
    top = np.r_[line([(.4999, 3.9), (.41, 3.75), (.35, 3.55), (.31, 3.0), (.285, 2.5), (.25, 2.1), (.215, 2.35), (.185, 3.0), (.1734, 3.24)]), moc]; out.append(sew(k, np.r_[np.c_[a, np.full(160, BASE)], top, flip(top)], .0019, C, "nubuck", 2, lift=.0006, round_=.0015, step=.0042, quiet=lambda a, t: (np.abs(a) > .172) | (t < .12)))
    # the stitches over the seam round the toes
    m = np.r_[moc, flip(moc)]; P = k.at(m[:, 0], m[:, 1]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; at_ = np.arange(.010, s[-1] - .009, .0056); A, T_ = np.interp(at_, s, m[:, 0]), np.interp(at_, s, m[:, 1]); per = np.linalg.norm(k.at(A, T_ + .1) - k.at(A, T_ - .1), axis=1) / .2; tn = unit(np.gradient(P, axis=0)); X, N = k.at(A, T_), k.normal(A, T_); D = np.stack([np.interp(at_, s, tn[:, j]) for j in range(3)], 1); up = np.cross(N, D); up = up * np.sign((k.at(A, T_ + .1) - X) @ np.zeros(3) + ((k.at(A, T_ + .1) - X) * up).sum(1))[:, None]
    for x, n_, u_ in zip(X, N, up): out.append(dress(tube(np.array([x + u_ * .0020 + n_ * .0008, x + u_ * .0012 + n_ * .0023, x - u_ * .0003 + n_ * .0032, x - u_ * .0018 + n_ * .0031, x - u_ * .0025 + n_ * .0020]), .00085, 5), T, "thread"))
    # the side piece with the collar, one on each side
    for sg in (1, -1):
        f = (lambda L: np.asarray(L)) if sg > 0 else inner; lo = line([(.4999, 3.62), (.4659, 3.58), (.4091, 3.44), (.3482, 3.21), (.3138, 2.62), (.2909, 2.07), (.2729, 1.56), (.2427, 1.34), (.2110, 1.52), (.1880, 2.06), (.1649, 2.83)], [(.1649, 2.83), (.1339, 3.73), (.0951, 4.49), (.0596, 5.03), (sl[1, 0], sl[1, 1])]); q = np.r_[lo, sl[1:], k.rim(sl[-1, 0], .4999, 120)]; out.append(sew(k, f(q), .0015, C, "nubuck", 3, lift=.0021, round_=.0010, open_=k.hid, step=.0042, quiet=lambda a, t: k.hid(a, t) | (np.abs(a) < .06) & (t > 5.2)))
        c = np.r_[line([(.4999, 5.35), (.44, 5.15), (.3821, 4.90), (.3261, 4.55), (.2818, 4.20), (.2509, 4.05), (.2251, 4.30), (.1950, 4.95), (.1760, 5.75)]), k.rim(.1700, .4999, 90)]; out.append(sew(k, f(c), .0011, C, "nubuck", 3, lift=.0034, round_=.0011, open_=k.hid, step=.0042))
        side = [((.4386, 4.55), (.3383, 3.98)), ((.3004, 3.35), (.2224, 2.75))]
        for (a0, t0), (a1, t1) in side:
            u = np.linspace(0, 1, 16); A, B = a0 + (a1 - a0) * u, t0 + (t1 - t0) * u; Q = f(np.c_[A, B]); Q = Q if sg > 0 else Q[::-1]
            for d in (-.0012, .0012): n_ = k.normal(Q[:, 0], Q[:, 1]); P = k.at(Q[:, 0], Q[:, 1]); s_ = unit(np.cross(n_, np.gradient(P, axis=0))); out.append(dress(tube(P + s_ * d + n_ * (.0036 + .0012 * np.minimum(1, 6 * np.minimum(u, 1 - u)))[:, None], .0012, 6), LACE, "nubuck"))
            for i in (0, -1): n_ = k.normal(Q[[i], 0], Q[[i], 1])[0]; out.append(eyelet(k.at(Q[[i], 0], Q[[i], 1])[0] + n_ * .0036, n_, .0017, E, LACE, "metal", .0006))
        for a, t in EYES8: b = mirror_eye(a, t, sg); p, n_ = k.at([b], [t])[0], k.normal([b], [t])[0]; out.append(eyelet(p + n_ * .0038, n_, .0024, E, LACE, "metal", .0008))
    h = line([(.4460, 3.62), (.4447, 2.71), (.4274, 1.60), (.4300, BASE)])[::-1]; out.append(sew(k, np.r_[h, [(.4999, 3.62)]][:-1].tolist() + [(.5, 3.64)] + (flip(h) + [1, 0]).tolist(), .0009, C, "nubuck", 3, lift=.0024))
    out.append(tongue(k, [4.6, 5.6, 6.3, 6.9, 7.3, 7.52, 7.62], [.0160, .0200, .0250, .0285, .0265, .0200, .0120], C, "nubuck", IN, lift=-.0024, th=.0022, seam=3)); out.append(lining(k, IN, .075, r=lambda a: .0012 + .0012 * ss(.12, .22, a), deep=.0050, edge=(C, "nubuck")))
    # the laces, tied
    tk = 6.05; c = k.lay([0.], [0.], tk, .0040)[0]; u = np.linspace(0, 1, 16)
    for a, t in EYES8:
        for sg in (1, -1): b = mirror_eye(a, t, sg); A = b * (1 - u); T2 = t + (tk - t) * u; out.append(dress(tube(k.at(A, T2) + k.normal(A, T2) * (.0024 + .0034 * np.minimum(1, 5 * u) - .0008 * u)[:, None], .0021, 7), LACE, "nubuck"))
    out.append(bowtie(k, tk, LACE, r=.0021, loop=.025, wide=.0056, tail=.031, turn=(.10, -.55), tails=(-1.0, -.85), h=.0058, stuff="nubuck"))
    R = Rim(k.O); o = lambda d: lambda y: k.out(y) + d; rise = lambda y: k.low(y) + .0028 * ss(.030, .040, y) * (y < .0595); us = dense(R, .0595); out += [wall(R, k.top, rise, [(W, "rubber", 0, [(-.004, 1, -.0004, .1), (o(-.0012), 1, .0002, .5), (o(-.0002), 1, -.0004), (o(0), 1, -.0012), (o(.0004), .5, 0), (o(.0002), 0, .0014), (o(-.0008), 0, 0)])], us=us), under(R, rise, o(-.0008), W, us=us)]
    return glue(*out), k
def made(f, *a, **kw):
    def run(): b, k = f(*a); return standing(b, k, **kw)
    return run
PIECES = [("shoe-canvas", made(canvas, 7), "leather", ["feet"], dict(pal=["c", "#eeefee", "#1b1c20", "sock", "#f1f0ea", "#eadfc4", "#f3f3f0", "#c2c6c5"])),
          ("shoe-white", made(canvas, 5), "leather", ["feet"], dict(pal=["c*.92", "#e9ecef", "#dadbe0", "sock", "#a7a7a8", "#f0e2c6", "#e6e8ec", "#bec5ce"])),
          ("shoe-slipon", made(slipon, slot=7), "leather", ["feet"], dict(pal=["#c9cac3", "#b8c0ca", "#e2e2dc", "c", "#2c2e30", "#fbfffa", "#e6d8b8", "sock"])),
          ("shoe-derby", made(derby, slot=7), "leather", ["feet"], dict(pal=["c", "#321f17", "#5a4335", "#36251d", "c", "#8a552d", "#3a271f", "sock"])),
          ("shoe-boat", made(boat, slot=7), "leather", ["feet"], dict(pal=["c*.82", "#bdbbb3", "#6e4a30", "#7a4a2a", "#a39a8c", "#8a5a30", "#ab9478", "sock"]))]
