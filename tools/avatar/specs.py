"""Glasses, sunglasses, headphones and earrings (David's sheet of 10, 2026-12-23).
The front of a pair of glasses is a plate with two holes: `lens` is the edge of the hole and `out` the outer edge of one half, both as points on the
sheet (u = out from the middle of the nose, v = up from the middle of the eyes, in the sheet's pixels, PX metres each). A thin metal rim has no `out`
but a wire along the lens. Every piece is built again for each face and nose, and the differences are stored as moves, so the glasses sit
just as close on every face and the arms reach every pair of ears.
tint: r = light, g = second colour (silver hinges, a slider), b = soft and dark (cushions, pads), a = metal."""
from clothes import *
import ears
from hair import C, Skull
from scipy.interpolate import CubicSpline
from scipy.ndimage import maximum_filter1d
PX, EYEZ = .00071, 1.4950
KINDS_ = dict(
    round=dict(lens=[(159, 0), (150, 33), (127, 57), (94, 66), (61, 57), (38, 33), (29, 0), (38, -33), (61, -57), (94, -66), (127, -57), (150, -33)], wire=.0020, hinge=(157, 21), bridge=[(33, 24), (18, 30), (0, 32)], pads=1, curve=.6),
    square=dict(lens=[(156, 32), (148, 40), (90, 43), (34, 43), (25, 35), (27, 8), (44, -30), (58, -44), (90, -47), (134, -46), (147, -36), (153, 0)], out=[(0, 37), (24, 46), (60, 52), (120, 53), (167, 52), (175, 44), (172, 31), (163, 20), (159, -10), (154, -42), (140, -54), (90, -57), (62, -55), (44, -44), (25, -10), (13, 7), (0, 13)], d=.0060, hinge=(168, 41), arm=(.0095, .0050), curve=.6),
    bold=dict(lens=[(157, 34), (146, 43), (95, 45), (42, 43), (31, 34), (37, -6), (50, -42), (66, -55), (100, -57), (138, -56), (151, -45), (157, 0)], out=[(0, 41), (22, 51), (40, 58), (90, 61), (178, 59), (186, 51), (183, 33), (174, 20), (169, -20), (161, -58), (143, -68), (100, -69), (63, -67), (44, -53), (27, -12), (15, 6), (0, 13)], d=.0085, hinge=(177, 43), arm=(.0125, .0060), curve=.6),
    sun=dict(lens=[(161, 38), (148, 47), (93, 49), (43, 45), (31, 33), (38, -6), (58, -37), (83, -47), (128, -46), (148, -35), (158, -5)], out=[(0, 48), (28, 58), (73, 64), (130, 65), (184, 64), (192, 57), (190, 41), (178, 28), (172, -10), (160, -43), (138, -57), (73, -58), (48, -45), (27, -8), (14, 15), (0, 23)], d=.0085, hinge=(182, 48), arm=(.0130, .0060), rivet=(176, 50), tint="#17181c", dark=.93, curve=.7),
    cat=dict(lens=[(159, 28), (150, 38), (128, 45), (93, 47), (55, 36), (30, 14), (33, -12), (54, -42), (88, -56), (120, -47), (146, -18)], out=[(0, 23), (26, 29), (62, 49), (105, 58), (150, 60), (182, 59), (187, 52), (178, 33), (168, 4), (146, -37), (112, -61), (74, -64), (42, -49), (21, -18), (11, -3), (0, 2)], d=.0070, hinge=(172, 42), arm=(.0100, .0050), curve=.6),
    brow=dict(lens=[(154, 36), (146, 42), (90, 43), (30, 37), (21, 24), (24, -2), (38, -36), (56, -52), (90, -56), (130, -52), (150, -34), (158, 2)], out=[(160, 47), (173, 46), (174, 30), (167, 16), (160, 1), (152, -35.5), (131, -54), (90, -58), (55, -54), (36, -37), (20, -3), (16, 24), (26, 42), (90, 49)], d=.0042, hinge=(170, 32), arm=(.0060, .0032), bridge=[(19, 27), (10, 31), (0, 32)], pads=1, curve=.6),
    aviator=dict(lens=[(165, 40), (150, 58), (93, 66), (44, 60), (24, 40), (29, 4), (57, -40), (93, -56), (133, -50), (158, -20), (168, 14)], wire=.0021, hinge=(166, 28), bridge=[(25, 34), (12, 41), (0, 43)], bar=[(104, 66), (60, 69), (0, 70)], pads=1, tint="#2b2420", dark=.90, curve=.8),
    sport=dict(lens=[(163, 40), (92, 47), (28, 32), (24, 5), (40, -36), (56, -53), (102, -46), (152, -29), (166, 4)], out=[(0, 46), (50, 53), (102, 64), (180, 61), (194, 52), (190, 18), (172, 8), (168, 1), (153.5, -31), (102, -48), (55, -55.5), (38, -41), (20, -12), (8, 7), (0, 10)], d=.0085, hinge=(184, 36), arm=(.0180, .0065), tint="#1d1c20", dark=.95, curve=1.9))
def spline(P, n=400):
    """a smooth closed line through points that stand further apart on straight stretches than in corners"""
    Q = np.r_[P, P[:1]].astype(float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1) ** .5)]; return CubicSpline(t, Q, bc_type="periodic")(np.linspace(0, t[-1], n, endpoint=False))
def half(P, n):
    """the outer edge of the right half: it starts and ends level at the middle (u = 0), where the other half goes on, and closes along the middle"""
    P = np.array(P, float); m = P[1:4] * [-1, 1]; e = P[-4:-1] * [-1, 1]; Q = np.r_[m[::-1], P, e[::-1]]; t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1) ** .5)]; L = CubicSpline(t, Q)(np.linspace(t[3], t[-4], 400)); L = resampled(np.c_[L, 0 * L[:, 0]], n - 3)[:, :2]; L[[0, -1], 0] = 0
    return np.r_[L, np.c_[np.zeros(3), np.linspace(L[-1, 1], L[0, 1], 5)[1:-1]]]
def evenly(P, n): Q = np.r_[P, P[:1]]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; t = np.linspace(0, L[-1], n, endpoint=False); return np.stack([np.interp(t, L, Q[:, j]) for j in range(Q.shape[1])], 1)
def towards(P, c, D):
    """where the closed line P is met on the way from c in the directions D"""
    q = P - c; a = np.unwrap(np.arctan2(q[:, 1], q[:, 0])); s = np.sign(a[-1] - a[0]); a = a * s; o = np.argsort(a); r = np.linalg.norm(q, axis=1)[o]; a = a[o]; b = np.arctan2(D[:, 1], D[:, 0]) * s; b = a[0] + (b - a[0]) % (2 * np.pi)
    return c + unit(D) * np.interp(b, np.r_[a, a[0] + 2 * np.pi], np.r_[r, r[0]])[:, None]
def facing(V, T, mid):
    """turns the triangles outwards, seen from the points `mid` inside"""
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); return T if (f * (V[T].mean(1) - mid)).sum() > 0 else T[:, ::-1]
def weld(g, n):
    """joins the two halves where they meet in the middle, so the light runs over the bridge without a line. The first n points are the right half, the next n the left"""
    V = g["V"]; m = np.arange(len(V)); mid = (V[:, 0] == 0) & (m < 2 * n); a = np.where(mid[:n])[0]; m[a + n] = a; T = m[g["T"]]; T = T[~mid[T].all(1)]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; return dict(g, T=T)
def rows(R, **k):
    """closed rows (n, m, 3): n round the ring, m round the edge"""
    n, m = R.shape[:2]; i, j = np.meshgrid(np.arange(n), np.arange(m), indexing="ij"); i, j = i.ravel(), j.ravel(); q = lambda i, j: (i % n) * m + j % m; T = np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]]); V = R.reshape(-1, 3)
    return piece(V, facing(V, T, R.mean(1)[np.r_[i, i]]), **k)
def ribbon(P, up, h, t, m=10, p=3.2, **k):
    """a flat bar along the path P: h tall (along `up`), t thick, with soft edges and round ends"""
    P = np.asarray(P, float); n = len(P); tg = unit(np.gradient(P, axis=0)); up = np.broadcast_to(up, P.shape); A = unit(up - tg * (up * tg).sum(1)[:, None]); B = np.cross(tg, A); a = np.arange(m) / m * 2 * np.pi + np.pi / m; c, s = np.cos(a), np.sin(a); r = (np.abs(c) ** p + np.abs(s) ** p) ** (-1 / p)
    h, t = np.broadcast_to(h, n) / 2, np.broadcast_to(t, n) / 2; R = P[:, None] + A[:, None] * (c * r)[None, :, None] * h[:, None, None] + B[:, None] * (s * r)[None, :, None] * t[:, None, None]; V = np.r_[R.reshape(-1, 3), P[:1] - tg[:1] * t[0] * .5, P[-1:] + tg[-1:] * t[-1] * .5]
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m), indexing="ij"); i, j = i.ravel(), j.ravel(); q = lambda i, j: i * m + j % m; T = np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]]); mid = P[np.r_[i, i]]; e = n * m
    T = facing(V, T, mid); g = np.cross(V[T[0, 1]] - V[T[0, 0]], V[T[0, 2]] - V[T[0, 0]]); ends = np.array([(e, (j + 1) % m, j) for j in range(m)] + [(e + 1, q(n - 1, j), q(n - 1, j + 1)) for j in range(m)]); ends = facing(V, ends, P[len(P) // 2]); return piece(V, np.r_[T, ends], **k)
def ball(c, r, nu=12, nv=7, **k):
    u = np.arange(nu) / nu * 2 * np.pi; v = np.linspace(0, np.pi, nv)[1:-1]; V = np.r_[np.stack([np.outer(np.cos(u), np.sin(v)), np.outer(np.sin(u), np.sin(v)), np.broadcast_to(np.cos(v), (nu, nv - 2))], -1).reshape(-1, 3), [[0, 0, 1.], [0, 0, -1.]]]; m = nv - 2
    T = [t for i in range(nu) for j in range(m - 1) for t in ((i * m + j, i * m + j + 1, (i + 1) % nu * m + j + 1), (i * m + j, (i + 1) % nu * m + j + 1, (i + 1) % nu * m + j))] + [(nu * m, i * m, (i + 1) % nu * m) for i in range(nu)] + [(nu * m + 1, (i + 1) % nu * m + m - 1, i * m + m - 1) for i in range(nu)]
    V = V * r + c; return piece(V, facing(V, np.array(T), np.asarray(c)), **k)
class Face:
    """one face (all its points) with what the pieces ask it: how far forward the skin is, and where the ears are"""
    def __init__(s, F, eyes=()):
        s.F = F; s.rays = [Rays((q, T0)) for q in (F, *eyes)]; k = ~EAR & (P0[:, 2] > 1.25); s.sk, s.nb = F[k], NB[k]; s.tree = cKDTree(s.sk)
        s.d = {q: (F - P0)[EAR & (P0[:, 0] * q > 0)].mean(0) for q in (1, -1)}                                  # how far this face moves each ear
    def front(s, P):
        """the skin's depth (y) in front of the points P; where there is no skin it is far away"""
        o = np.c_[P[:, 0], np.full(len(P), -.5), P[:, 2]]; y = []
        for r in s.rays: h, _, ok = r.hit(o, [0, 1., 0]); y.append(np.where(ok, h[:, 1], 9.))
        return np.min(y, 0)
    def off(s, P, r):
        """moves a path just outside the head (not the ears)"""
        d, i = s.tree.query(P, k=5); w = 1 / (d + 1e-3) ** 2; w /= w.sum(1)[:, None]; hp, hn = (s.sk[i] * w[..., None]).sum(1), unit((s.nb[i] * w[..., None]).sum(1)); return P + hn * np.maximum(r - ((P - hp) * hn).sum(1), 0)[:, None]
EAR_TOP, EAR_BACK, EAR_LOW = (.1405, .036, 1.5335), (.131, .074, 1.511), (.119, .084, 1.476)   # over the root of the right ear and down behind it, on the default face
def glasses(kind, face, n=92):
    """-> (frame, lenses). The same points in the same order for every face"""
    k = KINDS_[kind]; low = "bridge" in k; at = lambda q: np.c_[q[:, 0] * PX, k["curve"] * (q[:, 0] * PX) ** 2 - .10 * q[:, 1] * PX - (0 if low else .0085) * fall(np.abs(q[:, 0]), 6, 40), EYEZ + q[:, 1] * PX]; I = spline(np.array(k["lens"], float)); c = I.mean(0); wire = k.get("wire"); metal = dict(x=1.)
    if wire: I = evenly(I, 64); clear = at(I); lo = wire
    elif "bridge" in k: O = evenly(spline(np.array(k["out"], float)), n); I = towards(I, c, O - c); clear = np.r_[at(O), at(I)]; lo = k["d"] / 2
    else: O = half(k["out"], n); I = towards(I, c, O - c); clear = np.r_[at(O), at(I)]; lo = k["d"] / 2
    y0 = (face.front(clear) - clear[:, 1]).min() - lo - .0022; move = np.array([0, y0, 0]); Ip = at(I) + move; right, lens = [], []
    if wire: tb = tube(np.r_[Ip, Ip[:3]], wire, 8, **metal); right.append(tb)
    else:
        Op = at(O) + move; d = k["d"]; g = Op - Ip; w = np.linalg.norm(g, axis=1)[:, None]; e = g / np.maximum(w, 1e-6) * np.minimum(.0013, w * .30); mid = fall(O[:, 0], 0, 12); eo = e * (1 - mid[:, None]); bo = .26 + .24 * mid; Y = lambda b: np.c_[np.zeros(n), np.broadcast_to(b, n) * d, np.zeros(n)]
        R = np.stack([Ip + Y(-.26), Ip + e + Y(-.5), (Ip + Op) / 2 + Y(-.5), Op - eo + Y(-.5), Op + Y(-bo), Op + Y(bo), Op - eo + Y(.5), Ip + e + Y(.5), Ip + Y(.26)], 1); p = rows(R); right.append(p)
        if kind == "brow": f = np.repeat(ss(.0065, .0035, w[:, 0]), 9); p["c"][:, 2] = 1; p["c"][:, 0] = 0
    if "rivet" in k: right.append(ball(at(np.array([k["rivet"]], float))[0] + move + [0, -k["d"] / 2, 0], np.array([.0042, .0011, .0014]), b=1., x=1.))
    # the lens lies in the middle of the rim and is curved like the front
    q = at(c[None])[0] + move; sh = np.linspace(1, 0, 6)[:-1]; m = len(Ip); L = np.concatenate([q + (Ip - q) * f for f in sh] + [q[None]]); L[:, 1] = y0 + k["curve"] * L[:, 0] ** 2 - .10 * (L[:, 2] - EYEZ); T = [t for a in range(4) for i in range(m) for t in ((a * m + i, a * m + (i + 1) % m, (a + 1) * m + (i + 1) % m), (a * m + i, (a + 1) * m + (i + 1) % m, (a + 1) * m + i))] + [(4 * m + i, 4 * m + (i + 1) % m, 5 * m) for i in range(m)]
    T = facing(L, np.array(T), q + [0, .05, 0]); lens.append(piece(L, T, uv=np.c_[np.zeros(len(L)), np.clip((L[:, 2] - Ip[:, 2].min()) / np.ptp(Ip[:, 2]), 0, 1)]))
    if k.get("pads"):
        a = at(np.array([[31., -6]]))[0] + move + [0, .0085, 0]; b = Ip[np.argmin(np.linalg.norm(I - [36 if wire else 24, 0 if wire else 4], axis=1))]; right += [tube(resampled(np.array([b, b + [-.0025, .005, .001], a + [.0015, .001, .001], a]), 9), .0008, 6, **metal), ball(a, np.array([.0018, .0036, .0060]), b=.35)]
    # the arm: from the outer corner back over the ear and down behind it
    h = at(np.array([k["hinge"]], float))[0] + move; thin = "arm" not in k; back = h + [.001, .014, .001] if not thin else h + [.0060, .011, .001]
    # it rests where the top of the ear grows from the head and bends down behind it, into the gap between the ear and the skull (the ears stand out, face.py)
    top, b1, b2 = (np.array(q_) + face.d[1] for q_ in (EAR_TOP, EAR_BACK, EAR_LOW))
    pts = [h - [.0035, -.0005, 0]] + ([h + [.0040, .0015, .0005]] if thin else []) + [back, back * .55 + top * .45 + [.004, 0, 0], top, b1, b2]; q = resampled(np.array(pts), 40)
    for _ in range(2): q[1:-1] = .25 * q[:-2] + .5 * q[1:-1] + .25 * q[2:]
    r = .0045
    for _ in range(4): q[5:] += (face.off(q[5:], r) - q[5:]) * np.linspace(.2, 1, 35)[:, None]; q[2:-1] = .25 * q[1:-2] + .5 * q[2:-1] + .25 * q[3:]
    # behind the ear it lies outside the skin that joins the ear to the head as well
    j = np.where(q[:, 1] > top[1] + .004)[0]; out = ears.OUTWARD; h_, _, ok = face.rays[0].hit(q[j] - out * .020, out); need = np.zeros(len(q)); need[j] = np.where(ok, np.clip(((h_ - q[j]) @ out) + r * .8, 0, .016), 0); need[j[0]:] = maximum_filter1d(need, 5)[j[0]:]
    for _ in range(14): need[1:-1] = .25 * need[:-2] + .5 * need[1:-1] + .25 * need[2:]
    q += out * need[:, None]
    s = np.linspace(0, 1, 40)
    if thin: right += [tube(q, np.where(s < .72, .0014, .0014 + .0011 * ss(.72, .80, s)), 7, x=1.), ribbon(q[:4] + [0, .0012, 0], [0, 0, 1.], .0050, .0034, **metal)]
    else:
        a, t = k["arm"]; right.append(ribbon(q, [0, 0, 1.], a * (1 - .45 * ss(.05, .65, s)), t * (1 - .35 * ss(.0, .4, s)), x=1. if kind == "brow" else 0.))
    both = []
    for p in right: V = p["V"] * [-1, 1, 1]; both += [p, dict(p, V=V, T=p["T"][:, ::-1], N=p["N"] * [-1, 1, 1])]
    for w_ in ("bridge", "bar"):
        if w_ in k: q = np.array(k[w_], float); q = np.r_[q, q[-2::-1] * [-1, 1]]; t = np.linspace(0, 1, len(q)); q = at(CubicSpline(t, q)(np.linspace(0, 1, 21))) + move - [0, .0012 if w_ == "bar" else 0, 0]; a = np.linspace(-1, 1, 21); q[:, 1] -= max(0, (q[:, 1] - face.front(q))[3:-3].max() + .0040) * (1 - a ** 4); both.append(tube(q, (wire or .0016) * (.9 if w_ == "bar" else 1.1), 8, **metal))
    l = lens[0]; g = glue(*both); return g if low else weld(g, len(right[0]["V"])), glue(l, dict(l, V=l["V"] * [-1, 1, 1], T=l["T"][:, ::-1], N=l["N"] * [-1, 1, 1]))
CUP, OVAL = np.array([0, .045, 1.466]), (.054, .073)
def cup(prof, m=44, **k):
    """an oval bowl round the line through the ears: rows of (part of the oval, how far out from the middle of the head)"""
    a = np.arange(m) / m * 2 * np.pi; R = np.stack([np.c_[np.full(m, x), CUP[1] + OVAL[0] * f * np.cos(a), CUP[2] + OVAL[1] * f * np.sin(a)] for f, x in prof], 1); n = len(prof); i, j = np.meshgrid(np.arange(m), np.arange(n - 1), indexing="ij"); i, j = i.ravel(), j.ravel(); q = lambda i, j: (i % m) * n + j
    V = R.reshape(-1, 3); T = np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]]); mid = CUP + [np.mean([x for _, x in prof]) - .012, 0, 0]; T = facing(V, T, mid); return piece(V, T, **k)
def phones():
    """big headphones over the ears. The app widens and lifts the band over a hat or a cloth, or lays them round the neck (app/src/avatar/phones.ts)"""
    arc = lambda t: np.stack([.187 * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .86, np.full(len(t), .042), 1.524 + .216 * np.sin(t)], 1); D = np.pi / 180; Y = [0, 1., 0]; t = np.linspace(4, 176, 61) * D; u = np.linspace(44, 136, 41) * D; e = np.minimum(1, np.minimum(np.linspace(0, 1, 41), np.linspace(1, 0, 41)) / .06) ** .5; inn = lambda P, k: P - unit(P - [0, .042, 1.524]) * k
    mid = [ribbon(inn(arc(t), -.0025), Y, .023 + .005 * np.abs(np.cos(t)), .0135, p=2.8), ribbon(inn(arc(u), -.0040), Y, .040 * (.6 + .4 * e), .0205 * (.72 + .28 * e), p=2.6), ribbon(inn(arc(u[2:-2]), .0070), Y, .036 * (.5 + .5 * e[2:-2]), .0130 * (.6 + .4 * e[2:-2]), p=2.4, b=0., c=.55)]
    side = [cup([(.60, .150), (.63, .130), (.72, .119), (.84, .116), (.95, .121), (1.0, .132), (.99, .145), (.92, .152)], c=.75), cup([(.90, .150), (.965, .1505), (1.0, .155), (1.015, .164), (1.0, .176), (.95, .185), (.90, .1885), (.885, .1870), (.865, .1870), (.85, .1888), (.72, .1912), (.45, .1925), (.02, .1928)]),
        ribbon(resampled(np.array([[.1872, .042, 1.560], [.1885, .042, 1.545], [.1935, .043, 1.522], [.1952, .044, 1.495], [.1955, .045, 1.470], [.1950, .045, 1.440]]), 22), Y, np.linspace(.024, .032, 22) * np.minimum(1, np.linspace(1, 0, 22) / .16 + .02) ** .5, .0095, p=2.8), ribbon(arc(np.linspace(14, 19, 5) * D), Y, .0310, .0165, c=.5)]
    a = 5 * D
    for p in side: q = p["V"] - CUP - [.15, 0, 0]; k = fall(p["V"][:, 2], 1.520, 1.560); an = a * k; q = np.c_[q[:, 0] * np.cos(an) + q[:, 2] * np.sin(an), q[:, 1], q[:, 2] * np.cos(an) - q[:, 0] * np.sin(an)]; p["V"] = q + CUP + [.15, 0, 0]; p["N"] = normals(p["V"], p["T"])
    out = list(mid)
    for p in side: out += [p, dict(p, V=p["V"] * [-1, 1, 1], T=p["T"][:, ::-1], N=p["N"] * [-1, 1, 1])]
    return glue(*out)
EARR = np.where(EAR & (P0[:, 0] > 0))[0]
def on_ear(ang, out=0.):
    """a point on the edge of the ear (with out: on the rim that stands out from the head): ang = degrees from straight down (the lobe), backwards and up"""
    e = P0[EARR]; c = e.mean(0) + [0, .006, 0]; a = np.radians(ang); d = np.array([0, np.sin(a), -np.cos(a)]); q = e - c; along = q @ d; across = np.abs((q - np.outer(along, d))[:, 1:]).max(1); return EARR[np.argmax(np.where(across < .012, along + out * e[:, 0], -1))]
def ring(at, r, wire, turn, tilt=0., gap=0., drop=1.):
    """a ring through the skin at `at`, hanging down; turn = degrees it is turned towards the front"""
    a = np.radians(np.linspace(gap / 2, 360 - gap / 2, 33)); w = np.radians(turn); e = np.array([np.sin(w), -np.cos(w) * 1., 0]); u = np.array([0, 0, 1.]); f = np.radians(tilt); u, e = u * np.cos(f) + e * np.sin(f), e * np.cos(f) - u * np.sin(f); P = at - u * r * drop + (np.outer(np.cos(a), u) + np.outer(np.sin(a), e)) * r; return tube(P, wire, 8, x=1.)
def hug(at, ang, r, wire):
    """a small ring round the rim of the ear"""
    t = np.radians(SKULL["ear"]); c, s_ = np.cos(t), np.sin(t)                                       # the ear is turned out from the head round a vertical line (face.py), and so is the ring
    a = np.linspace(0, 2 * np.pi, 25); g = np.sin(np.radians(ang)); d = np.array([g * s_, g * c, -np.cos(np.radians(ang))]); return tube(at - d * .0025 + (np.outer(np.cos(a), d) + np.outer(np.sin(a), [c, -s_, 0])) * r, wire, 8, x=1.)
def on_rim(F, back, up, out):
    """a place on the rolled rim of the left ear, in the millimetres of ears.py, moved along with the face's own ear"""
    q = np.array([[back, up]]); out += ears.earlean(q)[0, 0]; back, up = ears.earline(q)[0]; p = ears.AT + (back * ears.BACK + up * ears.UP + out * ears.OUTWARD) * 1e-3; return p + (F - P0)[EARR[cKDTree(P0[EARR]).query(p)[1]]]
LOBE = on_ear(-8)
def rings(kind, face):
    """earrings on both ears. set = David's picture 10: a thick ring in the lobe, a small one above it and one high on the rim"""
    F = face.F; at = lambda i, o: F[i] + unit(NB[i]) * o; l = F[LOBE] + [.004, -.004, .0085]
    if kind == "hoop": p = [ring(l, .0185, .0016, 62)]
    elif kind == "stud": p = [ball(l + [.004, -.004, .001], .0052, x=1.), ball(l + [.0022, -.0022, .001], np.array([.0045, .0045, .0058]), b=.5, x=1.)]
    else: p = [ring(l, .0130, .0031, 60), hug(on_rim(F, 29.0, -15.0, 13.5), 62, .0072, .0021), hug(on_rim(F, 20.0, 32.5, 15.5), 128, .0072, .0021)]
    return glue(*[q for x in p for q in (x, dict(x, V=x["V"] * [-1, 1, 1], T=x["T"][:, ::-1], N=x["N"] * [-1, 1, 1]))])
def add_specs(pk, items, FM, eyes, ONLY=None, log=print):
    """called from build.py: glass-<kind> and lens-<kind>, phones, rings-<kind>; all follow the head bone"""
    want = lambda n: not ONLY or n in ONLY; base = Face(P0, eyes); faces = {k: Face(q) for k, q in FM.items() if k[:4] in ("face", "nose")}
    for k, o in KINDS_.items():
        if not want("glass-" + k): continue
        f, l = glasses(k, base); mo = {n: glasses(k, q) for n, q in faces.items()}; rel = glasses(k, Face(P0))
        for name, i, g in (("glass-" + k, 0, f), ("lens-" + k, 1, l)): pk.add(name, g["V"], g["T"], np.c_[np.ones(len(g["V"])), g["c"]], uv=g["uv"], bone="head", morphs={n: q[i]["V"] - rel[i]["V"] for n, q in mo.items()})
        items["glass-" + k] = dict(slot="glass", mat="frame"); items["lens-" + k] = dict(slot="lens", mat="lens", **({"tint": o["tint"], "dark": o["dark"]} if "dark" in o else {})); log("glass-" + k, f["V"], f["T"])
    if want("phones-over"): g = phones(); a = ambient(Rays((g["V"], g["T"])), g["V"], g["N"], far=.03, off=.001); pk.add("phones-over", g["V"], g["T"], np.c_[np.clip(a * 1.15, 0, 1), g["c"]], nm=g["N"], bone="head"); items["phones-over"] = dict(slot="phones", mat="frame"); log("phones-over", g["V"], g["T"])
    for k in ("hoop", "stud", "set"):
        if not want("rings-" + k): continue
        g = rings(k, base); pk.add("rings-" + k, g["V"], g["T"], np.c_[np.ones(len(g["V"])), g["c"]], nm=g["N"], bone="head", morphs={n: rings(k, q)["V"] - g["V"] for n, q in faces.items()}); items["rings-" + k] = dict(slot="rings", mat="frame"); log("rings-" + k, g["V"], g["T"])
