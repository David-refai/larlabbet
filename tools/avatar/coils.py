"""Four styles for curly and coily hair from David's nine photos of 24 December 2026, in our own designs: long locs with silver rings, box braids with two knots, long tight curls, a high afro puff. Importing this file adds them to `cuts.STYLES`."""
from boys import ropes; from girls import *
def along(f, p, z, lift, pts, t0=0.):
    """paths down a flow of long hair from the places p, each to its own height z, lift = how far out from the flow. -> paths, normals"""
    n = len(p); p = np.asarray(p, float); t1 = f.reach(p, np.broadcast_to(z, n) * 1.); t = t0 + (t1[:, None] - t0) * np.linspace(0, 1, 160)[None]; Q = f.at(p[:, None], t); far = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(Q, axis=1), axis=-1), 1)], 1); N = f.out(p[:, None], t); Q = Q + N * (-.003 + (np.broadcast_to(lift, n)[:, None] + .003) * ss(0, .014, far))[..., None]; k = np.linspace(0, 159, pts)[None].repeat(n, 0); i = np.arange(n)[:, None].repeat(pts, 1)
    return even(Q, pts), unit(np.stack([map_coordinates(N[..., c], [i, k], order=1) for c in range(3)], -1))
def loclong(sk, body):
    """long locs from a side parting, down to the chest, some with a silver ring (photo 6)"""
    G, rings = [], []
    for i, (f, b) in enumerate(zip(*(halves(sk, body, l, up=1.25, wide=.004, turn=20) for l in (FRONT, BACK)))):
        g = np.random.default_rng(951 + i); G += [under(f, .010, t=(.015, .84), b=f.on(2.8)), under(b, .010, t=(.015, .86))]; r = .0112
        for k, (fl, n, a, e, z, lift) in enumerate(((f, 6, .0, 2.8, (1.110, 1.190), .0070), (b, 9, .0, 3., (1.060, 1.150), .0070), (f, 5, .2, 2.6, (1.080, 1.140), -.0075), (b, 8, .12, 2.88, (1.040, 1.100), -.0075))):
            p = shared(fl, fl.on(a) + 4, fl.on(e) - (6 if fl is b else 4), n) + g.uniform(-1.5, 1.5, n); P, N = along(fl, p, g.uniform(*z, n), lift + g.uniform(-.002, .004, n), 92 if k < 2 else 40, 0. if k < 2 else .10); s = np.linspace(0, 1, P.shape[1])[None]; S = np.cross(unit(np.gradient(P, axis=1)), N); a_ = g.uniform(0, 6.28, (n, 1)); P = P + S * (.0045 * ss(.2, .6, s) * np.sin(s * g.uniform(7, 12, (n, 1)) + a_))[..., None]
            G.append(dict(ropes(P, N, g.uniform(.90, 1.10, n) * r, 960 + 10 * i + k, K=7 if k < 2 else 5, tone=(.30, .85) if k < 2 else (0, .2)), inner=k > 1))
            if k < 2:
                for j in g.permutation(n)[:5]: q = int(g.integers(34, 76)); d = unit(P[j, q + 2] - P[j, q - 2]); rings.append(cuff(P[j, q], d, r * 1.20, .0080, seg=14))
    return G, dict(scalp=[-.01, .12, -.0017], ears=1, shine=.45, tie=joined(rings), tint="silver")
def boxbuns(sk, body):
    """box braids, and the front ones wound to a knot on each side of the parting (photo 6)"""
    G, info = boxbraids(sk, body); ties = []
    for i, s in enumerate((1, -1)):
        tie = (50 * s, 26); c = at(sk, *tie, 21); o = unit(c - C + [.03 * s, 0, .03]); m = [[(a, None, 0), (a * .97 + 1, t, 11), (a * .8 + 10, (t + 26) / 2, 18), (50, 27, 22)] for a, t in ((3, 50), (11, 49), (21, 49), (32, 50), (41, 54), (47, 62))]; f = guided(sk, m if s > 0 else mirror(m)); p = np.linspace(f.on(0) + 4, f.on(5) - 4, 6); t = np.linspace(0, 1, 24)[None].repeat(6, 0); P = f.at(p[:, None], t); N = f.out(p[:, None], t); W = np.full((6, 24), .0086) * (.7 + .3 * ss(0, .15, t)); G.append(dict(locks(P, W, W * .82, N, K=7, tone=np.random.default_rng(971 + i).uniform(.35, .8, 6), tip=(1.5, 2.)), braid=1))
        e1 = unit(np.cross(o, [.1, 1., .1])); e2 = np.cross(o, e1); n = 104; u = np.linspace(0, 1, n); a = u * 2 * np.pi * 4.1; R = np.interp(u, [0, .06, .30, .60, .85, 1], [.028, .038, .041, .035, .021, .005]); h = np.interp(u, [0, .30, .60, .85, 1], [.004, .016, .037, .053, .057]); X = c + (e1 * np.cos(a)[:, None] + e2 * np.sin(a)[:, None]) * R[:, None] + o * h[:, None]; M = unit(X - (c + o * .012)); w = np.full(n, .0112) * np.interp(u, [0, .9, 1], [1.2, 1.2, .7])
        G += [core(c + o * .021, o, .036), dict(locks(X[None], w[None], w[None] * .9, M[None], K=8, tone=.6, tip=(1.5, 2.)), braid=1)]
    return G, info
def tightcurls(sk, body):
    """long tight curls from a side parting, wide at the sides (photo 5)"""
    k = {**WAVES, "w": .0215, "thick": .42, "pts": 52, "dense": (1.60, 1.12, 1.3), "small": .35, "small_w": .0100, "over": (.002, .006), "lift": (-.003, .005), "taper": (.72, .88)}
    return loose(sk, body, 981, (1.13, 1.20), (1.15, 1.21), (1.22, 1.27), up=1.7, wide=.018, turn=18, wave=dict(l=.082, a=.0120, out=.0085, same=.88, grow=(.10, .34), lag=.012, vary=.10, turn=1.57), flick=(0, .012), clump=(36, .45, .5), n=(11, 9, 4), tip=(.002, .012), **k), dict(scalp=[-.01, .12], ears=1)
def highpuff(sk, body):
    """combed up from all sides to one big afro puff on top (photo 9)"""
    def make(): G, c, o = pulled(sk, (180, 12), 991, n=32, thick=.012, pts=16, lift=(.0004, .0022), over=(.002, .0036)); return G + [wisps(sk, 992, 11, 4)], c, unit(o + [0, 0, .3])
    G, c, o = lowered(make); q = c + o * .058; k = dict(squash=.72, below=9)
    return G + [core(q, o, .104), frizz(q, o, .136, 994, n=70)], dict(scalp=[-.02, .07], tie=band(c + o * .002, o, .040, .0075), puffs=[curls(q, o, .1170, 993, n=170, r=(.0160, .0210), **k)], shine=.6, **UP)
def highpuff_low(sk, body):
    """under a hat: one round puff low at the neck"""
    c = at(sk, 180, 120, 11); o = unit(np.array([0, .86, -.50])); q = c + o * .046; top = q[2] + .050
    return low(sk, 995) + free([core(q, o, .047), frizz(q, o, .066, 997, n=34, below=top)]) + [wisps(sk, 998)], dict(knot=(c, [0, -.012, -.030], .85), scalp=[-.02, .07], line=ARCH, tie=band(c + o * .002, o, .026, .0062), puffs=[curls(q, o, .0540, 996, n=54, r=(.0126, .0170), below=top)], shine=.6)
STYLES.update(loclong=loclong, boxbuns=boxbuns, tightcurls=tightcurls, highpuff=highpuff, **{"boxbuns-hat": boxbraids, "highpuff-hat": highpuff_low})
