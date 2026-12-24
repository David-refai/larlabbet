"""Open shoes (David's sheet of twenty: 19 slide, 20 strap sandal). The foot in them is the figure's own: `bed` says how it stands on the sole, and hems.ts moves it there.
The straps are cut out of a last of their own, measured on the sheet (lasts.py), as the leather in lowshoes.py."""
from runners import *
from shoes import P0, FS, Q
LASTS = {19: lambda: Last(19, [(0, 6.2), (.05, 6.0), (.1, 5.3), (.16, 4.1), (.22, 2.7), (.28, 1.2), (.31, .7), (.499, .7)], BROAD, ((-.150, .0090), (-.090, .0020), (-.040, 0), (.090, 0), (.130, .0070)), .0030, .499, .7),
         20: lambda: Last(20, [(0, 9.6), (.10, 9.4), (.2, 8.4), (.3, 8.0), (.42, 8.6), (.499, 8.8)], BROAD, ((-.150, .0090), (-.090, .0020), (-.040, 0), (.090, 0), (.130, .0050)), .0085, .499, 8.8)}
def turned(p): return dict(p, T=p["T"][:, ::-1], N=-p["N"])
def strap(k, L, th, slot, stuff, lift, back, seam=0, dark=.45, **kw):
    """a strap with an underside: one sees both"""
    e = {"open_": None, "quiet": None, "step": .0062, "fine": .0030, "round_": min(th * .45, .0012), **kw}; return glue(sew(k, L, th, slot, stuff, seam, lift=lift, **e), turned(sew(k, L, 0., back, stuff, 0, lift=lift, ao=dark, **e)))
class Arch:
    """a vault over the foot, as a skin for `cut`: a = across it, -.5 to .5, positive on the outer side; t = along it, 0 at y0 and m at y1. high = rows of (y, how high it is in the middle)"""
    m = 6
    def __init__(s, k, high, y0=-.130, y1=.035, e=.80, foot=.0060):
        O = k.O + unit(np.c_[k.O - np.c_[footline(k.O[:, 1]), k.O[:, 1]]][:, :2] * [1, 0]) * k.out(0.); v = np.linspace(y0, y1, 60); w = np.array([(lambda q: (q.min(), q.max()))(O[np.abs(O[:, 1] - y) < .0035][:, 0]) for y in v]); w = gaussian_filter1d(w, 2, axis=0, mode="nearest"); s.y0, s.y1, s.e = y0, y1, e; s.w, s.c = table(v, (w[:, 1] - w[:, 0]) / 2), table(v, w.mean(1)); s.h = table(*zip(*high)); s.b = lambda y: k.top(y) - foot
    def at(s, a, t): a, t = np.broadcast_arrays(np.asarray(a, float), np.asarray(t, float)); y = s.y0 + (s.y1 - s.y0) * t / s.m; f = np.pi * np.clip(a, -.5, .5); g = lambda v: np.sign(v) * np.abs(v) ** s.e; return np.stack([s.c(y) + s.w(y) * g(np.sin(f)), y, s.b(y) + (s.h(y) - s.b(y)) * g(np.cos(f))], -1)
    def normal(s, a, t): a, t = np.broadcast_arrays(np.asarray(a, float), np.asarray(t, float)); a = np.clip(a, -.4985, .4985); d = s.at(a + .0015, t) - s.at(a - .0015, t); u = s.at(a, t + .02) - s.at(a, t - .02); return unit(np.cross(u, d) * np.where(np.cross(u, d)[..., 2:] + 1e-9 * 0 < 0, -1, 1) if a.ndim == 0 else s._up(np.cross(u, d), a, t))
    def _up(s, n, a, t): q = s.at(a, t); o = q - np.stack([s.c(q[..., 1]), q[..., 1], s.b(q[..., 1])], -1); return n * np.sign((n * o).sum(-1))[..., None]
def band(P, core, w, th, slot, back=None, stuff="canvas", seam=0, n=34, ends=(0, 0), bulge=.0008):
    """a strap of webbing along the points P, its flat side turned away from `core` (a point, or a function of the points); w = how wide, at its beginning and end"""
    P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; P = CubicSpline(L, P)(np.linspace(0, L[-1], n)); g = unit(np.gradient(P, axis=0)); c = core(P) if callable(core) else np.asarray(core, float); m = P - c; m = unit(m - g * (m * g).sum(1)[:, None]); s = unit(np.cross(g, m)); q = np.linspace(-1, 1, 7)[None, :, None]; w = np.linspace(*(w if isinstance(w, tuple) else (w, w)), n)[:, None, None] / 2
    G = P[:, None] + s[:, None] * q * w - m[:, None] * bulge * q ** 2; M = unit(np.broadcast_to(m[:, None], G.shape) + s[:, None] * q * .10); return glue(slab(G, M, th / 2, slot, stuff, seam, .0005, sides=(*ends, 1, 1)), slab(G, -M, th / 2, slot if back is None else back, stuff, 0, .0003, sides=(*ends, 1, 1)))
def tube_on(k, L, r, slot, stuff, lift, n=60):
    q = even(np.c_[k.at(L[:, 0], L[:, 1]), L], n)[:, 3:]; return dress(tube(k.at(q[:, 0], q[:, 1]) + k.normal(q[:, 0], q[:, 1]) * lift, r, 6), slot, stuff)
def footbed(k, R, slot, stuff, lip, edge, deep, n=150, m=9):
    """the sole one stands on: from the inner edge (lip metres in from the outer side, edge metres down) to the middle of the foot, where it lies `deep` metres below the edge"""
    P, y, at = R.at(np.linspace(0, R.L, n, endpoint=False)); E = at(k.out(y) - lip, 0 * y); v = np.clip(y, -.105, .088); s = np.linspace(0, 1, m)[None, :, None] ** 1.4; X = E[:, None, :2] * (1 - s) + np.c_[footline(v), v][:, None] * s; z = k.top(X[..., 1]) - edge - (deep - edge) * ss(0, .30, s[..., 0]); G = np.concatenate([X, z[..., None]], -1); g = unit(np.cross(np.roll(G, -1, 0) - np.roll(G, 1, 0), np.gradient(G, axis=1)) + 1e-12); g = g * np.sign(g[..., 2:] + 1e-9); g[:, -2:] = [0, 0, 1.]; return dress(sheet(G, [0, 0, 1.], True, N=g, ao=np.tile(np.r_[.45, .70, np.full(m - 2, .92)], n)), slot, stuff)
def standson(k, deep, room, thick=1., closed=False):
    """how the figure's foot is moved to stand in the shoe: rows of (z in the app, the middle of the foot before and after, how much narrower, how much higher it stands, how much thicker, z after).
    closed = a shoe with sides (the ballet flat): the foot is as narrow as they need at every height up to the opening, and stands further back, against the heel"""
    X = P0[np.unique(Q[np.isin(FS, [288, *range(316, 323)])])]; X = X[X[:, 0] > 0]; out = []; g, d = (1.072, .0095) if closed else (1.045, .0055)
    if closed: a = np.arange(512) / 512 - .5; S = np.concatenate([k.at(np.full(40, q), np.linspace(0, o, 40)) for q, o in zip(a, k.opening(a))])
    else: A, T = np.meshgrid(np.arange(256) / 256, np.linspace(0, 1.5, 12)); S = k.at(A, T).reshape(-1, 3)
    half = lambda p: np.ptp(p[:, 0]) / 2; mid = lambda p: (p[:, 0].max() + p[:, 0].min()) / 2
    for y in np.arange(-.140, .111, .025):
        f = X[(np.abs(X[:, 1] - y) < .013) & (X[:, 2] < .055)]; s = S[np.abs(S[:, 1] - np.clip(y * g + d if closed else y, -.125, .118 if closed else .105)) < .006]; c, m, w = mid(f), mid(s), (half(s) - room) / half(f)
        e = 1 + (thick - 1) * float(ss(.03, -.06, y)); up = float(k.top(y)) - deep - np.sort(f[:, 2])[:6].mean() * e
        if closed:
            f = X[(np.abs(X[:, 1] - y) < .013) & (X[:, 2] < .085)]
            for z in np.arange(.015, .070, .005):
                p, q = s[np.abs(s[:, 2] - z) < .003], f[np.abs(f[:, 2] * e + up - z) < .005]
                if len(p) > 3 and len(q) > 1 and half(p) > .015: w = min(w, (p[:, 0].max() - room - m) / max(q[:, 0].max() - c, .004), (m - p[:, 0].min() - room) / max(c - q[:, 0].min(), .004))
        out.append([-y, c, m, min(1., w), up, e, -(y * g + d)])
    q = np.array(out)[::-1]; q[:, 2:-1] = gaussian_filter1d(q[:, 2:-1], .8, axis=0, mode="nearest")
    if not closed: t = int(np.argmin(np.abs(q[:, 0] - TOES))); q[t + 1:, 1:4] = q[t, 1:4]      # every toe is moved and narrowed as its root is: narrowed row by row they would spread like a fan and lie in each other
    return [[round(float(v), 4) for v in r] for r in q]
TOES = .090                 # where the toes begin, metres in front of the ankle
def opened(f, *how):
    def run(): b, k = f(); return dict(parted(("shoe", mirrored(b))), wide=True, twin=True, hem=hemroom(b), bed=standson(k, *how))
    return run

# ---------- 19: the slide ----------
def slide():
    k = LASTS[19](); C, B, D, U = 0, 1, 2, 4; A = Arch(k, [(-.140, .045), (-.124, .057), (-.096, .070), (-.067, .081), (-.038, .095), (-.014, .109), (.020, .120), (.065, .126)], y1=.065); f = lambda *q: [(a, t * .84615) for a, t in q]
    fr = line(f((-.5, .50), (-.46, .60), (-.40, .62), (-.30, .56), (-.20, .50), (-.131, .56), (-.052, .71), (.009, .86), (.108, 1.02), (.205, 1.19), (.296, 1.36), (.369, 1.46), (.424, 1.45), (.452, 1.37), (.473, 1.24), (.5, 1.00))); half = f((0, 3.45), (.067, 3.49), (.142, 3.62), (.243, 3.97), (.345, 4.66), (.417, 5.27), (.454, 5.70), (.475, 6.15), (.5, 6.70)); bk = line(half); base = lambda a, t: np.abs(a) > .497
    out = [strap(A, np.r_[fr, bk[::-1], (bk * [-1, 1])[1:]], .0045, C, "burnished", -.0045, D, dark=.30, round_=.0020, open_=base, step=.0055)]; m = line(f((.465, 4.137), (.440, 3.967), (.411, 3.637), (.395, 3.302), (.404, 3.006), (.432, 2.865), (.456, 2.95), (.465, 3.364), (.467, 3.837), (.465, 4.137)))
    for q in (m, flip(m)): out += [sew(A, q, .0004, B, "burnished", 0, lift=.0003, open_=None, quiet=None, round_=.0003, step=.004), tube_on(A, q, .0007, C, "burnished", .0003)]
    R = Rim(k.O); o = lambda d: lambda y: k.out(y) + d
    out += [wall(R, k.top, k.low, [(C, "burnished", 0, [(o(-.0064), 1, -.0042, .55), (o(-.0054), 1, -.0016, .85), (o(-.0040), 1, -.0002), (o(-.0024), 1, 0), (o(-.0010), 1, -.0006), (o(-.0001), 1, -.0024), (o(.0002), 1, -.0060), (o(.0005), .62, 0), (o(.0004), .33, 0), (o(-.0004), .305, 0, .55)]), (U, "burnished", 0, [(o(-.0004), .305, 0, .55), (o(.0001), .28, 0), (o(-.0012), .12, 0), (o(-.0036), 0, .0008), (o(-.0070), 0, 0)])]), under(R, k.low, o(-.0070), U), footbed(k, R, B, "burnished", .0064, .0042, .0100)]
    # the ribs in front, under the toes
    nx, ny = 121, 14; y = np.linspace(-.134, -.072, ny); x = np.linspace(-1, 1, nx); e = lambda v: k.O[np.abs(k.O[:, 1] - v) < .004][:, 0]; w = np.array([np.ptp(e(v)) / 2 for v in y]) - .0125; c = np.array([(e(v).max() + e(v).min()) / 2 for v in y]); q = np.cos(x * np.pi * 16); g = ss(0, .10, 1 - np.abs(x))[None] * ss(0, .010, y + .135)[:, None] * ss(0, .020, -.071 - y)[:, None]
    P = np.stack([c[:, None] + w[:, None] * x[None], np.broadcast_to(y[:, None], (ny, nx)), k.top(y)[:, None] - .0100 + .0004 + .0012 * (.5 + .5 * q)[None] * g], -1); out.append(dress(sheet(P, [0, 0, 1.], ao=(.92 - .50 * (.5 - .5 * q)[None] * g).ravel()), B, "burnished")); return glue(*out), k

# ---------- 20: the strap sandal ----------
def triangle(P, r, slot, out=0.):
    """the ring of three sides that the straps run through; P = its corners"""
    q = np.array(P + P[:1], float) + [out, 0, 0]; L = np.concatenate([q[i] + (q[i + 1] - q[i]) * np.linspace(0, 1, 7)[:-1, None] for i in range(3)] + [q[:1]]); return dress(tube(L, r, 6), slot, "rubber")
def sandal():
    k = LASTS[20](); C, M, G, E, B, D = 0, 1, 2, 4, 5, 6; out = []; sides = []
    def over(P): P = np.asarray(P, float).copy(); y = P[:, 1]; w = np.array([(lambda e: (e.max() + e.min()) / 2)(k.O[np.abs(k.O[:, 1] - v) < .006][:, 0]) for v in y]); P[:, 0] = 2 * w - P[:, 0]; P[:, 1] -= .005; return P        # the same on the inner side
    ring1, ring2 = [(.1670, -.0600, .0680), (.1720, -.0480, .0475), (.1730, -.0770, .0525)], [(.1500, .0760, .0740), (.1490, .0930, .0480), (.1540, .0570, .0520)]
    heel_ = [(.1500, .0860, .0620), (.1470, .1010, .0680), (.1370, .1180, .0760), (.1230, .1290, .0830)]; out.append(band(np.r_[heel_, [(.1075, .1320, .0860)], over(heel_)[::-1]], (.110, .070, .076), .0200, .0024, C, D, n=46))
    front = [(.1520, .0660, .0630), (.1560, .0480, .0760), (.1570, .0270, .0880), (.1490, .0100, .0980), (.1330, .0010, .1050)]; rest = [(.1160, -.0010, .1060), (.0990, .0060, .1020), (.0840, .0220, .0900), (.0750, .0450, .0760), (.0755, .0640, .0630)]; core = (.114, .055, .068); out.append(band(front + rest, core, .0220, .0024, D, D, n=44)); up = lambda P, d: (lambda P: P + unit(P - core) * d)(np.asarray(P, float))
    out.append(band(up(front + rest[:2], .0030), core, .0250, .0026, C, D, ends=(1, 1), n=36)); out.append(band(up([front[0], (.1545, .0565, .0700), front[1]], .0052), core, .0255, .0012, G, G, ends=(1, 1), n=10))
    toe = [(.1700, -.0680, .0590), (.1675, -.0760, .0620), (.1600, -.0880, .0640), (.1460, -.0970, .0645)]; out.append(band(np.r_[toe, over(toe)[::-1] + [[0, .002, -.001], [0, 0, -.003], [0, 0, -.004], [0, 0, -.004]]], (.137, -.078, .030), .0225, .0026, C, D, n=44))
    side = [(.1690, -.0545, .0580), (.1680, -.0400, .0610), (.1655, -.0240, .0645), (.1620, -.0070, .0710), (.1570, .0070, .0800), (.1510, .0160, .0890)]; post1, post2 = [(.1725, -.0625, .0510), (.1780, -.0635, .0380), (.1835, -.0645, .0180)], [(.1510, .0745, .0510), (.1570, .0725, .0390), (.1640, .0700, .0220)]
    for g in (np.asarray, over):
        q = lambda P: g(np.asarray(P, float)); mid = lambda P: np.c_[np.full(len(P), .127), P[:, 1], P[:, 2] - .014]; out += [band(q(side), mid, .0215, .0024, C, D, n=24), band(q(post1), mid, (.0280, .0340), .0028, C, D, n=12), band(q(post2), lambda P: np.c_[np.full(len(P), .113), P[:, 1], P[:, 2] - .008], (.0330, .0360), .0028, G, D, n=12)]
        for r in (ring1, ring2): out.append(triangle([tuple(v) for v in q(r)], .0018, G))
    R = Rim(k.O); o = lambda d: lambda y: k.out(y) + d; low = lambda y: k.low(y) + .0085 * np.exp(-((y - .008) / .026) ** 2)
    out += [wall(R, k.top, low, [(M, "calf", 0, [(o(-.0060), 1, -.0030, .6), (o(-.0046), 1, -.0006, .9), (o(-.0030), 1, 0), (o(-.0012), 1, -.0005), (o(-.0001), 1, -.0020), (o(0), 1, -.0050), (o(-.0014), 1, -.0058, .4)]), (E, "rubber", 0, [(o(-.0014), 1, -.0058, .4), (o(-.0004), 1, -.0066), (o(.0004), .52, 0), (o(-.0004), .49, 0, .5), (o(.0004), .45, 0), (o(.0002), 0, .0052), (o(-.0008), 0, .0048)])]), lugs(R, low, lambda y: low(y) + .0052, o(.0004), G, step=.0120, nick=.0044, share=.28, where=(-.2, .2), foot=0), footbed(k, R, B, "nubuck", .0060, .0030, .0045)]
    return glue(*out), k
PIECES = [("shoe-slide", opened(slide, .0100, .0065, 1.12), "leather", [], dict(pal=["c", "c*.9", "#1c1c1e", "c", "c*.75", "c", "c", "c"])),
          ("shoe-sandal", opened(sandal, .0050, .0060, 1.14), "leather", [], dict(pal=["c+.05", "#4a4c4d", "#313234", "c", "#2f3031", "#47494b", "#363739", "c"])),
          ("shoe-ballet", opened(ballet, .0010, .0030, .70, True), "leather", [], dict(pal=["c", "#7a5e4c", "#694d3b", "c", "c", "#d6b49b", "#ffeed4", "c"]))]        # worn without socks, so the foot shows in it (its shape is in lowshoes.py)
