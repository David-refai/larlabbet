"""Four styles for curly and coily hair from David's nine photos of 24 December 2026, in our own designs: long locs with silver rings, box braids with two knots, long tight curls, a high afro puff. Importing this file adds them to `cuts.STYLES`."""
from boys import ropes; from girls import *
def along(f, p, z, lift, pts, t0=0., drift=0.):
    """paths down a flow of long hair from the places p, each to its own height z, lift = how far out from the flow, drift = how far over its neighbours each one wanders on the way (as p). -> paths, normals"""
    n = len(p); p = np.asarray(p, float); t1 = f.reach(p, np.broadcast_to(z, n) * 1.); t = t0 + (t1[:, None] - t0) * np.linspace(0, 1, 160)[None]; p = p[:, None] + np.broadcast_to(drift, n)[:, None] * ss(.12, .75, np.linspace(0, 1, 160))[None]; Q = f.at(p, t); far = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(Q, axis=1), axis=-1), 1)], 1); N = f.out(p, t); Q = Q + N * (-.003 + (np.broadcast_to(lift, n)[:, None] + .003) * ss(0, .014, far))[..., None]; k = np.linspace(0, 159, pts)[None].repeat(n, 0); i = np.arange(n)[:, None].repeat(pts, 1)
    return even(Q, pts), unit(np.stack([map_coordinates(N[..., c], [i, k], order=1) for c in range(3)], -1))
def loclong(sk, body):
    """long locs from a side parting, that rise on the side where most of the hair is and fall over the temple. They wind, and lie in three layers, one over the other; some have a silver ring (photo 6)"""
    G, rings = [], []
    for i, (f, b) in enumerate(zip(*(halves(sk, body, l, up=(1.5, 1.15), wide=.004, part=24, crest=17, drape=9) for l in (FRONT, BACK)))):
        g = np.random.default_rng(951 + i); G += [under(f, .010, t=(.015, .84), b=f.on(2.8)), under(b, .010, t=(.015, .86))]; r = .0112
        for k, (fl, n, a, e, z, lift) in enumerate(((f, 6, .0, 2.8, (1.110, 1.190), .0070), (b, 9, .0, 3., (1.060, 1.150), .0070), (f, 5, .05, 2.5, (1.150, 1.260), .0200), (b, 6, .3, 2.7, (1.110, 1.220), .0190), (f, 5, .2, 2.6, (1.080, 1.140), -.0075), (b, 8, .12, 2.88, (1.040, 1.100), -.0075))):
            p = shared(fl, fl.on(a) + 4, fl.on(e) - (6 if fl is b else 4), n) + g.uniform(-1.5, 1.5, n); P, N = along(fl, p, g.uniform(*z, n), lift + g.uniform(-.003, .005, n), 92 if k < 4 else 40, 0. if k < 4 else .10, drift=g.uniform(-9, 9, n) if k in (2, 3) else g.uniform(-3, 3, n)); s = np.linspace(0, 1, P.shape[1])[None]; S = np.cross(unit(np.gradient(P, axis=1)), N); a_ = g.uniform(0, 6.28, (n, 1)); v = s * g.uniform(17, 25, (n, 1)) + a_; h = g.uniform(.6, 1.2, (n, 1)) * ss(.10, .40, s); P = P + S * (.0085 * h * np.sin(v))[..., None] + N * (.0035 * h * (1 + np.cos(v * .8 + 1)))[..., None]
            G.append(dict(ropes(P, N, g.uniform(.82, 1.08, n) * r, 960 + 10 * i + k, K=6 if k < 4 else 5, tone=(.25, .85) if k < 4 else (0, .2)), inner=k > 3))
            if k < 4:
                for j in g.permutation(n)[:3]: q = int(g.integers(34, 76)); d = unit(P[j, q + 2] - P[j, q - 2]); rings.append(cuff(P[j, q], d, r * 1.20, .0080, seg=14))
    return G, dict(scalp=[-.01, .12], ears=1, shine=.45, tie=joined(rings), tint="silver")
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
    k = {**WAVES, "w": .0175, "thick": .62, "pts": 48, "dense": (1.60, 1.12, 1.3), "small": .35, "small_w": .0100, "over": (.002, .006), "lift": (-.003, .005), "taper": (.72, .88)}
    at_ = dict(up=(1.9, 1.5), wide=.018, part=25, crest=20, drape=8); w = dict(l=.080, a=.0115, out=.0090, same=.25, grow=(.17, .40), lag=.045, vary=.20, turn=1.2)
    G = loose(sk, body, 981, (1.13, 1.20), (1.15, 1.21), (1.22, 1.27), **at_, wave=w, flick=(0, .012), clump=(60, .3, .5), n=(12, 10, 4), tip=(.002, .012), **k)
    for i, b in enumerate(halves(sk, body, BACK, **at_)): G.append(strew(b, 5, a=b.on(0), b=b.on(.9), width=.021, thick=.6, lift=(.001, .007), t0=(.01, .10), cut=(1.18, 1.26), wave=dict(w, phase=(3. + i, 0)), soft=.15, bend=(.001, .003), taper=(.72, .88), point=.04, start=.5, pts=36, K=5, seed=991 + i))      # where the hair in front of the shoulder and behind it part
    return G, dict(scalp=[-.01, .12], ears=1)
def toned(groups, u, v):
    """the locks in another part of the light and dark tones of the colour: u..v instead of 0..1"""
    return [{**g, "tone": u + (v - u) * g["tone"]} for g in groups]
def highpuff(sk, body):
    """combed up from all sides to one big afro puff on top (photo 9)"""
    def make(): G, c, o = pulled(sk, (180, 12), 991, n=32, thick=.012, pts=16, lift=(.0004, .0022), over=(.002, .0036)); return G + [wisps(sk, 992, 11, 4)], c, unit(o + [0, 0, .3])
    G, c, o = lowered(make); q = c + o * .062; k = dict(squash=.70, below=9)
    return toned(G, .0, .38) + [core(q, o, .112), frizz(q, o, .160, 994, n=80)], dict(scalp=[-.02, .07], tie=band(c + o * .002, o, .040, .0075), puffs=toned([curls(q, o, .1420, 993, n=230, r=(.0170, .0225), **k)], .5, 1.), even=(.74, 1.4), shine=.42, **UP)
def highpuff_low(sk, body):
    """under a hat: one round puff low at the neck"""
    c = at(sk, 180, 120, 11); o = unit(np.array([0, .86, -.50])); q = c + o * .046; top = q[2] + .050
    return low(sk, 995) + free([core(q, o, .047), frizz(q, o, .066, 997, n=34, below=top)]) + [wisps(sk, 998)], dict(knot=(c, [0, -.012, -.030], .85), scalp=[-.02, .07], line=ARCH, tie=band(c + o * .002, o, .026, .0062), puffs=[curls(q, o, .0540, 996, n=54, r=(.0126, .0170), below=top)], shine=.6)
STYLES.update(loclong=loclong, boxbuns=boxbuns, tightcurls=tightcurls, highpuff=highpuff, **{"boxbuns-hat": boxbraids, "highpuff-hat": highpuff_low})
