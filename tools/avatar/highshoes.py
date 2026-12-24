"""Boots, sewn with the tools of lowshoes.py and runners.py (David's sheet of twenty: 12 desert boot, 13 rubber boot, 14 padded winter boot, 15 Chelsea boot).
Lines on them are (a, t) on a last of their own, measured on the sheet (lasts.py), as in lowshoes.py."""
from runners import *
from scipy.ndimage import gaussian_filter, map_coordinates
from clothes import Rays
from shoes import P0, Q
Q3 = np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]] if Q.shape[1] == 4 else Q
LASTS = {12: lambda: Last(12, [(0, 9.99), (.070, 9.98), (.112, 9.72), (.150, 9.52), (.1834, 9.68), (.220, 9.80), (.2762, 9.98), (.36, 9.99), (.499, 9.99)], BROAD, ((-.150, .0080), (-.090, .0015), (-.040, 0), (.130, 0)), .0045, .499, 9.99),
         13: lambda: Last(13, [(0, 10.95), (.499, 10.95)], BROAD, ((-.150, .0080), (-.090, .0015), (-.040, 0), (.130, 0)), .0040, .499, 10.95),
         14: lambda: Last(14, [(0, 9.85), (.499, 9.85)], BROAD, ((-.150, .0150), (-.090, .0030), (-.040, 0), (.090, 0), (.130, .0060)), .0040, .499, 9.85),
         15: lambda: Last(15, [(0, 9.97), (.0751, 9.98), (.1110, 9.89), (.1406, 9.56), (.1500, 9.48), (.2066, 9.47), (.2640, 9.46), (.2760, 9.55), (.2904, 9.78), (.33, 9.95), (.376, 9.99), (.499, 9.99)], SLIM, ((-.150, .0070), (-.090, .0015), (-.040, 0), (.130, 0)), .0035, .499, 9.99)}
def notched(k, up, y1=.057, y0=-.020, y2=.012):
    """the lower side of a sole with a step in front of the heel: up = how high the arch lies"""
    return lambda y: k.low(y) + up * ss(y0, y2, y) * (y < y1)
def round_back(L): return np.r_[np.asarray(L, float), inner(L) + [1, 0]]               # as round_heel, with the line a little nearer the toes on the inner side
def bottom(a, n=160): return np.c_[np.linspace(-a, a, n), np.full(n, BASE)]
def closed_line(L): return np.r_[L, flip(L)[1:]]                                      # from the middle of the heel over the toes and back
def ridge(k, L, r, slot, stuff, lift=0., seg=6, n=150):
    """a thin raised line on the skin, as where two pieces of rubber meet"""
    q = even(np.c_[k.at(np.asarray(L)[:, 0], np.asarray(L)[:, 1]), L], n)[:, 3:]; return dress(tube(k.at(q[:, 0], q[:, 1]) + k.normal(q[:, 0], q[:, 1]) * lift, r, seg), slot, stuff)
def ajar(p, k, L, h, w=.012):
    """lifts a piece h metres from the shoe along its edge L, less and less over w metres"""
    L = np.asarray(L, float); a, t = np.interp(np.linspace(0, len(L) - 1, 400), np.arange(len(L)), L[:, 0]), np.interp(np.linspace(0, len(L) - 1, 400), np.arange(len(L)), L[:, 1]); X, M = k.at(a, t), k.normal(a, t); d, i = cKDTree(X).query(p["V"]); return dict(p, V=p["V"] + M[i] * (h * np.sin(np.pi * np.clip(i / 399, .02, .98)) ** .5 * np.exp(-(d / w) ** 2))[:, None])
def inside(k, a0, a1, slot, stuff, deep, t1=3.6, n=40):
    """a piece of lining on the inside, below the edge of the opening, between a0 and a1"""
    a = np.linspace(a0, a1, n); q = np.where(a > .5, a - 1, a); u = np.clip((np.linspace(-1, 1, n) ** 2), 0, 1) ** 3; t = k.opening(q) - .03; j = np.linspace(0, 1, 6)[None]; T_ = t[:, None] * (1 - j) + t1 * j + .9 * u[:, None] * j; P, N = on(k, np.stack([np.broadcast_to(q[:, None], T_.shape), T_], -1)); return dress(sheet(P - N * deep, -N, N=-N, ao=np.tile(np.linspace(.95, .45, 6), n)), slot, stuff)

# ---------- 12: the desert boot ----------
def desert():
    k = LASTS[12](); C, CR, RA, L, ED, LACE, DK = 0, 1, 2, 5, 4, 6, 7; out = []; q0 = line([(.1834, 9.70), (.1450, 9.46), (.1077, 9.16), (.0690, 8.61), (.0440, 8.18), (.0340, 7.80), (.0350, 7.40), (.0538, 6.58), (.0850, 5.53), (.1440, 3.85)]); qb = line([(.1440, 3.85), (.1660, 3.55), (.2005, 3.04), (.2494, 2.08), (.2774, 1.31), (.2955, .58), (.3000, BASE)])
    v = line([(.3400, BASE), (.2900, 2.0), (.2250, 4.0), (.1650, 5.8), (.1500, 7.3), (.1580, 8.8), (.1480, 9.45), (.1124, 9.70), (.0738, 9.95), (.0350, 9.99), (0, 9.99)]); out.append(sew(k, np.r_[bottom(.34), v, flip(v)], .0015, C, "nubuck", 3, lift=0., round_=.0008, step=.0052, fine=.0026))
    for f, h in ((np.asarray, .0016), (inner, .0050)):
        r = k.rim(.1900, .4999, 60); p = sew(k, f(np.r_[qb[::-1], q0[::-1], r, [(.4999, 5.), (.4999, BASE), (.42, BASE), (.36, BASE)]]), .0018, C, "nubuck", 1, lift=.0014, round_=.0008, step=.0052, fine=.0026, open_=lambda a, t: (t < .12) | (np.abs(a) > .4985)); e = ridge(k, f(np.r_[q0[::-1], r]), .00055, ED, "nubuck", .0033); out += [ajar(p, k, f(q0), h), ajar(e, k, f(q0), h)]
    h = line([(.3667, BASE), (.3667, 1.39), (.3660, 2.69), (.3640, 4.03), (.3757, 4.90), (.4100, 5.55), (.4550, 6.10), (.5, 6.40)]); out.append(sew(k, round_heel(h), .0008, C, "nubuck", 1, lift=.0032, round_=.0006, step=.0052, fine=.0026))
    e = [(.1187, 6.00), (.0974, 7.20)]; p = glue(holes(k, e, DK, r=.0021, up=.0037), crossed(k, e, LACE, r=.0017, lift=.0046, dive=.0048, far=[(mirror_eye(*z, -1), z[1]) for z in e], stuff="nubuck")); out.append(ajar(ajar(p, k, q0, .0016), k, inner(q0), .0050))
    out.append(lining(k, L, 0, r=lambda a: .0007 + 0 * a, deep=.0034, stuff="nubuck", rows=13))
    R = Rim(k.O); o = lambda d: lambda y: k.out(y) + d; low = notched(k, .0062); us = dense(R, .057)
    out += [wall(R, k.top, low, [(RA, "calf", 0, [(-.0050, 1, .0010, .15), (o(-.0024), 1, .0011, .8), (o(-.0008), 1, .0010), (o(0), 1, .0002), (o(.0002), 1, -.0016), (o(-.0006), 1, -.0024, .5)]), (CR, "rubber", 0, [(o(-.0006), 1, -.0024, .4), (o(.0004), 1, -.0029), (o(.0008), 1, -.0036), (o(.0010), .55, 0), (o(.0008), 0, .0022), (o(.0002), 0, .0006), (o(-.0008), 0, 0)])], us=us), under(R, low, o(-.0008), CR, us=us)]
    # the stitches that hold the sole, lying on the edge of leather round the boot
    s = np.arange(0, R.L, .0058); P, y, at = R.at(np.stack([s, s + .0036], 1).ravel()); Z = at(k.out(y) - .0022, k.top(y) + .0012).reshape(-1, 2, 3)
    for p in Z: out.append(dress(tube(np.array([p[0] - [0, 0, .0008], p[0] * .8 + p[1] * .2, p[0] * .2 + p[1] * .8, p[1] - [0, 0, .0008]]), .00045, 4), CR, "calf"))
    return glue(*out), k

# ---------- 15: the Chelsea boot ----------
def roomy(f, gap=.0034, z0=.085):
    """a boot whose shaft would cut into the leg: it is let out sideways there, as much as the leg (with tights on) needs and running out softly above the foot"""
    def run():
        b, k = f(); a = np.linspace(-np.pi, np.pi, 48, endpoint=False); zs = np.linspace(.105, b["V"][:, 2].max(), 14); W, L = Rays((b["V"], b["T"])), Rays((P0, Q3)); n = np.zeros((14, 48)); d = np.c_[np.sin(a), -np.cos(a), 0 * a]
        for i, z in enumerate(zs): o = np.c_[np.tile(ANKLE, (48, 1)), np.full(48, z)]; (p, _, g), (q, _, h) = W.hit(o, d), L.hit(o, d); n[i] = np.where(g & h, ((q - p) * d).sum(1) + gap, 0)
        n = np.maximum(n, 0); n[1:] = np.maximum(n[1:], n[:-1] * .9); n = gaussian_filter(np.maximum.reduce([n, np.roll(n, 1, 1), np.roll(n, -1, 1)]), (1.5, 1.5), mode=("nearest", "wrap")); V = b["V"].copy(); e = V[:, :2] - ANKLE; r = np.linalg.norm(e, axis=1); t = (np.arctan2(e[:, 0], -e[:, 1]) + np.pi) / (2 * np.pi) * 48
        V[:, :2] += e / r[:, None] * (map_coordinates(np.c_[n, n[:, :1]], [np.clip((V[:, 2] - zs[0]) / (zs[-1] - zs[0]) * 13, 0, 13), t % 48], order=1) * ss(z0 - .020, z0 + .025, V[:, 2]) * ss(.012, .025, r))[:, None]; return dict(b, V=V), k
    return run
def chelsea():
    k = LASTS[15](); C, S, G, T = 0, 1, 2, 5; out = []; fr = [(.3150, 3.10), (.3034, 3.18), (.2850, 3.65), (.2647, 4.29), (.2216, 5.58), (.1890, 6.66), (.1676, 7.61), (.1547, 8.51), (.1470, 9.50)]; bk = [(.3280, 3.10), (.3420, 3.18), (.3577, 3.50), (.3671, 4.16), (.3640, 4.85), (.3523, 5.44), (.3116, 6.88), (.2888, 8.23), (.2720, 9.50)]; sm = [(.3384, BASE), (.3400, 1.0), (.3440, 1.80), (.3440, 2.50), (.3280, 3.10)]
    g = np.array(line(fr, bk[::-1])); c = np.array([.250, 6.2]); out += FS(k, c + (g - c) * [1.07, 1.03], .0005, G, "lining", 0, lift=-.0002, open_=k.hid)
    f = line(sm, [(.3280, 3.10), (.3150, 3.10)], fr); out.append(sew(k, np.r_[bottom(.338), f, k.rim(.1465, -.1465, 60), inner(f)], .0013, C, "burnished", 1, lift=0., open_=k.hid, step=.0052, fine=.0024))
    h = np.r_[line(sm, bk), k.rim(.2725, .4999, 40)]; out.append(sew(k, round_back(h), .0015, C, "burnished", 1, lift=0., open_=lambda a, t: (t < .12) | (t > k.opening(a) - .02), step=.0052, fine=.0024))
    out.append(lining(k, G, 0, r=lambda a: .0009 + 0 * a, deep=.0034, edge=(C, "burnished"), stuff="lining", rows=13)); out += [inside(k, .285, .715, T, "calf", .0046), inside(k, -.060, .060, T, "calf", .0046, n=16)]; out.append(pull(k, G, up=.030, w=.0100, gap=.0120, back=-.0010, lean=.18))
    R = Rim(k.O); o = lambda d: lambda y: k.out(y) + d; y0 = .0600; rise = lambda y: k.low(y) + (k.top(y) - .0088 - k.low(y)) * ss(-.045, .022, y)
    out += [wall(R, k.top, rise, [(S, "rubber", 0, [(-.0050, 1, .0004, .05), (o(-.0024), 1, .0004, .12), (o(-.0008), 1, .0004), (o(.0002), 1, -.0004), (o(.0004), 1, -.0016), (o(-.0002), 1, -.0021, .4), (o(.0004), 1, -.0026), (o(.0004), .3, 0), (o(.0002), 0, .0008), (o(-.0010), 0, 0)])]), under(R, rise, o(-.0010), S), heel(R, y0, lambda y: rise(y) + .0004, (S, S), out=.0032, lines=1, tip=.0040)]
    return glue(*out), k

# ---------- 13: the rubber boot ----------
def wellington():
    k = LASTS[13](); C, S, D, L = 0, 1, 2, 5; out = [upper(k, C, "gloss", seam=0, step=.0062, fine=.0032)]
    s = line([(.5, 6.75), (.4550, 6.25), (.4150, 5.50), (.3920, 5.02), (.3684, 4.78), (.3300, 4.98), (.2857, 5.58), (.2500, 5.98), (.2099, 6.36), (.1628, 6.83), (.1245, 7.40), (.0953, 7.98), (.0658, 8.35), (.0300, 8.50), (0, 8.53)]); h = line([(.3123, BASE), (.3243, 1.65), (.3437, 2.92), (.3681, 3.82), (.4245, 4.50), (.4600, 4.85), (.5, 5.05)]); t = line([(.1290, BASE), (.1023, .86), (.0762, 1.24), (.0400, 1.50), (0, 1.58)])
    for L_, r in ((closed_line(s), .0012), (round_heel(h), .0008), (np.r_[t, flip(t)], .0009)): out.append(ridge(k, L_, r, C, "gloss", .0009, n=170))
    q = np.linspace(.5, -.5, 170); per = np.linalg.norm(k.at(q, 10.95) - k.at(q, 10.75), axis=1) / .2
    for d, r in ((.0062, .0008), (.0112, .0007)): out.append(ridge(k, np.c_[q, 10.95 - d / per], r, C, "gloss", .0009, n=170))
    out.append(lining(k, L, 0, r=lambda a: .0021 + 0 * a, deep=.0040, edge=(C, "gloss"), stuff="calf", rows=15)); out.append(pull(k, C, up=.029, w=.0098, gap=.0110, back=.0020, lean=.25, stuff="gloss"))
    R = Rim(k.O); o = lambda d: lambda y: k.out(y) + d; low = notched(k, .0130, y0=-.030, y2=.020); us = dense(R, .057)
    out += [wall(R, k.top, low, [(C, "gloss", 0, [(-.004, 1, -.0004, .1), (o(-.0020), 1, .0002, .5), (o(-.0004), 1, -.0006), (o(.0002), 1, -.0020), (o(.0004), 1, -.0050), (o(.0004), 1, -.0092), (o(-.0004), 1, -.0100, .5)]), (D, "rubber", 0, [(o(-.0004), 1, -.0100, .3), (o(-.0004), 1, -.0110, .3)]), (C, "gloss", 0, [(o(-.0002), 1, -.0110, .5), (o(.0010), 1, -.0118), (o(.0016), 1, -.0128), (o(.0018), 0, .0062), (o(.0010), 0, .0056)])], us=us), lugs(R, low, lambda y: low(y) + .0062, o(.0018), S, step=.0125, nick=.0050, share=.28, gap=(-.030, .057), foot=0)]
    return glue(*out), k

# ---------- 14: the padded winter boot ----------
QUILT = [[(0, 4.60), (.0268, 4.53), (.0450, 4.37), (.0646, 4.11), (.0835, 3.81), (.0994, 3.53), (.1129, 3.28), (.1248, 3.06), (.1439, 2.65), (.1608, 2.29), (.1695, 2.12), (.200, 1.5), (.240, 1.0), (.300, .92), (.5, .92)], [(0, 6.26), (.0283, 6.23), (.0469, 6.17), (.0644, 6.10), (.0814, 6.01), (.1016, 5.85), (.1227, 5.63), (.1460, 5.32), (.1741, 4.84), (.2075, 4.16), (.2300, 3.68), (.2472, 3.30), (.2608, 3.00), (.2821, 2.41), (.320, 1.75), (.360, 1.42), (.5, 1.35)],
         [(0, 7.31), (.0379, 7.31), (.0706, 7.25), (.1005, 7.16), (.1306, 7.04), (.1623, 6.85), (.1963, 6.59), (.2271, 6.39), (.2637, 6.07), (.3062, 5.64), (.3496, 5.23), (.3987, 4.77), (.450, 4.45), (.5, 4.35)], [(0, 8.16), (.0367, 8.16), (.1284, 8.13), (.2305, 8.08), (.2974, 8.12), (.3829, 8.13), (.5, 8.10)], [(0, 9.14), (.0696, 9.18), (.1442, 9.20), (.2182, 9.27), (.2850, 9.37), (.3837, 9.41), (.5, 9.42)]]
RAND = [(0, 2.48), (.0100, 2.46), (.0250, 2.33), (.0451, 2.24), (.0759, 2.15), (.1072, 2.10), (.1385, 2.04), (.1690, 2.00), (.2040, 2.15), (.2322, 2.27), (.2601, 2.37), (.2882, 2.40), (.3118, 2.46), (.3321, 2.64), (.3495, 2.84), (.42, 3.3)]; COUNTER = [(.3400, BASE), (.3451, 1.02), (.3619, 2.10), (.3809, 4.44), (.4080, 5.40), (.4400, 5.95), (.5, 6.30)]
def snowboot():
    k = LASTS[14](); C, S, G, RU, L, CORD = 0, 1, 2, 4, 5, 6; out = []; na = 188; a = np.linspace(-.5, .5, na + 1); rg = np.random.default_rng(4); Q = [table(*zip(*q)) for q in QUILT]; edges = [.80 + 0 * a] + [q(np.abs(a)) for q in Q] + [9.86 + 0 * a]; rows = []
    # the rows of points follow the seams, closest together beside them
    for lo, hi, n in zip(edges[:-1], edges[1:], (5, 11, 13, 13, 12, 9)): u = (1 - np.cos(np.pi * np.arange(n) / n)) / 2; rows += [lo + (hi - lo) * v for v in u]
    T_ = np.stack(rows + [edges[-1]], 1); A = np.broadcast_to(a[:, None], T_.shape); P, N = on(k, np.stack([A, T_], -1)); X, al, no = [], [], []
    for j, q in enumerate(edges[1:-1]): p = k.at(a, q); X.append(p); al.append(np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); w = gaussian_filter1d(rg.normal(size=na), 1.15, mode="wrap"); no.append(np.r_[w, w[:1]] / np.abs(w).max())
    d, i = cKDTree(np.concatenate(X)).query(P.reshape(-1, 3)); d = d.reshape(T_.shape); u, pucker = (np.concatenate(z)[i].reshape(T_.shape) for z in (al, no)); w = gaussian_filter(rg.normal(size=T_.shape), (2.6, 2.0), mode=("wrap", "nearest")); w /= np.abs(w).max(); free = ss(-.10, .55, T_ - table(*zip(*RAND))(np.minimum(np.abs(A), .42))) * ss(.0, -.04, np.abs(A) - np.interp(T_, [z[1] for z in COUNTER], [z[0] for z in COUNTER]))
    h = (.0052 * (1 - np.exp(-(d / .0046) ** 1.1)) + .0017 * pucker * np.exp(-d / .0085) * ss(0, .0016, d) + .0015 * w * ss(0, .004, d)) * free; V = P + N * h[..., None]; g = lambda M, ax: np.gradient(np.concatenate([M[-3:-1], M, M[1:3]]), axis=0)[2:-2] if ax == 0 else np.gradient(M, axis=1); n = unit(np.cross(g(V, 0), g(V, 1))); n = n * np.sign((n * N).sum()); out.append(dress(sheet(V, N, N=n, uv=np.stack([u, d], -1), ao=(1 - .86 * np.exp(-(d / .0026) ** 1.2) * free).ravel()), C, "nylon", 0, np.clip(d / .012, 0, 1).ravel()))
    r = line(RAND[::-1]); out.append(sew(k, np.r_[bottom(.42), r, flip(r)], .0020, RU, "calf", 1, lift=.0018, round_=.0010, step=.0060, fine=.0030, open_=SOLE)); out.append(sew(k, round_heel(line(COUNTER)), .0014, RU, "calf", 3, lift=.0042, round_=.0010, step=.0058))
    c = line([(.3440, BASE), (.3452, 1.08), (.3754, 1.14), (.4300, 1.08), (.5, 1.04)]); out.append(sew(k, round_heel(c), .0012, S, "rubber", 0, lift=.0056, round_=.0010))
    # the padded edge at the top, gathered on its cord, and the inside
    n = 240; q = np.linspace(0, 1, n + 1); p, m = k.at(q, 9.86), k.normal(q, 9.86); fo = gaussian_filter1d(rg.normal(size=n), 1.5, mode="wrap"); fo = np.r_[fo, fo[:1]] / np.abs(fo).max(); v = np.linspace(-.42 * np.pi, 1.30 * np.pi, 15); f2 = gaussian_filter1d(rg.normal(size=n), 1.5, mode="wrap"); f2 = np.r_[f2, f2[:1]] / np.abs(f2).max(); mix_ = ss(-.4, 3.0, v)[None]; rad = .0084 + .0022 * (fo[:, None] * (1 - mix_) + f2[:, None] * mix_) * (.35 + .65 * np.abs(np.cos(v))[None]); ce = p - m * .0052 - [0, 0, .0030]; up = np.array([0, 0, 1.]); V = ce[:, None] + m[:, None] * (rad * np.cos(v)[None])[..., None] + up * (rad * 1.05 * np.sin(v)[None])[..., None]
    n0 = m[:, None] * np.cos(v)[None, :, None] + up * np.sin(v)[None, :, None]; n1 = unit(np.cross(g(V, 0), g(V, 1))); n1 = n1 * np.sign((n1 * n0).sum()); fold = np.clip(.5 + .5 * (fo[:, None] * (1 - mix_) + f2[:, None] * mix_) * 1.6, 0, 1); out.append(dress(sheet(V, n0, N=n1, ao=((.22 + .78 * fold) * np.clip(1 - .55 * ss(2.2, 4.0, v)[None], 0, 1)).ravel()), C, "nylon", 0, 1.)); out.append(lining(k, L, 0, r=lambda a: .0010 + 0 * a, deep=.0145, edge=(L, "nubuck"), stuff="nubuck", rows=13))
    eye = lambda a, t, h: (k.at([a], [t])[0] + k.normal([a], [t])[0] * h, k.normal([a], [t])[0]); box = lambda c, x, y, slot: dress(tube(np.array([c - x * .5, c - x * .44, c + x * .44, c + x * .5]), np.array([.55, 1., 1., .55]) * y, 10), slot, "rubber")
    for a_ in (.034, -.088): e, m_ = eye(a_, 9.36, .0066); s_ = unit(np.cross(up, m_)); w_ = np.cross(m_, s_); z = np.linspace(0, 2 * np.pi, 15); out += [dress(tube(e + np.outer(np.cos(z) * .0027, s_) + np.outer(np.sin(z) * .0027, w_), .0010, 6), S, "rubber"), dot(e, m_, .0025, G, 12)]
    z = np.linspace(.034, -.088, 22); k.loose = [cord(k.at(z, 9.36) + k.normal(z, 9.36) * (.0064 + .0060 * np.sin(np.pi * np.linspace(0, 1, 22)) ** .6)[:, None], .0013, CORD, 6)]; e, m_ = eye(-.030, 9.30, .0135); s_ = unit(np.cross(up, m_)); u = np.linspace(0, 1, 28); f = np.sin(np.pi * u); lp = e + np.outer(-.046 * f ** .75, up) + np.outer((u - .5) * .008 + .0052 * np.sin(2 * np.pi * u), s_) + np.outer(.013 * f, m_)
    k.loose += [cord(lp, .0013, CORD, 6), box(e + up * .001, s_ * .0190, .0056, S), box(e + up * .001 + m_ * .003, m_ * .0110, .0040, S), box(lp[14] + [0, 0, -.004], up * .0160, .0046, S)]
    R = Rim(k.O); b, off = moulded(k, R, lambda y: k.low(y) + .0082, S, [(lambda y: .52 + 0 * y, .0011, .045)], heel_=.0024, belly=.0012, lip=.0010, n=130, m=17, out=.0024); out += [b, lugs(R, k.low, lambda y: k.low(y) + .0092, lambda y: off(y, .2) + .0008, G, step=.0150, nick=.0064, share=.34, where=(-.2, .2), gap=(.004, .042), foot=0, dark=.6), bumper(k, R, G, k.low, off, y0=(-.098, -.136), top=((.0560, .30), (.0287, .82), (.0120, 1.12), (0, 1.22)), over=.0062)]
    return glue(*out), k
PIECES = [("shoe-desert", booted(desert), "leather", ["feet", "ankle"], dict(pal=["c", "#836f53", "#4a3026", "sock", "#4c3b30", "#2e221e", "#5a4034", "#1c120e"])),
          ("shoe-welly", booted(wellington), "leather", ["feet", "ankle"], dict(pal=["c", "#344259", "#202b40", "sock", "c", "#1c2537", "c", "c"])),
          ("shoe-snowboot", booted(snowboot), "leather", ["feet", "ankle"], dict(pal=["c", "#3f4346", "#26272a", "sock", "#43474a", "#232326", "#323538", "c"])),
          ("shoe-chelsea", booted(roomy(chelsea)), "leather", ["feet", "ankle"], dict(pal=["c", "#25282a", "#17181b", "sock", "c", "#8a5c38", "c", "c"]))]
